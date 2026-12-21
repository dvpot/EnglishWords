import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { formatValidationErrors, validateContent } from './content-validation.mjs';
import { validateAnimatedWebpImportState } from './animated-webp-import.mjs';

const sourceRoot = fileURLToPath(new URL('../', import.meta.url));
const manifestSchema = JSON.parse(readFileSync(join(sourceRoot, 'data/content/animated-webp-v1.schema.json'), 'utf8'));
const reviewSchema = JSON.parse(readFileSync(join(sourceRoot, 'codex/tasks/004c-b11-sha-review.schema.json'), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const validateManifestSchema = ajv.compile(manifestSchema);
const validateReviewSchema = ajv.compile(reviewSchema);
const IMPORTED_MANIFEST_PATH = 'data/content/animated-webp-v1.json';
const REVIEW_PATH = 'codex/reviews/004c-b11-animated-webp-sha-review.json';

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function readOptionalDocument(root, relativePath) {
  const path = resolve(root, relativePath);
  if (!existsSync(path)) return { value: null, bytes: null };
  const bytes = readFileSync(path);
  return { value: JSON.parse(bytes.toString('utf8')), bytes };
}

function assertMatchingInput(label, supplied, disk) {
  if (supplied !== undefined && JSON.stringify(supplied) !== JSON.stringify(disk)) {
    throw new Error(`${label} supplied to Vite does not match the release tree`);
  }
}

function createStaticValidationRoot(root) {
  const temporaryRoot = mkdtempSync(join(tmpdir(), 'englishwords-static-release-check-'));
  for (const directory of ['data', 'assets', 'codex']) {
    symlinkSync(resolve(root, directory), join(temporaryRoot, directory), 'dir');
  }
  const sourcePublic = resolve(root, 'app/public');
  const destinationPublic = join(temporaryRoot, 'app/public');
  mkdirSync(join(temporaryRoot, 'app'), { recursive: true });
  cpSync(sourcePublic, destinationPublic, {
    recursive: true,
    filter(path) {
      const relativePath = relative(sourcePublic, path).split(sep).join('/');
      return relativePath !== 'assets/animations/webp'
        && !relativePath.startsWith('assets/animations/webp/');
    },
  });
  return temporaryRoot;
}

export async function validateContentWithAnimatedWebp({
  catalog,
  manifest,
  pronunciationEvidence,
  animationManifest,
  animatedWebpManifest: suppliedAnimatedWebpManifest,
  animatedWebpReview: suppliedAnimatedWebpReview,
  animatedWebpReviewSha256: suppliedAnimatedWebpReviewSha256,
  rootDir = sourceRoot,
  mode = 'draft',
} = {}) {
  if (!['draft', 'release'].includes(mode)) throw new Error(`Unknown content validation mode: ${mode}`);
  const root = resolve(rootDir);
  const diskManifest = readOptionalDocument(root, IMPORTED_MANIFEST_PATH);
  const diskReview = readOptionalDocument(root, REVIEW_PATH);
  const animatedWebpManifest = suppliedAnimatedWebpManifest ?? diskManifest.value;
  const animatedWebpReview = suppliedAnimatedWebpReview ?? diskReview.value;
  const reviewSha256 = diskReview.bytes ? sha256(diskReview.bytes) : '';
  const suppliedReviewSha256 = suppliedAnimatedWebpReviewSha256 ?? reviewSha256;

  assertMatchingInput('Animated WebP manifest', suppliedAnimatedWebpManifest, diskManifest.value);
  assertMatchingInput('SHA-bound Animated WebP Review', suppliedAnimatedWebpReview, diskReview.value);
  if (suppliedAnimatedWebpReviewSha256 !== undefined && suppliedReviewSha256 !== reviewSha256) {
    throw new Error('SHA-bound Animated WebP Review digest supplied to Vite does not match the exact release-tree bytes');
  }

  const schemaErrors = [
    ...(animatedWebpManifest && !validateManifestSchema(animatedWebpManifest)
      ? validateManifestSchema.errors.map((error) => `Animated WebP manifest ${error.instancePath || '/'}: ${error.message}`)
      : []),
    ...(animatedWebpReview && !validateReviewSchema(animatedWebpReview)
      ? validateReviewSchema.errors.map((error) => `SHA-bound Animated WebP Review ${error.instancePath || '/'}: ${error.message}`)
      : []),
  ];
  if (schemaErrors.length) throw new Error(formatValidationErrors(schemaErrors));

  const importState = validateAnimatedWebpImportState({ root });
  if (mode === 'release' && importState.status === 'sha-bound-review-accepted-import-not-run') {
    throw new Error('release requires the SHA-bound Animated WebP import to finish after ACCEPT Review');
  }
  assert.equal(importState.imported, Boolean(animatedWebpManifest),
    'Animated WebP manifest presence must agree with the validated imported production state');
  assert.equal(importState.reviewSha256, suppliedReviewSha256,
    'SHA-bound Review bytes must match the validated Animated WebP import state');

  const validationRoot = createStaticValidationRoot(root);
  try {
    const staticSummary = await validateContent({
      catalog,
      manifest,
      pronunciationEvidence,
      animationManifest,
      rootDir: validationRoot,
      mode,
    });
    return {
      ...staticSummary,
      approvedAnimatedWebpCount: importState.importedFiles.length,
      animatedWebpImportStatus: importState.status,
    };
  } finally {
    rmSync(validationRoot, { recursive: true, force: true });
  }
}

function loadJson(root, path) {
  return JSON.parse(readFileSync(resolve(root, path), 'utf8'));
}

async function runCli() {
  const modeIndex = process.argv.indexOf('--mode');
  const mode = modeIndex >= 0 ? process.argv[modeIndex + 1] : 'release';
  try {
    const rootDir = sourceRoot;
    const reviewPath = resolve(rootDir, REVIEW_PATH);
    const reviewBytes = existsSync(reviewPath) ? readFileSync(reviewPath) : null;
    const summary = await validateContentWithAnimatedWebp({
      catalog: loadJson(rootDir, 'data/content/starter-v1.json'),
      manifest: loadJson(rootDir, 'data/content/assets-v1.json'),
      pronunciationEvidence: loadJson(rootDir, 'data/content/pronunciation-evidence-v2.json'),
      animationManifest: loadJson(rootDir, 'data/content/animations-v1.json'),
      animatedWebpManifest: existsSync(resolve(rootDir, IMPORTED_MANIFEST_PATH))
        ? loadJson(rootDir, IMPORTED_MANIFEST_PATH)
        : null,
      animatedWebpReview: reviewBytes ? JSON.parse(reviewBytes.toString('utf8')) : null,
      animatedWebpReviewSha256: reviewBytes ? sha256(reviewBytes) : '',
      rootDir,
      mode,
    });
    console.log(`Content validation (${mode}) passed: ${summary.entryCount} entries, ${summary.assetCount} static assets, ${summary.approvedAnimationCount} approved SVG animations, ${summary.approvedAnimatedWebpCount} SHA-bound Animated WebP variants (${summary.animatedWebpImportStatus}).`);
  } catch (error) {
    if (error.errors) console.error(formatValidationErrors(error.errors));
    console.error(`Release content validation failed: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runCli();
