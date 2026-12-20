import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { approveFixtureEntries, decodedWebpFixtures, plannedContentFixture, writeFixtureAssets } from './helpers/content-fixtures.mjs';
import { prepareProjectSandbox, sourceRoot, writeSandboxContent } from './helpers/project-sandbox.mjs';
import { validateStaticPayload } from '../scripts/static-payload-validation.mjs';

function createSandbox(t, suffix) {
  const root = mkdtempSync(join(tmpdir(), `englishwords-release-${suffix}-`));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  prepareProjectSandbox(root);
  return root;
}

function runReleaseBuild(root) {
  const result = spawnSync('npm', ['run', 'build:release', '--', '--project-root', root], {
    cwd: sourceRoot,
    encoding: 'utf8',
    env: process.env,
    maxBuffer: 2 * 1024 * 1024,
  });
  return result;
}

function createSentinelDist(root) {
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist', 'stale-sentinel.txt'), 'must be removed before release validation');
}

async function installReviewedFixture(root) {
  const fixture = plannedContentFixture();
  const webps = await decodedWebpFixtures(fixture.catalog.entries.length);
  approveFixtureEntries(fixture, fixture.catalog.entries.length, webps);
  writeSandboxContent(root, fixture);
  writeFixtureAssets(root, fixture.assetBytes);
}

function assertNoReleaseOutputs(root) {
  assert.equal(existsSync(join(root, 'dist')), false, 'failed release must leave no deployable dist');
  assert.equal(existsSync(join(root, '.release-staging')), false, 'failed release must remove staging output');
}

test('release command removes stale dist before rejecting unreviewed content', (t) => {
  const root = createSandbox(t, 'rejected');
  writeSandboxContent(root, plannedContentFixture());
  createSentinelDist(root);

  const result = runReleaseBuild(root);
  assert.notEqual(result.status, 0, `release build should fail:\n${result.stdout}\n${result.stderr}`);
  assert.match(`${result.stdout}\n${result.stderr}`, /release requires reviewed editorial content/);
  assertNoReleaseOutputs(root);
});

test('release command removes stale dist after a Vite compilation failure', async (t) => {
  const root = createSandbox(t, 'compile-failure');
  await installReviewedFixture(root);
  rmSync(join(root, 'app/src/content.js'));
  createSentinelDist(root);

  const result = runReleaseBuild(root);
  assert.notEqual(result.status, 0, `compilation should fail:\n${result.stdout}\n${result.stderr}`);
  assert.match(`${result.stdout}\n${result.stderr}`, /Vite release staging build failed/);
  assertNoReleaseOutputs(root);
});

test('release command removes stale dist after exact-payload verification fails', async (t) => {
  const root = createSandbox(t, 'payload-failure');
  await installReviewedFixture(root);
  const configPath = join(root, 'vite.config.js');
  const config = readFileSync(configPath, 'utf8');
  assert.ok(config.includes('plugins: [contentReleaseGate(mode)],'));
  writeFileSync(configPath, config.replace(
    'plugins: [contentReleaseGate(mode)],',
    `plugins: [contentReleaseGate(mode), {
      name: 'test-unlisted-output',
      apply: 'build',
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'unexpected.txt', source: 'fixture' }); },
    }],`
  ));
  createSentinelDist(root);

  const result = runReleaseBuild(root);
  assert.notEqual(result.status, 0, `payload check should fail:\n${result.stdout}\n${result.stderr}`);
  assert.match(`${result.stdout}\n${result.stderr}`, /static output must contain only the app, CMUdict license notice, and approved manifest assets/);
  assertNoReleaseOutputs(root);
});

test('release command publishes only a fully reviewed synthetic payload after validation', async (t) => {
  const root = createSandbox(t, 'approved-fixture');
  const fixture = plannedContentFixture();
  const webps = await decodedWebpFixtures(fixture.catalog.entries.length);
  approveFixtureEntries(fixture, fixture.catalog.entries.length, webps);
  writeSandboxContent(root, fixture);
  writeFixtureAssets(root, fixture.assetBytes);
  createSentinelDist(root);

  const result = runReleaseBuild(root);
  assert.equal(result.status, 0, `synthetic release should pass:\n${result.stdout}\n${result.stderr}`);
  assert.equal(existsSync(join(root, 'dist', 'stale-sentinel.txt')), false, 'stale files must not survive a successful build');
  assert.equal(existsSync(join(root, '.release-staging')), false, 'verified staging directory should be atomically renamed');
  const manifest = JSON.parse(readFileSync(join(root, 'data/content/assets-v1.json'), 'utf8'));
  const payload = validateStaticPayload(join(root, 'dist'), manifest);
  assert.equal(payload.files.filter((path) => path.endsWith('.webp')).length, 3);
  assert.equal(existsSync(join(root, 'dist', 'index.html')), true);
});

test('draft Vite build writes only to dist-draft', (t) => {
  const root = createSandbox(t, 'draft');
  const fixture = plannedContentFixture();
  writeSandboxContent(root, fixture);
  const vite = join(root, 'node_modules/vite/bin/vite.js');
  const result = spawnSync(process.execPath, [vite, 'build', '--mode', 'draft', '--config', join(root, 'vite.config.js')], {
    cwd: root,
    encoding: 'utf8',
    env: process.env,
    maxBuffer: 2 * 1024 * 1024,
  });
  assert.equal(result.status, 0, `draft build should pass:\n${result.stdout}\n${result.stderr}`);
  assert.equal(existsSync(join(root, 'dist')), false);
  assert.equal(existsSync(join(root, 'dist-draft', 'index.html')), true);
});
