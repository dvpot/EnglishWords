import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { inspectAnimatedWebp, readWebpChunks } from './animation-webp.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_MANIFEST_PATH = 'assets/batches/B11/v1/animation/manifest.json';
const SCENE_CONFIG_PATH = 'assets/batches/B11/v1/animation/scene-config.json';
const REVIEW_PATH = 'codex/reviews/004c-b11-animated-webp-sha-review.json';
const IMPORTED_MANIFEST_PATH = 'data/content/animated-webp-v1.json';
const OUTPUT_DIR = 'app/public/assets/animations/webp';
const STATIC_MANIFEST_PATH = 'data/content/assets-v1.json';
const STATIC_MANIFEST_SHA256 = '902706b826612dc17b912728687b2a990ec26b8b6726a877b0325ef1c6b443f1';
const SOURCE_MANIFEST_SHA256 = 'b231473860e1abddd1f5186498c14e9614e83eeae3430cf480e37e19f4e49737';
const SCENE_CONFIG_SHA256 = '6e129b082cc9e1b9cd88880e86a23bb5fa0b53bd6aa73b002fa966707930ab05';
const EXPECTED_IDS = ['ew-0117', 'ew-0118'];
const EXPECTED = Object.freeze({
  'ew-0117': Object.freeze({
    lemma: 'fast',
    meaningRu: 'быстрый',
    posterSha256: 'c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95',
    artworkSha256: 'e634ded78ce3926aebb3f078dce6463de83d0341c9a3bd9d40c9cbfc637d3f70',
    sceneId: 'fast-train-translation-v1',
    variantSha256s: [
      '2c375b10724142fbf866a237b1b56c953ff43427b48042813a304af9394c668f',
      '90e1107ab3be490b927c1539087efad6b9a99032707dbd6a5124f7a61e8cdefa',
      '4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b',
    ],
    frameSha256s: [
      'c231c6a271fc071363fbf19bc28003e6e2265999732b917c91b7e0155d9683a0',
      '3075e7841f2d23451697e8cc87c3e5723e730f4e0b6834f1f5c30c0808908d0c',
      '14562e5939847c3b7a89424e74145cd2d6dddaf8c2f439fe998bc17709a35d8f',
      'd5d6c553c90d39de0a889205c6e819527bd5260ea4bdd2ea9f9d542876bc8221',
    ],
  }),
  'ew-0118': Object.freeze({
    lemma: 'slow',
    meaningRu: 'медленный',
    posterSha256: '59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a',
    artworkSha256: '1740522aa0cf3b77f4bbe2dc7f50c5abc41b720e280a44fab4dd1ebbbc8ee0c8',
    sceneId: 'slow-turtle-translation-v1',
    variantSha256s: [
      '6a6651b99f1931be51f038586f92525e2acf2d41b40af433ebab9505f7c7ea48',
      'd93304dc7b597d936d5ecadef54d2d0965a583ad128413de01c7dfa3e684c830',
      '5dff99444d050f23c76dce6c5121136fbe73bf0eb4aba39fc0c02fc23b13bcec',
    ],
    frameSha256s: [
      '26e0a5fab084ad0e66ec288d426bf0582ae59d60922f5e271eba514edc00d566',
      '547efc9d2ffc7cb1c517844c7a0668b5296d0610a94db28b49228a84c9fbb2e0',
      '40d2a06a13559774ef3f2e778d9a3ee8f7f879bc851f9f801e291275fe5d60b9',
      'ff52bca64e2b25073cdeb2aea9791c18ec7ea4f91353a7e4f1e31c60a57512ad',
    ],
  }),
});

const EXPECTED_WIDTHS = [512, 768, 1024];
const EXPECTED_DURATIONS = [400, 500, 600, 1400];
const animationSchemaPath = 'data/content/animated-webp-v1.schema.json';
const reviewSchemaPath = 'codex/tasks/004c-b11-sha-review.schema.json';

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function pathInside(root, relativePath) {
  assert.equal(typeof relativePath, 'string', 'path must be a string');
  assert.ok(relativePath && !isAbsolute(relativePath), 'absolute/empty paths are forbidden');
  const target = resolve(root, relativePath);
  const fromRoot = relative(root, target);
  assert.ok(fromRoot && fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`), 'path escapes repository root');
  return target;
}

function readBytes(root, relativePath) {
  return readFileSync(pathInside(root, relativePath));
}

function readJson(root, relativePath) {
  return JSON.parse(readBytes(root, relativePath).toString('utf8'));
}

function compileSchema(root, relativePath) {
  const schema = readJson(root, relativePath);
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  return ajv.compile(schema);
}

function assertSchema(validator, value, label) {
  assert.ok(validator(value), `${label}: ${JSON.stringify(validator.errors, null, 2)}`);
}

function verifyExistingB11MotionReview(root, manifest) {
  const review = readJson(root, 'assets/batches/B11/v1/animation/review-decision.json');
  const reviewDocument = readBytes(root, review.reviewDocument).toString('utf8');
  assert.equal(review.status, 'accepted', 'B11 motion Review must remain accepted');
  assert.equal(manifest.motionGate.status, 'accepted', 'B11 manifest records accepted motion Review');
  assert.equal(manifest.motionGate.imported, false, 'B11 manifest still records no import');
  assert.equal(manifest.motionGate.productionRuntimeIntegrated, false, 'B11 manifest still records no runtime');
  assert.equal(review.entries.length, 2, 'B11 Review covers exactly fast and slow');

  for (const entry of manifest.entries) {
    const decision = review.entries.find((row) => row.id === entry.id);
    assert.ok(decision, `${entry.id}: accepted B11 motion decision exists`);
    assert.equal(decision.decision, 'ACCEPT');
    assert.equal(decision.posterSha256, entry.poster.sha256);
    assert.equal(decision.sceneConfigSha256, entry.sceneConfigSha256);
    assert.deepEqual(decision.rasterSha256s, entry.prototypes.raster.map((variant) => variant.sha256));
    for (const hash of [decision.posterSha256, decision.sceneConfigSha256, ...decision.rasterSha256s]) {
      assert.ok(reviewDocument.includes(`\`${hash}\``), `${entry.id}: historic B11 Review records SHA ${hash}`);
    }
    assert.equal(sha256(readBytes(root, decision.previewPath)), decision.previewSha256,
      `${entry.id}: animated preview SHA remains exact`);
    assert.ok(reviewDocument.includes(`\`${decision.previewSha256}\``),
      `${entry.id}: historic B11 Review records preview SHA`);
  }
}

function validateB11Source(root) {
  const sourceBytes = readBytes(root, SOURCE_MANIFEST_PATH);
  assert.equal(sha256(sourceBytes), SOURCE_MANIFEST_SHA256, 'B11 candidate manifest SHA');
  const manifest = JSON.parse(sourceBytes.toString('utf8'));
  const sharedV2Schema = readJson(root, 'assets/animation-pilot/v2/manifest.schema.json');
  const b11Entry = structuredClone(sharedV2Schema.$defs.entry);
  b11Entry.properties.id = { enum: EXPECTED_IDS };
  b11Entry.properties.sceneConfigPath = { const: SCENE_CONFIG_PATH };
  const b11Schema = readJson(root, 'assets/batches/B11/v1/animation/manifest.schema.json');
  b11Schema.$defs = { ...sharedV2Schema.$defs, entry: b11Entry };
  b11Schema.properties.entries.items = { $ref: '#/$defs/entry' };
  const b11Ajv = new Ajv2020({ allErrors: true, strict: false });
  b11Ajv.addFormat('date-time', {
    type: 'string',
    validate: (value) => /T.*(?:Z|[+-][0-9]{2}:[0-9]{2})$/u.test(value) && !Number.isNaN(Date.parse(value)),
  });
  const b11Validator = b11Ajv.compile(b11Schema);
  assertSchema(b11Validator, manifest, 'B11 source manifest');
  assert.deepEqual(manifest.entries.map((entry) => entry.id), EXPECTED_IDS, 'B11 source entry order');

  const configBytes = readBytes(root, SCENE_CONFIG_PATH);
  assert.equal(sha256(configBytes), SCENE_CONFIG_SHA256, 'B11 scene config SHA');
  const config = JSON.parse(configBytes.toString('utf8'));
  const configById = new Map(config.scenes.map((scene) => [scene.candidateId, scene]));
  const staticBytes = readBytes(root, STATIC_MANIFEST_PATH);
  assert.equal(sha256(staticBytes), STATIC_MANIFEST_SHA256, 'current production static manifest SHA');
  const staticManifest = JSON.parse(staticBytes.toString('utf8'));
  assert.equal(staticManifest.assets.length, 150, 'static roster remains 150 assets');
  const catalog = readJson(root, 'data/content/starter-v1.json');
  assert.equal(catalog.entries.length, 150, 'learning catalog remains 150 entries');
  assert.deepEqual(staticManifest.assets.map((asset) => asset.id), catalog.entries.map((entry) => entry.id),
    'static asset roster still matches all 150 learning cards in order');
  const staticById = new Map(staticManifest.assets.map((asset) => [asset.id, asset]));
  const staticCandidateManifest = readJson(root, 'assets/batches/B11/v1/manifest.json');
  const staticCandidates = new Map(staticCandidateManifest.candidates.map((candidate) => [candidate.id, candidate]));
  const motionReview = readJson(root, 'assets/batches/B11/v1/animation/review-decision.json');

  verifyExistingB11MotionReview(root, manifest);

  const files = [];
  const reviewInputs = [];
  const entries = [];
  for (const entry of manifest.entries) {
    const expected = EXPECTED[entry.id];
    assert.ok(expected, `${entry.id}: expected B11 candidate exists`);
    assert.equal(entry.lemma, expected.lemma);
    assert.equal(entry.meaningRu, expected.meaningRu);
    assert.equal(entry.sceneId, expected.sceneId);
    assert.equal(entry.poster.sha256, expected.posterSha256);
    assert.equal(entry.sourceArtworkSha256, expected.artworkSha256);
    assert.equal(entry.prototypes.raster.length, 3, `${entry.id}: three production raster choices`);
    assert.equal(entry.prototypes.sourceFrames.length, 4, `${entry.id}: four source frames`);

    const staticPoster = staticById.get(entry.id);
    const staticCandidate = staticCandidates.get(entry.id);
    assert.equal(staticPoster?.status, 'approved', `${entry.id}: production poster stays approved`);
    assert.equal(staticPoster?.path, entry.poster.path.replace(/^assets\/batches\/B11\/v1\/review-webp\//u, 'assets/vocabulary/'));
    assert.equal(staticPoster?.sha256, expected.posterSha256);
    assert.equal(staticPoster.width, 512);
    assert.equal(staticPoster.height, 512);
    assert.equal(sha256(readBytes(root, `app/public/${staticPoster.path}`)), expected.posterSha256,
      `${entry.id}: production static poster bytes`);
    assert.equal(staticCandidate?.ownerReview?.status, 'approved', `${entry.id}: owner approval for static poster`);
    assert.equal(staticCandidate?.webp?.sha256, expected.posterSha256);
    assert.equal(sha256(readBytes(root, entry.poster.path)), expected.posterSha256,
      `${entry.id}: candidate poster bytes`);
    assert.equal(entry.poster.bytes, readBytes(root, entry.poster.path).length);
    assert.equal(entry.prototypes.raster.map((variant) => variant.width).join(','), EXPECTED_WIDTHS.join(','));
    assert.equal(entry.prototypes.raster.map((variant) => variant.sha256).join(','), expected.variantSha256s.join(','));

    const scene = configById.get(entry.id);
    assert.ok(scene, `${entry.id}: scene config exists`);
    assert.equal(scene.sceneId, expected.sceneId);
    assert.equal(entry.sceneRevision, '1.0.0');
    assert.deepEqual(scene.frameDurationsMs, EXPECTED_DURATIONS);
    assert.equal(scene.transitionDurationMs, 1500);
    assert.equal(scene.terminalHoldMs, 1400);
    assert.equal(scene.loopCount, 1);

    for (const [index, variant] of entry.prototypes.raster.entries()) {
      const bytes = readBytes(root, variant.path);
      const info = inspectAnimatedWebp(bytes);
      assert.equal(sha256(bytes), expected.variantSha256s[index], `${entry.id} ${variant.width}: exact SHA`);
      assert.equal(bytes.length, variant.bytes, `${entry.id} ${variant.width}: exact byte count`);
      assert.equal(variant.width, EXPECTED_WIDTHS[index]);
      assert.equal(variant.height, EXPECTED_WIDTHS[index]);
      assert.equal(variant.quality, 0.82);
      assert.equal(variant.generatedByUpscaling, undefined);
      assert.equal(info.width, EXPECTED_WIDTHS[index]);
      assert.equal(info.height, EXPECTED_WIDTHS[index]);
      assert.equal(info.frameCount, 4);
      assert.deepEqual(info.durations, EXPECTED_DURATIONS);
      assert.equal(info.durationMs, 2900);
      assert.equal(info.loopCount, 1);
      assert.ok(bytes.length < 500000, `${entry.id} ${variant.width}: approved byte budget`);
      const chunks = readWebpChunks(bytes).map((chunk) => chunk.fourcc);
      assert.ok(!chunks.some((chunk) => ['ICCP', 'EXIF', 'XMP '].includes(chunk)),
        `${entry.id} ${variant.width}: no metadata chunks`);
      files.push({ sourcePath: variant.path, width: variant.width, bytes, sha256: expected.variantSha256s[index] });
    }

    for (const [index, frame] of entry.prototypes.sourceFrames.entries()) {
      const bytes = readBytes(root, frame.path);
      assert.equal(sha256(bytes), expected.frameSha256s[index], `${entry.id}: exact source frame SHA`);
      assert.equal(bytes.length, frame.bytes);
      assert.equal(frame.width, 512);
      assert.equal(frame.height, 512);
    }
    assert.equal(entry.poster.authority, 'generated-candidate');
    assert.equal(entry.prototypes.raster.every((variant) => variant.frameCount === 4
      && variant.durationMs === 2900 && variant.loopCount === 1), true);
    const reviewEntry = motionReview.entries.find((row) => row.id === entry.id);
    reviewInputs.push({
      candidateId: entry.id,
      posterSha256: expected.posterSha256,
      sourceArtworkSha256: expected.artworkSha256,
      sourceFrameSha256s: [...expected.frameSha256s],
      variantSha256s: [...expected.variantSha256s],
    });
    entries.push({
      candidateId: entry.id,
      lemma: entry.lemma,
      meaningRu: entry.meaningRu,
      status: 'approved',
      scene: {
        id: entry.sceneId,
        revision: entry.sceneRevision,
        configSha256: SCENE_CONFIG_SHA256,
      },
      poster: {
        path: staticPoster.path,
        sha256: expected.posterSha256,
        width: 512,
        height: 512,
      },
      sourceArtwork: {
        path: entry.sourceArtworkPath,
        sha256: expected.artworkSha256,
      },
      quality: {
        webpQuality: 0.82,
        sourceMasterPx: 1024,
        generatedByUpscaling: false,
      },
      playback: {
        posterFirst: true,
        autoplayDelayMs: 400,
        frameDurationsMs: [...EXPECTED_DURATIONS],
        transitionDurationMs: 1500,
        terminalHoldMs: 1400,
        loopCount: 1,
        reducedMotionPolicy: 'poster-only; no automatic resume',
        hiddenOrInactivePolicy: 'stop; no automatic resume',
        stopPolicy: 'return to the static poster',
        replayPolicy: 'user action only',
        quizPolicy: 'poster until answer reveal',
      },
      variants: entry.prototypes.raster.map((variant) => ({
        path: `assets/animations/webp/${entry.id}-${variant.width}-q82-one-shot.webp`,
        format: 'image/webp',
        sha256: variant.sha256,
        bytes: variant.bytes,
        width: variant.width,
        height: variant.height,
        frameCount: 4,
        frameDurationsMs: [...EXPECTED_DURATIONS],
        durationMs: 2900,
        transitionDurationMs: 1500,
        terminalHoldMs: 1400,
        loopCount: 1,
        quality: 0.82,
      })),
    });
    assert.ok(reviewEntry, `${entry.id}: historic review metadata remains present`);
  }

  return {
    sourceManifest: manifest,
    sourceManifestBytes: sourceBytes,
    staticBytes,
    configBytes,
    reviewInputs,
    entries,
    files,
  };
}

function assertReviewBindsCurrentCandidates(root, review, candidateBundle) {
  const validateReview = compileSchema(root, reviewSchemaPath);
  assertSchema(validateReview, review, 'Task 004C SHA-bound Review');
  assert.equal(review.candidateManifestPath, SOURCE_MANIFEST_PATH);
  assert.equal(review.candidateManifestSha256, sha256(candidateBundle.sourceManifestBytes));
  assert.equal(review.sceneConfigSha256, sha256(candidateBundle.configBytes));
  assert.equal(review.staticManifestSha256, sha256(candidateBundle.staticBytes));
  assert.deepEqual(review.entries, candidateBundle.reviewInputs,
    'Task 004C Review binds both posters, all six variants and all eight source frames');
}

export function createAnimatedWebpImportPlan({ root = REPO_ROOT, review, reviewBytes } = {}) {
  const candidateBundle = validateB11Source(root);
  const reviewValue = Buffer.isBuffer(review) ? JSON.parse(review.toString('utf8')) : review;
  const actualReviewBytes = reviewBytes
    ?? (Buffer.isBuffer(review) ? review : reviewValue ? Buffer.from(`${JSON.stringify(reviewValue, null, 2)}\n`) : null);
  assert.ok(reviewValue && actualReviewBytes, 'a separate Task 004C SHA-bound ACCEPT Review is required before import');
  assertReviewBindsCurrentCandidates(root, reviewValue, candidateBundle);

  const manifest = {
    schemaVersion: 1,
    kind: 'approved-animated-webp-manifest',
    staticManifestSha256: sha256(candidateBundle.staticBytes),
    sourceManifestSha256: sha256(candidateBundle.sourceManifestBytes),
    review: {
      status: 'ACCEPT',
      path: REVIEW_PATH,
      documentSha256: sha256(actualReviewBytes),
      reviewedHead: reviewValue.reviewedHead,
    },
    entries: candidateBundle.entries,
  };
  const validateManifest = compileSchema(root, animationSchemaPath);
  assertSchema(validateManifest, manifest, 'generated Animated WebP manifest');
  const files = candidateBundle.files.map((file) => ({
    ...file,
    destination: `${OUTPUT_DIR}/ew-${file.sourcePath.match(/ew-(011[78])-/u)?.[1]}-${file.width}-q82-one-shot.webp`,
  }));
  assert.equal(files.length, 6, 'import plan contains exactly six reviewed raster variants');
  assert.equal(new Set(files.map((file) => file.destination)).size, 6, 'import destinations are unique');
  return Object.freeze({ manifest, manifestPath: IMPORTED_MANIFEST_PATH, files: Object.freeze(files) });
}

function writeAtomically(destination, bytes) {
  mkdirSync(dirname(destination), { recursive: true });
  const temporary = `${destination}.tmp-${process.pid}-${Date.now()}`;
  writeFileSync(temporary, bytes, { flag: 'wx' });
  renameSync(temporary, destination);
}

export function importApprovedAnimatedWebp({ root = REPO_ROOT, reviewPath = REVIEW_PATH, dryRun = false } = {}) {
  assert.equal(reviewPath, REVIEW_PATH, `Review must use the exact gate path ${REVIEW_PATH}`);
  const reviewBytes = readBytes(root, reviewPath);
  const review = JSON.parse(reviewBytes.toString('utf8'));
  const plan = createAnimatedWebpImportPlan({ root, review, reviewBytes });
  const manifestPath = pathInside(root, plan.manifestPath);
  const existingManifest = existsSync(manifestPath)
    ? readFileSync(manifestPath)
    : null;
  if (existingManifest) {
    assert.deepEqual(JSON.parse(existingManifest.toString('utf8')), plan.manifest,
      'existing Animated WebP manifest differs; importer refuses overwrite');
  }

  for (const file of plan.files) {
    const destination = pathInside(root, file.destination);
    if (!existsSync(destination)) continue;
    const existingBytes = readFileSync(destination);
    assert.equal(sha256(existingBytes), file.sha256,
      `existing destination ${file.destination} differs; importer refuses overwrite`);
  }
  if (dryRun) {
    return { dryRun: true, manifestPath: plan.manifestPath, destinations: plan.files.map((file) => file.destination) };
  }

  for (const file of plan.files) {
    const destination = pathInside(root, file.destination);
    if (!existsSync(destination)) writeAtomically(destination, file.bytes);
  }
  if (!existingManifest) {
    writeAtomically(manifestPath, Buffer.from(`${JSON.stringify(plan.manifest, null, 2)}\n`));
  }
  return { dryRun: false, manifestPath: plan.manifestPath, destinations: plan.files.map((file) => file.destination) };
}

export function validateAnimatedWebpImportState({ root = REPO_ROOT } = {}) {
  const candidateBundle = validateB11Source(root);
  const reviewPath = pathInside(root, REVIEW_PATH);
  const importedManifestPath = pathInside(root, IMPORTED_MANIFEST_PATH);
  const outputPaths = candidateBundle.files.map((file) => {
    const width = file.width;
    const entryId = EXPECTED_IDS.find((id) => file.sourcePath.includes(id));
    return pathInside(root, `${OUTPUT_DIR}/${entryId}-${width}-q82-one-shot.webp`);
  });
  const hasReview = existsSync(reviewPath);
  const hasManifest = existsSync(importedManifestPath);
  const hasOutput = outputPaths.some((path) => existsSync(path));
  assert.ok(!hasManifest || hasReview, 'an imported manifest requires its separate SHA-bound Review');
  assert.ok(hasManifest || !hasOutput, 'animated WebP output files exist without an approved import manifest');
  if (!hasReview) {
    return {
      status: 'candidate-validated-import-gate-closed',
      sourceManifestSha256: sha256(candidateBundle.sourceManifestBytes),
      currentStaticManifestSha256: sha256(candidateBundle.staticBytes),
      reviewedVariants: candidateBundle.files.length,
      importedFiles: [],
      reviewSha256: '',
      imported: false,
    };
  }

  const reviewBytes = readFileSync(reviewPath);
  const review = JSON.parse(reviewBytes.toString('utf8'));
  if (!hasManifest) {
    const plan = createAnimatedWebpImportPlan({ root, review, reviewBytes });
    return {
      status: 'sha-bound-review-accepted-import-not-run',
      sourceManifestSha256: sha256(candidateBundle.sourceManifestBytes),
      currentStaticManifestSha256: sha256(candidateBundle.staticBytes),
      reviewedVariants: candidateBundle.files.length,
      importedFiles: [],
      reviewSha256: sha256(reviewBytes),
      imported: false,
      importManifestPath: plan.manifestPath,
    };
  }
  const plan = createAnimatedWebpImportPlan({ root, review, reviewBytes });
  assert.ok(hasManifest, 'approved import manifest is present');
  assert.deepEqual(JSON.parse(readFileSync(importedManifestPath, 'utf8')), plan.manifest,
    'imported manifest exactly matches the SHA-bound candidate plan');
  for (const file of plan.files) {
    const bytes = readBytes(root, file.destination);
    assert.equal(bytes.length, file.bytes.length, `${file.destination}: imported byte count`);
    assert.equal(sha256(bytes), file.sha256, `${file.destination}: imported SHA-256`);
  }
  return {
    status: 'sha-bound-import-validated',
    sourceManifestSha256: sha256(candidateBundle.sourceManifestBytes),
    currentStaticManifestSha256: sha256(candidateBundle.staticBytes),
    reviewedVariants: candidateBundle.files.length,
    importedFiles: plan.files.map((file) => ({ path: file.destination.replace(/^app\/public\//u, ''), sha256: file.sha256 })),
    reviewSha256: sha256(reviewBytes),
    imported: true,
  };
}

function runCli() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const reviewArg = args.find((arg) => arg.startsWith('--review='));
  const reviewPath = reviewArg?.slice('--review='.length) ?? REVIEW_PATH;
  const result = importApprovedAnimatedWebp({ reviewPath, dryRun });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    runCli();
  } catch (error) {
    process.stderr.write(`Animated WebP import blocked: ${error.message}\n`);
    process.exitCode = 1;
  }
}
