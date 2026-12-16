import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAnimationPilotManifest } from '../scripts/validate-animation-pilot.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets/animation-pilot/v1/manifest.json'), 'utf8'));
const copyManifest = () => structuredClone(manifest);
const firstAnimated = (copy) => copy.entries.find((entry) => entry.status === 'animated');

test('development-only animation manifest validates without extending production static gate', () => {
  assert.deepEqual(validateAnimationPilotManifest(manifest, root), []);
  const assets = JSON.parse(readFileSync(join(root, 'data/content/assets-v1.json'), 'utf8'));
  const approved = assets.assets.filter((asset) => asset.status === 'approved');
  assert.equal(approved.length, 56);
  for (const asset of approved) {
    assert.equal(asset.format, 'webp');
    assert.equal(asset.width, 512);
    assert.equal(asset.height, 512);
    assert.equal(createHash('sha256').update(readFileSync(join(root, 'app/public', asset.path))).digest('hex'), asset.sha256);
  }
});

test('animation validator rejects IDs outside the pilot roster', () => {
  const invalid = copyManifest();
  invalid.entries[0].id = 'ew-0150';
  assert.ok(validateAnimationPilotManifest(invalid, root).length > 0);
});

test('animation validator rejects a non-approved or mismatched poster', () => {
  const invalid = copyManifest();
  invalid.entries[0].poster.sha256 = '0'.repeat(64);
  assert.ok(validateAnimationPilotManifest(invalid, root).some((message) => message.includes('poster SHA differs')));
});

test('animation validator rejects corrupted animation bytes and wrong file SHA', () => {
  const invalid = copyManifest();
  firstAnimated(invalid).prototypes.raster[0].sha256 = '0'.repeat(64);
  assert.ok(validateAnimationPilotManifest(invalid, root).some((message) => message.includes('animation SHA mismatch')));
});

test('animation manifest schema rejects unsupported format, dimensions, cycle, type and payload', () => {
  const mutations = [
    (entry) => { entry.prototypes.raster[0].format = 'image/gif'; },
    (entry) => { entry.prototypes.raster[0].width = 360; },
    (entry) => { entry.prototypes.raster[0].durationMs = 6000; },
    (entry) => { entry.prototypes.composition.kind = 'untrusted-inline-svg'; },
    (entry) => { entry.prototypes.raster[0].bytes = 500001; },
  ];
  for (const mutate of mutations) {
    const invalid = copyManifest();
    mutate(firstAnimated(invalid));
    assert.ok(validateAnimationPilotManifest(invalid, root).length > 0);
  }
});

test('animation paths stay outside the production public asset tree', () => {
  const invalid = copyManifest();
  firstAnimated(invalid).prototypes.raster[0].path = 'app/public/assets/vocabulary/ew-0040.webp';
  assert.ok(validateAnimationPilotManifest(invalid, root).length > 0);
});
