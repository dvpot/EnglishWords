import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectWebp } from '../../../../scripts/content-validation.mjs';

const root = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const batch = resolve(root, 'assets/batches/B14/v1');
const expectedIds = ['ew-0141', 'ew-0142', 'ew-0144', 'ew-0145', 'ew-0146', 'ew-0147', 'ew-0148', 'ew-0149', 'ew-0150'];
const expectedOrder = expectedIds.join(',');

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function pngDimensions(bytes, label) {
  assert.ok(bytes.length >= 24, `${label} is too short to be a PNG`);
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', `${label} must be PNG`);
  assert.equal(bytes.toString('ascii', 12, 16), 'IHDR', `${label} must have IHDR`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const manifestPath = resolve(batch, 'manifest.json');
const manifestBytes = readFileSync(manifestPath);
const manifest = JSON.parse(manifestBytes.toString('utf8'));
const provenance = readJson(resolve(batch, 'provenance.json'));
const productionPath = resolve(root, 'data/content/assets-v1.json');
const baselinePath = resolve(batch, 'qa/pre-b14-production-manifest.json');
const productionBytes = readFileSync(productionPath);
const baselineBytes = readFileSync(baselinePath);
const production = JSON.parse(productionBytes.toString('utf8'));
const prep = readJson(resolve(batch, 'qa/preparation-results.json'));
const browser = readJson(resolve(batch, 'qa/browser-results.json'));
const starter = readJson(resolve(root, 'data/content/starter-v1.json'));
const promptDocument = readFileSync(resolve(root, provenance.promptFile.path), 'utf8');

function promptFor(id) {
  const lines = promptDocument.split(/\r?\n/u);
  const headingIndex = lines.findIndex((line) => line.startsWith(`## ${id} —`));
  assert.notEqual(headingIndex, -1, `missing prompt section for ${id}`);
  const endIndex = lines.findIndex((line, index) => index > headingIndex && line.startsWith('## '));
  return lines.slice(headingIndex + 1, endIndex < 0 ? undefined : endIndex).join('\n').trim();
}

assert.equal(manifest.batchId, 'B14');
assert.equal(manifest.batchName, 'position');
assert.equal(manifest.status, 'candidate-review-pending');
assert.deepEqual(manifest.candidates.map((entry) => entry.id), expectedIds);
assert.equal(manifest.summary.candidateCount, 9);
assert.equal(manifest.summary.animationCandidates, 0);
assert.equal(manifest.productionState.approved, 141);
assert.equal(manifest.productionState.planned, 9);
assert.equal(manifest.productionState.b14Imported, false);
assert.equal(manifest.staticOwnerDecision.status, 'pending');
assert.equal(manifest.staticOwnerDecision.importAllowed, false);
assert.equal(manifest.independentReview.status, 'pending');
assert.equal(manifest.independentReview.reviewer, 'ChatGPT');
assert.equal(manifest.independentReview.reviewedHead, null);
assert.equal(manifest.independentReview.reviewPackage, 'docs/content/B14_REVIEW.md');
assert.deepEqual(manifest.independentReview.candidates, []);
assert.equal(provenance.candidates.length, 9);
assert.equal(provenance.generator.tool, 'OpenAI ImageGen, встроенный инструмент ChatGPT');
assert.ok(provenance.generator.version.includes('не предоставляется'));
assert.deepEqual(manifest.generator, provenance.generator);
assert.equal(provenance.promptFile.path, 'assets/batches/B14/v1/prompts.md');
assert.equal(manifest.qa.viewportSamples, 9);
assert.deepEqual(manifest.qa.cssSizes, [160, 200, 240]);
assert.deepEqual(manifest.qa.devicePixelRatios, [2, 3, 4]);
for (const reference of manifest.styleReferences) {
  assert.equal(sha256(readFileSync(resolve(root, reference.path))), reference.sha256, `style reference SHA mismatch: ${reference.id}`);
}

assert.ok(productionBytes.equals(baselineBytes), 'production static manifest must remain byte-identical to pre-B14 baseline');
assert.equal(sha256(productionBytes), manifest.productionManifestBaselineSha256);
assert.equal(production.assets.filter((entry) => entry.status === 'approved').length, 141);
assert.equal(production.assets.filter((entry) => entry.status === 'planned').length, 9);
assert.equal(sha256(readFileSync(resolve(root, 'app/public/assets/vocabulary/ew-0143.webp'))), '7b0a53069999929f5af9c59f5c4847fcf4d51e13d5d829ba0f3cacaf99361d50');

const checksumFile = readFileSync(resolve(batch, 'SHA256SUMS'), 'utf8');
const checksumEntries = new Map();
for (const line of checksumFile.trim().split('\n')) {
  const match = /^([a-f0-9]{64})  (.+)$/.exec(line);
  assert.ok(match, `invalid SHA256SUMS line: ${line}`);
  assert.ok(!checksumEntries.has(match[2]), `duplicate checksum path: ${match[2]}`);
  checksumEntries.set(match[2], match[1]);
}
const requiredChecksumPaths = new Set([
  ...manifest.candidates.flatMap(({ sourcePath, masterPath, reviewWebpPath }) => [sourcePath, masterPath, reviewWebpPath]),
  'assets/batches/B14/v1/prompts.md',
  'assets/batches/B14/v1/prepare-candidates.mjs',
  'assets/batches/B14/v1/record-candidates.mjs',
  'assets/batches/B14/v1/write-checksums.mjs',
  'assets/batches/B14/v1/qa/browser-qa.mjs',
  'assets/batches/B14/v1/verify-candidates.mjs',
  'assets/batches/B14/v1/qa/preparation-results.json',
  'assets/batches/B14/v1/qa/browser-results.json',
  'assets/batches/B14/v1/qa/pre-b14-production-manifest.json',
  'assets/batches/B14/v1/manifest.json',
  'assets/batches/B14/v1/provenance.json',
  'assets/pilot/v1/master/ew-0143.png',
  'assets/pilot/v1/master/ew-0121.png',
  'app/public/assets/vocabulary/ew-0143.webp',
  'scripts/prepare-batch-image.mjs',
  'scripts/content-validation.mjs',
  'docs/content/B14_POSITION.md',
  'docs/content/B14_ANIMATION_ASSESSMENT.md',
  'docs/content/B14_REVIEW.md',
]);
assert.deepEqual([...checksumEntries.keys()].sort(), [...requiredChecksumPaths].sort(), 'checksum inventory does not match the required candidate artifact set');
for (const [path, expectedSha] of checksumEntries) {
  const bytes = readFileSync(resolve(root, path));
  assert.equal(sha256(bytes), expectedSha, `SHA-256 mismatch: ${path}`);
}
assert.equal(sha256(readFileSync(resolve(root, 'assets/batches/B14/v1/prompts.md'))), provenance.promptFile.sha256);

const seenIds = new Set();
for (const candidate of manifest.candidates) {
  assert.ok(!seenIds.has(candidate.id), `duplicate candidate ${candidate.id}`);
  seenIds.add(candidate.id);
  assert.equal(candidate.status, 'candidate-review-pending');
  assert.equal(candidate.ownerReview.status, 'pending');
  assert.equal(candidate.ownerReview.reviewedFilePath, null);
  assert.equal(candidate.ownerReview.reviewedFileSha256, null);
  assert.equal(candidate.provenance.outputId, candidate.generation.generatedOutputId);
  assert.equal(candidate.provenance.promptSource, 'docs/content/B14_POSITION.md');
  assert.equal(candidate.prompt, promptFor(candidate.id));
  const word = starter.entries.find((entry) => entry.id === candidate.id);
  assert.ok(word, `unknown vocabulary ID ${candidate.id}`);
  assert.equal(candidate.lemma, word.lemma);
  assert.equal(candidate.meaningRu, word.meaning.ru);
  assert.equal(candidate.example, word.example.en);

  for (const key of ['sourcePath', 'masterPath', 'reviewWebpPath']) {
    const path = candidate[key];
    assert.ok(!path.startsWith('app/public/'), `${candidate.id} ${key} must stay outside app/public`);
    const file = resolve(root, path);
    const stat = lstatSync(file);
    assert.ok(stat.isFile() && !stat.isSymbolicLink(), `${path} must be a regular file`);
  }
  const source = readFileSync(resolve(root, candidate.sourcePath));
  const master = readFileSync(resolve(root, candidate.masterPath));
  const webp = readFileSync(resolve(root, candidate.reviewWebpPath));
  assert.deepEqual(pngDimensions(source, candidate.sourcePath), { width: 1254, height: 1254 });
  assert.deepEqual(pngDimensions(master, candidate.masterPath), { width: 1024, height: 1024 });
  assert.deepEqual(inspectWebp(webp), { width: 512, height: 512 });
  assert.equal(sha256(source), candidate.sourceSha256, `${candidate.id} source SHA mismatch`);
  assert.equal(sha256(master), candidate.masterSha256, `${candidate.id} master SHA mismatch`);
  assert.equal(sha256(webp), candidate.reviewWebpSha256, `${candidate.id} review WebP SHA mismatch`);
  assert.equal(webp.length, candidate.reviewWebpBytes, `${candidate.id} WebP byte size mismatch`);
  assert.deepEqual(candidate.assets.source, {
    path: candidate.sourcePath,
    width: candidate.sourceWidth,
    height: candidate.sourceHeight,
    bytes: source.length,
    sha256: candidate.sourceSha256,
  });
  assert.deepEqual(candidate.assets.master, {
    path: candidate.masterPath,
    width: candidate.masterWidth,
    height: candidate.masterHeight,
    bytes: master.length,
    sha256: candidate.masterSha256,
  });
  assert.deepEqual(candidate.assets.reviewWebp, {
    path: candidate.reviewWebpPath,
    width: candidate.reviewWebpWidth,
    height: candidate.reviewWebpHeight,
    format: 'webp',
    colorSpace: 'sRGB',
    bytes: webp.length,
    sha256: candidate.reviewWebpSha256,
    quality: 0.82,
    inPublic: false,
    budget: 'below-target; within 100 KiB hard limit',
  });
  assert.ok(webp.length <= 100 * 1024, `${candidate.id} review WebP exceeds 100 KiB`);
  assert.equal(candidate.generation.promptPath, provenance.promptFile.path);
  assert.equal(candidate.generation.promptSha256, provenance.promptFile.sha256);
  assert.equal(candidate.generation.generatedOutputId, provenance.candidates.find((item) => item.id === candidate.id).generation.generatedOutputId);

  const productionEntry = production.assets.find((entry) => entry.id === candidate.id);
  assert.ok(productionEntry, `${candidate.id} must retain its production manifest row`);
  assert.equal(productionEntry.status, 'planned');
  assert.equal(productionEntry.sha256, null);
  assert.equal(productionEntry.provenance, null);
  assert.ok(!existsSync(resolve(root, 'app/public', productionEntry.path)), `${candidate.id} must not be imported into app/public`);
}
assert.equal([...seenIds].join(','), expectedOrder);

assert.equal(prep.results.length, 9);
assert.ok(prep.results.every((item) => item.background.withinTargetTolerance && item.background.uniformWithinTolerance));
assert.ok(prep.results.every((item) => item.webpBackground.withinTargetTolerance && item.webpBackground.uniformWithinTolerance));
assert.equal(browser.status, 'passed');
assert.equal(browser.candidateCount, 9);
assert.equal(browser.viewportSamples.length, 9);
assert.ok(browser.viewportSamples.every((sample) => sample.allImagesDecoded && sample.noHorizontalOverflow));
assert.ok(browser.screenshots.length >= 5);
assert.deepEqual(browser.screenshots, manifest.qa.screenshotPaths);
for (const path of browser.screenshots) {
  const stat = lstatSync(resolve(root, path));
  assert.ok(stat.isFile() && stat.size > 0, `browser QA screenshot is missing or empty: ${path}`);
}
assert.ok(browser.pairComparison.near.horizontalGapPx >= 32);
assert.ok(browser.pairComparison.near.horizontalGapPx - browser.pairComparison.nextTo.horizontalGapPx >= 32);

console.log(JSON.stringify({
  status: 'passed',
  candidateCount: manifest.candidates.length,
  verifiedChecksumEntries: checksumEntries.size,
  productionManifest: { approved: 141, planned: 9, sha256: sha256(productionBytes) },
  mobileViewportSamples: browser.viewportSamples.length,
  screenshotCount: browser.screenshots.length,
  nearNextToGapPx: {
    near: browser.pairComparison.near.horizontalGapPx,
    nextTo: browser.pairComparison.nextTo.horizontalGapPx,
  },
  importedB14Files: false,
}, null, 2));
