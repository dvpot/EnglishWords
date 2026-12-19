import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const readJson = (path) => JSON.parse(readFileSync(resolve(rootDir, path), 'utf8'));
const bytes = (path) => readFileSync(resolve(rootDir, path));
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const ids = ['ew-0117', 'ew-0118', 'ew-0119', 'ew-0120'];
const provenance = readJson('assets/batches/B11/v1/provenance.json');
const manifest = readJson('assets/batches/B11/v1/manifest.json');
const preparation = readJson('assets/batches/B11/v1/qa/preparation-results.json');
const production = readJson('data/content/assets-v1.json');
const animationManifest = readJson('assets/batches/B11/v1/animation/manifest.json');

assert.deepEqual(manifest.candidates.map(({ id }) => id), ids, 'B11 static candidates must match the planned roster');
assert.deepEqual(preparation.candidates.map(({ id }) => id), ids, 'static preparation must match the planned roster');
assert.deepEqual(provenance.entries.map(({ id }) => id), ids, 'provenance must match the planned roster');
assert.equal(manifest.candidates.length, 4);
assert.equal(manifest.independentReview.status, 'accepted', 'static independent Review is recorded separately');
assert.equal(manifest.staticOwnerDecision.status, 'approved', 'static SHA-bound owner approval is recorded');
assert.equal(manifest.motionReview.status, 'separate-candidate-gate', 'motion has its own gate');
assert.equal(production.assets.filter((asset) => asset.status === 'approved').length, 123);
assert.equal(production.assets.filter((asset) => asset.status === 'planned').length, 27);
assert.deepEqual(production.assets.filter((asset) => ids.includes(asset.id)).map(({ status }) => status), ['approved', 'approved', 'approved', 'approved']);
for (const candidate of manifest.candidates) {
  const asset = production.assets.find(({ id }) => id === candidate.id);
  const productionBytes = bytes(`app/public/${asset.path}`);
  const candidateBytes = bytes(candidate.webp.output);
  assert.equal(candidate.status, 'approved-by-owner');
  assert.equal(candidate.ownerReview.status, 'approved');
  assert.equal(sha256(productionBytes), candidate.webp.sha256, `${candidate.id}: imported production SHA`);
  assert.deepEqual(productionBytes, candidateBytes, `${candidate.id}: imported production bytes`);
  assert.equal(asset.sha256, candidate.webp.sha256, `${candidate.id}: production manifest SHA`);
}

const promptHashes = new Map(provenance.entries.map((entry) => [entry.id, sha256(entry.finalPrompt)]));
for (const reference of provenance.styleReferences) {
  assert.equal(sha256(bytes(reference.path)), reference.sha256, `${reference.id}: approved style-reference SHA`);
}

for (const candidate of manifest.candidates) {
  const prepared = preparation.candidates.find((item) => item.id === candidate.id);
  const sourceInfo = provenance.entries.find((item) => item.id === candidate.id);
  assert.ok(prepared && sourceInfo, `${candidate.id}: preparation and provenance exist`);
  assert.equal(candidate.status, 'approved-by-owner');
  assert.equal(candidate.ownerReview.status, 'approved');
  assert.equal(candidate.ownerReview.reviewedFilePath, candidate.webp.output);
  assert.equal(candidate.ownerReview.reviewedFileSha256, candidate.webp.sha256);
  assert.equal(candidate.promptSha256, promptHashes.get(candidate.id), `${candidate.id}: exact final prompt hash`);
  assert.equal(candidate.outputId, sourceInfo.outputId, `${candidate.id}: ImageGen output ID`);
  for (const item of ['source', 'master']) {
    const path = candidate[item].path;
    const actual = bytes(path);
    assert.equal(sha256(actual), candidate[item].sha256, `${candidate.id}: ${item} SHA`);
    assert.equal(actual.length, candidate[item].bytes, `${candidate.id}: ${item} byte count`);
  }
  const webp = bytes(candidate.webp.output);
  assert.equal(sha256(webp), candidate.webp.sha256, `${candidate.id}: static review WebP SHA`);
  assert.equal(webp.length, candidate.webp.bytes, `${candidate.id}: static review WebP byte count`);
  assert.equal(candidate.webp.width, 512);
  assert.equal(candidate.webp.height, 512);
  assert.ok(webp.length <= 100 * 1024, `${candidate.id}: static WebP under hard limit`);
  assert.ok(candidate.background.withinTargetTolerance && candidate.background.uniformWithinTolerance, `${candidate.id}: master background within tolerance`);
  assert.ok(candidate.webpBackground.withinTargetTolerance && candidate.webpBackground.uniformWithinTolerance, `${candidate.id}: WebP background within tolerance`);
  assert.equal(candidate.master.width, 1024);
  assert.equal(candidate.master.height, 1024);
  const decision = manifest.independentReview.candidates.find((item) => item.id === candidate.id);
  assert.deepEqual(decision, { id: candidate.id, webpSha256: candidate.webp.sha256, decision: 'ACCEPT' }, `${candidate.id}: independent Review is bound to exact WebP SHA`);
}

for (const id of ['ew-0117', 'ew-0118']) {
  const item = provenance.entries.find((entry) => entry.id === id);
  const archived = bytes(item.inputImage.path);
  assert.equal(sha256(archived), item.inputImage.sha256, `${id}: archived revision input SHA`);
  assert.equal(item.supersededOutputSha256.length, 64, `${id}: superseded source SHA recorded`);
  assert.equal(item.supersededIntermediateOutputSha256, item.inputImage.sha256, `${id}: intermediate source SHA binding`);
}
const empty = provenance.entries.find((entry) => entry.id === 'ew-0120');
assert.equal(sha256(bytes(empty.inputImage.sourcePath)), empty.inputImage.sha256, 'empty edit input is the matching full-glass source');
assert.equal(animationManifest.entries.length, 2, 'only fast and slow have animation candidates');
assert.ok(!animationManifest.entries.some((entry) => ['ew-0119', 'ew-0120'].includes(entry.id)), 'full/empty remain static-only');
assert.equal(animationManifest.staticGate.imported, true, 'approved static posters are imported');
assert.equal(animationManifest.motionGate.imported, false, 'Animated WebP stays outside production');

const browserResults = readJson('assets/batches/B11/v1/qa/browser-results.json');
assert.equal(browserResults.candidateCount, 4);
assert.deepEqual(browserResults.viewportResults.map(({ cssSize }) => cssSize), [160, 200, 240, 512]);
assert.deepEqual(browserResults.dprResults.map(({ dpr }) => dpr), [2, 3, 4]);
assert.equal(browserResults.pairComparisons.length, 2);
console.log(JSON.stringify({
  batchId: 'B11',
  staticCandidates: 4,
  ownerReview: manifest.staticOwnerDecision.status,
  production: { approved: 123, planned: 27 },
  staticGate: 'imported; production bytes match all four approved candidates',
  pairComparisons: browserResults.pairComparisons.map(({ ids: pair, cssSize }) => ({ pair, cssSize })),
}, null, 2));
