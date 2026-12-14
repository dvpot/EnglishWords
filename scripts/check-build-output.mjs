import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const outputDir = resolve(rootDir, 'dist-draft');
const cliSchemaPath = resolve(rootDir, 'node_modules/@tgcloud/cli/schema/tgcloud.json');
const config = JSON.parse(readFileSync(resolve(rootDir, 'tgcloud.jsonc'), 'utf8'));
const cliSchema = JSON.parse(readFileSync(cliSchemaPath, 'utf8'));
const manifest = JSON.parse(readFileSync(resolve(rootDir, 'data/content/assets-v1.json'), 'utf8'));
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

function digestTree() {
  const hash = createHash('sha256');
  const files = filesUnder(outputDir);
  const relativeFiles = files.map((path) => relative(outputDir, path).split(sep).join('/'));
  assert.ok(relativeFiles.includes('index.html'), 'static output must contain index.html');
  const scriptFile = relativeFiles.find((path) => /^assets\/index-[A-Za-z0-9_-]+\.js$/.test(path));
  const styleFile = relativeFiles.find((path) => /^assets\/index-[A-Za-z0-9_-]+\.css$/.test(path));
  assert.ok(scriptFile, 'static output must include one app bundle');
  assert.ok(styleFile, 'static output must include the app styles');
  const expectedFiles = ['index.html', scriptFile, styleFile,
    ...manifest.assets.filter((asset) => asset.status === 'approved').map((asset) => asset.path)];
  assert.deepEqual(relativeFiles, expectedFiles.sort(), 'static output must contain only the app and approved manifest assets');
  for (const path of relativeFiles) {
    assert.ok(path === 'index.html' || /^assets\/index-[A-Za-z0-9_-]+\.(js|css)$/.test(path)
      || /^assets\/vocabulary\/ew-[0-9]{4,}\.webp$/.test(path), `unexpected static payload file: ${path}`);
    assert.ok(!/\.(jpe?g|png|gif|svg|map)$/i.test(path), `unexpected legacy image or source map in static payload: ${path}`);
    hash.update(path);
    hash.update(readFileSync(join(outputDir, path)));
  }
  const html = readFileSync(resolve(outputDir, 'index.html'), 'utf8');
  assert.ok(html.includes('./assets/'), 'built HTML must use root-relative Telegram-hosted asset paths');
  assert.doesNotMatch(html, /(?:src|href)=["']\/assets\//, 'built HTML must not reference host-root assets');
  assert.ok(!relativeFiles.some((path) => path.includes('images/')), 'legacy image paths must not enter dist');
  const bundle = readFileSync(resolve(outputDir, scriptFile), 'utf8');
  assert.doesNotMatch(bundle, /https?:\/\/[^\s"'`]*github\.com/i, 'runtime bundle must not depend on GitHub');
  return { files: relativeFiles, digest: hash.digest('hex') };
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
  return digestTree();
}

const first = buildDraft();
const second = buildDraft();
assert.deepEqual(second.files, first.files, 'build output file list must be reproducible');
assert.equal(second.digest, first.digest, 'build output contents must be reproducible');
console.log(`Static payload validated and reproducible: ${first.files.join(', ')}; SHA-256 ${first.digest}.`);
