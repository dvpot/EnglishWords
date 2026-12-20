import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeWebpBuffers } from './webp-decoder.mjs';
import { PILOT_IDS } from './pilot-assets-config.mjs';
import { assertSafeDirectory, approvedProductionProvenance, isWithin, resolveRegularFile, validatePilotAssetState } from './pilot-assets.mjs';

const projectRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));

function readJson(rootDir, path) {
  resolveRegularFile(rootDir, path, 'data/content');
  return JSON.parse(readFileSync(resolve(rootDir, path), 'utf8'));
}

function lstatExists(path) {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

function parseIds(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('укажите --ids ew-0001[,ew-0002,...]');
  const ids = value.split(',').map((id) => id.trim());
  if (ids.some((id) => !id)) throw new Error('--ids содержит пустой ID');
  if (new Set(ids).size !== ids.length) throw new Error('--ids не должен содержать повторяющиеся ID');
  const unknown = ids.filter((id) => !PILOT_IDS.includes(id));
  if (unknown.length) throw new Error(`вне pilot allowlist: ${unknown.join(', ')}`);
  return ids;
}

function getArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (key !== '--ids') throw new Error(`неизвестный аргумент ${key}`);
    if (values[key]) throw new Error(`аргумент ${key} указан повторно`);
    values[key] = argv[index + 1];
    index += 1;
  }
  return { ids: parseIds(values['--ids']) };
}

export async function importApprovedPilotAssets({ rootDir = projectRoot, ids }) {
  if (!Array.isArray(ids) || ids.length === 0) throw new Error('must pass an explicit non-empty ID list');
  if (new Set(ids).size !== ids.length) throw new Error('duplicate asset ID in import request');
  const unknown = ids.filter((id) => !PILOT_IDS.includes(id));
  if (unknown.length) throw new Error(`IDs are outside the eight-asset pilot: ${unknown.join(', ')}`);

  assertSafeDirectory(rootDir, 'data/content');
  assertSafeDirectory(rootDir, 'app/public/assets/vocabulary');
  const pilotManifest = readJson(rootDir, 'data/content/pilot-assets-v1.json');
  const productionManifestPath = resolve(rootDir, 'data/content/assets-v1.json');
  resolveRegularFile(rootDir, 'data/content/assets-v1.json', 'data/content');
  const productionManifest = JSON.parse(readFileSync(productionManifestPath, 'utf8'));
  const catalog = readJson(rootDir, 'data/content/starter-v1.json');
  const states = await validatePilotAssetState({ rootDir, pilotManifest, productionManifest, catalog });
  const stateById = new Map(states.map((state) => [state.asset.id, state]));
  const selected = ids.map((id) => {
    const state = stateById.get(id);
    if (state.ownerReview.status !== 'approved') {
      throw new Error(`${id} is ${state.ownerReview.status}; only SHA-bound owner-approved candidates can be imported`);
    }
    return state;
  });

  const selectedHashes = new Set();
  for (const state of selected) {
    const hash = state.asset.productionCandidate.sha256;
    if (selectedHashes.has(hash)) throw new Error(`${state.asset.id} duplicates another selected candidate by SHA-256`);
    selectedHashes.add(hash);
    for (const other of productionManifest.assets) {
      if (other.id !== state.asset.id && other.status === 'approved' && other.sha256 === hash) {
        throw new Error(`${state.asset.id} duplicates approved production asset ${other.id} by SHA-256`);
      }
    }
  }

  const pendingImports = selected.filter((state) => !state.alreadyImported);
  if (pendingImports.length === 0) {
    return { imported: [], alreadyImported: selected.map(({ asset }) => asset.id) };
  }

  const decoded = await decodeWebpBuffers(pendingImports.map(({ asset, candidateBytes }) => ({ id: asset.id, bytes: candidateBytes })));
  for (const { asset } of pendingImports) {
    const result = decoded.get(asset.id);
    if (!result || result.error || result.width !== 512 || result.height !== 512) {
      throw new Error(`${asset.id} WebP failed Chromium pixel decoding: ${result?.error ?? 'no decoder result'}`);
    }
  }

  const updatedManifest = structuredClone(productionManifest);
  for (const state of pendingImports) {
    const manifestRow = updatedManifest.assets.find((asset) => asset.id === state.asset.id);
    const expectedProvenance = approvedProductionProvenance(state.asset, state.ownerReview);
    if (manifestRow.status !== 'planned' || manifestRow.sha256 !== null || manifestRow.provenance !== null) {
      throw new Error(`${state.asset.id} production row is not in a clean planned state`);
    }
    manifestRow.status = 'approved';
    manifestRow.sha256 = state.asset.productionCandidate.sha256;
    manifestRow.provenance = expectedProvenance;
  }

  const vocabularyDirectory = 'app/public/assets/vocabulary';
  const manifestDirectory = 'data/content';
  assertSafeDirectory(rootDir, vocabularyDirectory);
  assertSafeDirectory(rootDir, manifestDirectory);
  const manifestStat = lstatSync(productionManifestPath);
  if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) throw new Error('production asset manifest must be a regular file');

  mkdirSync(resolve(rootDir, vocabularyDirectory), { recursive: true });
  const createdFiles = [];
  const temporaryManifest = resolve(rootDir, manifestDirectory, `.assets-v1.import-${randomUUID()}.tmp`);
  try {
    for (const state of pendingImports) {
      const destinationRelative = `app/public/assets/vocabulary/${state.asset.id}.webp`;
      assertSafeDirectory(rootDir, vocabularyDirectory);
      const destination = resolve(rootDir, destinationRelative);
      if (!isWithin(resolve(rootDir, 'app/public/assets/vocabulary'), destination)) throw new Error(`${state.asset.id} destination path escapes the vocabulary asset directory`);
      if (lstatExists(destination)) throw new Error(`${state.asset.id} destination already exists; refusing to overwrite it`);
      writeFileSync(destination, state.candidateBytes, { flag: 'wx' });
      createdFiles.push(destination);
    }

    writeFileSync(temporaryManifest, `${JSON.stringify(updatedManifest, null, 2)}\n`, { flag: 'wx' });
    renameSync(temporaryManifest, productionManifestPath);
  } catch (error) {
    for (const path of createdFiles) rmSync(path, { force: true });
    rmSync(temporaryManifest, { force: true });
    throw error;
  }

  return {
    imported: pendingImports.map(({ asset }) => asset.id),
    alreadyImported: selected.filter(({ alreadyImported: done }) => done).map(({ asset }) => asset.id),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { ids } = getArgs(process.argv.slice(2));
    const result = await importApprovedPilotAssets({ ids });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`Импорт пилотных ресурсов остановлен: ${error.message}`);
    process.exitCode = 1;
  }
}
