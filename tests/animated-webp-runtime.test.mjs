import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  inspectAnimatedWebpBytes,
  resolveApprovedAnimatedWebp,
  selectAnimatedWebpVariant,
  verifyAnimatedWebpBytes,
} from '../app/src/animated-webp.js';

const candidateManifestBytes = readFileSync(new URL('../assets/batches/B11/v1/animation/manifest.json', import.meta.url));
const candidateManifest = JSON.parse(candidateManifestBytes.toString('utf8'));
const staticManifestBytes = readFileSync(new URL('../data/content/assets-v1.json', import.meta.url));
const staticManifest = JSON.parse(staticManifestBytes.toString('utf8'));
const candidateManifestSha256 = createHash('sha256').update(candidateManifestBytes).digest('hex');
const staticManifestSha256 = createHash('sha256').update(staticManifestBytes).digest('hex');
const reviewRecord = {
  schemaVersion: 1,
  task: 'Task 004C',
  status: 'ACCEPT',
  reviewer: 'Runtime test fixture',
  reviewedHead: 'a'.repeat(40),
  candidateManifestPath: 'assets/batches/B11/v1/animation/manifest.json',
  candidateManifestSha256,
  sceneConfigSha256: candidateManifest.entries[0].sceneConfigSha256,
  staticManifestSha256,
  entries: candidateManifest.entries.map((entry) => ({
    candidateId: entry.id,
    posterSha256: entry.poster.sha256,
    sourceArtworkSha256: entry.sourceArtworkSha256,
    sourceFrameSha256s: entry.prototypes.sourceFrames.map((frame) => frame.sha256),
    variantSha256s: entry.prototypes.raster.map((variant) => variant.sha256),
  })),
};

const resolve = (id, overrides = {}) => resolveApprovedAnimatedWebp(id, {
  candidateManifest,
  reviewRecord,
  staticManifest,
  candidateManifestSha256,
  staticManifestSha256,
  ...overrides,
});

test('B11 Animated WebP runtime fails closed until the exact SHA-bound ACCEPT record is present', () => {
  const withoutReview = resolveApprovedAnimatedWebp('ew-0117', {
    candidateManifest,
    staticManifest,
    candidateManifestSha256,
    staticManifestSha256,
  });
  assert.equal(withoutReview, null);
  assert.ok(resolve('ew-0117'));
  assert.ok(resolve('ew-0118'));
  assert.equal(resolve('ew-0117', { candidateManifestSha256: '0'.repeat(64) }), null);
  assert.equal(resolve('ew-0117', { staticManifestSha256: '0'.repeat(64) }), null);

  const changedReview = structuredClone(reviewRecord);
  changedReview.entries[0].variantSha256s[0] = '0'.repeat(64);
  assert.equal(resolve('ew-0117', { reviewRecord: changedReview }), null);
  const pendingReview = { ...reviewRecord, status: 'PENDING' };
  assert.equal(resolve('ew-0117', { reviewRecord: pendingReview }), null);
});

test('B11 runtime selects the smallest native source covering CSS size times DPR, capped at 1024', () => {
  const binding = resolve('ew-0117');
  assert.equal(selectAnimatedWebpVariant(binding, 200, 150, 1).width, 512);
  assert.equal(selectAnimatedWebpVariant(binding, 256, 256, 2).width, 512);
  assert.equal(selectAnimatedWebpVariant(binding, 257, 256, 2).width, 768);
  assert.equal(selectAnimatedWebpVariant(binding, 384, 200, 2).width, 768);
  assert.equal(selectAnimatedWebpVariant(binding, 385, 200, 2).width, 1024);
  assert.equal(selectAnimatedWebpVariant(binding, 600, 600, 4).width, 1024);
  assert.equal(selectAnimatedWebpVariant(binding, Number.NaN, 200, 2), null);
});

test('all six B11 candidates match their SHA, four frame durations, dimensions and one-shot loop metadata', async () => {
  for (const id of ['ew-0117', 'ew-0118']) {
    const binding = resolve(id);
    for (const variant of binding.variants) {
      const bytes = readFileSync(new URL(`../${variant.path}`, import.meta.url));
      const metadata = inspectAnimatedWebpBytes(bytes);
      assert.deepEqual(metadata, {
        width: variant.width,
        height: variant.width,
        frameCount: 4,
        durations: [400, 500, 600, 1400],
        durationMs: 2900,
        loopCount: 1,
      });
      assert.equal(await verifyAnimatedWebpBytes(bytes, binding), true, `${id} ${variant.width}px`);
      const tampered = Buffer.from(bytes);
      tampered[tampered.length - 1] ^= 1;
      assert.equal(await verifyAnimatedWebpBytes(tampered, binding), false, `${id} ${variant.width}px tamper`);
    }
  }
});
