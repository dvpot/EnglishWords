import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStaticPayload } from './static-payload-validation.mjs';

const sourceRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const CREDENTIALS_RELATIVE_PATH = '.tgcloud/credentials';
const TOKEN_PATTERN = /^app(\d+):[A-Za-z0-9_-]+$/u;

function runLocal(command, args, cwd, env = process.env) {
  const childEnv = { ...env };
  delete childEnv.TGCLOUD_TOKEN;
  const result = spawnSync(command, args, {
    cwd,
    env: childEnv,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    throw new Error(`${command} could not complete its local version or repository check`);
  }
  return result.stdout.trim();
}

function readJson(root, relativePath) {
  return JSON.parse(readFileSync(resolve(root, relativePath), 'utf8'));
}

function readOptionalJson(root, relativePath) {
  const path = resolve(root, relativePath);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8'));
}

function readOptionalBytes(root, relativePath) {
  const path = resolve(root, relativePath);
  return existsSync(path) ? readFileSync(path) : null;
}

function parseNodeVersion(value) {
  return String(value ?? '').trim().replace(/^v/u, '');
}

function expectedNodeEngine(version) {
  const major = Number(version.split('.')[0]);
  return `>=${version} <${major + 1}`;
}

function cleanEnvWithoutTgcloudToken(env) {
  const childEnv = { ...process.env, ...env };
  delete childEnv.TGCLOUD_TOKEN;
  return childEnv;
}

function validateExpectedInputs({ expectedAppId, expectedHead, expectedPayloadSha256 }) {
  const failures = [];
  if (!/^\d+$/u.test(String(expectedAppId ?? ''))) {
    failures.push('expected App ID must contain decimal digits only');
  }
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/iu.test(String(expectedHead ?? ''))) {
    failures.push('expected source HEAD must be a full Git object ID');
  }
  if (!/^[a-f0-9]{64}$/iu.test(String(expectedPayloadSha256 ?? ''))) {
    failures.push('expected release payload must be a full SHA-256 digest');
  }
  return failures;
}

function assertNoLinkedState(statePath) {
  for (const entry of readdirSync(statePath, { withFileTypes: true })) {
    const path = resolve(statePath, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error('CLI state must not contain symlinked files or directories');
    }
    if (entry.isDirectory()) assertNoLinkedState(path);
    else if (!entry.isFile()) throw new Error('CLI state contains an unsupported filesystem entry');
  }
}

function inspectCliState(root, cwd, currentUid) {
  if (cwd !== root) {
    throw new Error('run the staging preflight from the Git worktree root so CLI state is scoped to this worktree');
  }
  const statePath = resolve(root, '.tgcloud');
  const credentialPath = resolve(root, CREDENTIALS_RELATIVE_PATH);
  const stateStat = lstatSync(statePath);
  if (!stateStat.isDirectory() || stateStat.isSymbolicLink()) {
    throw new Error('CLI state must be a real .tgcloud directory inside the current worktree');
  }
  assertNoLinkedState(statePath);
  const credentialsStat = lstatSync(credentialPath);
  if (!credentialsStat.isFile() || credentialsStat.isSymbolicLink()) {
    throw new Error('CLI credentials must be a regular file inside the current worktree; symlinks are refused');
  }
  if (credentialsStat.nlink !== 1) {
    throw new Error('CLI credentials must not have hard links');
  }
  if ((credentialsStat.mode & 0o077) !== 0) {
    throw new Error('CLI credentials permissions must be owner-only');
  }
  if (Number.isInteger(currentUid) && Number.isInteger(credentialsStat.uid) && credentialsStat.uid !== currentUid) {
    throw new Error('CLI credentials must be owned by the current user');
  }
  for (const path of ['.tgcloud/', CREDENTIALS_RELATIVE_PATH]) {
    const ignored = spawnSync('git', ['check-ignore', '--quiet', '--', path], {
      cwd: root,
      env: cleanEnvWithoutTgcloudToken(process.env),
      encoding: 'utf8',
      maxBuffer: 1024 * 1024,
    });
    if (ignored.error || ignored.status !== 0) {
      throw new Error('CLI state and credentials must be ignored by Git in this worktree');
    }
  }

  let savedCredentials;
  try {
    savedCredentials = JSON.parse(readFileSync(credentialPath, 'utf8'));
  } catch {
    throw new Error('CLI credentials file contains invalid JSON');
  }
  if (typeof savedCredentials?.token !== 'string') {
    throw new Error('CLI credentials do not contain a valid saved token');
  }
  const match = TOKEN_PATTERN.exec(savedCredentials.token);
  if (!match) throw new Error('saved CLI credential has an invalid token format');
  return match[1];
}

function inspectReleasePayload(root, expectedPayloadSha256) {
  const manifest = readJson(root, 'data/content/assets-v1.json');
  const animationManifest = readOptionalJson(root, 'data/content/animations-v1.json');
  const animatedWebpManifest = readOptionalJson(root, 'data/content/animated-webp-v1.json');
  const animatedWebpReviewBytes = readOptionalBytes(root, 'codex/reviews/004c-b11-animated-webp-sha-review.json');
  const animatedWebpReview = animatedWebpReviewBytes
    ? JSON.parse(animatedWebpReviewBytes.toString('utf8'))
    : null;
  const payload = validateStaticPayload(
    resolve(root, 'dist'),
    manifest,
    animationManifest,
    animatedWebpManifest,
    animatedWebpReview,
    animatedWebpReviewBytes,
  );
  if (payload.digest !== String(expectedPayloadSha256).toLowerCase()) {
    throw new Error(`release payload digest ${payload.digest} does not match the expected SHA-256`);
  }
  return payload;
}

export function runStagingPreflight({
  rootDir = sourceRoot,
  cwd = process.cwd(),
  expectedAppId,
  expectedHead,
  expectedPayloadSha256,
  env = process.env,
  nodeVersion = process.version,
  npmVersion,
  currentUid = typeof process.getuid === 'function' ? process.getuid() : null,
} = {}) {
  if (Object.hasOwn(env, 'TGCLOUD_TOKEN')) {
    const message = 'TGCLOUD_TOKEN must be absent from the process environment';
    return {
      ok: false,
      checks: [{ name: 'TGCLOUD_TOKEN', ok: false, details: message }],
      failures: [`TGCLOUD_TOKEN: ${message}`],
      sourceHead: null,
      payloadDigest: null,
      payloadFileCount: null,
    };
  }

  const root = realpathSync(resolve(rootDir));
  const currentDirectory = realpathSync(resolve(cwd));
  const checks = [];
  const failures = [];
  let sourceHead = null;
  let payloadDigest = null;
  let payloadFileCount = null;
  let savedAppId = null;

  function record(name, action) {
    try {
      const details = action();
      checks.push({ name, ok: true, details: details ?? null });
      return details;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'check failed';
      checks.push({ name, ok: false, details: message });
      failures.push(`${name}: ${message}`);
      return null;
    }
  }

  for (const message of validateExpectedInputs({ expectedAppId, expectedHead, expectedPayloadSha256 })) {
    failures.push(`preflight inputs: ${message}`);
  }

  checks.push({ name: 'TGCLOUD_TOKEN', ok: true, details: 'absent' });

  record('Node.js version', () => {
    const packageJson = readJson(root, 'package.json');
    const pinnedNodeVersion = parseNodeVersion(readFileSync(resolve(root, '.nvmrc'), 'utf8'));
    if (!/^\d+\.\d+\.\d+$/u.test(pinnedNodeVersion)) {
      throw new Error('.nvmrc must contain a full Node.js version');
    }
    if (packageJson.engines?.node !== expectedNodeEngine(pinnedNodeVersion)) {
      throw new Error('package.json Node.js engine does not match .nvmrc');
    }
    const actualNodeVersion = parseNodeVersion(nodeVersion);
    if (actualNodeVersion !== pinnedNodeVersion) {
      throw new Error(`runtime is ${actualNodeVersion || 'unknown'}; project requires ${pinnedNodeVersion}`);
    }
    return actualNodeVersion;
  });

  record('npm version', () => {
    const packageJson = readJson(root, 'package.json');
    const packageManagerMatch = /^npm@(\d+\.\d+\.\d+)$/u.exec(packageJson.packageManager ?? '');
    if (!packageManagerMatch) throw new Error('packageManager must pin npm to a full version');
    const actualNpmVersion = npmVersion ?? runLocal(
      'npm', ['--version'], root, cleanEnvWithoutTgcloudToken(env),
    );
    if (actualNpmVersion !== packageManagerMatch[1]) {
      throw new Error(`runtime is ${actualNpmVersion || 'unknown'}; project requires npm ${packageManagerMatch[1]}`);
    }
    return actualNpmVersion;
  });

  const gitRoot = record('Git worktree', () => {
    const actualRoot = resolve(runLocal('git', ['rev-parse', '--show-toplevel'], currentDirectory));
    if (actualRoot !== root) throw new Error('project root does not match the current Git worktree');
    return actualRoot;
  });

  if (gitRoot) {
    sourceHead = record('Source HEAD', () => {
      const actualHead = runLocal('git', ['rev-parse', '--verify', 'HEAD^{commit}'], root);
      if (actualHead.toLowerCase() !== String(expectedHead ?? '').toLowerCase()) {
        throw new Error('current Git HEAD does not match the expected source commit');
      }
      return actualHead;
    });

    record('Source tree cleanliness', () => {
      const status = runLocal('git', ['status', '--porcelain', '--untracked-files=all'], root);
      if (status) throw new Error('working tree must be clean before release payload preflight');
      return 'clean';
    });

    record('CLI state isolation', () => {
      savedAppId = inspectCliState(root, currentDirectory, currentUid);
      return 'isolated';
    });
    record('Expected App ID', () => {
      if (savedAppId === null) throw new Error('isolated CLI credentials are unavailable');
      if (savedAppId !== String(expectedAppId)) {
        throw new Error('saved CLI credential App ID does not match the expected staging App ID');
      }
      return 'matches';
    });
  }

  const payload = record('Release payload', () => inspectReleasePayload(root, expectedPayloadSha256));
  if (payload) {
    payloadDigest = payload.digest;
    payloadFileCount = payload.files.length;
  }

  return {
    ok: failures.length === 0,
    checks,
    failures,
    sourceHead,
    payloadDigest,
    payloadFileCount,
  };
}

function parseArguments(args) {
  const result = {};
  const keys = new Map([
    ['--expected-app-id', 'expectedAppId'],
    ['--expected-head', 'expectedHead'],
    ['--expected-payload-sha256', 'expectedPayloadSha256'],
  ]);
  for (let index = 0; index < args.length; index += 1) {
    const key = keys.get(args[index]);
    if (!key || !args[index + 1] || args[index + 1].startsWith('--')) {
      throw new Error('invalid staging preflight arguments');
    }
    result[key] = args[index + 1];
    index += 1;
  }
  return result;
}

function runCli() {
  try {
    const result = Object.hasOwn(process.env, 'TGCLOUD_TOKEN')
      ? runStagingPreflight({ env: process.env })
      : runStagingPreflight(parseArguments(process.argv.slice(2)));
    for (const check of result.checks) {
      process.stdout.write(`${check.ok ? 'PASS' : 'FAIL'} ${check.name}: ${check.details ?? 'verified'}\n`);
    }
    if (result.payloadDigest) {
      process.stdout.write(`Release payload: ${result.payloadFileCount} files, SHA-256 ${result.payloadDigest}\n`);
    }
    if (result.ok) process.stdout.write('Staging preflight passed. No Telegram or Serverless command was run.\n');
    process.exitCode = result.ok ? 0 : 1;
  } catch (error) {
    process.stderr.write('Staging preflight failed: invalid staging preflight arguments\n');
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runCli();
