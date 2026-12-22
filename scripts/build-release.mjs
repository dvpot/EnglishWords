import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, renameSync, rmSync, unlinkSync } from 'node:fs';
import { parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateStaticPayload } from './static-payload-validation.mjs';

const sourceRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));

function projectRootFromArgs(args) {
  const index = args.indexOf('--project-root');
  if (index === -1) return sourceRoot;
  const value = args[index + 1];
  if (!value) throw new Error('--project-root requires a directory');
  const root = resolve(value);
  if (root === parse(root).root) throw new Error('project root cannot be a filesystem root');
  for (const path of ['package.json', 'vite.config.js', 'app/index.html']) {
    try {
      lstatSync(resolve(root, path));
    } catch {
      throw new Error(`project root is missing ${path}: ${root}`);
    }
  }
  if (JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).name !== 'englishwords') {
    throw new Error(`refusing release build outside an EnglishWords project: ${root}`);
  }
  return root;
}

function removeReservedBuildPath(root, name) {
  const path = resolve(root, name);
  if (resolve(path, '..') !== root || !['dist', '.release-staging'].includes(name)) {
    throw new Error(`refusing to clean non-project build path ${path}`);
  }
  let stat;
  try {
    stat = lstatSync(path);
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  if (stat.isDirectory() && !stat.isSymbolicLink()) rmSync(path, { recursive: true, force: true });
  else unlinkSync(path);
}

function cleanAfterFailure(root) {
  for (const name of ['.release-staging', 'dist']) {
    try {
      removeReservedBuildPath(root, name);
    } catch (error) {
      console.error(`Could not remove reserved ${name} output: ${error.message}`);
    }
  }
}

function buildRelease() {
  let root;
  try {
    root = projectRootFromArgs(process.argv.slice(2));
    const stage = resolve(root, '.release-staging');
    const deployDir = resolve(root, 'dist');
    // Clear the configured Telegram source before any validation can fail.
    removeReservedBuildPath(root, 'dist');
    removeReservedBuildPath(root, '.release-staging');

    const viteCli = resolve(root, 'node_modules/vite/bin/vite.js');
    const child = spawnSync(process.execPath, [viteCli, 'build', '--mode', 'production', '--config', resolve(root, 'vite.config.js')], {
      cwd: root,
      env: { ...process.env, ENGLISHWORDS_RELEASE_STAGING_DIR: stage },
      encoding: 'utf8',
      maxBuffer: 1024 * 1024,
    });
    if (child.error) throw child.error;
    process.stdout.write(child.stdout ?? '');
    process.stderr.write(child.stderr ?? '');
    if (child.status !== 0) throw new Error(`Vite release staging build failed with exit code ${child.status}`);

    const manifestPath = resolve(root, 'data/content/assets-v1.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const animationManifestPath = resolve(root, 'data/content/animations-v1.json');
    const animationManifest = existsSync(animationManifestPath) ? JSON.parse(readFileSync(animationManifestPath, 'utf8')) : null;
    const animatedWebpManifestPath = resolve(root, 'data/content/animated-webp-v1.json');
    const animatedWebpManifest = existsSync(animatedWebpManifestPath)
      ? JSON.parse(readFileSync(animatedWebpManifestPath, 'utf8'))
      : null;
    const animatedWebpReviewPath = resolve(root, 'codex/reviews/004c-b11-animated-webp-sha-review.json');
    const animatedWebpReviewBytes = existsSync(animatedWebpReviewPath)
      ? readFileSync(animatedWebpReviewPath)
      : null;
    const animatedWebpReview = animatedWebpReviewBytes ? JSON.parse(animatedWebpReviewBytes.toString('utf8')) : null;
    const payload = validateStaticPayload(
      stage,
      manifest,
      animationManifest,
      animatedWebpManifest,
      animatedWebpReview,
      animatedWebpReviewBytes,
    );
    renameSync(stage, deployDir);
    console.log(`Release payload published locally after validation: ${payload.files.join(', ')}; SHA-256 ${payload.digest}.`);
  } catch (error) {
    if (root) cleanAfterFailure(root);
    console.error(`Release build failed closed: ${error.message}`);
    process.exitCode = 1;
  }
}

buildRelease();
