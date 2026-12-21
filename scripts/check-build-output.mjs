import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { validateStaticPayload } from './static-payload-validation.mjs';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const outputDir = resolve(rootDir, 'dist-draft');
const cliSchemaPath = resolve(rootDir, 'node_modules/@tgcloud/cli/schema/tgcloud.json');
const config = JSON.parse(readFileSync(resolve(rootDir, 'tgcloud.jsonc'), 'utf8'));
const cliSchema = JSON.parse(readFileSync(cliSchemaPath, 'utf8'));
const manifest = JSON.parse(readFileSync(resolve(rootDir, 'data/content/assets-v1.json'), 'utf8'));
const animationManifest = JSON.parse(readFileSync(resolve(rootDir, 'data/content/animations-v1.json'), 'utf8'));
const animatedWebpManifestPath = resolve(rootDir, 'data/content/animated-webp-v1.json');
const animatedWebpManifest = existsSync(animatedWebpManifestPath)
  ? JSON.parse(readFileSync(animatedWebpManifestPath, 'utf8'))
  : null;
const animatedWebpReviewPath = resolve(rootDir, 'codex/reviews/004c-b11-animated-webp-sha-review.json');
const animatedWebpReviewBytes = existsSync(animatedWebpReviewPath) ? readFileSync(animatedWebpReviewPath) : null;
const animatedWebpReview = animatedWebpReviewBytes ? JSON.parse(animatedWebpReviewBytes.toString('utf8')) : null;
const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
const validateConfig = ajv.compile(cliSchema);

assert.ok(validateConfig(config), `tgcloud.jsonc does not match the installed CLI schema: ${JSON.stringify(validateConfig.errors)}`);
assert.equal(config.static?.source, 'dist', 'Telegram static source must point to Vite dist output');
assert.notEqual(outputDir, resolve(rootDir, config.static.source), 'draft QA builds must be separate from Telegram deploy output');

function filesUnder(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((item) => {
    const path = join(directory, item.name);
    return item.isDirectory() ? filesUnder(path) : [path];
  }).sort();
}

const runtimeRoot = resolve(rootDir, 'tgcloud');
for (const path of filesUnder(runtimeRoot)) {
  const modulePath = relative(runtimeRoot, path).split(sep).join('/');
  assert.match(modulePath, /^(handlers|endpoints|tasks)\/[^/]+\.js$|^lib\/(?:[^/]+\/)*[^/]+\.js$|^schema\.js$/,
    `runtime file is outside a supported Telegram module location: ${modulePath}`);
  assert.doesNotMatch(modulePath, /(^|\/)(test|tests|node_modules)(\/|$)|\.test\./,
    `tests and dependencies must remain outside tgcloud: ${modulePath}`);
  const source = readFileSync(path, 'utf8');
  for (const [, specifier] of source.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)) {
    assert.ok(specifier === 'sdk' || specifier.startsWith('sdk/') || specifier.startsWith('.'),
      `Telegram runtime imports unsupported package ${specifier} in ${modulePath}`);
  }
}

function buildDraft() {
  rmSync(outputDir, { recursive: true, force: true });
  const vite = resolve(rootDir, 'node_modules/vite/bin/vite.js');
  const result = spawnSync(process.execPath, [vite, 'build', '--mode', 'draft'], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? '');
    process.stderr.write(result.stderr ?? '');
    throw new Error(`Vite draft build failed with exit code ${result.status}`);
  }
  process.stdout.write(result.stdout);
  return validateStaticPayload(outputDir, manifest, animationManifest,
    animatedWebpManifest, animatedWebpReview, animatedWebpReviewBytes);
}

const first = buildDraft();
const second = buildDraft();
assert.deepEqual(second.files, first.files, 'build output file list must be reproducible');
assert.equal(second.digest, first.digest, 'build output contents must be reproducible');
console.log(`Static payload validated and reproducible: ${first.files.join(', ')}; SHA-256 ${first.digest}.`);
