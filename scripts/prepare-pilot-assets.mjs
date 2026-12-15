import { randomUUID } from 'node:crypto';
import {
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { convertPngToWebp } from './process-image.mjs';
import { PILOT_ASSETS, pilotAssetPaths } from './pilot-assets-config.mjs';
import { assertSafeDirectory, isWithin, resolveRegularFile, sha256 } from './pilot-assets.mjs';

const projectRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const EXPECTED_SOURCE_SIZE = 1254;
const MASTER_SIZE = 1024;
const EXPECTED_BACKGROUND = [247, 248, 250];

function pngDimensions(bytes, label) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error(`${label} is not a valid PNG`);
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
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

async function makeMaster(page, sourceBytes) {
  const result = await page.evaluate(async ({ data, size }) => {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    if (bitmap.width !== 1254 || bitmap.height !== 1254) throw new Error(`source is ${bitmap.width}x${bitmap.height}; expected 1254x1254`);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
    if (!context) throw new Error('Chromium could not create an sRGB canvas');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, size, size);
    bitmap.close();
    const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
      if (value) resolve(value);
      else reject(new Error('Chromium failed to encode PNG'));
    }, 'image/png'));
    const encoded = new Uint8Array(await blob.arrayBuffer());
    let output = '';
    for (const byte of encoded) output += String.fromCharCode(byte);
    return btoa(output);
  }, { data: sourceBytes.toString('base64'), size: MASTER_SIZE });
  return Buffer.from(result, 'base64');
}

async function sampleBackground(page, masterBytes) {
  return page.evaluate(async ({ data, expected }) => {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    const points = [
      ['top-left', 2, 2],
      ['top-right', bitmap.width - 3, 2],
      ['bottom-left', 2, bitmap.height - 3],
      ['bottom-right', bitmap.width - 3, bitmap.height - 3],
    ];
    const samples = points.map(([position, x, y]) => {
      const pixel = context.getImageData(x, y, 1, 1).data;
      return { position, rgb: [pixel[0], pixel[1], pixel[2]] };
    });
    const maxTargetDelta = Math.max(...samples.flatMap(({ rgb }) => rgb.map((value, index) => Math.abs(value - expected[index]))));
    const channelRanges = expected.map((_, index) => {
      const values = samples.map(({ rgb }) => rgb[index]);
      return Math.max(...values) - Math.min(...values);
    });
    bitmap.close();
    return {
      expectedHex: '#F7F8FA',
      sampleInsetPx: 2,
      samples,
      maxChannelDeltaFromTarget: maxTargetDelta,
      cornerChannelRanges: channelRanges,
      allCornersWithin3: maxTargetDelta <= 3,
      cornersUniformWithin3: Math.max(...channelRanges) <= 3,
    };
  }, { data: masterBytes.toString('base64'), expected: EXPECTED_BACKGROUND });
}

function freshPilotManifest(assets) {
  return {
    schemaVersion: 1,
    title: 'Task 002B — пилотный комплект из восьми иллюстраций',
    styleVersion: '1.0',
    styleApproval: {
      status: 'owner-approved',
      approvedOn: '2026-12-15',
      scope: 'Общий художественный стиль Visual Style v1; решение не утверждает отдельные изображения.',
    },
    releaseEligible: false,
    assets: assets.map(({ id, lemma, outputId }) => {
      const paths = pilotAssetPaths(id);
      return {
        id,
        lemma,
        status: 'candidate-pending-owner-review',
        provenance: {
          creationMethod: 'model',
          tool: 'OpenAI ImageGen, встроенный инструмент ChatGPT',
          toolVersion: 'Версия сервиса не предоставляется инструментом',
          outputId,
          generatedOn: '2026-12-15',
          referencePrompt: 'docs/content/REFERENCE_PROMPTS.md',
          referencePromptId: id,
          promptNote: 'Промпт подготовлен по указанному visual brief и адаптирован для ImageGen; исходная формулировка запроса не встроена в PNG-метаданные.',
        },
        source: { path: paths.source, width: EXPECTED_SOURCE_SIZE, height: EXPECTED_SOURCE_SIZE, sha256: null },
        master: { path: paths.master, width: MASTER_SIZE, height: MASTER_SIZE, format: 'png', colorSpace: 'sRGB', sha256: null, bytes: null },
        productionCandidate: { path: paths.productionCandidate, width: 512, height: 512, format: 'webp', colorSpace: 'sRGB', sha256: null, bytes: null, encoder: null, inPublic: false },
        checks: {
          sourceAndMasterIntegrity: { status: 'pending' },
          productionFormatAndDimensions: { status: 'pending' },
          background: { status: 'pending-owner-review', machineSamples: null },
          visualBrief: { status: 'pending-owner-review' },
        },
        ownerReview: {
          status: 'pending',
          reviewedFilePath: null,
          reviewedFileSha256: null,
          reviewer: null,
          reviewedAt: null,
          notes: null,
        },
      };
    }),
  };
}

function validateOwnerReviewBeforePrepare(asset) {
  const review = asset.ownerReview;
  if (!review || !['pending', 'approved', 'rejected'].includes(review.status)) {
    throw new Error(`${asset.id}: неизвестное состояние решения владельца; подготовка остановлена`);
  }
  const expectedStatus = review.status === 'pending' ? 'candidate-pending-owner-review' : review.status;
  if (asset.status !== expectedStatus) throw new Error(`${asset.id}: состояние кандидата и решение владельца расходятся; результаты не изменены`);
  if (review.status === 'pending'
    && (review.reviewedFilePath !== null || review.reviewedFileSha256 !== null || review.reviewer !== null || review.reviewedAt !== null)) {
    throw new Error(`${asset.id}: незавершённое решение содержит данные review; результаты не изменены`);
  }
  if (review.status !== 'pending'
    && (review.reviewedFilePath !== asset.productionCandidate.path || review.reviewedFileSha256 !== asset.productionCandidate.sha256)) {
    throw new Error(`${asset.id}: решение ${review.status} закреплено за другим WebP SHA-256; требуется новая редакция и новое решение, существующие результаты сохранены`);
  }
}

function readExistingPilot(pilotPath, assets) {
  if (!lstatExists(pilotPath)) return null;
  const manifestStat = lstatSync(pilotPath);
  if (manifestStat.isSymbolicLink() || !manifestStat.isFile()) throw new Error('pilot manifest must be a regular file');
  const manifest = JSON.parse(readFileSync(pilotPath, 'utf8'));
  const expectedIds = assets.map(({ id }) => id);
  const actualIds = manifest.assets?.map(({ id }) => id);
  if (JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
    throw new Error('existing pilot manifest ID set/order differs; create a new pilot revision instead of overwriting review history');
  }
  return manifest;
}

export async function preparePilotAssets({ rootDir = projectRoot, assets = PILOT_ASSETS } = {}) {
  if (!Array.isArray(assets) || assets.length === 0) throw new Error('pilot preparation requires an explicit non-empty asset set');
  const root = resolve(rootDir);
  assertSafeDirectory(root, 'data/content');
  assertSafeDirectory(root, 'assets/pilot/v1');
  const pilotPath = resolve(root, 'data/content/pilot-assets-v1.json');
  const productionManifestPath = resolve(root, 'data/content/assets-v1.json');
  resolveRegularFile(root, 'data/content/assets-v1.json', 'data/content');
  const productionManifest = JSON.parse(readFileSync(productionManifestPath, 'utf8'));
  const existingManifest = readExistingPilot(pilotPath, assets);
  const oldById = new Map(existingManifest?.assets.map((asset) => [asset.id, asset]) ?? []);
  const masterDirectory = resolve(root, 'assets/pilot/v1/master');
  const webpDirectory = resolve(root, 'assets/pilot/v1/review-webp');
  const publicRoot = resolve(root, 'app/public');

  for (const { id } of assets) {
    const row = productionManifest.assets.find((asset) => asset.id === id);
    if (!row || !['planned', 'approved'].includes(row.status)) throw new Error(`${id}: production manifest state is invalid`);
    if (row.status === 'planned' && (row.sha256 !== null || row.provenance !== null)) {
      throw new Error(`${id}: planned production row contains approval data`);
    }
  }

  const outputPresence = assets.map(({ id }) => {
    const paths = pilotAssetPaths(id);
    const masterPath = resolve(root, paths.master);
    const webpPath = resolve(root, paths.productionCandidate);
    return { id, masterPath, webpPath, masterExists: lstatExists(masterPath), webpExists: lstatExists(webpPath) };
  });
  const anyOutputs = outputPresence.some(({ masterExists, webpExists }) => masterExists || webpExists);
  const allOutputs = outputPresence.every(({ masterExists, webpExists }) => masterExists && webpExists);
  if (existingManifest && !allOutputs) throw new Error('pilot outputs are incomplete; refusing to overwrite or reconstruct files with existing review history');
  if (!existingManifest && anyOutputs) throw new Error('pilot output files exist without a manifest; refusing to overwrite untracked review data');

  if (existingManifest) {
    assertSafeDirectory(root, 'assets/pilot/v1/master');
    assertSafeDirectory(root, 'assets/pilot/v1/review-webp');
    for (const { id } of assets) {
      const prior = oldById.get(id);
      validateOwnerReviewBeforePrepare(prior);
      const paths = pilotAssetPaths(id);
      resolveRegularFile(root, paths.master, 'assets/pilot/v1/master');
      resolveRegularFile(root, paths.productionCandidate, 'assets/pilot/v1/review-webp');
      if (isWithin(publicRoot, resolve(root, paths.master)) || isWithin(publicRoot, resolve(root, paths.productionCandidate))) {
        throw new Error(`${id}: pilot output resolves under app/public`);
      }
    }
  }

  const stagingParent = resolve(root, 'assets/pilot/v1');
  mkdirSync(stagingParent, { recursive: true });
  const stagingDirectory = mkdtempSync(resolve(stagingParent, '.staging-'));
  let browser;
  const generated = [];
  try {
    browser = await chromium.launch({
      headless: true,
      args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
    });
    const page = await browser.newPage();
    for (let index = 0; index < assets.length; index += 1) {
      const definition = assets[index];
      const paths = pilotAssetPaths(definition.id);
      const sourcePath = resolveRegularFile(root, paths.source, 'assets/pilot/v1/source');
      const sourceBytes = readFileSync(sourcePath);
      const sourceSize = pngDimensions(sourceBytes, `${definition.id} source`);
      if (sourceSize.width !== EXPECTED_SOURCE_SIZE || sourceSize.height !== EXPECTED_SOURCE_SIZE) {
        throw new Error(`${definition.id}: source is ${sourceSize.width}x${sourceSize.height}; expected ${EXPECTED_SOURCE_SIZE}x${EXPECTED_SOURCE_SIZE}`);
      }
      const sourceHash = sha256(sourceBytes);
      const masterBytes = await makeMaster(page, sourceBytes);
      const masterSize = pngDimensions(masterBytes, `${definition.id} master`);
      if (masterSize.width !== MASTER_SIZE || masterSize.height !== MASTER_SIZE) throw new Error(`${definition.id}: master is not 1024x1024`);
      const masterHash = sha256(masterBytes);
      const temporaryMaster = resolve(stagingDirectory, `${definition.id}.png`);
      const temporaryWebp = resolve(stagingDirectory, `${definition.id}.webp`);
      writeFileSync(temporaryMaster, masterBytes, { flag: 'wx' });
      const background = await sampleBackground(page, masterBytes);
      const webpResult = await convertPngToWebp({ inputPath: temporaryMaster, outputPath: temporaryWebp, id: definition.id, rootDir: projectRoot });
      const webpBytes = readFileSync(temporaryWebp);

      generated.push({
        definition,
        paths,
        sourceBytes,
        sourceSize,
        sourceHash,
        masterBytes,
        masterHash,
        background,
        webpBytes,
        webpResult,
      });
    }
  } catch (error) {
    rmSync(stagingDirectory, { recursive: true, force: true });
    throw error;
  } finally {
    if (browser) await browser.close();
  }

  try {
    if (existingManifest) {
      for (const result of generated) {
        const prior = oldById.get(result.definition.id);
        const priorMasterPath = resolve(root, prior.master.path);
        const priorWebpPath = resolve(root, prior.productionCandidate.path);
        const storedMaster = readFileSync(priorMasterPath);
        const storedWebp = readFileSync(priorWebpPath);
        const sameRevision = prior.source.sha256 === result.sourceHash
          && prior.master.sha256 === result.masterHash
          && prior.productionCandidate.sha256 === result.webpResult.sha256
          && sha256(storedMaster) === result.masterHash
          && sha256(storedWebp) === result.webpResult.sha256;
        if (!sameRevision) {
          throw new Error(`${result.definition.id}: source/master/WebP SHA-256 changed; existing checks and owner decision were preserved. Create a new pilot revision and require a fresh owner decision.`);
        }
      }
      console.log('Пилотные файлы совпадают с сохранёнными SHA-256; манифест, проверки и решения владельца оставлены без изменений.');
      return existingManifest;
    }

    const manifest = freshPilotManifest(assets);
    for (let index = 0; index < generated.length; index += 1) {
      const result = generated[index];
      const entry = manifest.assets[index];
      entry.source.sha256 = result.sourceHash;
      entry.master.sha256 = result.masterHash;
      entry.master.bytes = result.masterBytes.length;
      entry.productionCandidate.sha256 = result.webpResult.sha256;
      entry.productionCandidate.bytes = result.webpResult.bytes;
      entry.productionCandidate.encoder = result.webpResult.encoder;
      entry.checks.sourceAndMasterIntegrity = { status: 'passed', sourceDimensions: result.sourceSize, masterDimensions: { width: MASTER_SIZE, height: MASTER_SIZE } };
      entry.checks.background.machineSamples = result.background;
      entry.checks.productionFormatAndDimensions = {
        status: 'passed',
        dimensions: { width: result.webpResult.width, height: result.webpResult.height },
        format: result.webpResult.format,
        opaque: true,
        metadata: result.webpResult.metadata,
        budget: result.webpResult.budget,
      };
    }

    assertSafeDirectory(root, 'assets/pilot/v1/master');
    assertSafeDirectory(root, 'assets/pilot/v1/review-webp');
    mkdirSync(masterDirectory, { recursive: true });
    mkdirSync(webpDirectory, { recursive: true });
    if (isWithin(publicRoot, masterDirectory) || isWithin(publicRoot, webpDirectory)) throw new Error('pilot outputs must remain outside app/public');
    const createdFiles = [];
    const temporaryManifest = resolve(root, 'data/content', `.pilot-assets-v1.${randomUUID()}.tmp`);
    let manifestCreated = false;
    try {
      for (const result of generated) {
        const masterPath = resolve(root, result.paths.master);
        const webpPath = resolve(root, result.paths.productionCandidate);
        if (lstatExists(masterPath) || lstatExists(webpPath)) throw new Error(`${result.definition.id}: output appeared during preparation; refusing to overwrite it`);
        writeFileSync(masterPath, result.masterBytes, { flag: 'wx' });
        createdFiles.push(masterPath);
        writeFileSync(webpPath, result.webpBytes, { flag: 'wx' });
        createdFiles.push(webpPath);
      }
      writeFileSync(temporaryManifest, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
      linkSync(temporaryManifest, resolve(root, 'data/content/pilot-assets-v1.json'));
      manifestCreated = true;
      unlinkSync(temporaryManifest);
    } catch (error) {
      for (const path of createdFiles) rmSync(path, { force: true });
      if (manifestCreated) rmSync(resolve(root, 'data/content/pilot-assets-v1.json'), { force: true });
      rmSync(temporaryManifest, { force: true });
      throw error;
    }
    for (const result of generated) {
      console.log(`${result.definition.id}: master ${result.masterHash}; WebP ${result.webpResult.sha256} (${result.webpResult.bytes} bytes)`);
    }
    console.log(`Создан ${relative(root, resolve(root, 'data/content/pilot-assets-v1.json'))}; ownerReview остаётся pending.`);
    return manifest;
  } finally {
    rmSync(stagingDirectory, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await preparePilotAssets();
  } catch (error) {
    console.error(`Подготовка пилота остановлена: ${error.message}`);
    process.exitCode = 1;
  }
}
