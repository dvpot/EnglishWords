import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { inspectWebp } from '../../../../scripts/content-validation.mjs';
import {
  B14_CANDIDATE_SHA256,
  B14_IDS,
  validateB14Lifecycle,
} from './b14-lifecycle.mjs';

const root = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const batch = resolve(root, 'assets/batches/B14/v1');
const expectedIds = B14_IDS;
const manifestPath = 'assets/batches/B14/v1/manifest.json';
const checksumPath = 'assets/batches/B14/v1/SHA256SUMS';
const baselinePath = 'assets/batches/B14/v1/qa/pre-b14-production-manifest.json';
const historicalManifestPath = 'assets/batches/B14/v1/qa/pre-import-manifest.json';
const historicalChecksumsPath = 'assets/batches/B14/v1/qa/pre-import-SHA256SUMS';
const historicalAnimationsPath = 'assets/batches/B14/v1/qa/pre-b14-animations-v1.json';
const lifecycleAuditPath = 'assets/batches/B14/v1/qa/lifecycle-post-import.json';
const historicalManifestSha256 = '17cfdc3ba53a5d84085fe567945d76d165b83088aeae83b3ccc0991708809426';
const historicalChecksumsSha256 = '8451a1e83e9767f05d106f3279b05b8ee24013a38025fa5ae3cec282d18ba633';
const historicalAnimationsSha256 = '43d986f0d6942a6fbee58c599fe583b7792a83a1e19c5dd97c235b9521963764';

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function readJson(path) {
  return JSON.parse(readFileSync(resolve(root, path), 'utf8'));
}

function readRegularFile(path) {
  const absolute = resolve(root, path);
  const stat = lstatSync(absolute);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`${path} must be a regular file`);
  const bytes = readFileSync(absolute);
  return { bytes, sha256: sha256(bytes), size: bytes.length };
}

function pngDimensions(bytes, label) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error(`${label} is not a PNG with an IHDR chunk`);
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function parseChecksums(text, label) {
  const entries = new Map();
  for (const line of text.trim().split('\n')) {
    const match = /^([a-f0-9]{64})  (.+)$/u.exec(line);
    if (!match || entries.has(match[2])) throw new Error(`${label} contains an invalid or duplicate entry`);
    entries.set(match[2], match[1]);
  }
  return entries;
}

function assertDecisionRows(documentText, expected, label) {
  for (const [id, hash] of Object.entries(expected)) {
    const row = documentText.split(/\r?\n/u).find((line) => line.includes(`| ${id} |`) && line.includes(`\`${hash}\``));
    if (!row) throw new Error(`${label} does not record the exact SHA-256 for ${id}`);
  }
}

function validateHistoricalAudit(historicalManifest, historicalChecksums, historicalAnimationManifest, baselineProduction) {
  if (sha256(readFileSync(resolve(root, historicalManifestPath))) !== historicalManifestSha256) {
    throw new Error('Исторический B14 candidate manifest изменён');
  }
  if (sha256(readFileSync(resolve(root, historicalChecksumsPath))) !== historicalChecksumsSha256) {
    throw new Error('Исторический B14 SHA256SUMS изменён');
  }
  if (sha256(readFileSync(resolve(root, historicalAnimationsPath))) !== historicalAnimationsSha256) {
    throw new Error('Исторический production animation manifest изменён');
  }
  if (historicalManifest.status !== 'candidate-review-pending'
    || historicalManifest.productionState?.approved !== 141 || historicalManifest.productionState?.planned !== 9
    || historicalManifest.independentReview?.status !== 'pending') {
    throw new Error('Исторический B14 manifest не соответствует pre-review состоянию');
  }
  if (baselineProduction.assets.filter((entry) => entry.status === 'approved').length !== 141
    || baselineProduction.assets.filter((entry) => entry.status === 'planned').length !== 9) {
    throw new Error('Неизменяемая production manifest копия не равна состоянию 141/9');
  }
  const historicalMap = parseChecksums(historicalChecksums, historicalChecksumsPath);
  if (historicalMap.get(manifestPath) !== historicalManifestSha256) {
    throw new Error('Исторический checksum inventory не содержит исходный B14 manifest SHA');
  }
  for (const [id, expectedSha256] of Object.entries(B14_CANDIDATE_SHA256)) {
    if (historicalMap.get(`assets/batches/B14/v1/review-webp/${id}.webp`) !== expectedSha256) {
      throw new Error(`Исторический checksum inventory не сохраняет approved candidate SHA для ${id}`);
    }
  }
  const historicalById = new Map(historicalManifest.candidates.map((candidate) => [candidate.id, candidate]));
  if (historicalManifest.candidates.length !== expectedIds.length
    || expectedIds.some((id) => historicalById.get(id)?.reviewWebpSha256 !== B14_CANDIDATE_SHA256[id])) {
    throw new Error('Исторический B14 manifest не сохраняет все девять reviewed WebP SHA');
  }
  return historicalMap;
}

function auditMatches(audit, lifecycle, productionSha256, animationCount) {
  return audit?.schemaVersion === 1 && audit.result === 'PASS'
    && audit.lifecycle?.importStatus === 'imported'
    && audit.productionManifest?.sha256 === productionSha256
    && audit.productionManifest?.approved === 150 && audit.productionManifest?.planned === 0
    && audit.importedCandidateCount === expectedIds.length
    && audit.preservedPreviousApprovedCount === 141
    && audit.preservedAnimationCount === animationCount
    && lifecycle.importStatus === 'imported';
}

async function main() {
  const mode = process.argv[2] ?? '--check';
  if (!['--check', '--write'].includes(mode) || process.argv.length > 3) {
    throw new Error('Использование: node assets/batches/B14/v1/verify-candidates.mjs [--check|--write]');
  }

  const manifest = readJson(manifestPath);
  const provenance = readJson('assets/batches/B14/v1/provenance.json');
  const productionPath = 'data/content/assets-v1.json';
  const productionFile = readRegularFile(productionPath);
  const production = JSON.parse(productionFile.bytes.toString('utf8'));
  const baselineBytes = readFileSync(resolve(root, baselinePath));
  const baseline = JSON.parse(baselineBytes.toString('utf8'));
  const historicalManifest = readJson(historicalManifestPath);
  const historicalChecksums = readFileSync(resolve(root, historicalChecksumsPath), 'utf8');
  const historicalAnimations = readJson(historicalAnimationsPath);
  const animationManifest = readJson('data/content/animations-v1.json');
  const prep = readJson('assets/batches/B14/v1/qa/preparation-results.json');
  const browser = readJson('assets/batches/B14/v1/qa/browser-results.json');
  const starter = readJson('data/content/starter-v1.json');
  const decisionDocument = readFileSync(resolve(root, 'docs/content/B14_OWNER_DECISION.md'), 'utf8');
  const reviewDocument = readFileSync(resolve(root, 'codex/reviews/002b-b14-static-review.md'), 'utf8');
  const promptDocument = readFileSync(resolve(root, provenance.promptFile.path), 'utf8');

  if (manifest.batchId !== 'B14' || manifest.batchName !== 'position' || manifest.summary?.candidateCount !== 9) {
    throw new Error('B14 manifest identity or candidate count is invalid');
  }
  if (!isDeepStrictEqual(manifest.candidates.map((entry) => entry.id), expectedIds)) {
    throw new Error('B14 candidate IDs or order changed');
  }
  if (sha256(baselineBytes) !== manifest.productionManifestBaselineSha256) {
    throw new Error('B14 pre-import production manifest baseline changed');
  }
  const historicalMap = validateHistoricalAudit(historicalManifest, historicalChecksums, historicalAnimations, baseline);
  const currentChecksumsText = readFileSync(resolve(root, checksumPath), 'utf8');
  const checksumEntries = parseChecksums(currentChecksumsText, checksumPath);
  const importStatus = manifest.summary.importStatus;
  const requiredChecksumPaths = new Set([
    ...manifest.candidates.flatMap(({ sourcePath, masterPath, reviewWebpPath }) => [sourcePath, masterPath, reviewWebpPath]),
    'assets/batches/B14/v1/prompts.md',
    'assets/batches/B14/v1/prepare-candidates.mjs',
    'assets/batches/B14/v1/record-candidates.mjs',
    'assets/batches/B14/v1/write-checksums.mjs',
    'assets/batches/B14/v1/verify-candidates.mjs',
    'assets/batches/B14/v1/b14-lifecycle.mjs',
    'assets/batches/B14/v1/record-import-state.mjs',
    'assets/batches/B14/v1/qa/browser-qa.mjs',
    'assets/batches/B14/v1/qa/preparation-results.json',
    'assets/batches/B14/v1/qa/browser-results.json',
    baselinePath,
    historicalManifestPath,
    historicalChecksumsPath,
    historicalAnimationsPath,
    manifestPath,
    'assets/batches/B14/v1/provenance.json',
    'assets/pilot/v1/master/ew-0143.png',
    'assets/pilot/v1/master/ew-0121.png',
    'app/public/assets/vocabulary/ew-0143.webp',
    'scripts/prepare-batch-image.mjs',
    'scripts/content-validation.mjs',
    'tests/b14-lifecycle.test.mjs',
    'docs/content/B14_POSITION.md',
    'docs/content/B14_ANIMATION_ASSESSMENT.md',
    'docs/content/B14_REVIEW.md',
    'docs/content/B14_OWNER_DECISION.md',
    'codex/reviews/002b-b14-static-review.md',
  ]);
  if (existsSync(resolve(root, lifecycleAuditPath))) requiredChecksumPaths.add(lifecycleAuditPath);
  if (checksumEntries.size !== requiredChecksumPaths.size
    || [...requiredChecksumPaths].some((path) => !checksumEntries.has(path))) {
    throw new Error('B14 SHA256SUMS inventory does not match the required artifact set');
  }

  for (const [path, expectedSha256] of checksumEntries) {
    if (readRegularFile(path).sha256 !== expectedSha256) throw new Error(`SHA256SUMS mismatch: ${path}`);
  }
  if (checksumEntries.get(historicalManifestPath) !== historicalManifestSha256
    || checksumEntries.get(historicalChecksumsPath) !== historicalChecksumsSha256
    || checksumEntries.get(historicalAnimationsPath) !== historicalAnimationsSha256) {
    throw new Error('Current SHA256SUMS does not protect the immutable B14 historical audit copies');
  }

  const publicAssetSha256 = {};
  for (const candidate of manifest.candidates) {
    if (candidate.status !== 'approved-by-owner' || candidate.ownerReview?.status !== 'approved') {
      throw new Error(`${candidate.id} is not registered as approved by the owner`);
    }
    if (candidate.assets?.reviewWebp?.sha256 !== B14_CANDIDATE_SHA256[candidate.id]) {
      throw new Error(`${candidate.id} reviewed WebP SHA differs from the exact approved SHA`);
    }
    const source = readRegularFile(candidate.sourcePath);
    const master = readRegularFile(candidate.masterPath);
    const webp = readRegularFile(candidate.reviewWebpPath);
    if (source.sha256 !== candidate.sourceSha256 || master.sha256 !== candidate.masterSha256
      || webp.sha256 !== candidate.reviewWebpSha256 || webp.sha256 !== B14_CANDIDATE_SHA256[candidate.id]) {
      throw new Error(`${candidate.id} candidate file SHA differs from manifest or owner approval`);
    }
    if (!isDeepStrictEqual(pngDimensions(source.bytes, candidate.sourcePath), { width: 1254, height: 1254 })
      || !isDeepStrictEqual(pngDimensions(master.bytes, candidate.masterPath), { width: 1024, height: 1024 })
      || !isDeepStrictEqual(inspectWebp(webp.bytes), { width: 512, height: 512 })) {
      throw new Error(`${candidate.id} image dimensions or format are invalid`);
    }
    if (webp.size > 100 * 1024) throw new Error(`${candidate.id} WebP exceeds 100 KiB`);

    const productionEntry = production.assets.find((entry) => entry.id === candidate.id);
    if (!productionEntry) throw new Error(`${candidate.id} is missing from the production manifest`);
    const publicPath = `app/public/${productionEntry.path}`;
    if (importStatus === 'imported') {
      const publicFile = readRegularFile(publicPath);
      if (publicFile.sha256 !== B14_CANDIDATE_SHA256[candidate.id] || !publicFile.bytes.equals(webp.bytes)) {
        throw new Error(`${candidate.id} production bytes differ from the owner-approved WebP`);
      }
      publicAssetSha256[candidate.id] = publicFile.sha256;
    } else {
      if (existsSync(resolve(root, publicPath))) throw new Error(`${candidate.id} public asset exists before import`);
      publicAssetSha256[candidate.id] = null;
    }
  }

  const lifecycle = validateB14Lifecycle({ manifest, productionManifest: production, baselineManifest: baseline, publicAssetSha256 });
  assertDecisionRows(decisionDocument, B14_CANDIDATE_SHA256, 'Решение владельца');
  assertDecisionRows(reviewDocument, B14_CANDIDATE_SHA256, 'Независимый Review');

  for (const reference of manifest.styleReferences) {
    if (readRegularFile(reference.path).sha256 !== reference.sha256) throw new Error(`Style reference SHA mismatch: ${reference.id}`);
  }

  const preservedApproved = [];
  for (const entry of baseline.assets.filter((asset) => asset.status === 'approved')) {
    const file = readRegularFile(`app/public/${entry.path}`);
    if (file.sha256 !== entry.sha256) throw new Error(`Previously approved illustration changed: ${entry.id}`);
    preservedApproved.push({ id: entry.id, sha256: file.sha256 });
  }
  if (preservedApproved.length !== 141) throw new Error('Expected to preserve 141 previously approved illustrations');

  if (!isDeepStrictEqual(animationManifest.entries, historicalAnimations.entries)) {
    throw new Error('Previously approved animation entries changed during B14 import');
  }
  if (animationManifest.staticManifestSha256 !== productionFile.sha256) {
    throw new Error('Animation manifest is not bound to the current static production manifest');
  }
  const preservedAnimations = [];
  for (const entry of historicalAnimations.entries) {
    if (entry.status !== 'approved') throw new Error(`Unexpected non-approved animation in B14 baseline: ${entry.candidateId}`);
    const animation = readRegularFile(`app/public/${entry.animation.path}`);
    const poster = readRegularFile(`app/public/${entry.poster.path}`);
    if (animation.sha256 !== entry.animation.sha256 || animation.size !== entry.animation.bytes
      || poster.sha256 !== entry.poster.sha256) {
      throw new Error(`Previously approved animation or poster changed: ${entry.candidateId}`);
    }
    preservedAnimations.push({ id: entry.candidateId, sha256: animation.sha256, posterSha256: poster.sha256 });
  }

  for (const candidate of manifest.candidates) {
    const promptSection = promptDocument.split(/\r?\n/u);
    const headingIndex = promptSection.findIndex((line) => line.startsWith(`## ${candidate.id} —`));
    const endIndex = promptSection.findIndex((line, index) => index > headingIndex && line.startsWith('## '));
    if (headingIndex < 0) throw new Error(`Missing prompt section for ${candidate.id}`);
    const prompt = promptSection.slice(headingIndex + 1, endIndex < 0 ? undefined : endIndex).join('\n').trim();
    if (candidate.prompt !== prompt || candidate.generation.promptPath !== provenance.promptFile.path
      || candidate.generation.promptSha256 !== provenance.promptFile.sha256
      || candidate.provenance.promptSource !== 'docs/content/B14_POSITION.md') {
      throw new Error(`Prompt provenance is invalid for ${candidate.id}`);
    }
    const word = starter.entries.find((entry) => entry.id === candidate.id);
    if (!word || candidate.lemma !== word.lemma || candidate.meaningRu !== word.meaning.ru || candidate.example !== word.example.en) {
      throw new Error(`Candidate metadata does not match starter content for ${candidate.id}`);
    }
  }
  if (prep.results.length !== expectedIds.length || !prep.results.every((item) => item.background.withinTargetTolerance
    && item.background.uniformWithinTolerance && item.webpBackground.withinTargetTolerance
    && item.webpBackground.uniformWithinTolerance)) {
    throw new Error('B14 image preparation QA is incomplete or failed');
  }
  if (browser.status !== 'passed' || browser.candidateCount !== expectedIds.length || browser.viewportSamples.length !== 9
    || !browser.viewportSamples.every((sample) => sample.allImagesDecoded && sample.noHorizontalOverflow)
    || browser.screenshots.length < 5 || !isDeepStrictEqual(browser.screenshots, manifest.qa.screenshotPaths)) {
    throw new Error('B14 browser QA results are incomplete or failed');
  }
  for (const path of browser.screenshots) {
    const screenshot = readRegularFile(path);
    if (screenshot.size === 0) throw new Error(`Browser QA screenshot is empty: ${path}`);
  }
  if (browser.pairComparison.near.horizontalGapPx < 32
    || browser.pairComparison.near.horizontalGapPx - browser.pairComparison.nextTo.horizontalGapPx < 32) {
    throw new Error('B14 near/next to comparison no longer demonstrates a clear spacing difference');
  }

  if (mode === '--write') {
    if (lifecycle.importStatus !== 'imported') throw new Error('Post-import lifecycle audit requires the complete B14 import');
    if (existsSync(resolve(root, lifecycleAuditPath))) throw new Error('Post-import lifecycle audit already exists; refusing to overwrite history');
    const audit = {
      schemaVersion: 1,
      result: 'PASS',
      lifecycle: { importStatus: lifecycle.importStatus },
      productionManifest: { path: productionPath, sha256: productionFile.sha256,
        approved: lifecycle.productionManifest.approved, planned: lifecycle.productionManifest.planned },
      importedCandidateCount: lifecycle.productionCandidates.length,
      preservedPreviousApprovedCount: preservedApproved.length,
      preservedAnimationCount: preservedAnimations.length,
      historicalAudit: {
        manifestPath: historicalManifestPath,
        manifestSha256: historicalManifestSha256,
        checksumInventoryPath: historicalChecksumsPath,
        checksumInventorySha256: historicalChecksumsSha256,
        animationManifestPath: historicalAnimationsPath,
        animationManifestSha256: historicalAnimationsSha256,
      },
      candidateSha256: B14_CANDIDATE_SHA256,
      preservedApproved,
      preservedAnimations,
    };
    writeFileSync(resolve(root, lifecycleAuditPath), `${JSON.stringify(audit, null, 2)}\n`, { flag: 'wx' });
  } else if (lifecycle.importStatus === 'imported') {
    const audit = readJson(lifecycleAuditPath);
    if (!auditMatches(audit, lifecycle, productionFile.sha256, preservedAnimations.length)) {
      throw new Error('Recorded post-import lifecycle audit does not match the current production state');
    }
  }

  console.log(JSON.stringify({
    status: 'passed',
    lifecycle: lifecycle.importStatus,
    candidateCount: manifest.candidates.length,
    verifiedChecksumEntries: checksumEntries.size,
    historicalChecksumEntries: historicalMap.size,
    productionManifest: lifecycle.productionManifest,
    preservedPreviousApprovedIllustrations: preservedApproved.length,
    preservedAnimations: preservedAnimations.length,
    mobileViewportSamples: browser.viewportSamples.length,
    screenshotCount: browser.screenshots.length,
    importedB14Files: lifecycle.importStatus === 'imported',
    lifecycleAudit: existsSync(resolve(root, lifecycleAuditPath)) ? lifecycleAuditPath : null,
  }, null, 2));
}

main().catch((error) => {
  console.error(`B14 lifecycle verification: FAIL: ${error.message}`);
  process.exitCode = 1;
});
