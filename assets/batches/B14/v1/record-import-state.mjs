import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { B14_IDS, validateB14Lifecycle } from './b14-lifecycle.mjs';

const root = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const manifestPath = 'assets/batches/B14/v1/manifest.json';
const productionPath = 'data/content/assets-v1.json';
const baselinePath = 'assets/batches/B14/v1/qa/pre-b14-production-manifest.json';
const readJson = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const manifest = readJson(manifestPath);
const productionManifest = readJson(productionPath);
const baselineManifest = readJson(baselinePath);
const importedSha256 = Object.fromEntries(B14_IDS.map((id) => {
  const row = productionManifest.assets.find((asset) => asset.id === id);
  if (!row || row.status !== 'approved') throw new Error(`${id} is not approved in the production manifest`);
  const bytes = readFileSync(resolve(root, 'app/public', row.path));
  return [id, sha256(bytes)];
}));

if (manifest.summary?.importStatus === 'imported') {
  const lifecycle = validateB14Lifecycle({ manifest, productionManifest, baselineManifest, publicAssetSha256: importedSha256 });
  console.log(JSON.stringify({ status: 'already-recorded', lifecycle }, null, 2));
} else {
  const updated = structuredClone(manifest);
  updated.status = 'imported';
  updated.summary = {
    ...updated.summary,
    productionApproved: 150,
    productionPlanned: 0,
    newlyApproved: B14_IDS.length,
    previousApprovedUnchanged: 141,
    importStatus: 'imported',
  };
  updated.productionState = { approved: 150, planned: 0, b14Imported: true };
  const lifecycle = validateB14Lifecycle({ manifest: updated, productionManifest, baselineManifest, publicAssetSha256: importedSha256 });
  writeFileSync(resolve(root, manifestPath), `${JSON.stringify(updated, null, 2)}\n`);
  console.log(JSON.stringify({ status: 'imported', lifecycle }, null, 2));
}
