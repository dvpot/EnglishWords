import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { decodeWebpBuffers } from './webp-decoder.mjs';
import { assertSafeDirectory, isWithin, resolveRegularFile, sha256 } from './pilot-assets.mjs';
import { inspectWebp } from './content-validation.mjs';
import { validateBatchManifestAgainstPlan, validateProductionBatchPlan } from './production-batch-plan.mjs';

const projectRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const HASH_PATTERN = /^[a-f0-9]{64}$/u;
const REVIEW_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/u;
const MAX_ASSET_BYTES = 100 * 1024;

function lstatExists(path) {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

function readJson(rootDir, relativePath, allowedDirectory) {
  const path = resolveRegularFile(rootDir, relativePath, allowedDirectory);
  return JSON.parse(readFileSync(path, 'utf8'));
}

function assertUnique(values, label) {
  if (new Set(values).size !== values.length) throw new Error(`${label} contains duplicate values`);
}

function pngDimensions(bytes, label) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error(`${label} is not a PNG with an IHDR chunk`);
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function validateBatchIdentity(batchManifest, batchId, revision, { allowPendingIndependentReview = false } = {}) {
  if (batchManifest?.schemaVersion !== 1 || batchManifest.batchId !== batchId || String(batchManifest.revision) !== revision) {
    throw new Error('batch manifest identity does not match the requested batch and revision');
  }
  if (!Array.isArray(batchManifest.candidates) || batchManifest.candidates.length === 0) {
    throw new Error('batch manifest must contain at least one candidate');
  }
  if (!['generate', 'programmatic', 'manual'].includes(batchManifest.generator?.mode)
    || typeof batchManifest.generator?.tool !== 'string' || !batchManifest.generator.tool.trim()
    || typeof batchManifest.generator?.version !== 'string' || !batchManifest.generator.version.trim()) {
    throw new Error('batch generator provenance is incomplete');
  }

  const review = batchManifest.independentReview;
  if (review?.status === 'accepted' && typeof review.reviewer === 'string' && review.reviewer.trim()
    && typeof review.reviewedHead === 'string' && /^[a-f0-9]{40}$/u.test(review.reviewedHead)
    && typeof review.reviewDocument === 'string' && review.reviewDocument.startsWith('codex/reviews/')
    && Array.isArray(review.candidates) && review.candidates.length > 0) {
    return;
  }
  if (allowPendingIndependentReview && review?.status === 'pending'
    && typeof review.reviewer === 'string' && review.reviewer.trim()
    && review.reviewedHead === null
    && typeof review.reviewPackage === 'string' && review.reviewPackage.startsWith('docs/content/')
    && Array.isArray(review.candidates) && review.candidates.length === 0) {
    return;
  }
  throw new Error('batch must record an accepted independent review');
}

function assertDecisionTableRow(documentText, id, hash, label) {
  const expectedId = `| ${id} |`;
  const expectedHash = `\`${hash}\``;
  const matchingRow = documentText.split(/\r?\n/u).find((line) => line.includes(expectedId) && line.includes(expectedHash));
  if (!matchingRow) throw new Error(`${label} does not record the approved SHA-256 for ${id}`);
}

function validateCatalogAndManifest(catalog, productionManifest) {
  if (!Array.isArray(catalog?.entries) || !Array.isArray(productionManifest?.assets)) {
    throw new Error('catalog or production asset manifest is invalid');
  }
  const catalogIds = catalog.entries.map(({ id }) => id);
  const productionIds = productionManifest.assets.map(({ id }) => id);
  const productionPaths = productionManifest.assets.map(({ path }) => path);
  assertUnique(catalogIds, 'catalog IDs');
  assertUnique(productionIds, 'production manifest IDs');
  assertUnique(productionPaths, 'production manifest paths');
  if (catalogIds.length !== productionIds.length || catalogIds.some((id) => !productionIds.includes(id))) {
    throw new Error('catalog and production manifest do not contain the same IDs');
  }
  return {
    catalogById: new Map(catalog.entries.map((entry) => [entry.id, entry])),
    productionById: new Map(productionManifest.assets.map((asset) => [asset.id, asset])),
  };
}

function validateReviewAndCandidateIndex(rootDir, batchManifest, batchRoot, { allowPendingReview = false } = {}) {
  const candidates = batchManifest.candidates;
  const candidateIds = candidates.map(({ id }) => id);
  assertUnique(candidateIds, 'batch candidate IDs');
  if (candidateIds.some((id) => typeof id !== 'string' || !/^ew-[0-9]{4,}$/u.test(id))) {
    throw new Error('batch contains an invalid catalog asset ID');
  }

  const review = batchManifest.independentReview;
  const reviewRows = review?.candidates;
  if (!Array.isArray(reviewRows)) throw new Error('batch independent review candidate list is invalid');
  if (review.status === 'pending' && (!allowPendingReview || reviewRows.length !== 0)) {
    throw new Error('batch independent review is pending or incomplete');
  }
  assertUnique(reviewRows.map(({ id }) => id), 'independent review IDs');
  const candidateById = new Map(candidates.map((candidate) => [candidate.id, candidate]));
  const reviewedById = new Map(reviewRows.map((candidate) => [candidate.id, candidate.webpSha256]));
  for (const [id, candidate] of candidateById) {
    const webp = candidate.assets?.reviewWebp;
    if (typeof candidate.lemma !== 'string' || !candidate.lemma.trim()
      || typeof candidate.provenance?.outputId !== 'string' || !candidate.provenance.outputId.trim()
      || typeof candidate.provenance?.promptSource !== 'string' || !candidate.provenance.promptSource.trim()
      || typeof candidate.prompt !== 'string' || !candidate.prompt.trim()
      || !webp || webp.width !== 512 || webp.height !== 512 || !HASH_PATTERN.test(webp.sha256 ?? '')) {
      throw new Error(`${id} candidate metadata or WebP declaration is incomplete`);
    }
    if (typeof webp.path !== 'string' || !webp.path.startsWith(`${batchRoot}/`) || webp.path.split('/').at(-1) !== `${id}.webp`) {
      throw new Error(`${id} WebP path must name the candidate inside the batch revision`);
    }
    if (reviewedById.has(id) && reviewedById.get(id) !== webp.sha256) {
      throw new Error(`${id} independent review SHA-256 does not match its current WebP`);
    }
  }
  for (const [id, hash] of reviewedById) {
    if (!candidateById.has(id) || !HASH_PATTERN.test(hash ?? '')) {
      throw new Error(`independent review contains an unknown candidate or invalid SHA-256: ${id}`);
    }
  }
  if (reviewRows.length > 0) {
    const reviewPath = resolveRegularFile(rootDir, review.reviewDocument, 'codex/reviews');
    const reviewDocument = readFileSync(reviewPath, 'utf8');
    for (const [id, hash] of reviewedById) assertDecisionTableRow(reviewDocument, id, hash, 'independent review');
  } else if (review.status !== 'pending' || !allowPendingReview) {
    throw new Error('batch independent review has no candidate decisions');
  }
  const webpHashes = candidates.map(({ assets }) => assets?.reviewWebp?.sha256).filter(Boolean);
  assertUnique(webpHashes, 'batch WebP SHA-256 values');
  const outputIds = candidates.map(({ provenance }) => provenance?.outputId).filter(Boolean);
  assertUnique(outputIds, 'batch output IDs');
  return { candidateById, reviewedById };
}

function readCandidateFiles(rootDir, batchRoot, candidate) {
  const { id } = candidate;
  const assets = candidate.assets;
  for (const key of ['source', 'master', 'reviewWebp']) {
    const descriptor = assets?.[key];
    if (!descriptor || typeof descriptor.path !== 'string' || !HASH_PATTERN.test(descriptor.sha256 ?? '')
      || !Number.isInteger(descriptor.bytes) || descriptor.bytes <= 0) {
      throw new Error(`${id} ${key} descriptor is incomplete`);
    }
    if (key !== 'reviewWebp' && !descriptor.path.startsWith(`${batchRoot}/`)) {
      throw new Error(`${id} ${key} path is outside the batch revision`);
    }
  }

  const sourcePath = resolveRegularFile(rootDir, assets.source.path, batchRoot);
  const masterPath = resolveRegularFile(rootDir, assets.master.path, batchRoot);
  const webpPath = resolveRegularFile(rootDir, assets.reviewWebp.path, batchRoot);
  const sourceBytes = readFileSync(sourcePath);
  const masterBytes = readFileSync(masterPath);
  const webpBytes = readFileSync(webpPath);
  for (const [label, bytes, descriptor] of [
    ['source', sourceBytes, assets.source],
    ['master', masterBytes, assets.master],
    ['WebP', webpBytes, assets.reviewWebp],
  ]) {
    if (bytes.length !== descriptor.bytes || sha256(bytes) !== descriptor.sha256) {
      throw new Error(`${id} ${label} bytes or SHA-256 do not match the batch manifest`);
    }
  }
  const sourceDimensions = pngDimensions(sourceBytes, `${id} source`);
  const masterDimensions = pngDimensions(masterBytes, `${id} master`);
  if (sourceDimensions.width !== assets.source.width || sourceDimensions.height !== assets.source.height
    || masterDimensions.width !== 1024 || masterDimensions.height !== 1024
    || assets.master.width !== 1024 || assets.master.height !== 1024
    || !assets.source.path.toLowerCase().endsWith('.png') || !assets.master.path.toLowerCase().endsWith('.png')) {
    throw new Error(`${id} source/master PNG dimensions or format are inconsistent`);
  }
  const webpDimensions = inspectWebp(webpBytes);
  if (webpDimensions.width !== 512 || webpDimensions.height !== 512 || webpBytes.length > MAX_ASSET_BYTES) {
    throw new Error(`${id} candidate WebP dimensions or file size are invalid`);
  }
  return { sourceBytes, masterBytes, webpBytes };
}

function validateOwnerReview(rootDir, batchRoot, candidate, reviewedHash) {
  const review = candidate.ownerReview;
  const webp = candidate.assets.reviewWebp;
  if (review?.status !== 'approved' || candidate.status !== 'approved-by-owner') {
    throw new Error(`${candidate.id} is ${review?.status ?? 'unreviewed'}; only SHA-bound owner-approved candidates can be imported`);
  }
  if (reviewedHash !== webp.sha256 || review.reviewedFilePath !== webp.path || review.reviewedFileSha256 !== webp.sha256) {
    throw new Error(`${candidate.id} approval or independent review is bound to a different file or SHA-256`);
  }
  if (typeof review.reviewer !== 'string' || !review.reviewer.trim()
    || typeof review.reviewedAt !== 'string' || !REVIEW_TIME_PATTERN.test(review.reviewedAt)
    || Number.isNaN(Date.parse(review.reviewedAt))) {
    throw new Error(`${candidate.id} owner decision requires a reviewer and UTC timestamp`);
  }
  if (typeof review.decisionDocument !== 'string' || !review.decisionDocument.startsWith('docs/content/')) {
    throw new Error(`${candidate.id} owner decision must reference its recorded decision document`);
  }
  const decisionPath = resolveRegularFile(rootDir, review.decisionDocument, 'docs/content');
  assertDecisionTableRow(readFileSync(decisionPath, 'utf8'), candidate.id, webp.sha256, 'owner decision document');
  if (candidate.provenance.promptSource !== 'docs/content/REFERENCE_PROMPTS.md'
    && !candidate.provenance.promptSource.startsWith('docs/content/')) {
    throw new Error(`${candidate.id} prompt provenance must point to project content documentation`);
  }
  resolveRegularFile(rootDir, candidate.provenance.promptSource, 'docs/content');
  return review;
}

function approvedProductionProvenance(batchManifest, candidate, ownerReview) {
  const creationMethod = { generate: 'model', programmatic: 'programmatic', manual: 'manual' }[batchManifest.generator.mode];
  const promptHash = sha256(Buffer.from(candidate.prompt, 'utf8'));
  return {
    creationMethod,
    tool: batchManifest.generator.tool,
    toolVersion: batchManifest.generator.version,
    referenceId: candidate.provenance.outputId,
    promptRevision: `${candidate.provenance.promptSource}#${candidate.id}; sha256=${promptHash}`,
    reviewer: ownerReview.reviewer,
    reviewedAt: ownerReview.reviewedAt,
  };
}

export async function validateBatchCandidateManifest({ rootDir = projectRoot, batchId, revision, batchManifest: providedManifest }) {
  if (typeof batchId !== 'string' || !/^[A-Z][A-Z0-9-]{0,15}$/u.test(batchId)) throw new Error('batch ID is invalid');
  const normalizedRevision = String(revision ?? '');
  if (!/^[1-9][0-9]*$/u.test(normalizedRevision)) throw new Error('batch revision must be a positive integer');

  const batchRoot = `assets/batches/${batchId}/v${normalizedRevision}`;
  const catalog = readJson(rootDir, 'data/content/starter-v1.json', 'data/content');
  const productionManifest = readJson(rootDir, 'data/content/assets-v1.json', 'data/content');
  const projection = readJson(rootDir, 'data/content/production-batches-v1.json', 'data/content');
  const pilotManifest = readJson(rootDir, 'data/content/pilot-assets-v1.json', 'data/content');
  const planDocumentPath = resolveRegularFile(rootDir, 'docs/content/PRODUCTION_PLAN.md', 'docs/content');
  const plannedBatches = validateProductionBatchPlan({
    projection,
    catalog,
    productionPlanText: readFileSync(planDocumentPath, 'utf8'),
    pilotManifest,
  });
  if (!plannedBatches.has(batchId)) throw new Error(`unknown production batch ${batchId}`);

  const batchManifestPath = `${batchRoot}/manifest.json`;
  assertSafeDirectory(rootDir, batchRoot);
  const batchManifest = providedManifest ?? readJson(rootDir, batchManifestPath, batchRoot);
  validateBatchIdentity(batchManifest, batchId, normalizedRevision, { allowPendingIndependentReview: true });
  validateBatchManifestAgainstPlan(batchManifest, batchId, plannedBatches, catalog);
  if (batchManifest.independentReview.status === 'pending') {
    resolveRegularFile(rootDir, batchManifest.independentReview.reviewPackage, 'docs/content');
  }
  const { candidateById, reviewedById } = validateReviewAndCandidateIndex(rootDir, batchManifest, batchRoot, { allowPendingReview: true });
  if (batchManifest.independentReview.status === 'accepted'
    && (candidateById.size !== reviewedById.size || [...candidateById.keys()].some((id) => !reviewedById.has(id)))) {
    throw new Error('accepted independent review must cover every batch candidate');
  }

  const { catalogById, productionById } = validateCatalogAndManifest(catalog, productionManifest);
  const webpBuffers = [];
  for (const [id, candidate] of candidateById) {
    const entry = catalogById.get(id);
    const productionAsset = productionById.get(id);
    if (!entry || entry.lemma !== candidate.lemma || entry.visual?.assetId !== id
      || !productionAsset || productionAsset.path !== `assets/vocabulary/${id}.webp`
      || productionAsset.width !== 512 || productionAsset.height !== 512 || productionAsset.format !== 'webp') {
      throw new Error(`${id} does not map consistently between batch, catalog, and production manifest`);
    }
    const promptSource = candidate.provenance?.promptSource;
    if (typeof promptSource !== 'string' || !promptSource.startsWith('docs/content/')) {
      throw new Error(`${id} prompt provenance must point to project content documentation`);
    }
    resolveRegularFile(rootDir, promptSource, 'docs/content');
    const files = readCandidateFiles(rootDir, batchRoot, candidate);
    webpBuffers.push({ id, bytes: files.webpBytes });
  }

  const decodedWebp = await decodeWebpBuffers(webpBuffers);
  for (const { id } of webpBuffers) {
    const result = decodedWebp.get(id);
    if (!result || result.error || result.width !== 512 || result.height !== 512) {
      throw new Error(`${id} WebP failed Chromium pixel decoding: ${result?.error ?? 'no decoder result'}`);
    }
  }

  return { batchId, revision: normalizedRevision, validated: [...candidateById.keys()] };
}

export async function importApprovedBatchAssets({ rootDir = projectRoot, batchId, revision, ids, dryRun = false }) {
  if (typeof batchId !== 'string' || !/^[A-Z][A-Z0-9-]{0,15}$/u.test(batchId)) throw new Error('batch ID is invalid');
  const normalizedRevision = String(revision ?? '');
  if (!/^[1-9][0-9]*$/u.test(normalizedRevision)) throw new Error('batch revision must be a positive integer');
  if (!Array.isArray(ids) || ids.length === 0) throw new Error('must pass an explicit non-empty asset ID list');
  assertUnique(ids, 'import request IDs');
  if (ids.some((id) => typeof id !== 'string' || !/^ew-[0-9]{4,}$/u.test(id))) throw new Error('import request contains an invalid asset ID');

  const batchRoot = `assets/batches/${batchId}/v${normalizedRevision}`;
  const productionManifestPath = 'data/content/assets-v1.json';
  const productionManifest = readJson(rootDir, productionManifestPath, 'data/content');
  const catalog = readJson(rootDir, 'data/content/starter-v1.json', 'data/content');
  const projection = readJson(rootDir, 'data/content/production-batches-v1.json', 'data/content');
  const pilotManifest = readJson(rootDir, 'data/content/pilot-assets-v1.json', 'data/content');
  const planDocumentPath = resolveRegularFile(rootDir, 'docs/content/PRODUCTION_PLAN.md', 'docs/content');
  const plannedBatches = validateProductionBatchPlan({
    projection,
    catalog,
    productionPlanText: readFileSync(planDocumentPath, 'utf8'),
    pilotManifest,
  });
  if (!plannedBatches.has(batchId)) throw new Error(`unknown production batch ${batchId}`);
  const batchManifestPath = `${batchRoot}/manifest.json`;
  assertSafeDirectory(rootDir, batchRoot);
  const batchManifest = readJson(rootDir, batchManifestPath, batchRoot);
  validateBatchIdentity(batchManifest, batchId, normalizedRevision);
  validateBatchManifestAgainstPlan(batchManifest, batchId, plannedBatches, catalog);
  const { candidateById, reviewedById } = validateReviewAndCandidateIndex(rootDir, batchManifest, batchRoot);
  const { catalogById, productionById } = validateCatalogAndManifest(catalog, productionManifest);

  const selected = ids.map((id) => {
    const candidate = candidateById.get(id);
    if (!candidate) throw new Error(`${id} does not belong to batch ${batchId} revision ${normalizedRevision}`);
    if (!reviewedById.has(id)) throw new Error(`${id} is not approved by the recorded independent review`);
    const entry = catalogById.get(id);
    const productionAsset = productionById.get(id);
    if (!entry || entry.lemma !== candidate.lemma || entry.visual?.assetId !== id
      || !productionAsset || productionAsset.path !== `assets/vocabulary/${id}.webp`
      || productionAsset.width !== 512 || productionAsset.height !== 512 || productionAsset.format !== 'webp') {
      throw new Error(`${id} does not map consistently between batch, catalog, and production manifest`);
    }
    const ownerReview = validateOwnerReview(rootDir, batchRoot, candidate, reviewedById.get(id));
    const fileState = readCandidateFiles(rootDir, batchRoot, candidate);
    const expectedProvenance = approvedProductionProvenance(batchManifest, candidate, ownerReview);
    const publicPath = resolve(rootDir, 'app/public', productionAsset.path);
    if (!isWithin(resolve(rootDir, 'app/public'), publicPath)) throw new Error(`${id} destination path escapes app/public`);
    const exists = lstatExists(publicPath);
    let alreadyImported = false;
    if (productionAsset.status === 'approved') {
      if (productionAsset.sha256 !== candidate.assets.reviewWebp.sha256
        || !isDeepStrictEqual(productionAsset.provenance, expectedProvenance)) {
        throw new Error(`${id} existing approved production row conflicts with this batch decision`);
      }
      const approvedPath = resolveRegularFile(rootDir, productionAsset.path.startsWith('assets/') ? `app/public/${productionAsset.path}` : '', 'app/public/assets/vocabulary');
      const approvedBytes = readFileSync(approvedPath);
      if (sha256(approvedBytes) !== productionAsset.sha256 || !approvedBytes.equals(fileState.webpBytes)) {
        throw new Error(`${id} existing approved file does not match; refusing to overwrite it`);
      }
      alreadyImported = true;
    } else if (productionAsset.status === 'planned') {
      if (productionAsset.sha256 !== null || productionAsset.provenance !== null || exists) {
        throw new Error(`${id} planned production row already contains approval data or a public file`);
      }
    } else {
      throw new Error(`${id} has unknown production status ${productionAsset.status}`);
    }
    return { candidate, productionAsset, ownerReview, expectedProvenance, ...fileState, alreadyImported };
  });

  const selectedHashes = selected.map(({ candidate }) => candidate.assets.reviewWebp.sha256);
  assertUnique(selectedHashes, 'selected WebP SHA-256 values');
  for (const state of selected) {
    const hash = state.candidate.assets.reviewWebp.sha256;
    const duplicate = productionManifest.assets.find((asset) => asset.id !== state.candidate.id && asset.status === 'approved' && asset.sha256 === hash);
    if (duplicate) throw new Error(`${state.candidate.id} duplicates approved production asset ${duplicate.id} by SHA-256`);
  }

  const pendingImports = selected.filter(({ alreadyImported }) => !alreadyImported);
  if (pendingImports.length === 0) {
    return { imported: [], alreadyImported: selected.map(({ candidate }) => candidate.id) };
  }

  const decoded = await decodeWebpBuffers(pendingImports.map(({ candidate, webpBytes }) => ({ id: candidate.id, bytes: webpBytes })));
  for (const { candidate } of pendingImports) {
    const result = decoded.get(candidate.id);
    if (!result || result.error || result.width !== 512 || result.height !== 512) {
      throw new Error(`${candidate.id} WebP failed Chromium pixel decoding: ${result?.error ?? 'no decoder result'}`);
    }
  }
  if (dryRun) {
    return {
      dryRun: true,
      validated: pendingImports.map(({ candidate }) => candidate.id),
      alreadyImported: selected.filter(({ alreadyImported }) => alreadyImported).map(({ candidate }) => candidate.id),
    };
  }

  const updatedManifest = structuredClone(productionManifest);
  for (const state of pendingImports) {
    const manifestRow = updatedManifest.assets.find(({ id }) => id === state.candidate.id);
    if (manifestRow.status !== 'planned' || manifestRow.sha256 !== null || manifestRow.provenance !== null) {
      throw new Error(`${state.candidate.id} production row is not in a clean planned state`);
    }
    manifestRow.status = 'approved';
    manifestRow.sha256 = state.candidate.assets.reviewWebp.sha256;
    manifestRow.provenance = state.expectedProvenance;
  }

  const vocabularyDirectory = 'app/public/assets/vocabulary';
  const manifestDirectory = 'data/content';
  assertSafeDirectory(rootDir, vocabularyDirectory);
  assertSafeDirectory(rootDir, manifestDirectory);
  const createdFiles = [];
  const temporaryManifest = resolve(rootDir, manifestDirectory, `.assets-v1.batch-import-${randomUUID()}.tmp`);
  try {
    mkdirSync(resolve(rootDir, vocabularyDirectory), { recursive: true });
    assertSafeDirectory(rootDir, vocabularyDirectory);
    for (const state of pendingImports) {
      const destinationRelative = `app/public/assets/vocabulary/${state.candidate.id}.webp`;
      const destination = resolve(rootDir, destinationRelative);
      if (!isWithin(resolve(rootDir, vocabularyDirectory), destination)) throw new Error(`${state.candidate.id} destination path escapes the vocabulary directory`);
      if (lstatExists(destination)) throw new Error(`${state.candidate.id} destination already exists; refusing to overwrite it`);
      createdFiles.push(destination);
      writeFileSync(destination, state.webpBytes, { flag: 'wx' });
    }
    writeFileSync(temporaryManifest, `${JSON.stringify(updatedManifest, null, 2)}\n`, { flag: 'wx' });
    renameSync(temporaryManifest, resolve(rootDir, productionManifestPath));
  } catch (error) {
    for (const path of createdFiles) rmSync(path, { force: true });
    rmSync(temporaryManifest, { force: true });
    throw error;
  }

  return {
    imported: pendingImports.map(({ candidate }) => candidate.id),
    alreadyImported: selected.filter(({ alreadyImported }) => alreadyImported).map(({ candidate }) => candidate.id),
  };
}

function parseArgs(argv) {
  const values = {};
  let dryRun = false;
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (key === '--dry-run') {
      if (dryRun) throw new Error('argument --dry-run was supplied more than once');
      dryRun = true;
      continue;
    }
    if (!['--batch', '--revision', '--ids'].includes(key)) throw new Error(`unknown argument ${key}`);
    if (Object.hasOwn(values, key)) throw new Error(`argument ${key} was supplied more than once`);
    values[key] = argv[index + 1];
    if (typeof values[key] !== 'string' || values[key].startsWith('--')) throw new Error(`argument ${key} requires a value`);
    index += 1;
  }
  if (!values['--batch'] || !values['--revision'] || !values['--ids']) {
    throw new Error('use --batch B01 --revision 1 --ids ew-0001[,ew-0002,...]');
  }
  const ids = values['--ids'].split(',').map((id) => id.trim());
  if (ids.some((id) => !id)) throw new Error('--ids contains an empty asset ID');
  return { batchId: values['--batch'], revision: values['--revision'], ids, dryRun };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await importApprovedBatchAssets(parseArgs(process.argv.slice(2)));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`Импорт партии остановлен: ${error.message}`);
    process.exitCode = 1;
  }
}
