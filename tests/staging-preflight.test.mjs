import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { runStagingPreflight } from '../scripts/staging-preflight.mjs';

const SYNTHETIC_PAYLOAD_SHA256 = '41b3c0801ab3d1eaf9d87604cdef1b2a04304673baf3ecf68f98713fe57529c8';
const SYNTHETIC_APP_ID = '12345';
const SYNTHETIC_TOKEN = 'app12345:synthetic_secret_value';

function runGit(root, args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout.trim();
}

function writeSyntheticPayload(root) {
  mkdirSync(join(root, 'dist/assets'), { recursive: true });
  mkdirSync(join(root, 'dist/licenses'), { recursive: true });
  writeFileSync(join(root, 'dist/assets/index-fixture.css'), 'body{margin:0}\n');
  writeFileSync(join(root, 'dist/assets/index-fixture.js'), 'export const fixture = true;\n');
  writeFileSync(join(root, 'dist/index.html'), [
    '<!doctype html>',
    '<html><head><link href="./assets/index-fixture.css"></head><body>',
    '<main id="pronunciationAttribution">ARPAbet maps to IPA.',
    '<a href="https://github.com/cmusphinx/cmudict/tree/74790861f652b15e4ac49015a90074ad62a27690">source</a>',
    '<a href="./licenses/CMUDICT-LICENSE.txt">license</a></main>',
    '<script src="./assets/index-fixture.js"></script></body></html>',
    '',
  ].join('\n'));
  writeFileSync(join(root, 'dist/licenses/CMUDICT-LICENSE.txt'),
    'Copyright (C) 1993-2015 Carnegie Mellon University\n');
}

function createSyntheticWorkspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-staging-preflight-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'data/content'), { recursive: true });
  writeFileSync(join(root, 'package.json'), JSON.stringify({
    name: 'englishwords',
    packageManager: 'npm@11.21.3',
    engines: { node: '>=26.15.1 <27' },
  }, null, 2));
  writeFileSync(join(root, '.nvmrc'), '26.15.1\n');
  writeFileSync(join(root, '.gitignore'), '.tgcloud/\ndist/\n');
  writeFileSync(join(root, 'data/content/assets-v1.json'), '{"assets":[]}\n');
  runGit(root, ['init', '--quiet', '--initial-branch=task/005b-staging-identity']);
  runGit(root, ['config', 'user.name', 'Synthetic Test']);
  runGit(root, ['config', 'user.email', 'synthetic@example.invalid']);
  runGit(root, ['add', 'package.json', '.nvmrc', '.gitignore', 'data/content/assets-v1.json']);
  runGit(root, ['commit', '--quiet', '-m', 'fixture']);

  writeSyntheticPayload(root);
  mkdirSync(join(root, '.tgcloud'), { recursive: true, mode: 0o700 });
  writeFileSync(join(root, '.tgcloud/credentials'), `${JSON.stringify({ token: SYNTHETIC_TOKEN })}\n`, { mode: 0o600 });
  chmodSync(join(root, '.tgcloud/credentials'), 0o600);

  return {
    root,
    expectedHead: runGit(root, ['rev-parse', 'HEAD']),
    expectedAppId: SYNTHETIC_APP_ID,
    expectedPayloadSha256: SYNTHETIC_PAYLOAD_SHA256,
  };
}

function runWithDefaults(fixture, overrides = {}) {
  return runStagingPreflight({
    ...fixture,
    rootDir: fixture.root,
    cwd: fixture.root,
    env: {},
    nodeVersion: 'v26.15.1',
    npmVersion: '11.21.3',
    ...overrides,
  });
}

test('staging preflight accepts an isolated synthetic CLI state and exact release payload', (t) => {
  const fixture = createSyntheticWorkspace(t);
  const result = runWithDefaults(fixture);

  assert.equal(result.ok, true, result.failures.join('\n'));
  assert.equal(result.payloadDigest, SYNTHETIC_PAYLOAD_SHA256);
  assert.deepEqual(result.failures, []);
  assert.doesNotMatch(JSON.stringify(result), /synthetic_secret_value/u);
});

test('staging preflight blocks any TGCLOUD_TOKEN without echoing its value', (t) => {
  const fixture = createSyntheticWorkspace(t);
  const result = runWithDefaults(fixture, { env: { TGCLOUD_TOKEN: 'app12345:private_env_secret' } });

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /TGCLOUD_TOKEN/u);
  assert.doesNotMatch(JSON.stringify(result), /private_env_secret/u);
});

test('staging preflight blocks an explicitly empty TGCLOUD_TOKEN variable', (t) => {
  const fixture = createSyntheticWorkspace(t);
  const result = runWithDefaults(fixture, { env: { TGCLOUD_TOKEN: '' } });

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /TGCLOUD_TOKEN/u);
});

test('staging preflight rejects a CLI credential for a different App ID without echoing the secret', (t) => {
  const fixture = createSyntheticWorkspace(t);
  const result = runWithDefaults(fixture, { expectedAppId: '67890' });

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /App ID/u);
  assert.doesNotMatch(JSON.stringify(result), /synthetic_secret_value/u);
  assert.doesNotMatch(JSON.stringify(result), /67890|12345/u);
});

test('staging preflight rejects credentials outside the current worktree state', (t) => {
  const fixture = createSyntheticWorkspace(t);
  const outsideRoot = mkdtempSync(join(tmpdir(), 'englishwords-outside-cli-state-'));
  t.after(() => rmSync(outsideRoot, { recursive: true, force: true }));
  const externalCredentials = join(outsideRoot, 'credentials');
  writeFileSync(externalCredentials, `${JSON.stringify({ token: SYNTHETIC_TOKEN })}\n`, { mode: 0o600 });
  rmSync(join(fixture.root, '.tgcloud/credentials'));
  symlinkSync(externalCredentials, join(fixture.root, '.tgcloud/credentials'));

  const result = runWithDefaults(fixture);

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /isolat|symbolic link|regular file/u);
  assert.equal(lstatSync(join(fixture.root, '.tgcloud/credentials')).isSymbolicLink(), true);
});

test('staging preflight rejects a linked .tgcloud directory', (t) => {
  const fixture = createSyntheticWorkspace(t);
  const outsideRoot = mkdtempSync(join(tmpdir(), 'englishwords-outside-cli-directory-'));
  t.after(() => rmSync(outsideRoot, { recursive: true, force: true }));
  mkdirSync(join(outsideRoot, '.tgcloud'), { recursive: true });
  writeFileSync(join(outsideRoot, '.tgcloud/credentials'), `${JSON.stringify({ token: SYNTHETIC_TOKEN })}\n`, { mode: 0o600 });
  rmSync(join(fixture.root, '.tgcloud'), { recursive: true });
  symlinkSync(join(outsideRoot, '.tgcloud'), join(fixture.root, '.tgcloud'), 'dir');

  const result = runWithDefaults(fixture);

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /CLI state|directory/u);
});

test('staging preflight rejects a modified source tree even when HEAD matches', (t) => {
  const fixture = createSyntheticWorkspace(t);
  writeFileSync(join(fixture.root, 'data/content/untracked.json'), '{}\n');

  const result = runWithDefaults(fixture);

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /working tree|source tree/u);
});

test('staging preflight rejects a different branch even when source HEAD matches', (t) => {
  const fixture = createSyntheticWorkspace(t);
  runGit(fixture.root, ['branch', '-m', 'other-staging-branch']);

  const result = runWithDefaults(fixture);

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /current branch/u);
});

test('staging preflight rejects Node, npm, source HEAD, and payload mismatches', (t) => {
  const fixture = createSyntheticWorkspace(t);
  const result = runWithDefaults(fixture, {
    nodeVersion: 'v24.24.0',
    npmVersion: '11.20.0',
    expectedHead: '0'.repeat(40),
    expectedPayloadSha256: '0'.repeat(64),
  });

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /Node.js/u);
  assert.match(result.failures.join('\n'), /npm/u);
  assert.match(result.failures.join('\n'), /HEAD/u);
  assert.match(result.failures.join('\n'), /payload/u);
});

test('staging preflight rejects credentials that are not owner-only', (t) => {
  const fixture = createSyntheticWorkspace(t);
  chmodSync(join(fixture.root, '.tgcloud/credentials'), 0o644);

  const result = runWithDefaults(fixture);

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /permission|owner/u);
});

test('staging preflight rejects an unlisted release payload file', (t) => {
  const fixture = createSyntheticWorkspace(t);
  writeFileSync(join(fixture.root, 'dist/unreviewed.txt'), 'must not enter the payload\n');

  const result = runWithDefaults(fixture);

  assert.equal(result.ok, false);
  assert.match(result.failures.join('\n'), /Release payload/u);
});
