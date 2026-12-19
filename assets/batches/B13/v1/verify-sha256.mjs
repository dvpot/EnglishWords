import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstat, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const manifestPath = 'assets/batches/B13/v1/manifest.json';
const provenancePath = 'assets/batches/B13/v1/provenance.json';
const checksumsPath = 'assets/batches/B13/v1/SHA256SUMS';
const verifierPath = 'assets/batches/B13/v1/verify-sha256.mjs';
const resultPath = 'assets/batches/B13/v1/qa/sha256-verification.json';
const galleryPath = 'docs/content/B13_REVIEW.md';
const expectedIds = [
  'ew-0131', 'ew-0132', 'ew-0134', 'ew-0135', 'ew-0136',
  'ew-0137', 'ew-0138', 'ew-0139', 'ew-0140',
];
const expectedProductionManifestSha256 = '94261ca5c9a8fb4e94cdcb7b22a5c6b15455c03480f178a167ad86240a3f1f89';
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
  const relativePathFromRoot = relative(root, absolutePath);
  if (relativePathFromRoot === '..' || relativePathFromRoot.startsWith(`..${sep}`)) {
    throw new Error(`Путь вышел за пределы репозитория: ${relativePath}`);
  }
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
    const isLast = index === pathFromRoot.length - 1;
    if (isLast ? !info.isFile() : !info.isDirectory()) {
      throw new Error(`Ожидался обычный файл без symlink-компонентов: ${relativePath}`);
    }
  }

  const bytes = await readFile(absolutePath);
  return { bytes, sha256: sha256(bytes), size: bytes.length };
}

function parseChecksumInventory(text) {
  const entries = [];
  const seen = new Set();

  for (const [lineIndex, line] of text.trimEnd().split(/\r?\n/).entries()) {
    const match = line.match(/^([a-f0-9]{64})  (.+)$/);
    if (!match) throw new Error(`Неверная строка ${lineIndex + 1} в ${checksumsPath}`);
    const [, expectedSha256, path] = match;
    if (seen.has(path)) throw new Error(`Повтор пути в ${checksumsPath}: ${path}`);
    safeAbsolutePath(path);
    seen.add(path);
    entries.push({ path, expectedSha256 });
  }

  return entries;
}

function stableJson(value) {
  return JSON.stringify(value);
}

function integrityProjection(result) {
  return {
    result: result.result,
    failures: result.failures,
    manifest: result.manifest,
    checksumFile: result.checksumFile,
    checksumInventory: result.checksumInventory,
    candidateResources: result.candidateResources,
    sourceMotif: result.sourceMotif,
    protectedFiles: result.protectedFiles,
    imageDirectoryInventories: result.imageDirectoryInventories,
    galleryShaChecks: result.galleryShaChecks,
    productionManifest: result.productionManifest,
  };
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
  const checksumsFile = await readRegularFile(checksumsPath);
  const checksumEntries = parseChecksumInventory(checksumsFile.bytes.toString('utf8'));
  const checksumByPath = new Map(checksumEntries.map((entry) => [entry.path, entry.expectedSha256]));

  const checksumInventory = [];
  for (const entry of checksumEntries) {
    try {
      const actual = await readRegularFile(entry.path);
      const matches = actual.sha256 === entry.expectedSha256;
      checksumInventory.push({
        path: entry.path,
        expectedSha256: entry.expectedSha256,
        actualSha256: actual.sha256,
        bytes: actual.size,
        matches,
      });
      if (!matches) fail(`SHA256SUMS mismatch: ${entry.path}`);
    } catch (error) {
      checksumInventory.push({
        path: entry.path,
        expectedSha256: entry.expectedSha256,
        actualSha256: null,
        bytes: null,
        matches: false,
      });
      fail(error.message);
    }
  }

  for (const requiredPath of [manifestPath, verifierPath]) {
    if (!checksumByPath.has(requiredPath)) fail(`В ${checksumsPath} отсутствует ${requiredPath}`);
  }

  if (manifest.batchId !== 'B13' || manifest.revision !== '1') fail('Неверная идентичность B13 manifest');
  if (manifest.summary?.productionApproved !== 132 || manifest.summary?.productionPlanned !== 18) {
    fail('Production manifest baseline в B13 отличается от 132 approved / 18 planned');
  }
  if (manifest.summary?.importStatus !== 'not-imported' || manifest.summary?.animationCandidates !== 0) {
    fail('B13 должна оставаться неимпортированной и без новых animation candidates');
  }
  if (manifest.staticOwnerDecision?.status !== 'pending') fail('Для B13 ещё должно ожидаться отдельное решение владельца');
  if (manifest.qa?.sha256VerificationScript !== verifierPath || manifest.qa?.sha256VerificationResults !== resultPath) {
    fail('Пути скрипта и результата SHA verification должны совпадать с B13 manifest');
  }

  const candidates = manifest.candidates ?? [];
  const candidateIds = candidates.map((candidate) => candidate.id);
  if (stableJson(candidateIds) !== stableJson(expectedIds)) fail('Состав или порядок ID кандидатов B13 изменился');
  if (manifest.summary?.candidateCount !== expectedIds.length) fail('B13 manifest candidateCount не равен девяти');

  const provenanceById = new Map((provenance.candidates ?? []).map((candidate) => [candidate.id, candidate]));
  const galleryShaById = new Map();
  const galleryPattern = /^\|\s*(ew-\d{4})\s*\|\s*[^|]+\|\s*\d+\s*\|\s*`([a-f0-9]{64})`\s*\|/gm;
  for (const match of gallery.matchAll(galleryPattern)) galleryShaById.set(match[1], match[2]);

  const candidateResources = [];
  for (const candidate of candidates) {
    if (candidate.status !== 'candidate-static') fail(`Кандидат не должен менять candidate-only статус: ${candidate.id}`);
    const provenanceCandidate = provenanceById.get(candidate.id);
    for (const layer of layers) {
      const asset = candidate.assets?.[layer.name];
      if (!asset?.path || !/^[a-f0-9]{64}$/.test(asset.sha256 ?? '')) {
        fail(`В manifest отсутствуют путь/SHA для ${candidate.id}/${layer.name}`);
        continue;
      }

      try {
        const actual = await readRegularFile(asset.path);
        const provenancePathMatches = provenanceCandidate?.[layer.provenancePath] === asset.path;
        const provenanceSha256 = provenanceCandidate?.[layer.provenanceSha] ?? null;
        const sumSha256 = checksumByPath.get(asset.path) ?? null;
        const bytesMatch = asset.bytes === actual.size;
        const matches = actual.sha256 === asset.sha256
          && provenanceSha256 === asset.sha256
          && sumSha256 === asset.sha256
          && provenancePathMatches
          && bytesMatch;

        candidateResources.push({
          id: candidate.id,
          layer: layer.name,
          path: asset.path,
          manifestSha256: asset.sha256,
          provenanceSha256,
          checksumsSha256: sumSha256,
          actualSha256: actual.sha256,
          manifestBytes: asset.bytes,
          actualBytes: actual.size,
          matches,
        });
        if (!matches) fail(`SHA/provenance/size mismatch: ${candidate.id}/${layer.name}`);
      } catch (error) {
        candidateResources.push({
          id: candidate.id,
          layer: layer.name,
          path: asset.path,
          manifestSha256: asset.sha256,
          provenanceSha256: provenanceCandidate?.[layer.provenanceSha] ?? null,
          checksumsSha256: checksumByPath.get(asset.path) ?? null,
          actualSha256: null,
          manifestBytes: asset.bytes,
          actualBytes: null,
          matches: false,
        });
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
    if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) {
      fail(`Ожидался обычный каталог без symlink: ${directory}`);
    }
    const actualPaths = (await readdir(directoryPath, { withFileTypes: true }))
      .filter((entry) => (entry.isFile() || entry.isSymbolicLink()) && /\.(png|webp)$/i.test(entry.name))
      .map((entry) => `${directory}/${entry.name}`)
      .sort();
    const matches = stableJson(actualPaths) === stableJson(expectedPaths);
    imageDirectoryInventories.push({ layer: layer.name, expectedPaths, actualPaths, matches });
    if (!matches) fail(`Набор файлов каталога B13/${directory} не совпадает с manifest`);
  }

  const galleryShaChecks = expectedIds.map((id) => {
    const candidate = candidates.find((item) => item.id === id);
    const expectedSha256 = candidate?.assets?.reviewWebp?.sha256 ?? null;
    const gallerySha256 = galleryShaById.get(id) ?? null;
    const matches = expectedSha256 !== null && expectedSha256 === gallerySha256;
    if (!matches) fail(`WebP SHA в галерее не совпадает с manifest: ${id}`);
    return { id, manifestSha256: expectedSha256, gallerySha256, matches };
  });
  if (galleryShaById.size !== expectedIds.length) fail('Галерея должна содержать ровно девять строк с WebP SHA');

  const referenceRecords = candidates.map((candidate) => ({
    path: candidate.provenance?.referencePath,
    sha256: candidate.provenance?.referenceSha256,
  }));
  const uniqueReferenceRecords = new Map(referenceRecords.map((record) => [`${record.path}:${record.sha256}`, record]));
  if (uniqueReferenceRecords.size !== 1) fail('B13 candidates не используют один и тот же утверждённый источник');
  const sourceMotifExpected = [...uniqueReferenceRecords.values()][0];
  let sourceMotif = null;
  if (!sourceMotifExpected?.path || !sourceMotifExpected?.sha256) {
    fail('В provenance не записан approved source motif');
  } else {
    try {
      const actual = await readRegularFile(sourceMotifExpected.path);
      sourceMotif = {
        path: sourceMotifExpected.path,
        expectedSha256: sourceMotifExpected.sha256,
        actualSha256: actual.sha256,
        bytes: actual.size,
        matches: actual.sha256 === sourceMotifExpected.sha256,
      };
      if (!sourceMotif.matches) fail('SHA approved source motif не совпадает с provenance');
    } catch (error) {
      sourceMotif = { path: sourceMotifExpected.path, expectedSha256: sourceMotifExpected.sha256, actualSha256: null, bytes: null, matches: false };
      fail(error.message);
    }
  }

  const protectedFileChecks = [];
  const manifestProtectedReferences = manifest.styleReferences ?? [];
  for (const reference of manifestProtectedReferences) {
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

  let productionManifestCounts = null;
  try {
    const productionManifest = JSON.parse((await readRegularFile('data/content/assets-v1.json')).bytes.toString('utf8'));
    const assets = productionManifest.assets ?? [];
    productionManifestCounts = {
      entries: assets.length,
      approved: assets.filter((asset) => asset.status === 'approved').length,
      planned: assets.filter((asset) => asset.status === 'planned').length,
      sha256: sha256((await readRegularFile('data/content/assets-v1.json')).bytes),
    };
    if (productionManifestCounts.approved !== 132 || productionManifestCounts.planned !== 18 || assets.length !== 150) {
      fail('Production manifest отличается от ожидаемого baseline 132/18');
    }
    if (productionManifestCounts.sha256 !== expectedProductionManifestSha256) {
      fail('SHA production manifest изменился относительно baseline B13');
    }
  } catch (error) {
    fail(`Не удалось проверить production manifest: ${error.message}`);
  }

  const result = {
    schemaVersion: 1,
    algorithm: 'SHA-256',
    purpose: 'Повторно вычислить SHA-256 B13 candidate resources по фактическим байтам и сверить manifest, provenance, SHA256SUMS и gallery.',
    command: 'npm run assets:b13:record-sha256',
    verifiedAtUtc: new Date().toISOString(),
    verifiedHead: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    manifest: {
      path: manifestPath,
      actualSha256: manifestFile.sha256,
      checksumsSha256: checksumByPath.get(manifestPath) ?? null,
      candidateCount: candidates.length,
      candidateResourceCount: candidateResources.length,
      matches: manifestFile.sha256 === checksumByPath.get(manifestPath),
    },
    checksumFile: {
      path: checksumsPath,
      actualSha256: checksumsFile.sha256,
      entryCount: checksumEntries.length,
      checkedEntryCount: checksumInventory.length,
      matches: checksumInventory.every((entry) => entry.matches),
    },
    checksumInventory,
    candidateResources,
    sourceMotif,
    protectedFiles: protectedFileChecks,
    imageDirectoryInventories,
    galleryShaChecks,
    productionManifest: productionManifestCounts,
    result: failures.length === 0 ? 'PASS' : 'FAIL',
    failures,
  };

  if (result.manifest.candidateCount !== expectedIds.length) fail('Кандидатов в manifest должно быть ровно девять');
  if (candidateResources.length !== expectedIds.length * layers.length) fail('Ожидалось 27 candidate image resources');
  result.result = failures.length === 0 ? 'PASS' : 'FAIL';
  result.failures = failures;

  if (mode === '--write') {
    await writeFile(safeAbsolutePath(resultPath), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  } else {
    try {
      const saved = JSON.parse((await readRegularFile(resultPath)).bytes.toString('utf8'));
      if (stableJson(integrityProjection(saved)) !== stableJson(integrityProjection(result))) {
        fail('Сохранённый sha256-verification.json не совпадает с текущим пересчётом');
      }
    } catch (error) {
      fail(`Проверка сохранённого результата завершилась ошибкой: ${error.message}`);
    }
    result.result = failures.length === 0 ? 'PASS' : 'FAIL';
    result.failures = failures;
  }

  console.log(`B13 SHA-256 verification: ${result.result}`);
  console.log(`Candidate image resources: ${result.candidateResources.length} (expected ${expectedIds.length * layers.length})`);
  console.log(`SHA256SUMS inventory: ${result.checksumFile.checkedEntryCount}/${result.checksumFile.entryCount}`);
  console.log(`Protected/reference inputs: ${Number(Boolean(result.sourceMotif)) + result.protectedFiles.length}`);
  if (mode === '--write') console.log(`Saved result: ${resultPath}`);
  if (result.failures.length) {
    for (const failure of result.failures) console.error(`FAIL: ${failure}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`B13 SHA-256 verification: FAIL: ${error.message}`);
  process.exitCode = 1;
});
