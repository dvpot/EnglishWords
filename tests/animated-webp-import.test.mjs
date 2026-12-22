import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createAnimatedWebpImportPlan,
  validateAnimatedWebpImportState,
} from '../scripts/animated-webp-import.mjs';
import { validateContentWithAnimatedWebp } from '../scripts/release-content-validation.mjs';
import { validateStaticPayload } from '../scripts/static-payload-validation.mjs';

const repoRoot = new URL('../', import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, repoRoot), 'utf8'));
const readBytes = (path) => readFileSync(new URL(path, repoRoot));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const source = readJson('assets/batches/B11/v1/animation/manifest.json');
const sourceBytes = readBytes('assets/batches/B11/v1/animation/manifest.json');
const configBytes = readBytes('assets/batches/B11/v1/animation/scene-config.json');
const staticBytes = readBytes('data/content/assets-v1.json');
const expectedReview = {
  schemaVersion: 1,
  task: 'Task 004C',
  status: 'ACCEPT',
  reviewer: 'Synthetic test fixture',
  reviewedHead: 'a'.repeat(40),
  candidateManifestPath: 'assets/batches/B11/v1/animation/manifest.json',
  candidateManifestSha256: sha256(sourceBytes),
  sceneConfigSha256: sha256(configBytes),
  staticManifestSha256: sha256(staticBytes),
  entries: source.entries.map((entry) => ({
    candidateId: entry.id,
    posterSha256: entry.poster.sha256,
    sourceArtworkSha256: entry.sourceArtworkSha256,
    sourceFrameSha256s: entry.prototypes.sourceFrames.map((frame) => frame.sha256),
    variantSha256s: entry.prototypes.raster.map((variant) => variant.sha256),
  })),
};

test('Animated WebP import remains blocked without the separate SHA-bound ACCEPT Review', (t) => {
  const root = makeValidationRoot(t);
  assert.throws(
    () => createAnimatedWebpImportPlan({ root }),
    /separate Task 004C SHA-bound ACCEPT Review is required/u,
  );
  assert.deepEqual(validateAnimatedWebpImportState({ root }), {
    status: 'candidate-validated-import-gate-closed',
    sourceManifestSha256: sha256(sourceBytes),
    currentStaticManifestSha256: sha256(staticBytes),
    reviewedVariants: 6,
    importedFiles: [],
    reviewSha256: '',
    imported: false,
  });
});

test('a SHA-bound Review produces a dry import plan for only the six reviewed WebP variants', () => {
  const plan = createAnimatedWebpImportPlan({
    root: new URL('..', import.meta.url).pathname,
    review: expectedReview,
  });

  assert.equal(plan.manifestPath, 'data/content/animated-webp-v1.json');
  assert.equal(plan.files.length, 6);
  assert.deepEqual(plan.files.map((file) => file.width), [512, 768, 1024, 512, 768, 1024]);
  assert.deepEqual(plan.files.map((file) => file.sha256), expectedReview.entries.flatMap((entry) => entry.variantSha256s));
  assert.ok(plan.files.every((file) => file.destination.startsWith('app/public/assets/animations/webp/')));
  assert.equal(plan.manifest.review.status, 'ACCEPT');
  assert.equal(plan.manifest.review.documentSha256,
    sha256(Buffer.from(`${JSON.stringify(expectedReview, null, 2)}\n`)));
});

test('the SHA-bound Review rejects a changed candidate binding', () => {
  const changedReview = structuredClone(expectedReview);
  changedReview.entries[0].variantSha256s[1] = '0'.repeat(64);

  assert.throws(
    () => createAnimatedWebpImportPlan({
      root: new URL('..', import.meta.url).pathname,
      review: changedReview,
    }),
    /Task 004C SHA-bound Review/u,
  );
});

test('the SHA-bound Review rejects an outdated static manifest baseline', () => {
  const changedReview = { ...expectedReview, staticManifestSha256: '0'.repeat(64) };

  assert.throws(
    () => createAnimatedWebpImportPlan({
      root: new URL('..', import.meta.url).pathname,
      review: changedReview,
    }),
    /Task 004C SHA-bound Review/u,
  );
});

function makeValidationRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-animated-webp-release-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const directory of ['assets/batches/B11', 'assets/animation-pilot/v2', 'app/public', 'data/content', 'codex/reviews', 'codex/tasks']) {
    cpSync(new URL(`../${directory}`, import.meta.url), join(root, directory), { recursive: true });
  }
  rmSync(join(root, 'codex/reviews/004c-b11-animated-webp-sha-review.json'), { force: true });
  rmSync(join(root, 'data/content/animated-webp-v1.json'), { force: true });
  rmSync(join(root, 'app/public/assets/animations/webp'), { recursive: true, force: true });
  return root;
}

async function validateReleaseWithAnimatedWebp(root, animatedWebpManifest, animatedWebpReview, animatedWebpReviewSha256) {
  return validateContentWithAnimatedWebp({
    catalog: readJson('data/content/starter-v1.json'),
    manifest: readJson('data/content/assets-v1.json'),
    pronunciationEvidence: readJson('data/content/pronunciation-evidence-v2.json'),
    animationManifest: readJson('data/content/animations-v1.json'),
    animatedWebpManifest,
    animatedWebpReview,
    animatedWebpReviewSha256,
    rootDir: root,
    mode: 'release',
  });
}

function writeStaticPayloadFixture(outputDirectory, files) {
  mkdirSync(join(outputDirectory, 'assets'), { recursive: true });
  mkdirSync(join(outputDirectory, 'licenses'), { recursive: true });
  writeFileSync(join(outputDirectory, 'index.html'), '<script src="./assets/index-test.js"></script><link href="./assets/index-test.css"><div id="pronunciationAttribution">ARPAbet to IPA</div><a href="./licenses/CMUDICT-LICENSE.txt">License</a><a href="https://github.com/cmusphinx/cmudict/tree/74790861f652b15e4ac49015a90074ad62a27690">Source</a>');
  writeFileSync(join(outputDirectory, 'assets/index-test.js'), 'document.body.dataset.payload = "checked";');
  writeFileSync(join(outputDirectory, 'assets/index-test.css'), 'body { color: black; }');
  writeFileSync(join(outputDirectory, 'licenses/CMUDICT-LICENSE.txt'), 'Copyright (C) 1993-2015 Carnegie Mellon University');
  for (const file of files) {
    const outputPath = join(outputDirectory, file.destination.replace(/^app\/public\//u, ''));
    mkdirSync(join(outputPath, '..'), { recursive: true });
    writeFileSync(outputPath, file.bytes);
  }
}

function validationErrorIncludes(error, pattern) {
  return pattern.test(error.message) || error.errors?.some((message) => pattern.test(message));
}

test('release validation accepts only a complete SHA-bound Animated WebP import and rejects corrupt or orphan output', async (t) => {
  const root = makeValidationRoot(t);
  const reviewBytes = Buffer.from(`${JSON.stringify(expectedReview, null, 2)}\n`);
  const reviewPath = join(root, 'codex/reviews/004c-b11-animated-webp-sha-review.json');
  const outputDirectory = join(root, 'app/public/assets/animations/webp');
  const plan = createAnimatedWebpImportPlan({ root, review: expectedReview, reviewBytes });
  mkdirSync(join(root, 'codex/reviews'), { recursive: true });
  writeFileSync(reviewPath, reviewBytes);
  const reviewSha256 = sha256(reviewBytes);
  await assert.rejects(
    validateReleaseWithAnimatedWebp(root, null, expectedReview, reviewSha256),
    (error) => validationErrorIncludes(error, /release requires the SHA-bound Animated WebP import/u),
  );

  mkdirSync(outputDirectory, { recursive: true });
  for (const file of plan.files) {
    const outputPath = join(root, file.destination);
    mkdirSync(join(outputPath, '..'), { recursive: true });
    writeFileSync(outputPath, file.bytes);
  }
  writeFileSync(join(root, plan.manifestPath), `${JSON.stringify(plan.manifest, null, 2)}\n`);

  const accepted = await validateReleaseWithAnimatedWebp(root, plan.manifest, expectedReview, reviewSha256);
  assert.equal(accepted.approvedAnimatedWebpCount, 6);

  const payloadDirectory = join(root, 'release-payload-test');
  writeStaticPayloadFixture(payloadDirectory, plan.files);
  const payload = validateStaticPayload(payloadDirectory, { assets: [] }, null,
    plan.manifest, expectedReview, reviewBytes);
  assert.equal(payload.files.filter((path) => path.startsWith('assets/animations/webp/')).length, 6);
  const payloadVariantPath = join(payloadDirectory, plan.files[0].destination.replace(/^app\/public\//u, ''));
  const payloadVariant = readFileSync(payloadVariantPath);
  const corruptPayloadVariant = Buffer.from(payloadVariant);
  corruptPayloadVariant[0] ^= 1;
  writeFileSync(payloadVariantPath, corruptPayloadVariant);
  assert.throws(
    () => validateStaticPayload(payloadDirectory, { assets: [] }, null,
      plan.manifest, expectedReview, reviewBytes),
    /animation payload SHA differs/u,
  );

  const outputPath = join(root, plan.files[0].destination);
  const originalBytes = readFileSync(outputPath);
  const corruptBytes = Buffer.from(originalBytes);
  corruptBytes[corruptBytes.length - 1] ^= 1;
  writeFileSync(outputPath, corruptBytes);
  await assert.rejects(
    validateReleaseWithAnimatedWebp(root, plan.manifest, expectedReview, reviewSha256),
    (error) => validationErrorIncludes(error, /imported SHA-256/u),
  );

  writeFileSync(outputPath, originalBytes);
  rmSync(join(root, plan.manifestPath));
  rmSync(reviewPath);
  await assert.rejects(
    validateReleaseWithAnimatedWebp(root, null, null, ''),
    (error) => validationErrorIncludes(error, /output files exist without an approved import manifest/u),
  );
  assert.equal(existsSync(outputPath), true, 'orphan production output remains detectable');
});
