import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const batch = resolve(root, 'assets/batches/B14/v1');
const manifest = JSON.parse(readFileSync(resolve(batch, 'manifest.json'), 'utf8'));
const browser = JSON.parse(readFileSync(resolve(batch, 'qa/browser-results.json'), 'utf8'));
const candidates = manifest.candidates;
const paths = new Set([
  ...candidates.flatMap(({ sourcePath, masterPath, reviewWebpPath }) => [sourcePath, masterPath, reviewWebpPath]),
  'assets/batches/B14/v1/prompts.md',
  'assets/batches/B14/v1/prepare-candidates.mjs',
  'assets/batches/B14/v1/record-candidates.mjs',
  'assets/batches/B14/v1/write-checksums.mjs',
  'assets/batches/B14/v1/qa/browser-qa.mjs',
  'assets/batches/B14/v1/verify-candidates.mjs',
  'assets/batches/B14/v1/b14-lifecycle.mjs',
  'assets/batches/B14/v1/record-import-state.mjs',
  'assets/batches/B14/v1/qa/preparation-results.json',
  'assets/batches/B14/v1/qa/browser-results.json',
  'assets/batches/B14/v1/qa/pre-b14-production-manifest.json',
  'assets/batches/B14/v1/qa/pre-import-manifest.json',
  'assets/batches/B14/v1/qa/pre-import-SHA256SUMS',
  'assets/batches/B14/v1/qa/pre-b14-animations-v1.json',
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
  'docs/content/B14_OWNER_DECISION.md',
  'codex/reviews/002b-b14-static-review.md',
  'tests/b14-lifecycle.test.mjs',
]);
const lifecycleAudit = 'assets/batches/B14/v1/qa/lifecycle-post-import.json';
if (existsSync(resolve(root, lifecycleAudit))) paths.add(lifecycleAudit);

const lines = [...paths]
  .map((path) => `${createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex')}  ${path}`)
  .sort((a, b) => a.localeCompare(b));
writeFileSync(resolve(batch, 'SHA256SUMS'), `${lines.join('\n')}\n`);
console.log(JSON.stringify({ checksumEntries: lines.length, inventory: 'assets/batches/B14/v1/SHA256SUMS' }, null, 2));
