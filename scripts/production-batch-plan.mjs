const ASSET_ID = /^ew-[0-9]{4}$/u;

function assertUnique(values, label) {
  if (new Set(values).size !== values.length) throw new Error(`${label} contains duplicate values`);
}

function toIdList(cell) {
  return cell.split(',').map((value) => value.trim()).filter(Boolean).map((suffix) => {
    if (!/^[0-9]{4}$/u.test(suffix)) throw new Error(`production plan contains an invalid ID suffix: ${suffix}`);
    return `ew-${suffix}`;
  });
}

function parseProductionPlan(documentText) {
  const rows = [];
  for (const line of documentText.split(/\r?\n/u)) {
    const match = line.match(/^\|\s*(B[0-9]{2})\s*\|\s*([^|]+?)\s*\|\s*([0-9]+)\s*\|\s*([^|]+?)\s*\|\s*$/u);
    if (!match) continue;
    rows.push({ batchId: match[1], category: match[2].trim(), count: Number(match[3]), ids: toIdList(match[4]) });
  }
  return rows;
}

export function validateProductionBatchPlan({ projection, catalog, productionPlanText, pilotManifest }) {
  if (projection?.schemaVersion !== 1 || !Array.isArray(projection.batches) || !Array.isArray(projection.pilotIds)) {
    throw new Error('machine-readable production batch plan is invalid');
  }
  if (!Array.isArray(catalog?.entries) || !Array.isArray(pilotManifest?.assets)) {
    throw new Error('catalog or pilot asset manifest is invalid for production plan validation');
  }

  const projectionBatchIds = projection.batches.map(({ batchId }) => batchId);
  assertUnique(projectionBatchIds, 'production batch IDs');
  const planRows = parseProductionPlan(productionPlanText);
  if (planRows.length !== projection.batches.length) {
    throw new Error('machine-readable production batch count does not match PRODUCTION_PLAN.md');
  }
  const documentByBatch = new Map(planRows.map((row) => [row.batchId, row]));
  assertUnique(planRows.map(({ batchId }) => batchId), 'PRODUCTION_PLAN.md batch IDs');

  const allBatchIds = [];
  for (const batch of projection.batches) {
    if (typeof batch.batchId !== 'string' || !/^B[0-9]{2}$/u.test(batch.batchId)
      || typeof batch.category !== 'string' || !batch.category.trim()
      || !Array.isArray(batch.ids) || batch.ids.length === 0 || batch.ids.some((id) => !ASSET_ID.test(id))) {
      throw new Error(`machine-readable production batch ${batch.batchId ?? '(unknown)'} is invalid`);
    }
    assertUnique(batch.ids, `${batch.batchId} planned IDs`);
    allBatchIds.push(...batch.ids);

    const documentRow = documentByBatch.get(batch.batchId);
    if (!documentRow || documentRow.category !== batch.category || documentRow.count !== batch.ids.length
      || documentRow.ids.length !== batch.ids.length || documentRow.ids.some((id, index) => id !== batch.ids[index])) {
      throw new Error(`${batch.batchId} machine-readable membership/category does not match PRODUCTION_PLAN.md`);
    }
  }
  if (planRows.some(({ batchId }) => !projectionBatchIds.includes(batchId))) {
    throw new Error('PRODUCTION_PLAN.md contains a batch absent from the machine-readable plan');
  }
  assertUnique(allBatchIds, 'production plan asset IDs across batches');

  const catalogIds = catalog.entries.map(({ id }) => id);
  assertUnique(catalogIds, 'catalog IDs');
  const pilotIds = projection.pilotIds;
  if (pilotIds.some((id) => !ASSET_ID.test(id))) throw new Error('production plan contains an invalid pilot ID');
  assertUnique(pilotIds, 'production plan pilot IDs');
  const pilotManifestIds = pilotManifest.assets.map(({ id }) => id);
  assertUnique(pilotManifestIds, 'pilot manifest IDs');
  if (pilotIds.length !== pilotManifestIds.length || pilotIds.some((id, index) => id !== pilotManifestIds[index])) {
    throw new Error('machine-readable pilot IDs do not match the pilot asset manifest');
  }
  if (pilotIds.some((id) => allBatchIds.includes(id))) throw new Error('production plan includes a pilot ID in a production batch');

  const plannedIds = [...pilotIds, ...allBatchIds];
  assertUnique(plannedIds, 'complete production plan IDs');
  if (plannedIds.length !== catalogIds.length || catalogIds.some((id) => !plannedIds.includes(id))) {
    throw new Error('complete production plan does not cover the catalog exactly');
  }
  const catalogById = new Map(catalog.entries.map((entry) => [entry.id, entry]));
  for (const batch of projection.batches) {
    for (const id of batch.ids) {
      if (catalogById.get(id)?.category !== batch.category) {
        throw new Error(`${id} catalog category does not match planned batch ${batch.batchId}`);
      }
    }
  }
  return new Map(projection.batches.map((batch) => [batch.batchId, batch]));
}

export function validateBatchManifestAgainstPlan(batchManifest, batchId, plannedBatches, catalog) {
  const plannedBatch = plannedBatches.get(batchId);
  if (!plannedBatch) throw new Error(`unknown production batch ${batchId}`);
  if (batchManifest?.batchId !== batchId || batchManifest.batchName !== plannedBatch.category) {
    throw new Error(`batch manifest category or identity does not match planned batch ${batchId}`);
  }
  if (!Array.isArray(batchManifest.candidates) || batchManifest.candidates.length === 0) {
    throw new Error('batch manifest must contain at least one candidate');
  }
  const ids = batchManifest.candidates.map(({ id }) => id);
  assertUnique(ids, `${batchId} manifest candidate IDs`);
  const catalogById = new Map(catalog.entries.map((entry) => [entry.id, entry]));
  for (const id of ids) {
    if (!plannedBatch.ids.includes(id)) throw new Error(`${id} is not a planned member of batch ${batchId}`);
    if (catalogById.get(id)?.category !== plannedBatch.category) {
      throw new Error(`${id} catalog category does not match planned batch ${batchId}`);
    }
  }
  return plannedBatch;
}
