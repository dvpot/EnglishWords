import Ajv2020 from 'ajv/dist/2020.js';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('../', import.meta.url));
const catalogSchema = JSON.parse(readFileSync(join(here, 'data/content/starter-v1.schema.json'), 'utf8'));
const assetSchema = JSON.parse(readFileSync(join(here, 'data/content/assets-v1.schema.json'), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
const validateCatalogSchema = ajv.compile(catalogSchema);
const validateAssetSchema = ajv.compile(assetSchema);

const EXPECTED_CATEGORIES = {
  people: 10,
  home: 10,
  food: 10,
  everyday: 10,
  body: 10,
  'places-transport': 10,
  'nature-animals': 10,
  actions: 30,
  qualities: 20,
  colors: 10,
  numbers: 10,
  position: 10,
};
const EXPECTED_PARTS_OF_SPEECH = {
  noun: 70,
  verb: 30,
  adjective: 30,
  numeral: 10,
  preposition: 8,
  adverb: 2,
};
const NUMERALS = [
  ['one', 'один'], ['two', 'два'], ['three', 'три'], ['four', 'четыре'], ['five', 'пять'],
  ['six', 'шесть'], ['seven', 'семь'], ['eight', 'восемь'], ['nine', 'девять'], ['ten', 'десять'],
];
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

  for (let offset = 12; offset + 8 <= bytes.length;) {
    const kind = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const data = offset + 8;
    const end = data + size;
    if (end > bytes.length) throw new Error('truncated WebP chunk');

    if (kind === 'VP8X' && size >= 10) {
      return {
        width: 1 + bytes[data + 4] + (bytes[data + 5] << 8) + (bytes[data + 6] << 16),
        height: 1 + bytes[data + 7] + (bytes[data + 8] << 8) + (bytes[data + 9] << 16),
      };
    }
    if (kind === 'VP8 ' && size >= 10
      && bytes[data + 3] === 0x9d && bytes[data + 4] === 0x01 && bytes[data + 5] === 0x2a) {
      return {
        width: bytes.readUInt16LE(data + 6) & 0x3fff,
        height: bytes.readUInt16LE(data + 8) & 0x3fff,
      };
    }
    if (kind === 'VP8L' && size >= 5 && bytes[data] === 0x2f) {
      return {
        width: 1 + bytes[data + 1] + ((bytes[data + 2] & 0x3f) << 8),
        height: 1 + ((bytes[data + 2] & 0xc0) >> 6) + (bytes[data + 3] << 2) + ((bytes[data + 4] & 0x0f) << 10),
      };
    }

    offset = end + (size % 2);
  }
  throw new Error('WebP image chunk with dimensions was not found');
}

function validateDraftSemantics(catalog, manifest, rootDir, mode) {
  const errors = [];
  const entries = catalog.entries;
  const assets = manifest.assets;
  const categoryCounts = countBy(Object.entries(Object.groupBy(entries, (entry) => entry.category))
    .map(([key, value]) => [key, value.length]));
  const partOfSpeechCounts = countBy(Object.entries(Object.groupBy(entries, (entry) => entry.partOfSpeech))
    .map(([key, value]) => [key, value.length]));

  if (entries.length !== 150) errors.push(`catalog must contain 150 entries; found ${entries.length}`);
  if (assets.length !== entries.length) errors.push(`manifest must contain one asset per entry; found ${assets.length} rows`);
  for (const [category, count] of Object.entries(EXPECTED_CATEGORIES)) {
    if (categoryCounts[category] !== count) errors.push(`category ${category} must contain ${count} entries; found ${categoryCounts[category] ?? 0}`);
  }
  for (const [partOfSpeech, count] of Object.entries(EXPECTED_PARTS_OF_SPEECH)) {
    if (partOfSpeechCounts[partOfSpeech] !== count) errors.push(`part of speech ${partOfSpeech} must contain ${count} entries; found ${partOfSpeechCounts[partOfSpeech] ?? 0}`);
  }

  const entryById = new Map();
  const meaningKeys = new Set();
  const entryIds = new Set();
  for (const [index, entry] of entries.entries()) {
    if (entryIds.has(entry.id)) errors.push(`duplicate catalog ID ${entry.id}`);
    entryIds.add(entry.id);
    entryById.set(entry.id, entry);
    if (entry.id !== `ew-${String(index + 1).padStart(4, '0')}`) errors.push(`catalog ID sequence is invalid at ${entry.id}`);
    const meaningKey = `${entry.partOfSpeech}|${entry.meaning.ru.trim().toLocaleLowerCase('ru')}`;
    if (meaningKeys.has(meaningKey)) errors.push(`duplicate Russian meaning for part of speech at ${entry.id}`);
    meaningKeys.add(meaningKey);
    if (entry.visual.assetId !== entry.id) errors.push(`visual asset reference must match catalog ID at ${entry.id}`);
    if (mode === 'release') {
      if (entry.editorialStatus !== 'reviewed') errors.push(`entry ${entry.id} is ${entry.editorialStatus}; release requires reviewed editorial content`);
      if (entry.pronunciation.ipa === null) errors.push(`entry ${entry.id} has no reviewed IPA; release requires pronunciation QA`);
      if (!entry.editorialReview?.reviewer || !entry.editorialReview?.source || !entry.editorialReview?.reviewedAt) {
        errors.push(`entry ${entry.id} is missing editorial review evidence (reviewer, source, and date)`);
      } else if (Number.isNaN(Date.parse(entry.editorialReview.reviewedAt))) {
        errors.push(`entry ${entry.id} editorial review date is invalid`);
      }
    }
  }

  const numeralEntries = entries.filter((entry) => entry.category === 'numbers');
  for (let index = 0; index < NUMERALS.length; index += 1) {
    const [lemma, meaning] = NUMERALS[index];
    const entry = numeralEntries[index];
    if (!entry || entry.lemma !== lemma || entry.meaning.ru !== meaning) {
      errors.push(`number entry ${index + 1} must be ${lemma} / ${meaning}`);
    }
  }

  const assetById = new Map();
  const manifestIds = new Set();
  const manifestPaths = new Set();
  const publicRoot = resolve(rootDir, 'app/public');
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

  for (const file of walkFiles(publicRoot)) {
    if (file.unsafe) {
      errors.push(`unsafe static asset path ${relative(publicRoot, file.path)}`);
      continue;
    }
    const path = relative(publicRoot, file.path).split(sep).join('/');
    const asset = assets.find((candidate) => candidate.path === path);
    if (!asset) errors.push(`unexpected public file ${path}; only approved catalog assets may be deployed`);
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

  return {
    errors,
    summary: {
      entryCount: entries.length,
      assetCount: assets.length,
      draftEntryCount: entries.filter((entry) => entry.editorialStatus === 'draft').length,
      nullIpaCount: entries.filter((entry) => entry.pronunciation.ipa === null).length,
      plannedAssetCount: assets.filter((asset) => asset.status === 'planned').length,
      approvedAssetCount: assets.filter((asset) => asset.status === 'approved').length,
      categoryCounts,
      partOfSpeechCounts,
    },
  };
}

export function validateContent({ catalog, manifest, rootDir = here, mode = 'draft' }) {
  if (!['draft', 'release'].includes(mode)) throw new Error(`Unknown content validation mode: ${mode}`);

  const errors = [
    ...schemaErrors(validateCatalogSchema, catalog, 'catalog'),
    ...schemaErrors(validateAssetSchema, manifest, 'asset manifest'),
  ];
  if (errors.length) throw new ContentValidationError(errors);

  const result = validateDraftSemantics(catalog, manifest, resolve(rootDir), mode);
  if (result.errors.length) throw new ContentValidationError(result.errors);
  return result.summary;
}

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function runCli() {
  const modeIndex = process.argv.indexOf('--mode');
  const mode = modeIndex >= 0 ? process.argv[modeIndex + 1] : 'draft';
  try {
    const summary = validateContent({
      catalog: loadJson(join(here, 'data/content/starter-v1.json')),
      manifest: loadJson(join(here, 'data/content/assets-v1.json')),
      rootDir: here,
      mode,
    });
    console.log(`Content validation (${mode}) passed: ${summary.entryCount} entries, ${summary.assetCount} assets.`);
    if (mode === 'draft') {
      console.log(`${summary.draftEntryCount} draft entries, ${summary.nullIpaCount} unreviewed IPA fields, ${summary.plannedAssetCount} planned assets.`);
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runCli();
