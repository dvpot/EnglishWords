import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectWebp } from '../../../../scripts/content-validation.mjs';

const root = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const batch = resolve(root, 'assets/batches/B14/v1');
const ids = ['ew-0141', 'ew-0142', 'ew-0144', 'ew-0145', 'ew-0146', 'ew-0147', 'ew-0148', 'ew-0149', 'ew-0150'];
const generatedOutputIds = {
  'ew-0141': 'exec-c260fa9e-7852-4e77-8795-1be36da251fd.png',
  'ew-0142': 'exec-42e5dd60-b7ba-4144-b146-8e9e80e61402.png',
  'ew-0144': 'exec-dfafe0b8-f1ec-48d7-9989-c12d30351c5e.png',
  'ew-0145': 'exec-3516d4b6-c837-4526-b146-6556a7957f59.png',
  'ew-0146': 'exec-1fb19ade-6a61-4e67-a5fd-530c2b7df65f.png',
  'ew-0147': 'exec-185185b3-1920-46e7-b87c-5968bd47783b.png',
  'ew-0148': 'exec-43f7606b-402a-411a-8c3f-221192eb2d35.png',
  'ew-0149': 'exec-f9ac94a5-6b04-41a0-9060-332e7515adb8.png',
  'ew-0150': 'exec-3078b657-5e39-4919-8fad-42d634b79c90.png',
};

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function shaOf(path) {
  return sha256(readFileSync(resolve(root, path)));
}

function pngDimensions(bytes) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('candidate source/master is not a valid PNG');
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const productionPath = resolve(root, 'data/content/assets-v1.json');
const baselinePath = resolve(batch, 'qa/pre-b14-production-manifest.json');
const productionBytes = readFileSync(productionPath);
const baselineBytes = readFileSync(baselinePath);
if (!productionBytes.equals(baselineBytes)) throw new Error('production asset manifest differs from immutable pre-B14 baseline');

const production = JSON.parse(productionBytes.toString('utf8'));
const catalog = readJson(resolve(root, 'data/content/starter-v1.json'));
const preparation = readJson(resolve(batch, 'qa/preparation-results.json'));
const browserQa = readJson(resolve(batch, 'qa/browser-results.json'));
const expected = new Set(ids);
if (preparation.results.length !== ids.length || browserQa.status !== 'passed' || browserQa.viewportSamples.length !== 9) {
  throw new Error('preparation or browser QA is incomplete');
}
if (production.assets.filter((entry) => entry.status === 'approved').length !== 141
  || production.assets.filter((entry) => entry.status === 'planned').length !== 9) {
  throw new Error('production status must remain 141 approved / 9 planned');
}
for (const id of ids) {
  const entry = production.assets.find((asset) => asset.id === id);
  if (!entry || entry.status !== 'planned' || entry.sha256 !== null || entry.provenance !== null) {
    throw new Error(`${id} must remain planned in production`);
  }
}
if (new Set(preparation.results.map((result) => result.id)).size !== ids.length
  || ids.some((id) => !expected.has(id))) {
  throw new Error('candidate ID coverage is invalid');
}

const promptPath = 'assets/batches/B14/v1/prompts.md';
const promptSha256 = shaOf(promptPath);
const promptDocument = readFileSync(resolve(root, promptPath), 'utf8');
function promptFor(id) {
  const lines = promptDocument.split(/\r?\n/u);
  const headingIndex = lines.findIndex((line) => line.startsWith(`## ${id} —`));
  if (headingIndex < 0) throw new Error(`missing prompt section for ${id}`);
  const endIndex = lines.findIndex((line, index) => index > headingIndex && line.startsWith('## '));
  return lines.slice(headingIndex + 1, endIndex < 0 ? undefined : endIndex).join('\n').trim();
}
const candidates = ids.map((id) => {
  const prepared = preparation.results.find((result) => result.id === id);
  const word = catalog.entries.find((entry) => entry.id === id);
  if (!prepared || !word || !generatedOutputIds[id]) throw new Error(`missing provenance inputs for ${id}`);
  const sourcePath = prepared.source.path;
  const masterPath = prepared.master.path;
  const webpPath = `assets/batches/B14/v1/review-webp/${id}.webp`;
  for (const path of [sourcePath, masterPath, webpPath]) {
    if (path.startsWith('app/public/')) throw new Error(`${id} candidate path must stay outside app/public`);
  }
  const sourceBytes = readFileSync(resolve(root, sourcePath));
  const masterBytes = readFileSync(resolve(root, masterPath));
  const webpBytes = readFileSync(resolve(root, webpPath));
  const sourceDimensions = pngDimensions(sourceBytes);
  const masterDimensions = pngDimensions(masterBytes);
  const webpDimensions = inspectWebp(webpBytes);
  const prompt = promptFor(id);
  if (sourceDimensions.width !== 1254 || sourceDimensions.height !== 1254
    || masterDimensions.width !== 1024 || masterDimensions.height !== 1024
    || webpDimensions.width !== 512 || webpDimensions.height !== 512) {
    throw new Error(`${id} image dimensions are invalid`);
  }
  return {
    id,
    lemma: word.lemma,
    meaningRu: word.meaning.ru,
    visualBrief: word.visual.brief,
    example: word.example.en,
    status: 'candidate-review-pending',
    ownerReview: {
      status: 'pending',
      reviewedFilePath: null,
      reviewedFileSha256: null,
      reviewer: null,
      reviewedAt: null,
      decisionDocument: null,
      notes: null,
    },
    creationMethod: 'model',
    provenance: {
      outputId: generatedOutputIds[id],
      referenceIds: ['ew-0143', 'ew-0121'],
      promptSource: 'docs/content/B14_POSITION.md',
      modelVersion: 'Версия модели не предоставляется инструментом',
    },
    prompt,
    generation: {
      tool: 'OpenAI ImageGen, встроенный инструмент ChatGPT',
      serviceVersion: 'Версия сервиса не предоставляется инструментом',
      model: null,
      mode: 'built-in image_gen.imagegen',
      generatedOutputId: generatedOutputIds[id],
      promptPath,
      promptSha256,
      styleReferenceIds: ['ew-0143', 'ew-0121'],
    },
    sourcePath,
    sourceSha256: prepared.source.sha256,
    sourceWidth: prepared.source.width,
    sourceHeight: prepared.source.height,
    masterPath,
    masterSha256: prepared.master.sha256,
    masterWidth: prepared.master.width,
    masterHeight: prepared.master.height,
    reviewWebpPath: webpPath,
    reviewWebpSha256: prepared.webp.sha256,
    reviewWebpBytes: prepared.webp.bytes,
    reviewWebpKiB: prepared.webp.kib,
    reviewWebpWidth: webpDimensions.width,
    reviewWebpHeight: webpDimensions.height,
    assets: {
      source: { path: sourcePath, width: sourceDimensions.width, height: sourceDimensions.height, bytes: sourceBytes.length, sha256: prepared.source.sha256 },
      master: { path: masterPath, width: masterDimensions.width, height: masterDimensions.height, bytes: masterBytes.length, sha256: prepared.master.sha256 },
      reviewWebp: {
        path: webpPath,
        width: webpDimensions.width,
        height: webpDimensions.height,
        format: 'webp',
        colorSpace: 'sRGB',
        bytes: webpBytes.length,
        sha256: prepared.webp.sha256,
        quality: 0.82,
        inPublic: false,
        budget: 'below-target; within 100 KiB hard limit',
      },
    },
    background: prepared.background,
    webpBackground: prepared.webpBackground,
  };
});

const referenceSha = {
  underMaster: shaOf('assets/pilot/v1/master/ew-0143.png'),
  redMaster: shaOf('assets/pilot/v1/master/ew-0121.png'),
  underProduction: shaOf('app/public/assets/vocabulary/ew-0143.webp'),
};
const qa = {
  preparationResults: 'assets/batches/B14/v1/qa/preparation-results.json',
  browserResults: 'assets/batches/B14/v1/qa/browser-results.json',
  screenshotPaths: browserQa.screenshots,
  cssSizes: browserQa.cssSizes,
  devicePixelRatios: browserQa.devicePixelRatios,
  viewportSamples: browserQa.viewportSamples.length,
  nearNextToGapComparison: browserQa.pairComparison,
  productionManifestBaseline: 'assets/batches/B14/v1/qa/pre-b14-production-manifest.json',
};

const manifest = {
  schemaVersion: 1,
  batchId: 'B14',
  batchName: 'position',
  revision: '1',
  status: 'candidate-review-pending',
  generatedOn: '2026-12-19',
  styleVersion: 'Visual Style v1',
  generator: {
    tool: 'OpenAI ImageGen, встроенный инструмент ChatGPT',
    version: 'Версия сервиса не предоставляется инструментом',
    model: null,
    mode: 'generate',
    generatedOn: '2026-12-19',
  },
  styleReferences: [
    { id: 'ew-0143', path: 'assets/pilot/v1/master/ew-0143.png', sha256: referenceSha.underMaster, role: 'утверждённый пилот under; стиль, красный шар и синий предмет' },
    { id: 'ew-0121', path: 'assets/pilot/v1/master/ew-0121.png', sha256: referenceSha.redMaster, role: 'утверждённая статическая сфера из серии цветов' },
  ],
  productionManifestBaselineSha256: sha256(baselineBytes),
  productionState: { approved: 141, planned: 9, b14Imported: false },
  staticOwnerDecision: { status: 'pending', approvedCandidateCount: 0, importAllowed: false },
  independentReview: {
    status: 'pending',
    reviewer: 'ChatGPT',
    reviewedHead: null,
    reviewPackage: 'docs/content/B14_REVIEW.md',
    candidates: [],
  },
  summary: { candidateCount: candidates.length, animationCandidates: 0, productionApproved: 141, productionPlanned: 9 },
  processing: {
    source: 'Отдельный PNG из встроенного ImageGen; оригинал 1254×1254 сохранён без правок.',
    master: 'scripts/prepare-batch-image.mjs; Chromium sRGB canvas; edge-connected flood fill до #F7F8FA; 1024×1024 RGB PNG.',
    webp: '512×512 static opaque WebP, q0.82, метаданные удалены, background и декодирование проверены Chromium.',
    outputDirectory: 'assets/batches/B14/v1; вне app/public.',
  },
  animation: { created: false, assessmentDocument: 'docs/content/B14_ANIMATION_ASSESSMENT.md' },
  qa,
  candidates,
};

const provenance = {
  schemaVersion: 1,
  batchId: 'B14',
  revision: '1',
  creationMethod: 'model',
  generator: {
    tool: 'OpenAI ImageGen, встроенный инструмент ChatGPT',
    version: 'Версия сервиса не предоставляется инструментом',
    model: null,
    mode: 'generate',
    generatedOn: '2026-12-19',
  },
  styleReferences: manifest.styleReferences,
  promptFile: { path: promptPath, sha256: promptSha256 },
  processing: manifest.processing,
  animation: manifest.animation,
  candidates: candidates.map(({ id, generation, sourcePath, sourceSha256, masterPath, masterSha256, reviewWebpPath, reviewWebpSha256 }) => ({
    id, generation, sourcePath, sourceSha256, masterPath, masterSha256, reviewWebpPath, reviewWebpSha256,
  })),
  qa,
};

const manifestPath = resolve(batch, 'manifest.json');
const provenancePath = resolve(batch, 'provenance.json');
if (existsSync(manifestPath) || existsSync(provenancePath)) throw new Error('refusing to overwrite B14 manifest/provenance');
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
writeFileSync(provenancePath, `${JSON.stringify(provenance, null, 2)}\n`, { flag: 'wx' });

const inventory = [
  ...candidates.flatMap(({ sourcePath, masterPath, reviewWebpPath }) => [sourcePath, masterPath, reviewWebpPath]),
  promptPath,
  'assets/batches/B14/v1/prepare-candidates.mjs',
  'assets/batches/B14/v1/record-candidates.mjs',
  'assets/batches/B14/v1/write-checksums.mjs',
  'assets/batches/B14/v1/qa/browser-qa.mjs',
  'assets/batches/B14/v1/verify-candidates.mjs',
  'assets/batches/B14/v1/qa/preparation-results.json',
  'assets/batches/B14/v1/qa/browser-results.json',
  'assets/batches/B14/v1/qa/pre-b14-production-manifest.json',
  'assets/pilot/v1/master/ew-0143.png',
  'assets/pilot/v1/master/ew-0121.png',
  'app/public/assets/vocabulary/ew-0143.webp',
  'scripts/prepare-batch-image.mjs',
  'scripts/content-validation.mjs',
  'docs/content/B14_POSITION.md',
  'docs/content/B14_ANIMATION_ASSESSMENT.md',
  'docs/content/B14_REVIEW.md',
  ...browserQa.screenshots,
  'assets/batches/B14/v1/manifest.json',
  'assets/batches/B14/v1/provenance.json',
];
const lines = inventory.map((path) => `${shaOf(path)}  ${path}`).sort((a, b) => a.localeCompare(b));
writeFileSync(resolve(batch, 'SHA256SUMS'), `${lines.join('\n')}\n`, { flag: 'wx' });
console.log(JSON.stringify({ candidateCount: candidates.length, productionApproved: 141, productionPlanned: 9, manifest: relative(root, manifestPath), checksumEntries: lines.length }, null, 2));
