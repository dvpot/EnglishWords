import Ajv2020 from 'ajv/dist/2020.js';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CMUDICT_LICENSE_SHA256, CMUDICT_REVISION, CMUDICT_SHA256, rebuildCandidateIPA } from './cmudict-ipa.mjs';
import { assertEvidenceMatchesCandidate } from './cmudict-evidence.mjs';
import { decodeWebpBuffers } from './webp-decoder.mjs';

const here = fileURLToPath(new URL('../', import.meta.url));
const catalogSchema = JSON.parse(readFileSync(join(here, 'data/content/starter-v1.schema.json'), 'utf8'));
const assetSchema = JSON.parse(readFileSync(join(here, 'data/content/assets-v1.schema.json'), 'utf8'));
const pronunciationEvidenceSchema = JSON.parse(readFileSync(join(here, 'data/content/pronunciation-evidence-v2.schema.json'), 'utf8'));
const animationManifestSchema = JSON.parse(readFileSync(join(here, 'data/content/animations-v1.schema.json'), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
const validateCatalogSchema = ajv.compile(catalogSchema);
const validateAssetSchema = ajv.compile(assetSchema);
const validatePronunciationEvidenceSchema = ajv.compile(pronunciationEvidenceSchema);
const validateAnimationManifestSchema = ajv.compile(animationManifestSchema);

const MAX_ASSET_BYTES = 100 * 1024;

export class ContentValidationError extends Error {
  constructor(errors) {
    super(`Content validation failed with ${errors.length} error(s)`);
    this.name = 'ContentValidationError';
    this.errors = errors;
  }
}

export function formatValidationErrors(errors, limit = 20) {
  return [
    ...errors.slice(0, limit).map((message) => `- ${message}`),
    ...(errors.length > limit ? [`- … and ${errors.length - limit} more error(s)`] : []),
  ].join('\n');
}

function schemaErrors(validator, value, label) {
  if (validator(value)) return [];
  return validator.errors.map((error) => {
    const path = error.instancePath || '/';
    return `${label} ${path}: ${error.message}`;
  });
}

function countBy(values) {
  return Object.fromEntries([...values].sort(([a], [b]) => a.localeCompare(b)));
}

function walkFiles(directory) {
  if (!existsSync(directory)) return [];
  const files = [];
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, item.name);
    if (item.isSymbolicLink()) {
      files.push({ path, unsafe: true });
    } else if (item.isDirectory()) {
      files.push(...walkFiles(path));
    } else if (item.isFile()) {
      files.push({ path, unsafe: false });
    } else {
      files.push({ path, unsafe: true });
    }
  }
  return files;
}

function isWithin(directory, path) {
  const relativePath = relative(directory, path);
  return relativePath !== '' && relativePath !== '..' && !relativePath.startsWith(`..${sep}`);
}

export function inspectWebp(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 20
    || bytes.toString('ascii', 0, 4) !== 'RIFF'
    || bytes.toString('ascii', 8, 12) !== 'WEBP'
    || bytes.readUInt32LE(4) !== bytes.length - 8) {
    throw new Error('invalid WebP RIFF container');
  }

  let dimensions = null;
  let canvasDimensions = null;
  let imageChunkCount = 0;
  let offset = 12;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) throw new Error('truncated WebP chunk header');
    const kind = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const data = offset + 8;
    const end = data + size;
    if (end > bytes.length) throw new Error('truncated WebP chunk');
    const paddedEnd = end + (size % 2);
    if (paddedEnd > bytes.length) throw new Error('truncated WebP chunk padding');

    if (kind === 'VP8X') {
      if (size !== 10) throw new Error('invalid VP8X chunk size');
      if ((bytes[data] & 0x02) !== 0) throw new Error('animated WebP is not allowed');
    }
    if (kind === 'ANIM' || kind === 'ANMF') throw new Error('animated WebP is not allowed');

    if (kind === 'VP8X' && size === 10) {
      canvasDimensions = {
        width: 1 + bytes[data + 4] + (bytes[data + 5] << 8) + (bytes[data + 6] << 16),
        height: 1 + bytes[data + 7] + (bytes[data + 8] << 8) + (bytes[data + 9] << 16),
      };
    }
    if (kind === 'VP8 ') {
      if (size < 10 || bytes[data + 3] !== 0x9d || bytes[data + 4] !== 0x01 || bytes[data + 5] !== 0x2a) {
        throw new Error('invalid VP8 image chunk');
      }
      imageChunkCount += 1;
      dimensions = {
        width: bytes.readUInt16LE(data + 6) & 0x3fff,
        height: bytes.readUInt16LE(data + 8) & 0x3fff,
      };
    }
    if (kind === 'VP8L') {
      if (size < 5 || bytes[data] !== 0x2f) throw new Error('invalid VP8L image chunk');
      imageChunkCount += 1;
      dimensions = {
        width: 1 + bytes[data + 1] + ((bytes[data + 2] & 0x3f) << 8),
        height: 1 + ((bytes[data + 2] & 0xc0) >> 6) + (bytes[data + 3] << 2) + ((bytes[data + 4] & 0x0f) << 10),
      };
    }

    if (imageChunkCount > 1) throw new Error('WebP must contain exactly one static image frame');
    offset = paddedEnd;
  }
  if (offset !== bytes.length) throw new Error('invalid WebP chunk layout');
  if (imageChunkCount !== 1 || !dimensions) throw new Error('WebP must contain exactly one static image frame');
  if (canvasDimensions && (dimensions.width !== canvasDimensions.width || dimensions.height !== canvasDimensions.height)) {
    throw new Error('WebP canvas dimensions do not match image dimensions');
  }
  return dimensions;
}

async function validateDraftSemantics(catalog, manifest, pronunciationEvidence, rootDir, mode, acceptedSourceContext, animationManifest = null) {
  const errors = [];
  const entries = catalog.entries;
  const assets = manifest.assets;
  const evidenceRows = pronunciationEvidence.entries;
  const categoryCounts = countBy(Object.entries(Object.groupBy(entries, (entry) => entry.category))
    .map(([key, value]) => [key, value.length]));
  const partOfSpeechCounts = countBy(Object.entries(Object.groupBy(entries, (entry) => entry.partOfSpeech))
    .map(([key, value]) => [key, value.length]));

  if (mode === 'release' && pronunciationEvidence.redistributionStatus !== 'approved') {
    errors.push('pronunciation data redistribution and license compatibility review is not approved');
  }
  if (mode === 'release' && pronunciationEvidence.datasetId !== 'cmudict-en-us-ipa-v1') {
    errors.push('release requires the accepted CMUdict IPA dataset');
  }
  if (pronunciationEvidence.datasetId === 'cmudict-en-us-ipa-v1') {
    if (pronunciationEvidence.source.commit !== CMUDICT_REVISION
      || pronunciationEvidence.source.dictionarySha256 !== CMUDICT_SHA256
      || pronunciationEvidence.source.licenseSha256 !== CMUDICT_LICENSE_SHA256) {
      errors.push('active CMUdict evidence does not match the pinned source and license');
    }
    if (!acceptedSourceContext) {
      errors.push('pinned CMUdict candidate or acceptance decision is unavailable');
    } else {
      try {
        assertEvidenceMatchesCandidate(
          pronunciationEvidence,
          acceptedSourceContext.candidate,
          acceptedSourceContext.acceptance,
          acceptedSourceContext.candidateBytes,
        );
      } catch (error) {
        errors.push(error.message);
      }
    }
  }

  if (assets.length !== entries.length) errors.push(`manifest must contain one asset per entry; found ${assets.length} rows`);
  if (evidenceRows.length !== entries.length) errors.push(`pronunciation evidence must contain one row per entry; found ${evidenceRows.length} rows`);

  const pronunciationById = new Map();
  const evidenceIds = new Set();
  for (const evidence of evidenceRows) {
    if (evidenceIds.has(evidence.id)) errors.push(`duplicate pronunciation evidence ID ${evidence.id}`);
    evidenceIds.add(evidence.id);
    pronunciationById.set(evidence.id, evidence);
  }

  const entryById = new Map();
  const meaningKeys = new Set();
  const entryIds = new Set();
  for (const entry of entries) {
    if (entryIds.has(entry.id)) errors.push(`duplicate catalog ID ${entry.id}`);
    entryIds.add(entry.id);
    entryById.set(entry.id, entry);
    const meaningKey = JSON.stringify([entry.lemma, entry.partOfSpeech, entry.meaning.ru]
      .map((value) => value.trim().normalize('NFC').toLowerCase()));
    if (meaningKeys.has(meaningKey)) errors.push(`duplicate lemma, part of speech, and Russian meaning at ${entry.id}`);
    meaningKeys.add(meaningKey);
    if (entry.visual.assetId !== entry.id) errors.push(`visual asset reference must match catalog ID at ${entry.id}`);
    const pronunciationEvidenceForEntry = pronunciationById.get(entry.id);
    const sourceEvidence = pronunciationEvidenceForEntry?.selectedSource ?? pronunciationEvidenceForEntry?.sourceComponents;
    if (!pronunciationEvidenceForEntry) errors.push(`IPA source or documented source gap is missing at ${entry.id}`);
    else if (pronunciationEvidenceForEntry.verificationStatus !== entry.pronunciation.verificationStatus
      || pronunciationEvidenceForEntry.reviewConfidence !== entry.pronunciation.reviewConfidence) {
      errors.push(`pronunciation status/confidence do not match the evidence ledger at ${entry.id}`);
    }
    if (pronunciationEvidenceForEntry
      && (pronunciationEvidenceForEntry.lemma !== entry.lemma
        || pronunciationEvidenceForEntry.partOfSpeech !== entry.partOfSpeech)) {
      errors.push(`CMUdict evidence identity does not match catalog at ${entry.id}`);
    }
    if (entry.editorialStatus === 'reviewed'
      && pronunciationEvidence.datasetId === 'cmudict-en-us-ipa-v1'
      && JSON.stringify(entry.editorialReview) !== JSON.stringify(pronunciationEvidence.editorialReview)) {
      errors.push(`editorial review evidence does not match the accepted card review at ${entry.id}`);
    }
    if (entry.pronunciation.verificationStatus === 'verified') {
      if (!sourceEvidence || !pronunciationEvidenceForEntry?.phonemicIPA) {
        errors.push(`verified IPA at ${entry.id} requires an ARPAbet source record and converted IPA`);
      } else if (pronunciationEvidenceForEntry.phonemicIPA !== entry.pronunciation.ipa) {
        errors.push(`catalog IPA does not match its CMUdict evidence at ${entry.id}`);
      } else if (pronunciationEvidence.datasetId === 'cmudict-en-us-ipa-v1'
        && rebuildCandidateIPA(pronunciationEvidenceForEntry) !== entry.pronunciation.ipa) {
        errors.push(`converted IPA does not reproduce from the recorded ARPAbet at ${entry.id}`);
      }
    }
    if (entry.pronunciation.verificationStatus === 'verified'
      && (!entry.pronunciation.ipa || !sourceEvidence || !entry.pronunciation.reviewConfidence)) {
      errors.push(`verified IPA at ${entry.id} requires a transcription, source evidence, and separate linguistic confidence`);
    }
    if (entry.pronunciation.verificationStatus === 'verified' && entry.pronunciation.reviewConfidence === 'low') {
      errors.push(`verified IPA at ${entry.id} cannot have low linguistic confidence`);
    }
    if (entry.pronunciation.verificationStatus === 'pending'
      && (entry.pronunciation.ipa !== null || entry.pronunciation.reviewConfidence !== null)) {
      errors.push(`pending IPA at ${entry.id} must remain null and must not claim linguistic confidence`);
    }
    if (mode === 'release') {
      if (entry.editorialStatus !== 'reviewed') errors.push(`entry ${entry.id} is ${entry.editorialStatus}; release requires reviewed editorial content`);
      if (entry.pronunciation.ipa === null) errors.push(`entry ${entry.id} has no reviewed IPA; release requires pronunciation QA`);
      if (entry.pronunciation.verificationStatus !== 'verified' || !sourceEvidence
        || !entry.pronunciation.reviewConfidence) {
        errors.push(`entry ${entry.id} is missing independently recorded IPA verification, source, or linguistic confidence`);
      }
      if (!entry.editorialReview?.reviewer || !entry.editorialReview?.source || !entry.editorialReview?.reviewedAt) {
        errors.push(`entry ${entry.id} is missing editorial review evidence (reviewer, source, and date)`);
      } else if (Number.isNaN(Date.parse(entry.editorialReview.reviewedAt))) {
        errors.push(`entry ${entry.id} editorial review date is invalid`);
      }
    }
  }

  for (const id of evidenceIds) {
    if (!entryIds.has(id)) errors.push(`pronunciation evidence ID ${id} has no catalog entry`);
  }

  const assetById = new Map();
  const manifestIds = new Set();
  const manifestPaths = new Set();
  const publicRoot = resolve(rootDir, 'app/public');
  const approvedImageBuffers = [];
  const licensePath = resolve(publicRoot, 'licenses/CMUDICT-LICENSE.txt');
  if (!isWithin(publicRoot, licensePath) || !existsSync(licensePath)) {
    errors.push('missing public CMUdict license notice');
  } else {
    const licenseStat = lstatSync(licensePath);
    if (!licenseStat.isFile() || licenseStat.isSymbolicLink()) {
      errors.push('public CMUdict license notice is not a regular file');
    } else {
      const licenseHash = createHash('sha256').update(readFileSync(licensePath)).digest('hex');
      if (licenseHash !== CMUDICT_LICENSE_SHA256) errors.push('public CMUdict license notice does not match the pinned source license');
    }
  }
  const dataLicensePath = resolve(rootDir, 'data/content/CMUDICT-LICENSE.txt');
  if (!existsSync(dataLicensePath)
    || createHash('sha256').update(readFileSync(dataLicensePath)).digest('hex') !== CMUDICT_LICENSE_SHA256) {
    errors.push('data CMUdict license notice does not match the pinned source license');
  }
  for (const asset of assets) {
    if (manifestIds.has(asset.id)) errors.push(`duplicate manifest ID ${asset.id}`);
    if (manifestPaths.has(asset.path)) errors.push(`duplicate manifest path ${asset.path}`);
    manifestIds.add(asset.id);
    manifestPaths.add(asset.path);
    assetById.set(asset.id, asset);
    if (!entryById.has(asset.id)) errors.push(`manifest asset ${asset.id} has no catalog entry`);
    if (asset.path !== `assets/vocabulary/${asset.id}.webp`) errors.push(`asset ${asset.id} has an unsafe or mismatched path: ${asset.path}`);

    const fullPath = resolve(publicRoot, asset.path);
    if (!isWithin(publicRoot, fullPath)) errors.push(`asset ${asset.id} resolves outside app/public`);
    const fileExists = existsSync(fullPath);
    if (asset.status === 'planned') {
      if (asset.sha256 !== null || asset.provenance !== null) errors.push(`planned asset ${asset.id} must not claim an approved hash or provenance`);
      if (fileExists) errors.push(`planned asset ${asset.id} must not be placed in the static payload`);
      if (mode === 'release' && !fileExists) errors.push(`planned asset ${asset.id} is missing its required artwork file`);
    } else if (asset.status === 'approved') {
      if (!asset.sha256 || !asset.provenance) errors.push(`approved asset ${asset.id} requires a SHA-256 and review provenance`);
      if (!fileExists) {
        errors.push(`approved asset ${asset.id} is missing its file`);
      } else {
        const stat = lstatSync(fullPath);
        if (!stat.isFile() || stat.isSymbolicLink()) {
          errors.push(`approved asset ${asset.id} is not a regular file`);
        } else {
          const bytes = readFileSync(fullPath);
          if (bytes.length > MAX_ASSET_BYTES) errors.push(`asset ${asset.id} exceeds the 100 KiB limit`);
          try {
            const dimensions = inspectWebp(bytes);
            if (dimensions.width !== asset.width || dimensions.height !== asset.height) {
              errors.push(`asset ${asset.id} dimensions are ${dimensions.width}x${dimensions.height}; expected ${asset.width}x${asset.height}`);
            }
            approvedImageBuffers.push({ id: asset.id, bytes });
          } catch (error) {
            errors.push(`asset ${asset.id} is not a valid WebP: ${error.message}`);
          }
          const hash = createHash('sha256').update(bytes).digest('hex');
          if (asset.sha256 !== hash) errors.push(`asset ${asset.id} SHA-256 does not match the manifest`);
          if (asset.provenance?.reviewedAt && Number.isNaN(Date.parse(asset.provenance.reviewedAt))) {
            errors.push(`asset ${asset.id} review date is invalid`);
          }
        }
      }
    } else {
      errors.push(`asset ${asset.id} has unknown status ${asset.status}`);
    }
  }

  for (const entry of entries) {
    if (!assetById.has(entry.visual.assetId)) errors.push(`entry ${entry.id} references missing manifest asset ${entry.visual.assetId}`);
  }
  for (const asset of assets) {
    if (!entryById.has(asset.id)) continue;
    if (entryById.get(asset.id).visual.assetId !== asset.id) errors.push(`asset ${asset.id} is not mapped one-to-one to its catalog visual`);
  }

  const approvedAnimationFiles = new Map();
  if (animationManifest) {
    const staticManifestPath = resolve(rootDir, 'data/content/assets-v1.json');
    if (!existsSync(staticManifestPath)
      || createHash('sha256').update(readFileSync(staticManifestPath)).digest('hex') !== animationManifest.staticManifestSha256) {
      errors.push('animation manifest does not bind the unchanged static asset manifest');
    }
    for (const animation of animationManifest.entries ?? []) {
      const staticPoster = assetById.get(animation.candidateId);
      if (animation.status !== 'approved' || !staticPoster || staticPoster.status !== 'approved'
        || staticPoster.path !== animation.poster.path || staticPoster.sha256 !== animation.poster.sha256) {
        errors.push(`animation ${animation.candidateId} is not bound to its approved static poster`);
      }
      const animationPath = animation.animation.path;
      const fullPath = resolve(publicRoot, animationPath);
      if (!isWithin(publicRoot, fullPath)) {
        errors.push(`animation ${animation.candidateId} resolves outside app/public`);
        continue;
      }
      approvedAnimationFiles.set(animationPath, animation.animation.sha256);
      if (!existsSync(fullPath)) {
        errors.push(`approved animation ${animation.candidateId} is missing its SVG file`);
        continue;
      }
      const stat = lstatSync(fullPath);
      if (!stat.isFile() || stat.isSymbolicLink()) {
        errors.push(`approved animation ${animation.candidateId} is not a regular file`);
        continue;
      }
      const bytes = readFileSync(fullPath);
      if (bytes.length !== animation.animation.bytes
        || createHash('sha256').update(bytes).digest('hex') !== animation.animation.sha256) {
        errors.push(`approved animation ${animation.candidateId} does not match its manifest size or SHA-256`);
      }
    }
  }

  for (const file of walkFiles(publicRoot)) {
    if (file.unsafe) {
      errors.push(`unsafe static asset path ${relative(publicRoot, file.path)}`);
      continue;
    }
    const path = relative(publicRoot, file.path).split(sep).join('/');
    if (path === 'licenses/CMUDICT-LICENSE.txt') continue;
    const asset = assets.find((candidate) => candidate.path === path);
    const animationSha = approvedAnimationFiles.get(path);
    if (!asset && animationSha) {
      if (createHash('sha256').update(readFileSync(file.path)).digest('hex') !== animationSha) {
        errors.push(`public animation ${path} does not match its approved manifest SHA-256`);
      }
    } else if (!asset) errors.push(`unexpected public file ${path}; only approved catalog assets or separately approved animations may be deployed`);
    else if (asset.status !== 'approved') errors.push(`public file ${path} is not approved in the manifest`);
  }

  const hashes = new Set();
  for (const asset of assets) {
    if (asset.status === 'approved' && asset.sha256 && hashes.has(asset.sha256)) {
      errors.push(`asset ${asset.id} duplicates another asset by SHA-256`);
    }
    if (asset.status === 'approved' && asset.sha256) hashes.add(asset.sha256);
    if (mode === 'release') {
      if (asset.status !== 'approved') errors.push(`asset ${asset.id} is ${asset.status}; release requires approved artwork`);
      if (!asset.provenance?.reviewer || !asset.provenance?.reviewedAt) {
        errors.push(`asset ${asset.id} requires reviewer and review date provenance`);
      }
    }
  }

  const decodedImages = await decodeWebpBuffers(approvedImageBuffers);
  for (const { id, width, height, error } of decodedImages.values()) {
    if (error) errors.push(`asset ${id} failed Chromium WebP pixel decoding: ${error}`);
    else if (width !== 512 || height !== 512) errors.push(`asset ${id} decoded to ${width}x${height}; expected 512x512`);
  }

  return {
    errors,
    summary: {
      entryCount: entries.length,
      assetCount: assets.length,
      draftEntryCount: entries.filter((entry) => entry.editorialStatus === 'draft').length,
      nullIpaCount: entries.filter((entry) => entry.pronunciation.ipa === null).length,
      verifiedIpaCount: entries.filter((entry) => entry.pronunciation.verificationStatus === 'verified').length,
      pendingIpaCount: entries.filter((entry) => entry.pronunciation.verificationStatus === 'pending').length,
      plannedAssetCount: assets.filter((asset) => asset.status === 'planned').length,
      approvedAssetCount: assets.filter((asset) => asset.status === 'approved').length,
      approvedAnimationCount: animationManifest?.entries?.filter((entry) => entry.status === 'approved').length ?? 0,
      categoryCounts,
      partOfSpeechCounts,
    },
  };
}

export async function validateContent({ catalog, manifest, pronunciationEvidence, animationManifest: suppliedAnimationManifest, rootDir = here, mode = 'draft' }) {
  if (!['draft', 'release'].includes(mode)) throw new Error(`Unknown content validation mode: ${mode}`);
  const resolvedRoot = resolve(rootDir);
  const evidence = pronunciationEvidence ?? loadJson(join(resolvedRoot, 'data/content/pronunciation-evidence-v2.json'));
  const animationManifestPath = join(resolvedRoot, 'data/content/animations-v1.json');
  let animationManifest = suppliedAnimationManifest ?? null;
  let animationManifestLoadError = null;
  if (!animationManifest && existsSync(animationManifestPath)) {
    try { animationManifest = loadJson(animationManifestPath); }
    catch (error) { animationManifestLoadError = error.message; }
  }

  const errors = [
    ...schemaErrors(validateCatalogSchema, catalog, 'catalog'),
    ...schemaErrors(validateAssetSchema, manifest, 'asset manifest'),
    ...schemaErrors(validatePronunciationEvidenceSchema, evidence, 'pronunciation evidence'),
    ...(animationManifest ? schemaErrors(validateAnimationManifestSchema, animationManifest, 'animation manifest') : []),
    ...(animationManifestLoadError ? [`unable to load animation manifest: ${animationManifestLoadError}`] : []),
  ];
  if (errors.length) throw new ContentValidationError(errors);

  let acceptedSourceContext = null;
  if (evidence.datasetId === 'cmudict-en-us-ipa-v1') {
    try {
      const candidateRoot = existsSync(join(resolvedRoot, 'data/content/cmudict-ipa-candidate-v1.json'))
        ? resolvedRoot
        : here;
      const candidateBytes = readFileSync(join(candidateRoot, 'data/content/cmudict-ipa-candidate-v1.json'));
      acceptedSourceContext = {
        candidateBytes,
        candidate: JSON.parse(candidateBytes.toString('utf8')),
        acceptance: loadJson(join(candidateRoot, 'data/content/cmudict-ipa-acceptance-v1.json')),
      };
    } catch (error) {
      throw new ContentValidationError([`unable to load pinned CMUdict candidate and acceptance: ${error.message}`]);
    }
  }

  const result = await validateDraftSemantics(catalog, manifest, evidence, resolvedRoot, mode, acceptedSourceContext, animationManifest);
  if (result.errors.length) throw new ContentValidationError(result.errors);
  return result.summary;
}

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

async function runCli() {
  const modeIndex = process.argv.indexOf('--mode');
  const mode = modeIndex >= 0 ? process.argv[modeIndex + 1] : 'draft';
  try {
    const summary = await validateContent({
      catalog: loadJson(join(here, 'data/content/starter-v1.json')),
      manifest: loadJson(join(here, 'data/content/assets-v1.json')),
      pronunciationEvidence: loadJson(join(here, 'data/content/pronunciation-evidence-v2.json')),
      rootDir: here,
      mode,
    });
    console.log(`Content validation (${mode}) passed: ${summary.entryCount} entries, ${summary.assetCount} static assets, ${summary.approvedAnimationCount} approved animations.`);
    if (mode === 'draft') {
      console.log(`${summary.draftEntryCount} draft entries, ${summary.verifiedIpaCount} source-verified IPA, ${summary.pendingIpaCount} pending IPA, ${summary.plannedAssetCount} planned assets.`);
    }
  } catch (error) {
    if (error instanceof ContentValidationError) {
      console.error(error.message);
      console.error(formatValidationErrors(error.errors));
      process.exitCode = 1;
    } else {
      throw error;
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runCli();
