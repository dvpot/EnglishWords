import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { validateBatchManifestAgainstPlan, validateProductionBatchPlan } from '../scripts/production-batch-plan.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const projection = JSON.parse(readFileSync(resolve(root, 'data/content/production-batches-v1.json'), 'utf8'));
const catalog = JSON.parse(readFileSync(resolve(root, 'data/content/starter-v1.json'), 'utf8'));
const pilotManifest = JSON.parse(readFileSync(resolve(root, 'data/content/pilot-assets-v1.json'), 'utf8'));
const productionPlanText = readFileSync(resolve(root, 'docs/content/PRODUCTION_PLAN.md'), 'utf8');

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
