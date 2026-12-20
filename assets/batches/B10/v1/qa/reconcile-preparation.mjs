import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectWebpBackground } from '../../../../../scripts/prepare-batch-image.mjs';

const rootDir = resolve(fileURLToPath(new URL('../../../../../', import.meta.url)));
const batchDir = resolve(rootDir, 'assets/batches/B10/v1');
const resultsPath = resolve(batchDir, 'qa/preparation-results.json');
const resultText = readFileSync(resultsPath, 'utf8').replace(/\\n$/, '');
const results = JSON.parse(resultText);
const id = 'ew-0114';
const sourcePath = 'assets/batches/B10/v1/source/revisions/ew-0114-v3.png';
const masterPath = 'assets/batches/B10/v1/master/ew-0114.png';
const webpPath = 'assets/batches/B10/v1/review-webp/ew-0114.webp';
const read = (path) => readFileSync(resolve(rootDir, path));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const pngDimensions = (bytes) => ({
  width: bytes.readUInt32BE(16),
  height: bytes.readUInt32BE(20),
});
const source = read(sourcePath);
const master = read(masterPath);
const webp = read(webpPath);
const candidate = results.candidates.find((item) => item.id === id);
if (!candidate) throw new Error(`Missing preparation result for ${id}`);

const sourceSize = pngDimensions(source);
candidate.source = {
  path: sourcePath,
  ...sourceSize,
  bytes: source.length,
  sha256: sha256(source),
};
candidate.master = {
  ...candidate.master,
  path: masterPath,
  bytes: master.length,
  sha256: sha256(master),
};
candidate.webp = {
  ...candidate.webp,
  source: masterPath,
  output: webpPath,
  bytes: webp.length,
  kib: Number((webp.length / 1024).toFixed(2)),
  sha256: sha256(webp),
  budget: webp.length < 25 * 1024 ? 'below-target-no-padding' : webp.length <= 70 * 1024 ? 'target' : 'above-target',
};
candidate.webpBackground = await inspectWebpBackground({ inputPath: resolve(rootDir, webpPath) });
candidate.selectedRevision = 'source/revisions/ew-0114-v3.png';
candidate.revisionNote = 'The first candidate WebP/master were retained under revisions; v3 is the selected source for this SHA review.';
results.generatedAt = new Date().toISOString();
writeFileSync(resultsPath, `${JSON.stringify(results, null, 2)}\n`);
console.log(JSON.stringify({
  id,
  sourceSha256: candidate.source.sha256,
  masterSha256: candidate.master.sha256,
  webpSha256: candidate.webp.sha256,
  bytes: candidate.webp.bytes,
  backgroundWithinTolerance: candidate.webpBackground.withinTargetTolerance && candidate.webpBackground.uniformWithinTolerance,
}, null, 2));
