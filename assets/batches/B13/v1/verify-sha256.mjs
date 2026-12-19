import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstat, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  B13_CANDIDATE_SHA256,
  B13_IDS,
  B13_OWNER_DECISION_DOCUMENT,
  B13_REVIEW_DOCUMENT,
  validateB13Lifecycle,
} from './b13-lifecycle.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const manifestPath = 'assets/batches/B13/v1/manifest.json';
const provenancePath = 'assets/batches/B13/v1/provenance.json';
const checksumsPath = 'assets/batches/B13/v1/SHA256SUMS';
const verifierPath = 'assets/batches/B13/v1/verify-sha256.mjs';
const lifecyclePath = 'assets/batches/B13/v1/qa/sha256-lifecycle-post-import.json';
const historicalResultPath = 'assets/batches/B13/v1/qa/sha256-verification.json';
const baselinePath = 'assets/batches/B13/v1/qa/pre-b13-production-manifest.json';
const galleryPath = 'docs/content/B13_REVIEW.md';
const expectedBaselineSha256 = '94261ca5c9a8fb4e94cdcb7b22a5c6b15455c03480f178a167ad86240a3f1f89';
const expectedHistoricalResultSha256 = '01fb20081c2fa088e15998236bfd0ed1cf49c436195056a3b654a1ea41674596';
const layers = [
  { name: 'source', provenancePath: 'sourcePath', provenanceSha: 'sourceSha256' },
  { name: 'master', provenancePath: 'masterPath', provenanceSha: 'masterSha256' },
  { name: 'reviewWebp', provenancePath: 'reviewWebpPath', provenanceSha: 'reviewWebpSha256' },
];
const protectedFiles = [
  {
    id: 'ew-0133-three-static',
    path: 'app/public/assets/vocabulary/ew-0133.webp',
    sha256: '8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e',
  },
  {
    id: 'ew-0133-three-animation',
    path: 'app/public/assets/animations/ew-0133-three.svg',
    sha256: 'b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77',
  },
];

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function safeAbsolutePath(relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0 || isAbsolute(relativePath)) {
    throw new Error(`Ожидался относительный путь репозитория: ${relativePath}`);
  }
  const segments = relativePath.split(/[\\/]/);
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    throw new Error(`Недопустимый путь: ${relativePath}`);
  }
  const absolutePath = resolve(root, relativePath);
  const fromRoot = relative(root, absolutePath);
  if (fromRoot === '..' || fromRoot.startsWith(`..${sep}`)) throw new Error(`Путь вышел за пределы репозитория: ${relativePath}`);
  return absolutePath;
}

async function readRegularFile(relativePath) {
  const absolutePath = safeAbsolutePath(relativePath);
  const pathFromRoot = relative(root, absolutePath).split(sep);
  let cursor = root;
  for (const [index, segment] of pathFromRoot.entries()) {
    cursor = join(cursor, segment);
    const info = await lstat(cursor);
    if (info.isSymbolicLink()) throw new Error(`Символическая ссылка запрещена: ${relativePath}`);
    const last = index === pathFromRoot.length - 1;
    if (last ? !info.isFile() : !info.isDirectory()) throw new Error(`Ожидался обычный файл без symlink-компонентов: ${relativePath}`);
  }
  const bytes = await readFile(absolutePath);
  return { bytes, sha256: sha256(bytes), size: bytes.length };
}

async function fileExists(relativePath) {
  try {
    const info = await lstat(safeAbsolutePath(relativePath));
    if (info.isSymbolicLink() || !info.isFile()) throw new Error(`Ожидался обычный файл: ${relativePath}`);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

function parseChecksumInventory(text) {
  const entries = [];
  const seen = new Set();
  for (const [lineIndex, line] of text.trimEnd().split(/\r?\n/u).entries()) {
    const match = line.match(/^([a-f0-9]{64})  (.+)$/u);
    if (!match) throw new Error(`Неверная строка ${lineIndex + 1} в ${checksumsPath}`);
    const [, expectedSha256, path] = match;
    if (seen.has(path)) throw new Error(`Повтор пути в ${checksumsPath}: ${path}`);
    safeAbsolutePath(path);
    seen.add(path);
    entries.push({ path, expectedSha256 });
  }
  return entries;
}

function assertDecisionRows(document, label) {
  for (const [id, hash] of Object.entries(B13_CANDIDATE_SHA256)) {
    const row = document.split(/\r?\n/u).find((line) => line.includes(`| ${id} |`) && line.includes(`\`${hash}\``));
    if (!row) throw new Error(`${label} не содержит утверждённую строку SHA-256 для ${id}`);
  }
}

function stableJson(value) {
  return JSON.stringify(value);
}

async function main() {
  const mode = process.argv[2] ?? '--check';
  if (!['--check', '--write'].includes(mode) || process.argv.length > 3) {
    throw new Error('Использование: node assets/batches/B13/v1/verify-sha256.mjs [--check|--write]');
  }

  const failures = [];
  const fail = (message) => failures.push(message);
  const manifestFile = await readRegularFile(manifestPath);
  const manifest = JSON.parse(manifestFile.bytes.toString('utf8'));
  const provenance = JSON.parse((await readRegularFile(provenancePath)).bytes.toString('utf8'));
  const gallery = (await readRegularFile(galleryPath)).bytes.toString('utf8');
  const ownerDocument = (await readRegularFile(B13_OWNER_DECISION_DOCUMENT)).bytes.toString('utf8');
  const reviewDocument = (await readRegularFile(B13_REVIEW_DOCUMENT)).bytes.toString('utf8');
  const checksumsFile = await readRegularFile(checksumsPath);
  const baselineFile = await readRegularFile(baselinePath);
  const historicalFile = await readRegularFile(historicalResultPath);
  const baselineManifest = JSON.parse(baselineFile.bytes.toString('utf8'));
  const checksumEntries = parseChecksumInventory(checksumsFile.bytes.toString('utf8'));
  const checksumByPath = new Map(checksumEntries.map((entry) => [entry.path, entry.expectedSha256]));

  if (baselineFile.sha256 !== expectedBaselineSha256) fail('Неизменяемый исходный production manifest B13 повреждён');
  if (historicalFile.sha256 !== expectedHistoricalResultSha256) fail('Исторический pre-import SHA audit был изменён');
  try {
    const historical = JSON.parse(historicalFile.bytes.toString('utf8'));
    if (historical.result !== 'PASS' || historical.manifest?.candidateResourceCount !== 27
      || historical.checksumFile?.entryCount !== 38 || historical.productionManifest?.approved !== 132
      || historical.productionManifest?.planned !== 18) {
      fail('Исторический pre-import SHA audit имеет неожиданные показатели');
    }
  } catch (error) {
    fail(`Исторический pre-import SHA audit не читается: ${error.message}`);
  }

  const checksumInventory = [];
  for (const entry of checksumEntries) {
    try {
      const actual = await readRegularFile(entry.path);
      const matches = actual.sha256 === entry.expectedSha256;
      checksumInventory.push({ path: entry.path, expectedSha256: entry.expectedSha256, actualSha256: actual.sha256, bytes: actual.size, matches });
      if (!matches) fail(`SHA256SUMS mismatch: ${entry.path}`);
    } catch (error) {
      checksumInventory.push({ path: entry.path, expectedSha256: entry.expectedSha256, actualSha256: null, bytes: null, matches: false });
      fail(error.message);
    }
  }

  const requiredPaths = [manifestPath, verifierPath, 'assets/batches/B13/v1/b13-lifecycle.mjs', baselinePath,
    historicalResultPath, B13_OWNER_DECISION_DOCUMENT, B13_REVIEW_DOCUMENT];
  for (const requiredPath of requiredPaths) {
    if (!checksumByPath.has(requiredPath)) fail(`В ${checksumsPath} отсутствует ${requiredPath}`);
  }
  for (const protectedFile of protectedFiles) {
    if (!checksumByPath.has(protectedFile.path)) fail(`В ${checksumsPath} отсутствует защищённый файл ${protectedFile.path}`);
  }
  assertDecisionRows(ownerDocument, 'Решение владельца');
  assertDecisionRows(reviewDocument, 'Независимый Review');

  const candidates = manifest.candidates ?? [];
  const candidateIds = candidates.map((candidate) => candidate.id);
  if (stableJson(candidateIds) !== stableJson(B13_IDS)) fail('Состав или порядок ID кандидатов B13 изменился');
  if (manifest.summary?.candidateCount !== B13_IDS.length) fail('B13 manifest candidateCount не равен девяти');
  if (manifest.qa?.sha256VerificationScript !== verifierPath
    || manifest.qa?.sha256VerificationResults !== lifecyclePath
    || manifest.qa?.sha256HistoricalVerificationResults !== historicalResultPath) {
    fail('Пути воспроизводимой, текущей и исторической SHA verification должны совпадать с B13 manifest');
  }

  const productionFile = await readRegularFile('data/content/assets-v1.json');
  const productionManifest = JSON.parse(productionFile.bytes.toString('utf8'));
  const publicAssetSha256 = {};
  const productionCandidateFiles = [];
  for (const id of B13_IDS) {
    const row = productionManifest.assets?.find((asset) => asset.id === id);
    const publicPath = row ? `app/public/${row.path}` : `app/public/assets/vocabulary/${id}.webp`;
    if (row?.status === 'approved') {
      try {
        const actual = await readRegularFile(publicPath);
        publicAssetSha256[id] = actual.sha256;
        productionCandidateFiles.push({ id, path: publicPath, sha256: actual.sha256, bytes: actual.size, matches: actual.sha256 === B13_CANDIDATE_SHA256[id] });
        if (actual.sha256 !== B13_CANDIDATE_SHA256[id]) fail(`Импортированный B13 ресурс не совпадает с approved SHA: ${id}`);
        if (checksumByPath.get(publicPath) !== actual.sha256) fail(`Импортированный B13 ресурс отсутствует или отличается в SHA256SUMS: ${id}`);
      } catch (error) {
        publicAssetSha256[id] = null;
        productionCandidateFiles.push({ id, path: publicPath, sha256: null, bytes: null, matches: false });
        fail(error.message);
      }
    } else {
      publicAssetSha256[id] = null;
      if (await fileExists(publicPath)) fail(`До импорта для ${id} уже существует production-файл`);
    }
  }

  let lifecycle = null;
  try {
    lifecycle = validateB13Lifecycle({ manifest, productionManifest, baselineManifest, publicAssetSha256 });
  } catch (error) {
    fail(`B13 lifecycle: ${error.message}`);
  }

  const provenanceById = new Map((provenance.candidates ?? []).map((candidate) => [candidate.id, candidate]));
  const galleryShaById = new Map();
  const galleryPattern = /^\|\s*(ew-\d{4})\s*\|\s*[^|]+\|\s*\d+\s*\|\s*`([a-f0-9]{64})`\s*\|/gmu;
  for (const match of gallery.matchAll(galleryPattern)) galleryShaById.set(match[1], match[2]);

  const candidateResources = [];
  for (const candidate of candidates) {
    const expectedReviewSha = B13_CANDIDATE_SHA256[candidate.id];
    const provenanceCandidate = provenanceById.get(candidate.id);
    for (const layer of layers) {
      const asset = candidate.assets?.[layer.name];
      if (!asset?.path || !/^[a-f0-9]{64}$/u.test(asset.sha256 ?? '')) {
        fail(`В manifest отсутствуют путь/SHA для ${candidate.id}/${layer.name}`);
        continue;
      }
      if (layer.name === 'reviewWebp' && asset.sha256 !== expectedReviewSha) fail(`SHA WebP не утверждён владельцем: ${candidate.id}`);
      try {
        const actual = await readRegularFile(asset.path);
        const provenancePathMatches = provenanceCandidate?.[layer.provenancePath] === asset.path;
        const provenanceSha256 = provenanceCandidate?.[layer.provenanceSha] ?? null;
        const sumSha256 = checksumByPath.get(asset.path) ?? null;
        const matches = actual.sha256 === asset.sha256 && provenanceSha256 === asset.sha256
          && sumSha256 === asset.sha256 && provenancePathMatches && asset.bytes === actual.size;
        candidateResources.push({ id: candidate.id, layer: layer.name, path: asset.path,
          manifestSha256: asset.sha256, provenanceSha256, checksumsSha256: sumSha256,
          actualSha256: actual.sha256, manifestBytes: asset.bytes, actualBytes: actual.size, matches });
        if (!matches) fail(`SHA/provenance/size mismatch: ${candidate.id}/${layer.name}`);
      } catch (error) {
        candidateResources.push({ id: candidate.id, layer: layer.name, path: asset.path,
          manifestSha256: asset.sha256, provenanceSha256: provenanceCandidate?.[layer.provenanceSha] ?? null,
          checksumsSha256: checksumByPath.get(asset.path) ?? null, actualSha256: null,
          manifestBytes: asset.bytes, actualBytes: null, matches: false });
        fail(error.message);
      }
    }
  }

  const imageDirectoryInventories = [];
  for (const layer of layers) {
    const expectedPaths = candidates.map((candidate) => candidate.assets?.[layer.name]?.path).filter(Boolean).sort();
    const directory = `assets/batches/B13/v1/${layer.name === 'reviewWebp' ? 'review-webp' : layer.name}`;
    const directoryPath = safeAbsolutePath(directory);
    const directoryInfo = await lstat(directoryPath);
    if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) fail(`Ожидался обычный каталог без symlink: ${directory}`);
    const actualPaths = (await readdir(directoryPath, { withFileTypes: true }))
      .filter((entry) => (entry.isFile() || entry.isSymbolicLink()) && /\.(png|webp)$/iu.test(entry.name))
      .map((entry) => `${directory}/${entry.name}`).sort();
    const matches = stableJson(actualPaths) === stableJson(expectedPaths);
    imageDirectoryInventories.push({ layer: layer.name, expectedPaths, actualPaths, matches });
    if (!matches) fail(`Набор файлов каталога B13/${directory} не совпадает с manifest`);
  }

  const galleryShaChecks = B13_IDS.map((id) => {
    const candidate = candidates.find((item) => item.id === id);
    const expectedSha256 = B13_CANDIDATE_SHA256[id];
    const gallerySha256 = galleryShaById.get(id) ?? null;
    const matches = candidate?.assets?.reviewWebp?.sha256 === expectedSha256 && gallerySha256 === expectedSha256;
    if (!matches) fail(`WebP SHA в галерее не совпадает с approved SHA: ${id}`);
    return { id, manifestSha256: candidate?.assets?.reviewWebp?.sha256 ?? null, approvedSha256: expectedSha256, gallerySha256, matches };
  });
  if (galleryShaById.size !== B13_IDS.length) fail('Галерея должна содержать ровно девять строк с WebP SHA');

  const referenceRecords = candidates.map((candidate) => ({ path: candidate.provenance?.referencePath, sha256: candidate.provenance?.referenceSha256 }));
  const uniqueReferenceRecords = new Map(referenceRecords.map((record) => [`${record.path}:${record.sha256}`, record]));
  if (uniqueReferenceRecords.size !== 1) fail('B13 candidates не используют один и тот же утверждённый источник');
  const sourceMotifExpected = [...uniqueReferenceRecords.values()][0];
  let sourceMotif = null;
  if (!sourceMotifExpected?.path || !sourceMotifExpected?.sha256) {
    fail('В provenance не записан approved source motif');
  } else {
    try {
      const actual = await readRegularFile(sourceMotifExpected.path);
      sourceMotif = { path: sourceMotifExpected.path, expectedSha256: sourceMotifExpected.sha256,
        actualSha256: actual.sha256, bytes: actual.size, matches: actual.sha256 === sourceMotifExpected.sha256 };
      if (!sourceMotif.matches) fail('SHA approved source motif не совпадает с provenance');
    } catch (error) {
      sourceMotif = { path: sourceMotifExpected.path, expectedSha256: sourceMotifExpected.sha256, actualSha256: null, bytes: null, matches: false };
      fail(error.message);
    }
  }

  const protectedFileChecks = [];
  for (const reference of manifest.styleReferences ?? []) {
    try {
      const actual = await readRegularFile(reference.path);
      const matches = actual.sha256 === reference.sha256;
      protectedFileChecks.push({ id: reference.id, path: reference.path, expectedSha256: reference.sha256, actualSha256: actual.sha256, bytes: actual.size, matches });
      if (!matches) fail(`SHA утверждённого style reference не совпадает: ${reference.id}`);
    } catch (error) {
      protectedFileChecks.push({ id: reference.id, path: reference.path, expectedSha256: reference.sha256, actualSha256: null, bytes: null, matches: false });
      fail(error.message);
    }
  }
  for (const protectedFile of protectedFiles) {
    try {
      const actual = await readRegularFile(protectedFile.path);
      const matches = actual.sha256 === protectedFile.sha256;
      protectedFileChecks.push({ ...protectedFile, expectedSha256: protectedFile.sha256, actualSha256: actual.sha256, bytes: actual.size, matches });
      if (!matches) fail(`Защищённый ресурс ew-0133 изменён: ${protectedFile.path}`);
    } catch (error) {
      protectedFileChecks.push({ ...protectedFile, expectedSha256: protectedFile.sha256, actualSha256: null, bytes: null, matches: false });
      fail(error.message);
    }
  }

  const result = {
    schemaVersion: 2,
    algorithm: 'SHA-256',
    purpose: 'Проверка B13 Review и решения владельца, текущего pre/post-import lifecycle, baseline, фактических байтов, immutable исторического аудита и допустимого роста production manifest.',
    command: 'npm run assets:b13:verify-sha256',
    verifiedAtUtc: new Date().toISOString(),
    verifiedHead: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    lifecycle,
    manifest: { path: manifestPath, actualSha256: manifestFile.sha256, checksumsSha256: checksumByPath.get(manifestPath) ?? null,
      candidateCount: candidates.length, candidateResourceCount: candidateResources.length,
      matches: manifestFile.sha256 === checksumByPath.get(manifestPath) },
    baseline: { path: baselinePath, sha256: baselineFile.sha256, expectedSha256: expectedBaselineSha256,
      matches: baselineFile.sha256 === expectedBaselineSha256 },
    historicalAudit: { path: historicalResultPath, sha256: historicalFile.sha256,
      expectedSha256: expectedHistoricalResultSha256, immutable: historicalFile.sha256 === expectedHistoricalResultSha256 },
    checksumFile: { path: checksumsPath, actualSha256: checksumsFile.sha256, entryCount: checksumEntries.length,
      checkedEntryCount: checksumInventory.length, matches: checksumInventory.every((entry) => entry.matches) },
    checksumInventory,
    candidateResources,
    productionCandidateFiles,
    sourceMotif,
    protectedFiles: protectedFileChecks,
    imageDirectoryInventories,
    galleryShaChecks,
    result: failures.length === 0 ? 'PASS' : 'FAIL',
    failures,
  };
  if (candidates.length !== B13_IDS.length) fail('Кандидатов в manifest должно быть ровно девять');
  if (candidateResources.length !== B13_IDS.length * layers.length) fail('Ожидалось 27 candidate image resources');
  if (productionCandidateFiles.length !== (lifecycle?.importStatus === 'imported' ? B13_IDS.length : 0)) fail('Неверное число импортированных candidate files');
  result.result = failures.length === 0 ? 'PASS' : 'FAIL';
  result.failures = failures;

  if (mode === '--write') {
    if (lifecycle?.importStatus !== 'imported') throw new Error('Post-import audit создаётся только после полного B13 import');
    if (result.result !== 'PASS') throw new Error(`Нельзя сохранить неуспешный аудит: ${result.failures.join('; ')}`);
    await writeFile(safeAbsolutePath(lifecyclePath), `${JSON.stringify(result, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
  }

  console.log(`B13 SHA-256 lifecycle verification: ${result.result}`);
  console.log(`Lifecycle: ${lifecycle?.importStatus ?? 'invalid'}; production ${lifecycle?.productionManifest.approved ?? '?'} approved / ${lifecycle?.productionManifest.planned ?? '?'} planned`);
  console.log(`Candidate image resources: ${candidateResources.length} (expected ${B13_IDS.length * layers.length})`);
  console.log(`SHA256SUMS inventory: ${result.checksumFile.checkedEntryCount}/${result.checksumFile.entryCount}`);
  console.log(`Imported B13 files: ${productionCandidateFiles.length}/${lifecycle?.importStatus === 'imported' ? B13_IDS.length : 0}`);
  if (mode === '--write' && result.result === 'PASS') console.log(`Saved result: ${lifecyclePath}`);
  if (result.failures.length) {
    for (const failure of result.failures) console.error(`FAIL: ${failure}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`B13 SHA-256 lifecycle verification: FAIL: ${error.message}`);
  process.exitCode = 1;
});
