import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { decodeWebpBuffers } from '../scripts/webp-decoder.mjs';
import { validatePilotAssetState } from '../scripts/pilot-assets.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const pilot = JSON.parse(readFileSync(resolve(root, 'data/content/pilot-assets-v1.json'), 'utf8'));
const production = JSON.parse(readFileSync(resolve(root, 'data/content/assets-v1.json'), 'utf8'));
const catalog = JSON.parse(readFileSync(resolve(root, 'data/content/starter-v1.json'), 'utf8'));
const expectedIds = ['ew-0025', 'ew-0033', 'ew-0067', 'ew-0087', 'ew-0101', 'ew-0121', 'ew-0133', 'ew-0143'];

test('live pilot state, file hashes, provenance, and production rows are consistent', async () => {
  assert.deepEqual(pilot.assets.map(({ id }) => id), expectedIds);
  assert.equal(pilot.styleVersion, '1.0');
  assert.equal(pilot.styleApproval.status, 'owner-approved');
  assert.equal(pilot.releaseEligible, false);

  const states = await validatePilotAssetState({ rootDir: root, pilotManifest: pilot, productionManifest: production, catalog });
  assert.equal(states.length, expectedIds.length);
  const decoded = await decodeWebpBuffers(states.map(({ asset, candidateBytes }) => ({ id: asset.id, bytes: candidateBytes })));
  for (const { asset, ownerReview, productionAsset, alreadyImported } of states) {
    assert.ok(['pending', 'approved', 'rejected'].includes(ownerReview.status));
    const decodeResult = decoded.get(asset.id);
    assert.equal(decodeResult?.width, 512, `${asset.id} WebP must decode at 512px`);
    assert.equal(decodeResult?.height, 512, `${asset.id} WebP must decode at 512px`);

    if (ownerReview.status === 'pending' || ownerReview.status === 'rejected') {
      assert.equal(productionAsset.status, 'planned', `${asset.id} without approval must remain planned`);
      assert.equal(productionAsset.sha256, null);
      assert.equal(productionAsset.provenance, null);
      assert.equal(alreadyImported, false);
    } else if (alreadyImported) {
      assert.equal(productionAsset.status, 'approved');
      assert.equal(productionAsset.sha256, asset.productionCandidate.sha256);
    } else {
      assert.equal(productionAsset.status, 'planned');
      assert.equal(productionAsset.sha256, null);
      assert.equal(productionAsset.provenance, null);
    }
  }
});
