import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  createAnimatedWebpImportPlan,
  validateAnimatedWebpImportState,
} from '../scripts/animated-webp-import.mjs';

const repoRoot = new URL('../', import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, repoRoot), 'utf8'));
const readBytes = (path) => readFileSync(new URL(path, repoRoot));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const source = readJson('assets/batches/B11/v1/animation/manifest.json');
const sourceBytes = readBytes('assets/batches/B11/v1/animation/manifest.json');
const configBytes = readBytes('assets/batches/B11/v1/animation/scene-config.json');
const staticBytes = readBytes('data/content/assets-v1.json');
const expectedReview = {
  schemaVersion: 1,
  task: 'Task 004C',
  status: 'ACCEPT',
  reviewer: 'Synthetic test fixture',
  reviewedHead: 'a'.repeat(40),
  candidateManifestPath: 'assets/batches/B11/v1/animation/manifest.json',
  candidateManifestSha256: sha256(sourceBytes),
  sceneConfigSha256: sha256(configBytes),
  staticManifestSha256: sha256(staticBytes),
  entries: source.entries.map((entry) => ({
    candidateId: entry.id,
    posterSha256: entry.poster.sha256,
    sourceArtworkSha256: entry.sourceArtworkSha256,
    sourceFrameSha256s: entry.prototypes.sourceFrames.map((frame) => frame.sha256),
    variantSha256s: entry.prototypes.raster.map((variant) => variant.sha256),
  })),
};

test('Animated WebP import remains blocked without the separate SHA-bound ACCEPT Review', () => {
  assert.throws(
    () => createAnimatedWebpImportPlan({ root: new URL('..', import.meta.url).pathname }),
    /separate Task 004C SHA-bound ACCEPT Review is required/u,
  );
  assert.deepEqual(validateAnimatedWebpImportState({ root: new URL('..', import.meta.url).pathname }), {
    status: 'candidate-validated-import-gate-closed',
    sourceManifestSha256: sha256(sourceBytes),
    currentStaticManifestSha256: sha256(staticBytes),
    reviewedVariants: 6,
    imported: false,
  });
});

test('a SHA-bound Review produces a dry import plan for only the six reviewed WebP variants', () => {
  const plan = createAnimatedWebpImportPlan({
    root: new URL('..', import.meta.url).pathname,
    review: expectedReview,
  });

  assert.equal(plan.manifestPath, 'data/content/animated-webp-v1.json');
  assert.equal(plan.files.length, 6);
  assert.deepEqual(plan.files.map((file) => file.width), [512, 768, 1024, 512, 768, 1024]);
  assert.deepEqual(plan.files.map((file) => file.sha256), expectedReview.entries.flatMap((entry) => entry.variantSha256s));
  assert.ok(plan.files.every((file) => file.destination.startsWith('app/public/assets/animations/webp/')));
  assert.equal(plan.manifest.review.status, 'ACCEPT');
  assert.equal(plan.manifest.review.documentSha256,
    sha256(Buffer.from(`${JSON.stringify(expectedReview, null, 2)}\n`)));
});

test('the SHA-bound Review rejects a changed candidate binding', () => {
  const changedReview = structuredClone(expectedReview);
  changedReview.entries[0].variantSha256s[1] = '0'.repeat(64);

  assert.throws(
    () => createAnimatedWebpImportPlan({
      root: new URL('..', import.meta.url).pathname,
      review: changedReview,
    }),
    /Task 004C SHA-bound Review/u,
  );
});

test('the SHA-bound Review rejects an outdated static manifest baseline', () => {
  const changedReview = { ...expectedReview, staticManifestSha256: '0'.repeat(64) };

  assert.throws(
    () => createAnimatedWebpImportPlan({
      root: new URL('..', import.meta.url).pathname,
      review: changedReview,
    }),
    /Task 004C SHA-bound Review/u,
  );
});
