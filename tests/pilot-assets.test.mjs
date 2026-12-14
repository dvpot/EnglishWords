import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { inspectWebp } from '../scripts/content-validation.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const pilot = JSON.parse(readFileSync(resolve(root, 'data/content/pilot-assets-v1.json'), 'utf8'));
const production = JSON.parse(readFileSync(resolve(root, 'data/content/assets-v1.json'), 'utf8'));
const expectedIds = ['ew-0025', 'ew-0033', 'ew-0067', 'ew-0087', 'ew-0101', 'ew-0121', 'ew-0133', 'ew-0143'];

function hash(path) {
  return createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex');
}

function pngDimensions(path) {
  const bytes = readFileSync(resolve(root, path));
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', `${path} must be PNG`);
  assert.equal(bytes.toString('ascii', 12, 16), 'IHDR', `${path} must have IHDR`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test('pilot manifest includes exactly the eight approved-style candidates', () => {
  assert.deepEqual(pilot.assets.map(({ id }) => id), expectedIds);
  assert.equal(pilot.styleVersion, '1.0');
  assert.equal(pilot.styleApproval.status, 'owner-approved');
  assert.equal(pilot.releaseEligible, false);
  assert.ok(pilot.assets.every(({ status, ownerReview }) => status === 'candidate-pending-owner-review' && ownerReview.status === 'pending'));
});

test('all pilot files have matching checksums, formats, and required dimensions outside app/public', () => {
  for (const asset of pilot.assets) {
    const { source, master, productionCandidate: webp } = asset;
    assert.deepEqual(pngDimensions(source.path), { width: 1254, height: 1254 });
    assert.deepEqual(pngDimensions(master.path), { width: 1024, height: 1024 });
    assert.equal(hash(source.path), source.sha256, `${asset.id} source SHA-256`);
    assert.equal(hash(master.path), master.sha256, `${asset.id} master SHA-256`);
    const webpBytes = readFileSync(resolve(root, webp.path));
    assert.deepEqual(inspectWebp(webpBytes), { width: 512, height: 512 });
    assert.equal(hash(webp.path), webp.sha256, `${asset.id} WebP SHA-256`);
    assert.equal(webp.inPublic, false);
    assert.equal(webp.path.startsWith('assets/pilot/v1/review-webp/'), true);
    assert.equal(existsSync(resolve(root, 'app/public/assets/vocabulary', `${asset.id}.webp`)), false);
    assert.equal(asset.checks.sourceAndMasterIntegrity.status, 'passed');
    assert.equal(asset.checks.productionFormatAndDimensions.status, 'passed');
    assert.equal(asset.checks.background.status, 'pending-owner-review');
    assert.equal(asset.checks.visualBrief.status, 'pending-owner-review');
  }
});

test('production catalog keeps all pilot rows planned so candidates cannot pass the release gate', () => {
  for (const id of expectedIds) {
    const row = production.assets.find((asset) => asset.id === id);
    assert.ok(row, `${id} must exist in the production manifest`);
    assert.equal(row.status, 'planned');
    assert.equal(row.sha256, null);
    assert.equal(row.provenance, null);
  }
});
