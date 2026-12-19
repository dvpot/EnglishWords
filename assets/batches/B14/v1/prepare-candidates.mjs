import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareBatchImage } from '../../../../scripts/prepare-batch-image.mjs';

const root = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const batch = resolve(root, 'assets/batches/B14/v1');
const ids = ['ew-0141', 'ew-0142', 'ew-0144', 'ew-0145', 'ew-0146', 'ew-0147', 'ew-0148', 'ew-0149', 'ew-0150'];
const results = [];

for (const id of ids) {
  results.push(await prepareBatchImage({
    id,
    inputPath: resolve(batch, 'source', `${id}.png`),
    masterPath: resolve(batch, 'master', `${id}.png`),
    webpPath: resolve(batch, 'review-webp', `${id}.webp`),
    rootDir: root,
  }));
}

const outputPath = resolve(batch, 'qa/preparation-results.json');
writeFileSync(outputPath, `${JSON.stringify({
  batch: 'B14',
  revision: 1,
  preparedAt: new Date().toISOString(),
  tool: 'scripts/prepare-batch-image.mjs',
  results,
}, null, 2)}\n`, { flag: 'wx' });
console.log(JSON.stringify({ outputPath, candidateCount: results.length, results }, null, 2));
