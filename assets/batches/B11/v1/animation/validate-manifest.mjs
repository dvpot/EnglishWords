import assert from 'node:assert/strict';
import Ajv2020 from 'ajv/dist/2020.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectAnimatedWebp, readWebpChunks } from '../../../../../scripts/animation-webp.mjs';

const animationDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(animationDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const readJson = (path) => JSON.parse(readFileSync(resolve(rootDir, path), 'utf8'));
const bytes = (path) => readFileSync(resolve(rootDir, path));
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const manifestPath = 'assets/batches/B11/v1/animation/manifest.json';
const schema = readJson('assets/batches/B11/v1/animation/manifest.schema.json');
const manifest = readJson(manifestPath);
const v2Schema = readJson('assets/animation-pilot/v2/manifest.schema.json');
const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addFormat('date-time', { type: 'string', validate: (value) => /T.*(?:Z|[+-][0-9]{2}:[0-9]{2})$/.test(value) && !Number.isNaN(Date.parse(value)) });
const b11Entry = structuredClone(v2Schema.$defs.entry);
b11Entry.properties.id = { enum: ['ew-0117', 'ew-0118'] };
b11Entry.properties.sceneConfigPath = { const: 'assets/batches/B11/v1/animation/scene-config.json' };
const b11Schema = structuredClone(schema);
b11Schema.$defs = { ...v2Schema.$defs, entry: b11Entry };
b11Schema.properties.entries.items = { $ref: '#/$defs/entry' };
const validateManifest = ajv.compile(b11Schema);
assert.ok(validateManifest(manifest), JSON.stringify(validateManifest.errors, null, 2));

const v2EntryValidator = ajv.compile({ $schema: 'https://json-schema.org/draft/2020-12/schema', $defs: { ...v2Schema.$defs, entry: b11Entry }, $ref: '#/$defs/entry' });
const expectedIds = ['ew-0117', 'ew-0118'];
assert.deepEqual(manifest.entries.map(({ id }) => id), expectedIds, 'B11 animation manifest must contain only fast and slow');
for (const entry of manifest.entries) assert.ok(v2EntryValidator(entry), `${entry.id}: ${JSON.stringify(v2EntryValidator.errors)}`);

const productionStaticBytes = bytes('data/content/assets-v1.json');
const productionStatic = JSON.parse(productionStaticBytes.toString('utf8'));
const staticCandidateManifestBytes = bytes('assets/batches/B11/v1/manifest.json');
const staticCandidateManifest = JSON.parse(staticCandidateManifestBytes.toString('utf8'));
const staticCandidates = new Map(staticCandidateManifest.candidates.map((candidate) => [candidate.id, candidate]));
const productionAnimation = readJson('data/content/animations-v1.json');
assert.equal(sha256(productionStaticBytes), manifest.baseline.staticManifestSha256, 'production static baseline SHA');
assert.equal(sha256(staticCandidateManifestBytes), manifest.baseline.staticCandidateManifestSha256, 'static candidate manifest SHA');
assert.equal(productionStatic.assets.filter((asset) => asset.status === 'approved').length, 123, 'approved production count includes the four imported B11 posters');
assert.equal(productionStatic.assets.filter((asset) => asset.status === 'planned').length, 27, 'planned production count is unchanged outside B11');
assert.ok(!productionAnimation.entries.some((entry) => expectedIds.includes(entry.candidateId)), 'B11 candidates are not imported into production animation manifest');
assert.deepEqual(manifest.entries.flatMap((entry) => entry.prototypes.raster.map((variant) => variant.width)), [512, 768, 1024, 512, 768, 1024]);

const configBytes = bytes('assets/batches/B11/v1/animation/scene-config.json');
const config = JSON.parse(configBytes.toString('utf8'));
assert.equal(config.scenes.length, 2, 'only fast and slow scene config entries');
const staticResults = readJson('assets/batches/B11/v1/qa/preparation-results.json');
const motionReview = readJson('assets/batches/B11/v1/animation/review-decision.json');
const staticResultById = new Map(staticResults.candidates.map((candidate) => [candidate.id, candidate]));
const motionReviewById = new Map(motionReview.entries.map((decision) => [decision.id, decision]));
const allVariantHashes = [];
const allFrameHashes = [];

assert.equal(staticCandidateManifest.independentReview.status, 'accepted', 'static independent Review is complete');
assert.equal(staticCandidateManifest.staticOwnerDecision.status, 'approved', 'static owner SHA approval is recorded');
assert.equal(manifest.staticGate.status, 'approved-static-poster-imported', 'approved static posters were imported');
assert.equal(manifest.motionGate.status, 'accepted', 'delegated motion Review is complete');
assert.equal(manifest.motionGate.reviewer, motionReview.reviewer);
assert.equal(manifest.motionGate.reviewedHead, motionReview.reviewedHead);
assert.equal(manifest.motionGate.reviewDocument, motionReview.reviewDocument);
assert.equal(motionReview.status, 'accepted');
assert.equal(motionReview.entries.length, 2, 'motion review covers exactly fast and slow');
const motionReviewDocument = readFileSync(resolve(rootDir, motionReview.reviewDocument), 'utf8');

for (const entry of manifest.entries) {
  const candidate = staticCandidates.get(entry.id);
  const staticResult = staticResultById.get(entry.id);
  assert.ok(candidate && staticResult, `${entry.id}: static poster candidate exists`);
  assert.equal(candidate.ownerReview.status, 'approved', `${entry.id}: exact static poster SHA is owner-approved`);
  assert.equal(entry.poster.authority, 'generated-candidate');
  assert.equal(entry.poster.path, candidate.webp.output, `${entry.id}: motion poster path binds exact static candidate`);
  assert.equal(entry.poster.sha256, candidate.webp.sha256, `${entry.id}: motion poster SHA binds exact static candidate`);
  assert.equal(sha256(bytes(entry.poster.path)), entry.poster.sha256, `${entry.id}: poster bytes match recorded SHA`);
  assert.equal(entry.poster.bytes, staticResult.webp.bytes, `${entry.id}: poster size matches static result`);
  assert.equal(entry.sourceArtworkPath, candidate.master.path, `${entry.id}: animation uses the B11 master`);
  assert.equal(entry.sourceArtworkSha256, candidate.master.sha256, `${entry.id}: master SHA binding`);
  assert.equal(entry.sceneConfigPath, 'assets/batches/B11/v1/animation/scene-config.json');
  assert.equal(entry.sceneConfigSha256, sha256(configBytes), `${entry.id}: scene config SHA`);
  const decision = motionReviewById.get(entry.id);
  assert.ok(decision, `${entry.id}: separate motion decision exists`);
  assert.equal(decision.decision, 'ACCEPT', `${entry.id}: delegated motion Review decision`);
  assert.equal(decision.posterSha256, entry.poster.sha256, `${entry.id}: decision binds exact poster SHA`);
  assert.equal(decision.previewSha256, sha256(bytes(decision.previewPath)), `${entry.id}: review preview SHA`);
  assert.equal(decision.sceneConfigSha256, entry.sceneConfigSha256, `${entry.id}: decision binds scene config SHA`);
  assert.deepEqual(decision.rasterSha256s, entry.prototypes.raster.map(({ sha256 }) => sha256), `${entry.id}: decision binds all raster variants`);
  for (const hash of [decision.posterSha256, decision.previewSha256, decision.sceneConfigSha256, ...decision.rasterSha256s]) {
    assert.ok(motionReviewDocument.includes(`\`${hash}\``), `${entry.id}: review document records exact SHA ${hash}`);
  }
  assert.ok(!entry.poster.path.startsWith('app/public/'), `${entry.id}: candidate poster remains outside production`);
  assert.ok(!entry.prototypes.raster.some(({ path }) => path.startsWith('app/public/')), `${entry.id}: motion files remain outside production`);
  assert.deepEqual(entry.prototypes.raster.map(({ width }) => width), [512, 768, 1024], `${entry.id}: selected sizes`);
  assert.equal(entry.prototypes.raster[0].quality, 0.82, `${entry.id}: q82`);
  assert.deepEqual(entry.prototypes.raster[0].frameDurationsMs, [400, 500, 600, 1400], `${entry.id}: one-shot timing`);
  assert.equal(entry.prototypes.raster[0].transitionDurationMs, 1500, `${entry.id}: transition duration`);
  assert.equal(entry.prototypes.raster[0].terminalHoldMs, 1400, `${entry.id}: terminal hold`);
  assert.equal(entry.prototypes.raster[0].loopCount, 1, `${entry.id}: one play through`);

  for (const variant of entry.prototypes.raster) {
    const variantBytes = bytes(variant.path);
    const info = inspectAnimatedWebp(variantBytes);
    assert.equal(variantBytes.length, variant.bytes, `${entry.id} ${variant.width}: recorded bytes`);
    assert.equal(sha256(variantBytes), variant.sha256, `${entry.id} ${variant.width}: SHA`);
    assert.equal(info.width, variant.width, `${entry.id} ${variant.width}: decoded width`);
    assert.equal(info.height, variant.height, `${entry.id} ${variant.width}: decoded height`);
    assert.equal(info.frameCount, 4, `${entry.id} ${variant.width}: frame count`);
    assert.deepEqual(info.durations, [400, 500, 600, 1400], `${entry.id} ${variant.width}: frame durations`);
    assert.equal(info.durationMs, 2900, `${entry.id} ${variant.width}: animation duration`);
    assert.equal(info.loopCount, 1, `${entry.id} ${variant.width}: one-shot loop count`);
    assert.ok(variant.bytes < 500000, `${entry.id} ${variant.width}: under owner-approved raster budget`);
    const chunks = readWebpChunks(variantBytes).map(({ fourcc }) => fourcc);
    assert.ok(!chunks.some((kind) => ['ICCP', 'EXIF', 'XMP '].includes(kind)), `${entry.id} ${variant.width}: no metadata chunks`);
    allVariantHashes.push(variant.sha256);
  }
  for (const frame of entry.prototypes.sourceFrames) {
    const frameBytes = bytes(frame.path);
    assert.equal(frameBytes.length, frame.bytes, `${entry.id}: frame byte count`);
    assert.equal(sha256(frameBytes), frame.sha256, `${entry.id}: frame SHA`);
    assert.equal(frame.width, 512);
    assert.equal(frame.height, 512);
    assert.ok(!frame.path.startsWith('app/public/'));
    allFrameHashes.push(frame.sha256);
  }
}

assert.equal(new Set(allVariantHashes).size, allVariantHashes.length, 'all animation WebP SHAs are unique');
assert.equal(new Set(allFrameHashes).size, allFrameHashes.length, 'all source frame SHAs are unique');
assert.equal(manifest.staticGate.imported, true, 'approved static posters are imported');
assert.equal(manifest.motionGate.imported, false, 'Animated WebP remains outside production pending format support');
assert.equal(manifest.motionGate.productionRuntimeIntegrated, false, 'no runtime integration');
assert.match(manifest.motionGate.importBlocker, /Animated WebP is not supported/u, 'format blocker is documented');
console.log(JSON.stringify({
  manifest: manifestPath,
  schema: 'B11 manifest schema plus shared v2 entry schema',
  ids: expectedIds,
  rasterVariants: allVariantHashes.length,
  sourceFrames: allFrameHashes.length,
  productionBaseline: { approved: 123, planned: 27, staticManifestSha256: manifest.baseline.staticManifestSha256 },
  staticPostersImported: true,
  animatedWebpImported: false,
}, null, 2));
