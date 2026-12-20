import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { inspectWebp } from './content-validation.mjs';
import { PILOT_ASSETS, pilotAssetPaths } from './pilot-assets-config.mjs';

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

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function isWithin(parent, child) {
  const path = relative(parent, child);
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`));
}

function assertSafeRelativePath(relativePath) {
  if (typeof relativePath !== 'string' || !relativePath || relativePath.includes('\\') || relativePath.startsWith('/')) {
    throw new Error(`unsafe asset path ${String(relativePath)}`);
  }
  const segments = relativePath.split('/');
  if (segments.some((part) => !part || part === '.' || part === '..')) throw new Error(`unsafe asset path ${relativePath}`);
}

export function resolveRegularFile(rootDir, relativePath, allowedDirectory) {
  assertSafeRelativePath(relativePath);
  const root = resolve(rootDir);
  const allowedRoot = resolve(root, allowedDirectory);
  const target = resolve(root, relativePath);
  if (!isWithin(root, target) || !isWithin(allowedRoot, target) || target === allowedRoot) {
    throw new Error(`asset path ${relativePath} is outside ${allowedDirectory}`);
  }

  const parts = relative(root, target).split(sep);
  let current = root;
  for (const part of parts) {
    current = resolve(current, part);
    if (!existsSync(current)) throw new Error(`asset file is missing: ${relative(root, current).split(sep).join('/')}`);
    if (lstatSync(current).isSymbolicLink()) throw new Error(`asset path contains a symbolic link: ${relative(root, current).split(sep).join('/')}`);
  }
  const stat = lstatSync(target);
  if (!stat.isFile()) throw new Error(`asset is not a regular file: ${relative(root, target).split(sep).join('/')}`);
  return target;
}

export function assertSafeDirectory(rootDir, relativeDirectory) {
  assertSafeRelativePath(relativeDirectory);
  const root = resolve(rootDir);
  const directory = resolve(root, relativeDirectory);
  if (!isWithin(root, directory) || directory === root) throw new Error(`unsafe directory path ${relativeDirectory}`);
  let current = root;
  for (const part of relative(root, directory).split(sep)) {
    current = resolve(current, part);
    if (!lstatExists(current)) continue;
    const stat = lstatSync(current);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`unsafe directory component ${relative(root, current).split(sep).join('/')}`);
  }
  return directory;
}

function pngDimensions(bytes, label) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error(`${label} is not a valid PNG`);
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function validateOwnerReview(asset, candidatePath) {
  const review = asset.ownerReview;
  if (!review || !['pending', 'approved', 'rejected'].includes(review.status)) {
    throw new Error(`${asset.id} has an unknown owner review status`);
  }
  if (review.status === 'pending') {
    if (review.reviewedFilePath !== null || review.reviewedFileSha256 !== null || review.reviewer !== null || review.reviewedAt !== null) {
      throw new Error(`${asset.id} pending decision must not claim a reviewed file, reviewer, or review date`);
    }
    if (asset.status !== 'candidate-pending-owner-review') throw new Error(`${asset.id} pending owner decision must keep the pilot candidate pending`);
    return review;
  }
  if (review.reviewedFilePath !== candidatePath || !HASH_PATTERN.test(review.reviewedFileSha256 ?? '')) {
    throw new Error(`${asset.id} ${review.status} decision must identify the exact reviewed WebP path and SHA-256`);
  }
  if (typeof review.reviewer !== 'string' || !review.reviewer.trim()) throw new Error(`${asset.id} owner decision requires a reviewer`);
  if (typeof review.reviewedAt !== 'string' || !REVIEW_TIME_PATTERN.test(review.reviewedAt) || Number.isNaN(Date.parse(review.reviewedAt))) {
    throw new Error(`${asset.id} owner decision requires a UTC review timestamp`);
  }
  if (asset.status !== review.status) throw new Error(`${asset.id} pilot status must match the ${review.status} owner decision`);
  return review;
}

function validatePilotProvenance(asset) {
  const source = asset.provenance;
  for (const key of ['creationMethod', 'tool', 'toolVersion', 'outputId', 'referencePrompt', 'referencePromptId', 'promptNote']) {
    if (typeof source?.[key] !== 'string' || !source[key].trim()) throw new Error(`${asset.id} pilot provenance is missing ${key}`);
  }
  if (!['manual', 'model', 'programmatic'].includes(source.creationMethod)) {
    throw new Error(`${asset.id} provenance has an unknown creation method`);
  }
  if (source.referencePrompt !== 'docs/content/REFERENCE_PROMPTS.md' || source.referencePromptId !== asset.id) {
    throw new Error(`${asset.id} pilot provenance does not identify its own reference prompt`);
  }
  if (typeof source.generatedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(source.generatedOn)) {
    throw new Error(`${asset.id} pilot provenance requires a valid generation date`);
  }
  const parsedDate = new Date(`${source.generatedOn}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== source.generatedOn) {
    throw new Error(`${asset.id} pilot provenance requires a valid generation date`);
  }
  return source;
}

export function approvedProductionProvenance(asset, ownerReview) {
  const source = validatePilotProvenance(asset);
  const provenance = {
    creationMethod: source?.creationMethod,
    tool: source?.tool,
    toolVersion: source?.toolVersion,
    referenceId: source?.outputId,
    promptRevision: `${source?.referencePrompt}#${source?.referencePromptId}; ${source?.promptNote}`,
    reviewer: ownerReview.reviewer,
    reviewedAt: ownerReview.reviewedAt,
  };
  const required = ['creationMethod', 'tool', 'toolVersion', 'referenceId', 'promptRevision', 'reviewer', 'reviewedAt'];
  for (const key of required) {
    if (typeof provenance[key] !== 'string' || !provenance[key].trim()) throw new Error(`${asset.id} provenance is missing ${key}`);
  }
  return provenance;
}

export async function validatePilotAssetState({ rootDir, pilotManifest, productionManifest, catalog }) {
  const root = resolve(rootDir);
  assertSafeDirectory(root, 'app/public/assets/vocabulary');
  if (!Array.isArray(pilotManifest?.assets) || pilotManifest.assets.length !== PILOT_ASSETS.length) {
    throw new Error('pilot manifest must contain exactly the eight reference assets');
  }
  if (pilotManifest.styleVersion !== '1.0' || pilotManifest.styleApproval?.status !== 'owner-approved' || pilotManifest.releaseEligible !== false) {
    throw new Error('pilot manifest must reference the approved Visual Style v1 and remain ineligible for release');
  }
  if (!Array.isArray(productionManifest?.assets) || !Array.isArray(catalog?.entries)) {
    throw new Error('production catalog or asset manifest is invalid');
  }
  const pilotById = new Map(pilotManifest.assets.map((asset) => [asset.id, asset]));
  if (pilotById.size !== PILOT_ASSETS.length || PILOT_ASSETS.some(({ id }) => !pilotById.has(id))) {
    throw new Error('pilot manifest IDs do not match the approved pilot list');
  }
  const catalogById = new Map(catalog.entries.map((entry) => [entry.id, entry]));
  const productionById = new Map(productionManifest.assets.map((asset) => [asset.id, asset]));
  const productionPaths = new Set(productionManifest.assets.map(({ path }) => path));
  if (catalogById.size !== catalog.entries.length || productionById.size !== productionManifest.assets.length || productionPaths.size !== productionManifest.assets.length) {
    throw new Error('catalog or production manifest contains duplicate IDs or paths');
  }

  const states = [];
  const provenanceReferences = new Set();
  for (const definition of PILOT_ASSETS) {
    const asset = pilotById.get(definition.id);
    const paths = pilotAssetPaths(definition.id);
    const pilotProvenance = validatePilotProvenance(asset);
    if (provenanceReferences.has(pilotProvenance.outputId)) throw new Error(`${definition.id} duplicates another pilot output ID`);
    provenanceReferences.add(pilotProvenance.outputId);
    if (asset.lemma !== definition.lemma) throw new Error(`${definition.id} pilot lemma does not match ${definition.lemma}`);
    if (asset.source?.path !== paths.source || asset.master?.path !== paths.master || asset.productionCandidate?.path !== paths.productionCandidate) {
      throw new Error(`${definition.id} pilot file paths do not match the manifest contract`);
    }
    if (asset.productionCandidate?.width !== 512 || asset.productionCandidate?.height !== 512 || asset.productionCandidate?.format !== 'webp') {
      throw new Error(`${definition.id} production candidate must be a 512x512 WebP`);
    }
    if (asset.master?.format !== 'png' || asset.master?.colorSpace !== 'sRGB' || asset.productionCandidate.colorSpace !== 'sRGB') {
      throw new Error(`${definition.id} master/candidate format or color space is inconsistent`);
    }
    if (asset.productionCandidate.inPublic !== false) throw new Error(`${definition.id} pilot candidate must remain outside app/public`);

    const sourcePath = resolveRegularFile(root, asset.source.path, 'assets/pilot/v1/source');
    const masterPath = resolveRegularFile(root, asset.master.path, 'assets/pilot/v1/master');
    const candidatePath = resolveRegularFile(root, asset.productionCandidate.path, 'assets/pilot/v1/review-webp');
    const sourceBytes = readFileSync(sourcePath);
    const masterBytes = readFileSync(masterPath);
    const candidateBytes = readFileSync(candidatePath);
    const sourceDimensions = pngDimensions(sourceBytes, `${definition.id} source`);
    if (sourceDimensions.width !== 1254 || sourceDimensions.height !== 1254
      || sourceDimensions.width !== asset.source.width || sourceDimensions.height !== asset.source.height) {
      throw new Error(`${definition.id} source dimensions do not match its pilot manifest`);
    }
    const masterDimensions = pngDimensions(masterBytes, `${definition.id} master`);
    if (masterDimensions.width !== 1024 || masterDimensions.height !== 1024 || asset.master.width !== 1024 || asset.master.height !== 1024 || asset.master.format !== 'png') {
      throw new Error(`${definition.id} master must be a 1024x1024 PNG`);
    }
    if (asset.master.bytes !== masterBytes.length) throw new Error(`${definition.id} master byte count does not match the pilot manifest`);
    const candidateDimensions = inspectWebp(candidateBytes);
    if (candidateDimensions.width !== 512 || candidateDimensions.height !== 512 || candidateBytes.length > MAX_ASSET_BYTES) {
      throw new Error(`${definition.id} candidate WebP has invalid dimensions or exceeds 100 KiB`);
    }
    if (asset.productionCandidate.bytes !== candidateBytes.length || typeof asset.productionCandidate.encoder !== 'string' || !asset.productionCandidate.encoder.trim()) {
      throw new Error(`${definition.id} candidate WebP byte count or encoder is missing from the pilot manifest`);
    }
    if (sha256(sourceBytes) !== asset.source.sha256) throw new Error(`${definition.id} source SHA-256 does not match the pilot manifest`);
    if (sha256(masterBytes) !== asset.master.sha256) throw new Error(`${definition.id} master SHA-256 does not match the pilot manifest`);
    if (sha256(candidateBytes) !== asset.productionCandidate.sha256) throw new Error(`${definition.id} candidate WebP SHA-256 does not match the pilot manifest`);

    const ownerReview = validateOwnerReview(asset, asset.productionCandidate.path);
    if (ownerReview.status !== 'pending' && ownerReview.reviewedFileSha256 !== asset.productionCandidate.sha256) {
      throw new Error(`${definition.id} owner decision SHA-256 does not match the current WebP; a new owner decision is required`);
    }

    const entry = catalogById.get(definition.id);
    const productionAsset = productionById.get(definition.id);
    if (!entry || !productionAsset || entry.lemma !== definition.lemma || entry.visual?.assetId !== definition.id) {
      throw new Error(`${definition.id} does not map consistently between catalog and production manifest`);
    }
    if (productionAsset.path !== paths.production || productionAsset.width !== 512 || productionAsset.height !== 512 || productionAsset.format !== 'webp') {
      throw new Error(`${definition.id} production manifest path or format is inconsistent`);
    }
    const publicPath = resolve(root, 'app/public', productionAsset.path);
    if (!isWithin(resolve(root, 'app/public'), publicPath)) throw new Error(`${definition.id} production path escapes app/public`);
    const hasPublicFile = lstatExists(publicPath);
    let alreadyImported = false;
    let expectedProvenance = null;

    if (ownerReview.status === 'approved') {
      expectedProvenance = approvedProductionProvenance(asset, ownerReview);
      if (productionAsset.status === 'approved') {
        if (productionAsset.sha256 !== asset.productionCandidate.sha256 || !isDeepStrictEqual(productionAsset.provenance, expectedProvenance)) {
          throw new Error(`${definition.id} approved production manifest is inconsistent with its owner decision and pilot provenance`);
        }
        const importedPath = resolveRegularFile(root, `app/public/${productionAsset.path}`, 'app/public/assets/vocabulary');
        const importedBytes = readFileSync(importedPath);
        if (sha256(importedBytes) !== productionAsset.sha256 || !importedBytes.equals(candidateBytes)) {
          throw new Error(`${definition.id} approved production file does not match the reviewed WebP`);
        }
        alreadyImported = true;
      } else if (productionAsset.status === 'planned') {
        if (productionAsset.sha256 !== null || productionAsset.provenance !== null || hasPublicFile) {
          throw new Error(`${definition.id} planned production row must not contain approval data or a public file`);
        }
      } else {
        throw new Error(`${definition.id} has unknown production status ${productionAsset.status}`);
      }
    } else {
      if (productionAsset.status !== 'planned' || productionAsset.sha256 !== null || productionAsset.provenance !== null || hasPublicFile) {
        throw new Error(`${definition.id} pending/rejected pilot cannot have a production asset or public file`);
      }
    }

    states.push({ asset, ownerReview, productionAsset, candidatePath, candidateBytes, expectedProvenance, alreadyImported });
  }
  return states;
}
