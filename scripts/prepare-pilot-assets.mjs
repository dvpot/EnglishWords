import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { convertPngToWebp } from './process-image.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const pilotPath = resolve(root, 'data/content/pilot-assets-v1.json');
const productionManifestPath = resolve(root, 'data/content/assets-v1.json');
const ids = [
  ['ew-0025', 'apple', 'exec-0eb6de91-3881-4eb6-9e9d-c33bd7e7ce04.png'],
  ['ew-0033', 'book', 'exec-501ec304-38fa-4e8d-b5f0-7fd7ce415120.png'],
  ['ew-0067', 'dog', 'exec-251c0edb-9a2c-4e84-a393-7c47b854da73.png'],
  ['ew-0087', 'drink', 'exec-58ae22f6-a63e-4189-bab9-b434fbea59ef.png'],
  ['ew-0101', 'big', 'exec-dc9e71c6-44d6-49b6-9187-79bb09215a65.png'],
  ['ew-0121', 'red', 'exec-1014afb1-a80f-4480-a25f-2911012c4397.png'],
  ['ew-0133', 'three', 'exec-00ad0713-c8d2-49fe-875c-5356e0715428.png'],
  ['ew-0143', 'under', 'exec-6d4246cc-77d2-4d49-92ee-2b04521961bc.png'],
];
const EXPECTED_SOURCE_SIZE = 1254;
const MASTER_SIZE = 1024;
const EXPECTED_BACKGROUND = [247, 248, 250];

function inside(parent, child) {
  const path = relative(parent, child);
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`));
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function pngDimensions(bytes) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('файл не является PNG с корректным IHDR');
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function makeMaster(page, sourceBytes) {
  const sourceBase64 = sourceBytes.toString('base64');
  const result = await page.evaluate(async ({ data, size }) => {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    if (bitmap.width !== 1254 || bitmap.height !== 1254) throw new Error(`исходник имеет размер ${bitmap.width}x${bitmap.height}, ожидался 1254x1254`);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
    if (!context) throw new Error('Chromium не создал sRGB canvas');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, size, size);
    bitmap.close();
    const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
      if (value) resolve(value);
      else reject(new Error('Chromium не закодировал PNG'));
    }, 'image/png'));
    const encoded = new Uint8Array(await blob.arrayBuffer());
    let binaryOutput = '';
    for (const byte of encoded) binaryOutput += String.fromCharCode(byte);
    return btoa(binaryOutput);
  }, { data: sourceBase64, size: MASTER_SIZE });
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
    const samples = points.map(([name, x, y]) => {
      const pixel = context.getImageData(x, y, 1, 1).data;
      return { position: name, rgb: [pixel[0], pixel[1], pixel[2]] };
    });
    const maxTargetDelta = Math.max(...samples.flatMap(({ rgb }) => rgb.map((value, index) => Math.abs(value - expected[index]))));
    const ranges = expected.map((_, index) => {
      const values = samples.map(({ rgb }) => rgb[index]);
      return Math.max(...values) - Math.min(...values);
    });
    bitmap.close();
    return {
      expectedHex: '#F7F8FA',
      sampleInsetPx: 2,
      samples,
      maxChannelDeltaFromTarget: maxTargetDelta,
      cornerChannelRanges: ranges,
      allCornersWithin3: maxTargetDelta <= 3,
      cornersUniformWithin3: Math.max(...ranges) <= 3,
    };
  }, { data: masterBytes.toString('base64'), expected: EXPECTED_BACKGROUND });
}

function freshPilotManifest() {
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
    assets: ids.map(([id, lemma, outputId]) => ({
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
      source: { path: `assets/pilot/v1/source/${id}.png`, width: EXPECTED_SOURCE_SIZE, height: EXPECTED_SOURCE_SIZE, sha256: null },
      master: { path: `assets/pilot/v1/master/${id}.png`, width: MASTER_SIZE, height: MASTER_SIZE, format: 'png', colorSpace: 'sRGB', sha256: null, bytes: null },
      productionCandidate: { path: `assets/pilot/v1/review-webp/${id}.webp`, width: 512, height: 512, format: 'webp', colorSpace: 'sRGB', sha256: null, bytes: null, encoder: null, inPublic: false },
      checks: {
        sourceAndMasterIntegrity: { status: 'pending' },
        productionFormatAndDimensions: { status: 'pending' },
        background: { status: 'pending-owner-review', machineSamples: null },
        visualBrief: { status: 'pending-owner-review' },
      },
      ownerReview: { status: 'pending', reviewer: null, reviewedAt: null, decision: null, notes: null },
    })),
  };
}

async function prepare() {
  const productionManifest = JSON.parse(readFileSync(productionManifestPath, 'utf8'));
  for (const [id] of ids) {
    const row = productionManifest.assets.find((asset) => asset.id === id);
    if (!row || row.status !== 'planned' || row.sha256 !== null || row.provenance !== null) {
      throw new Error(`${id}: production manifest должен оставаться planned без SHA и provenance до решения владельца`);
    }
  }

  const pilotManifest = freshPilotManifest();
  const masterDir = resolve(root, 'assets/pilot/v1/master');
  const webpDir = resolve(root, 'assets/pilot/v1/review-webp');
  const publicRoot = resolve(root, 'app/public');
  mkdirSync(masterDir, { recursive: true });
  mkdirSync(webpDir, { recursive: true });
  if (inside(publicRoot, masterDir) || inside(publicRoot, webpDir)) throw new Error('пилотные файлы должны оставаться вне app/public');
  const stagingDir = mkdtempSync(resolve(root, 'assets/pilot/v1/.staging-'));
  if (inside(publicRoot, stagingDir)) throw new Error('staging должен находиться вне app/public');

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
    });
    const page = await browser.newPage();
    for (let index = 0; index < ids.length; index += 1) {
      const [id] = ids[index];
      const entry = pilotManifest.assets[index];
      const sourcePath = resolve(root, entry.source.path);
      const masterPath = resolve(root, entry.master.path);
      const sourceBytes = readFileSync(sourcePath);
      const sourceSize = pngDimensions(sourceBytes);
      if (sourceSize.width !== EXPECTED_SOURCE_SIZE || sourceSize.height !== EXPECTED_SOURCE_SIZE) {
        throw new Error(`${id}: фактический исходник ${sourceSize.width}x${sourceSize.height}, ожидался ${EXPECTED_SOURCE_SIZE}x${EXPECTED_SOURCE_SIZE}`);
      }
      entry.source.sha256 = sha256(sourceBytes);

      const masterBytes = await makeMaster(page, sourceBytes);
      const masterSize = pngDimensions(masterBytes);
      if (masterSize.width !== MASTER_SIZE || masterSize.height !== MASTER_SIZE) throw new Error(`${id}: мастер не 1024x1024`);
      writeFileSync(masterPath, masterBytes);
      entry.master.sha256 = sha256(masterBytes);
      entry.master.bytes = masterBytes.length;
      entry.checks.sourceAndMasterIntegrity = { status: 'passed', sourceDimensions: sourceSize, masterDimensions: masterSize };
      entry.checks.background.machineSamples = await sampleBackground(page, masterBytes);

      const webpResult = await convertPngToWebp({
        inputPath: masterPath,
        outputPath: resolve(stagingDir, `${id}.webp`),
        id,
        rootDir: root,
      });
      renameSync(webpResult.output, resolve(root, entry.productionCandidate.path));
      entry.productionCandidate.sha256 = webpResult.sha256;
      entry.productionCandidate.bytes = webpResult.bytes;
      entry.productionCandidate.encoder = webpResult.encoder;
      entry.checks.productionFormatAndDimensions = {
        status: 'passed',
        dimensions: { width: webpResult.width, height: webpResult.height },
        format: webpResult.format,
        opaque: true,
        metadata: webpResult.metadata,
        budget: webpResult.budget,
      };
      console.log(`${id}: master ${entry.master.sha256}; WebP ${entry.productionCandidate.sha256} (${entry.productionCandidate.bytes} bytes)`);
    }
  } finally {
    if (browser) await browser.close();
    rmSync(stagingDir, { recursive: true, force: true });
  }

  writeFileSync(pilotPath, `${JSON.stringify(pilotManifest, null, 2)}\n`);
  console.log(`Обновлён ${relative(root, pilotPath)}; assets остаются вне app/public и pending-owner-review.`);
}

prepare().catch((error) => {
  console.error(`Подготовка пилота не удалась: ${error.message}`);
  process.exitCode = 1;
});
