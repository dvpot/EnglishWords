import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareBatchImage } from '../../../../scripts/prepare-batch-image.mjs';

const batchDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(batchDir, '../../../..');
const ids = ['ew-0117', 'ew-0118', 'ew-0119', 'ew-0120'];
const provenancePath = resolve(batchDir, 'provenance.json');
const provenance = JSON.parse(readFileSync(provenancePath, 'utf8'));
const results = [];

for (const id of ids) {
  const result = await prepareBatchImage({
    id,
    inputPath: resolve(rootDir, `assets/batches/B11/v1/source/${id}.png`),
    masterPath: resolve(rootDir, `assets/batches/B11/v1/master/${id}.png`),
    webpPath: resolve(rootDir, `assets/batches/B11/v1/review-webp/${id}.webp`),
    rootDir,
    quality: 0.82,
  });
  result.webp.source = result.master.path;
  result.webp.output = `assets/batches/B11/v1/review-webp/${id}.webp`;
  if (!result.background.withinTargetTolerance || !result.background.uniformWithinTolerance
      || !result.webpBackground.withinTargetTolerance || !result.webpBackground.uniformWithinTolerance) {
    throw new Error(`${id}: background normalization/encoding exceeded #F7F8FA tolerance`);
  }
  results.push(result);
  console.log(JSON.stringify({
    id,
    sourceBytes: result.source.bytes,
    masterBytes: result.master.bytes,
    webpBytes: result.webp.bytes,
    webpSha256: result.webp.sha256,
    backgroundWithinTolerance: true,
  }));
}

const allHashes = results.flatMap(({ source, master, webp }) => [source.sha256, master.sha256, webp.sha256]);
if (new Set(allHashes).size !== allHashes.length) throw new Error('source/master/WebP SHA-256 values must be unique');

mkdirSync(resolve(batchDir, 'qa'), { recursive: true });
writeFileSync(resolve(batchDir, 'qa/preparation-results.json'), `${JSON.stringify({
  schemaVersion: 1,
  batchId: 'B11',
  revision: '1',
  generatedAt: new Date().toISOString(),
  generator: provenance.generator,
  processing: 'scripts/prepare-batch-image.mjs; Playwright Chromium sRGB canvas; normalized master 1024×1024 RGB; static WebP 512×512 q0.82',
  candidateCount: results.length,
  candidates: results,
}, null, 2)}\n`);

const catalog = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries;
const candidates = results.map((result) => {
  const word = catalog.find((entry) => entry.id === result.id);
  if (!word) throw new Error(`${result.id}: catalog entry missing`);
  const sourceProvenance = provenance.entries.find((entry) => entry.id === result.id);
  return {
    id: result.id,
    lemma: word.lemma,
    meaningRu: word.meaning.ru,
    translation: word.meaning.ru,
    visualBrief: word.visual.brief,
    status: 'candidate-static',
    provenance: {
      outputId: sourceProvenance.outputId,
      referenceIds: provenance.styleReferences.map(({ id }) => id),
      promptSource: 'docs/content/B11_QUALITIES.md',
      modelVersion: 'Built-in image_gen.imagegen; version is not exposed by the tool response',
      authoringMethod: 'Built-in image_gen.imagegen',
    },
    prompt: sourceProvenance.finalPrompt,
    assets: {
      source: result.source,
      master: result.master,
      reviewWebp: {
        path: result.webp.output,
        width: result.webp.width,
        height: result.webp.height,
        bytes: result.webp.bytes,
        sha256: result.webp.sha256,
      },
    },
    source: result.source,
    master: result.master,
    webp: result.webp,
    background: result.background,
    webpBackground: result.webpBackground,
    promptSha256: createHash('sha256').update(sourceProvenance.finalPrompt).digest('hex'),
    outputId: sourceProvenance.outputId,
    ownerReview: {
      status: 'pending',
      reviewedFilePath: null,
      reviewedFileSha256: null,
      reviewer: null,
      decisionDocument: null,
    },
  };
});

writeFileSync(resolve(batchDir, 'manifest.json'), `${JSON.stringify({
  schemaVersion: 1,
  batchId: 'B11',
  batchName: 'qualities',
  revision: '1',
  status: 'candidate-review-pending',
  generatedOn: new Date().toISOString().slice(0, 10),
  styleVersion: 'Visual Style v1',
  generator: provenance.generator,
  styleReferences: provenance.styleReferences,
  processing: {
    source: 'Four distinct built-in image_gen.imagegen outputs; source PNG preserved before project processing.',
    master: 'scripts/prepare-batch-image.mjs; Chromium sRGB canvas; flood-fill normalization to #F7F8FA; 1024×1024 RGB PNG.',
    webp: '512×512 static opaque WebP, quality 0.82; Chromium decode; metadata stripped; SHA-256 recorded.',
    outputDirectory: 'All candidate files and QA remain under assets/batches/B11/v1, outside app/public.',
  },
  independentReview: {
    status: 'pending',
    reviewer: 'ChatGPT',
    reviewedHead: null,
    reviewPackage: 'docs/content/B11_REVIEW.md',
    candidates: [],
  },
  staticOwnerDecision: { status: 'pending', decisionDocument: null },
  motionReview: { status: 'separate-candidate-gate', candidatesPath: 'assets/batches/B11/v1/animation/manifest.json', statusDetail: 'pending independent ChatGPT Review' },
  candidates,
}, null, 2)}\n`);
