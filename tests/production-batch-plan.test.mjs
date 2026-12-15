import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { validateBatchCandidateManifest } from '../scripts/import-approved-batch-assets.mjs';
import { validateBatchManifestAgainstPlan, validateProductionBatchPlan } from '../scripts/production-batch-plan.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const projection = JSON.parse(readFileSync(resolve(root, 'data/content/production-batches-v1.json'), 'utf8'));
const catalog = JSON.parse(readFileSync(resolve(root, 'data/content/starter-v1.json'), 'utf8'));
const pilotManifest = JSON.parse(readFileSync(resolve(root, 'data/content/pilot-assets-v1.json'), 'utf8'));
const productionPlanText = readFileSync(resolve(root, 'docs/content/PRODUCTION_PLAN.md'), 'utf8');

function realBatchManifests() {
  const batchesRoot = resolve(root, 'assets/batches');
  return readdirSync(batchesRoot, { withFileTypes: true })
    .filter((batch) => batch.isDirectory())
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((batch) => readdirSync(resolve(batchesRoot, batch.name), { withFileTypes: true })
      .filter((revision) => revision.isDirectory() && /^v[1-9][0-9]*$/u.test(revision.name))
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((revision) => {
        const batchId = batch.name;
        const revisionId = revision.name.slice(1);
        const manifest = JSON.parse(readFileSync(resolve(batchesRoot, batchId, revision.name, 'manifest.json'), 'utf8'));
        return { batchId, revision: revisionId, manifest };
      }));
}

function pendingOwnerReview(manifest) {
  const pending = structuredClone(manifest);
  for (const candidate of pending.candidates) {
    candidate.status = 'candidate-pending-owner-review';
    candidate.ownerReview = {
      status: 'pending',
      reviewedFilePath: null,
      reviewedFileSha256: null,
      reviewer: null,
      reviewedAt: null,
      decisionDocument: null,
      notes: null,
    };
  }
  return pending;
}

test('machine-readable plan exactly matches all documented batches, pilots, and catalog categories', () => {
  const plannedBatches = validateProductionBatchPlan({ projection, catalog, productionPlanText, pilotManifest });
  assert.equal(plannedBatches.size, 14);
  assert.equal([...plannedBatches.values()].reduce((count, batch) => count + batch.ids.length, 0), 142);
});

test('positive B02 fixture allows a partial planned home batch', () => {
  const plannedBatches = validateProductionBatchPlan({ projection, catalog, productionPlanText, pilotManifest });
  const candidates = ['ew-0011', 'ew-0016'].map((id) => ({ id }));
  assert.deepEqual(validateBatchManifestAgainstPlan({ batchId: 'B02', batchName: 'home', candidates }, 'B02', plannedBatches, catalog).ids.slice(0, 2), ['ew-0011', 'ew-0012']);
});

test('batch manifest rejects a candidate assigned to another batch', () => {
  const plannedBatches = validateProductionBatchPlan({ projection, catalog, productionPlanText, pilotManifest });
  assert.throws(
    () => validateBatchManifestAgainstPlan({ batchId: 'B02', batchName: 'home', candidates: [{ id: 'ew-0001' }] }, 'B02', plannedBatches, catalog),
    /not a planned member of batch B02/u,
  );
});

test('plan validator rejects a changed documentary membership', () => {
  assert.throws(
    () => validateProductionBatchPlan({ projection, catalog, productionPlanText: productionPlanText.replace('0001, 0002, 0003', '0011, 0002, 0003'), pilotManifest }),
    /does not match PRODUCTION_PLAN.md/u,
  );
});

test('plan validator rejects an ID duplicated between complete batches', () => {
  const changedProjection = structuredClone(projection);
  changedProjection.batches[1].ids[0] = 'ew-0001';
  const changedDocument = productionPlanText.replace(
    /\| B02 \| home \| 10 \| ([^|]+) \|/u,
    (line, ids) => `| B02 | home | 10 | ${ids.replace('0011', '0001')} |`,
  );
  assert.throws(
    () => validateProductionBatchPlan({ projection: changedProjection, catalog, productionPlanText: changedDocument, pilotManifest }),
    /production plan asset IDs across batches contains duplicate/u,
  );
});

test('plan validator rejects an omitted catalog ID from the complete plan', () => {
  const changedProjection = structuredClone(projection);
  changedProjection.batches[1].ids.pop();
  const changedDocument = productionPlanText.replace(
    /\| B02 \| home \| 10 \| ([^|]+) \|/u,
    (_, ids) => `| B02 | home | 9 | ${ids.replace(/, 0020$/u, '')} |`,
  );
  assert.throws(
    () => validateProductionBatchPlan({ projection: changedProjection, catalog, productionPlanText: changedDocument, pilotManifest }),
    /complete production plan does not cover the catalog exactly/u,
  );
});

test('plan validator rejects a category mismatch against the catalog', () => {
  const changedCatalog = structuredClone(catalog);
  changedCatalog.entries.find(({ id }) => id === 'ew-0011').category = 'people';
  assert.throws(
    () => validateProductionBatchPlan({ projection, catalog: changedCatalog, productionPlanText, pilotManifest }),
    /catalog category does not match planned batch B02/u,
  );
});

test('real reviewed batch candidates pass importer preflight while owner decisions are pending', async () => {
  const batches = realBatchManifests();
  assert.ok(batches.some(({ batchId }) => batchId === 'B03'), 'B03 must be covered by the live batch preflight');

  for (const { batchId, revision, manifest } of batches) {
    const pendingManifest = pendingOwnerReview(manifest);
    assert.deepEqual(
      await validateBatchCandidateManifest({ rootDir: root, batchId, revision, batchManifest: pendingManifest }),
      { batchId, revision, validated: manifest.candidates.map(({ id }) => id) },
      `${batchId} v${revision} should be suitable for the existing importer before owner approval`,
    );
  }
});

test('real candidate preflight accepts a pending independent review without approval metadata', async () => {
  const batch = realBatchManifests().find(({ batchId }) => batchId === 'B03');
  assert.ok(batch, 'B03 manifest must be available for pre-review regression checks');
  const pendingManifest = pendingOwnerReview(batch.manifest);
  pendingManifest.independentReview = {
    status: 'pending',
    reviewer: 'ChatGPT',
    reviewedHead: null,
    reviewPackage: 'docs/content/B03_REVIEW.md',
    candidates: [],
  };

  assert.deepEqual(
    await validateBatchCandidateManifest({ ...batch, rootDir: root, batchManifest: pendingManifest }),
    { batchId: batch.batchId, revision: batch.revision, validated: batch.manifest.candidates.map(({ id }) => id) },
  );
});

test('real batch preflight rejects an incorrect category and missing WebP dimensions', async () => {
  const batch = realBatchManifests().find(({ batchId }) => batchId === 'B03');
  assert.ok(batch, 'B03 manifest must be available for regression checks');

  const wrongCategory = pendingOwnerReview(batch.manifest);
  wrongCategory.batchName = 'home';
  await assert.rejects(
    validateBatchCandidateManifest({ ...batch, rootDir: root, batchManifest: wrongCategory }),
    /batch manifest category or identity does not match planned batch B03/u,
  );

  const missingDimensions = pendingOwnerReview(batch.manifest);
  delete missingDimensions.candidates[0].assets.reviewWebp.width;
  delete missingDimensions.candidates[0].assets.reviewWebp.height;
  await assert.rejects(
    validateBatchCandidateManifest({ ...batch, rootDir: root, batchManifest: missingDimensions }),
    /candidate metadata or WebP declaration is incomplete/u,
  );
});
