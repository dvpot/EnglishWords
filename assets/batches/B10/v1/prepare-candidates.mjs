import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareBatchImage } from '../../../../scripts/prepare-batch-image.mjs';

const batchDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(batchDir, '../../../..');
const sourcePaths = new Map([
  ['ew-0102', 'assets/batches/B10/v1/source/ew-0102.png'],
  ['ew-0103', 'assets/batches/B10/v1/source/revisions/ew-0103-v2.png'],
  ['ew-0104', 'assets/batches/B10/v1/source/revisions/ew-0104-v2.png'],
  ['ew-0105', 'assets/batches/B10/v1/source/ew-0105.png'],
  ['ew-0106', 'assets/batches/B10/v1/source/ew-0106.png'],
  ['ew-0107', 'assets/batches/B10/v1/source/ew-0107.png'],
  ['ew-0108', 'assets/batches/B10/v1/source/ew-0108.png'],
  ['ew-0109', 'assets/batches/B10/v1/source/revisions/ew-0109-v2.png'],
  ['ew-0110', 'assets/batches/B10/v1/source/ew-0110.png'],
  ['ew-0111', 'assets/batches/B10/v1/source/revisions/ew-0111-v2.png'],
  ['ew-0112', 'assets/batches/B10/v1/source/revisions/ew-0112-v3.png'],
  ['ew-0113', 'assets/batches/B10/v1/source/revisions/ew-0113-v2.png'],
  ['ew-0114', 'assets/batches/B10/v1/source/revisions/ew-0114-v3.png'],
  ['ew-0115', 'assets/batches/B10/v1/source/revisions/ew-0115-v2.png'],
  ['ew-0116', 'assets/batches/B10/v1/source/revisions/ew-0116-v2.png'],
]);

const requestedId = process.argv[2];
if (requestedId && !sourcePaths.has(requestedId)) throw new Error(`Unknown candidate ID: ${requestedId}`);
const selectedSources = requestedId ? new Map([[requestedId, sourcePaths.get(requestedId)]]) : sourcePaths;
const results = [];
for (const [id, inputPath] of selectedSources) {
  const result = await prepareBatchImage({
    id,
    inputPath: resolve(rootDir, inputPath),
    masterPath: resolve(batchDir, 'master', `${id}.png`),
    webpPath: resolve(batchDir, 'review-webp', `${id}.webp`),
    rootDir,
    quality: 0.82,
  });
  result.webp.source = result.master.path;
  result.webp.output = `assets/batches/B10/v1/review-webp/${id}.webp`;
  results.push(result);
  console.log(JSON.stringify({
    id,
    sourceBytes: result.source.bytes,
    masterBytes: result.master.bytes,
    webpBytes: result.webp.bytes,
    webpSha256: result.webp.sha256,
    backgroundWithinTolerance: result.background.withinTargetTolerance
      && result.background.uniformWithinTolerance
      && result.webpBackground.withinTargetTolerance
      && result.webpBackground.uniformWithinTolerance,
  }));
}

mkdirSync(resolve(batchDir, 'qa'), { recursive: true });
const resultPath = resolve(batchDir, 'qa/preparation-results.json');
let existing = null;
try {
  existing = JSON.parse(readFileSync(resultPath, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const candidates = existing?.candidates ?? [];
for (const result of results) {
  const index = candidates.findIndex((candidate) => candidate.id === result.id);
  if (index === -1) candidates.push(result);
  else candidates[index] = result;
}
writeFileSync(
  resultPath,
  `${JSON.stringify({
    generatedAt: new Date().toISOString(),
    batchId: 'B10',
    revision: 'v1',
    generator: 'Built-in image_gen.imagegen',
    processing: 'scripts/prepare-batch-image.mjs; Playwright Chromium sRGB canvas; WebP quality 0.82',
    candidateCount: candidates.length,
    candidates,
  }, null, 2)}\n`,
);
