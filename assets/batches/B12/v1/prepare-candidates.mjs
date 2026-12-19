import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareBatchImage } from '../../../../scripts/prepare-batch-image.mjs';

const batchDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(batchDir, '../../../..');
const provenancePath = resolve(batchDir, 'provenance-prompts.json');
const provenance = JSON.parse(readFileSync(provenancePath, 'utf8'));
const catalog = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries;
const assetManifest = JSON.parse(readFileSync(resolve(rootDir, 'data/content/assets-v1.json'), 'utf8'));
const productionPlan = JSON.parse(readFileSync(resolve(rootDir, 'data/content/production-batches-v1.json'), 'utf8'));
const expectedIds = ['ew-0122', 'ew-0123', 'ew-0124', 'ew-0125', 'ew-0126', 'ew-0127', 'ew-0128', 'ew-0129', 'ew-0130'];
const expected = new Map([
  ['ew-0122', ['blue', 'синий', 'The ball is blue.', 'Plain blue sphere, neutral background']],
  ['ew-0123', ['green', 'зелёный', 'The ball is green.', 'Plain green sphere, neutral background']],
  ['ew-0124', ['yellow', 'жёлтый', 'The ball is yellow.', 'Plain yellow sphere, neutral background']],
  ['ew-0125', ['black', 'чёрный', 'The ball is black.', 'Plain black sphere, neutral background']],
  ['ew-0126', ['white', 'белый', 'The ball is white.', 'Plain white sphere with clearly visible outline, neutral background']],
  ['ew-0127', ['brown', 'коричневый', 'The ball is brown.', 'Plain brown sphere, neutral background']],
  ['ew-0128', ['pink', 'розовый', 'The ball is pink.', 'Plain pink sphere, neutral background']],
  ['ew-0129', ['orange', 'оранжевый', 'The ball is orange.', 'Plain orange sphere, neutral background']],
  ['ew-0130', ['purple', 'фиолетовый', 'The ball is purple.', 'Plain purple sphere, neutral background']],
]);
const plannedBatch = productionPlan.batches.find(({ batchId }) => batchId === 'B12');
if (!plannedBatch || JSON.stringify(plannedBatch.ids) !== JSON.stringify(expectedIds)) throw new Error('B12 production plan must contain exactly the nine expected IDs in order');
if (JSON.stringify(provenance.candidates.map(({ id }) => id)) !== JSON.stringify(expectedIds)) throw new Error('B12 provenance roster does not match the expected IDs');
const refPath = 'app/public/assets/vocabulary/ew-0121.webp';
const refHash = createHash('sha256').update(readFileSync(resolve(rootDir, refPath))).digest('hex');
if (refHash !== '4fa1fde9b887bad2073ca198055ea9f8996539de7f814c518da0f4ab08695d38') throw new Error('Approved ew-0121 reference SHA changed');

const results = [];
for (const item of provenance.candidates) {
  const [lemma, meaning, example, visualBrief] = expected.get(item.id) ?? [];
  const entry = catalog.find(({ id }) => id === item.id);
  const productionAsset = assetManifest.assets.find(({ id }) => id === item.id);
  if (!entry || !productionAsset || entry.lemma !== lemma || entry.meaning.ru !== meaning
    || entry.example.en !== example || entry.visual.brief !== visualBrief
    || entry.visual.assetId !== item.id || productionAsset.status !== 'planned'
    || productionAsset.sha256 !== null || productionAsset.provenance !== null) {
    throw new Error(`${item.id}: catalog/brief/planned production row mismatch; stop before image processing`);
  }
  if (item.expected.meaningRu !== meaning || item.expected.exampleEn !== example || item.expected.visualBrief !== visualBrief) {
    throw new Error(`${item.id}: stored provenance expectation does not match the machine catalog`);
  }
  if (item.inputImage.id !== 'ew-0121' || item.inputImage.sha256 !== refHash) throw new Error(`${item.id}: reference binding mismatch`);
  const result = await prepareBatchImage({
    id: item.id,
    inputPath: resolve(rootDir, item.sourcePath),
    masterPath: resolve(batchDir, `master/${item.id}.png`),
    webpPath: resolve(batchDir, `review-webp/${item.id}.webp`),
    rootDir,
    quality: 0.82,
  });
  result.webp.source = `assets/batches/B12/v1/master/${item.id}.png`;
  result.webp.output = `assets/batches/B12/v1/review-webp/${item.id}.webp`;
  if (!result.background.withinTargetTolerance || !result.background.uniformWithinTolerance
    || !result.webpBackground.withinTargetTolerance || !result.webpBackground.uniformWithinTolerance) {
    throw new Error(`${item.id}: background normalization/encoding exceeded #F7F8FA tolerance`);
  }
  results.push({ ...result, provenance: item });
}

const allHashes = results.flatMap(({ source, master, webp }) => [source.sha256, master.sha256, webp.sha256]);
if (new Set(allHashes).size !== allHashes.length) throw new Error('B12 source/master/WebP SHA-256 values must all be unique');
mkdirSync(resolve(batchDir, 'qa'), { recursive: true });
const browser = {
  playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version,
  chromium: results[0].master.encoder.split('; ')[1],
};
const preparation = {
  schemaVersion: 1,
  batchId: 'B12',
  revision: '1',
  generatedAt: new Date().toISOString(),
  generator: provenance.generator,
  reference: provenance.styleReferences[0],
  processing: 'scripts/prepare-batch-image.mjs; Playwright Chromium sRGB canvas; flood-fill normalization to #F7F8FA; 1024×1024 RGB PNG master; 512×512 static opaque WebP q0.82',
  candidateCount: results.length,
  candidates: results,
};
writeFileSync(resolve(batchDir, 'qa/preparation-results.json'), `${JSON.stringify(preparation, null, 2)}\n`);

const candidates = results.map((result) => {
  const item = result.provenance;
  const entry = catalog.find(({ id }) => id === result.id);
  const webp = result.webp;
  const assets = {
    source: result.source,
    master: result.master,
    reviewWebp: {
      path: webp.output,
      width: webp.width,
      height: webp.height,
      bytes: webp.bytes,
      sha256: webp.sha256,
    },
  };
  return {
    id: result.id,
    lemma: entry.lemma,
    meaningRu: entry.meaning.ru,
    translation: entry.meaning.ru,
    exampleEn: entry.example.en,
    visualBrief: entry.visual.brief,
    targetHue: item.targetHue,
    status: 'candidate-static',
    prompt: item.finalPrompt,
    promptSha256: item.promptSha256,
    provenance: {
      outputId: item.generationOutputId,
      authoringMethod: 'Built-in image_gen.imagegen, edit from approved ew-0121 red reference',
      modelVersion: 'Version is not exposed by the tool response',
      promptSource: 'docs/content/B12_COLORS.md',
      promptArchive: 'assets/batches/B12/v1/provenance-prompts.json',
      referenceId: 'ew-0121',
      referencePath: item.inputImage.path,
      referenceSha256: item.inputImage.sha256,
    },
    assets,
    source: result.source,
    master: result.master,
    webp: { ...webp, source: `assets/batches/B12/v1/master/${result.id}.png` },
    background: result.background,
    webpBackground: result.webpBackground,
    ownerReview: {
      status: 'pending',
      reviewedFilePath: webp.output,
      reviewedFileSha256: webp.sha256,
      reviewer: null,
      reviewedAt: null,
      decisionDocument: null,
    },
  };
});

const manifest = {
  schemaVersion: 1,
  batchId: 'B12',
  batchName: 'colors',
  revision: '1',
  status: 'candidate-review-pending-owner-approval',
  generatedOn: '2026-12-19',
  styleVersion: 'Visual Style v1',
  generator: { ...provenance.generator, mode: 'generate' },
  styleReferences: provenance.styleReferences,
  processing: {
    source: 'Nine separate built-in image_gen.imagegen edit outputs; each source PNG is preserved before processing.',
    master: 'scripts/prepare-batch-image.mjs; Chromium sRGB canvas; flood-fill normalized and scaled to 1024×1024 RGB PNG.',
    webp: '512×512 static opaque WebP, quality 0.82; metadata stripped; decoded and pixel-checked in Chromium.',
    outputDirectory: 'All B12 source, master, review WebP, prompts, provenance, and QA are under assets/batches/B12/v1, outside app/public. No production manifest or catalog row was changed.',
  },
  independentReview: {
    status: 'pending',
    reviewer: 'Независимый ChatGPT Review',
    reviewedHead: null,
    reviewPackage: 'docs/content/B12_REVIEW.md',
    candidates: [],
  },
  staticOwnerDecision: { status: 'pending-sha-bound-decision', decisionDocument: 'docs/content/B12_OWNER_DECISION.md' },
  summary: { candidateCount: candidates.length, productionApproved: 123, productionPlanned: 27, importStatus: 'not-imported', animationCandidates: 0 },
  qa: {
    preparationResults: 'assets/batches/B12/v1/qa/preparation-results.json',
    staticBrowserResults: 'assets/batches/B12/v1/qa/browser-results.json',
    playwright: browser.playwright,
    browser: browser.chromium,
  },
  provenance: 'assets/batches/B12/v1/provenance-prompts.json',
  candidates,
};
writeFileSync(resolve(batchDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

const checksumFiles = [
  ...results.flatMap(({ id, source, master, webp }) => [
    [source.sha256, source.path],
    [master.sha256, master.path],
    [webp.sha256, webp.output],
  ]),
  [refHash, refPath],
].sort((a, b) => a[1].localeCompare(b[1]));
writeFileSync(resolve(batchDir, 'qa/SHA256SUMS'), `${checksumFiles.map(([hash, path]) => `${hash}  ${path}`).join('\n')}\n`);
console.log(JSON.stringify({ candidateCount: candidates.length, sourceCount: candidates.length, masterCount: candidates.length, webpCount: candidates.length, browser, hashes: candidates.map(({ id, assets }) => ({ id, sha256: assets.reviewWebp.sha256, bytes: assets.reviewWebp.bytes })) }, null, 2));
