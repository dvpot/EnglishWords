import { createHash } from 'node:crypto';
import {
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { inspectWebp } from './content-validation.mjs';
import { convertPngToWebp } from './process-image.mjs';

const projectRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const MASTER_SIZE = 1024;
const BACKGROUND = [247, 248, 250];
const BACKGROUND_FLOOD_TOLERANCE = 12;

function inside(parent, child) {
  const path = relative(parent, child);
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`));
}

function pngDimensions(bytes) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('source is not a PNG with a valid IHDR');
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function assertOutsidePublic(rootDir, outputPath) {
  const publicRoot = resolve(rootDir, 'app/public');
  const output = resolve(outputPath);
  if (inside(publicRoot, output)) throw new Error('refusing to write generated or unreviewed artwork under app/public');
  mkdirSync(dirname(output), { recursive: true });
  const realOutput = resolve(realpathSync(dirname(output)), basename(output));
  if (inside(realpathSync(publicRoot), realOutput)) throw new Error('refusing to write generated or unreviewed artwork under app/public');
  return output;
}

async function makeMaster(page, sourceBytes) {
  const result = await page.evaluate(async ({ data, size }) => {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    if (bitmap.width !== bitmap.height) throw new Error(`source is ${bitmap.width}x${bitmap.height}; expected a square PNG`);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb', willReadFrequently: true });
    if (!context) throw new Error('Chromium could not create an sRGB canvas');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, size, size);
    bitmap.close();
    const image = context.getImageData(0, 0, size, size);
    const { data: pixels } = image;
    const target = [247, 248, 250];
    const tolerance = 12;
    const visited = new Uint8Array(size * size);
    const queue = new Uint32Array(size * size);
    let head = 0;
    let tail = 0;
    const withinTolerance = (index) => Math.abs(pixels[index] - target[0]) <= tolerance
      && Math.abs(pixels[index + 1] - target[1]) <= tolerance
      && Math.abs(pixels[index + 2] - target[2]) <= tolerance;
    const enqueueIfBackground = (pixelIndex) => {
      if (visited[pixelIndex]) return;
      visited[pixelIndex] = 1;
      const offset = pixelIndex * 4;
      if (withinTolerance(offset)) queue[tail++] = pixelIndex;
    };
    for (let coordinate = 0; coordinate < size; coordinate += 1) {
      enqueueIfBackground(coordinate);
      enqueueIfBackground((size - 1) * size + coordinate);
      enqueueIfBackground(coordinate * size);
      enqueueIfBackground(coordinate * size + size - 1);
    }
    while (head < tail) {
      const pixelIndex = queue[head++];
      const offset = pixelIndex * 4;
      pixels[offset] = target[0];
      pixels[offset + 1] = target[1];
      pixels[offset + 2] = target[2];
      pixels[offset + 3] = 255;
      const x = pixelIndex % size;
      const y = Math.floor(pixelIndex / size);
      if (x > 0) enqueueIfBackground(pixelIndex - 1);
      if (x < size - 1) enqueueIfBackground(pixelIndex + 1);
      if (y > 0) enqueueIfBackground(pixelIndex - size);
      if (y < size - 1) enqueueIfBackground(pixelIndex + size);
    }
    context.putImageData(image, 0, 0);
    const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
      if (value) resolve(value);
      else reject(new Error('Chromium failed to encode master PNG'));
    }, 'image/png'));
    const encoded = new Uint8Array(await blob.arrayBuffer());
    let output = '';
    for (const byte of encoded) output += String.fromCharCode(byte);
    return { base64: btoa(output), normalizedPixels: tail };
  }, { data: sourceBytes.toString('base64'), size: MASTER_SIZE });
  return {
    bytes: Buffer.from(result.base64, 'base64'),
    normalization: {
      method: 'edge-connected flood fill in sRGB canvas',
      targetHex: '#F7F8FA',
      maxChannelTolerance: BACKGROUND_FLOOD_TOLERANCE,
      normalizedPixels: result.normalizedPixels,
    },
  };
}

async function sampleBackground(page, imageBytes, mimeType) {
  return page.evaluate(async ({ data, type, expected }) => {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const bitmap = await createImageBitmap(new Blob([bytes], { type }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    const inset = 2;
    const points = [
      ['top-left', inset, inset],
      ['top-right', bitmap.width - inset - 1, inset],
      ['bottom-left', inset, bitmap.height - inset - 1],
      ['bottom-right', bitmap.width - inset - 1, bitmap.height - inset - 1],
    ];
    const samples = points.map(([position, x, y]) => {
      const pixel = context.getImageData(x, y, 1, 1).data;
      return { position, rgb: [pixel[0], pixel[1], pixel[2]] };
    });
    const maxDelta = Math.max(...samples.flatMap(({ rgb }) => rgb.map((value, index) => Math.abs(value - expected[index]))));
    const ranges = expected.map((_, index) => {
      const values = samples.map(({ rgb }) => rgb[index]);
      return Math.max(...values) - Math.min(...values);
    });
    bitmap.close();
    return {
      targetHex: '#F7F8FA',
      insetPx: inset,
      samples,
      maxChannelDeltaFromTarget: maxDelta,
      cornerChannelRanges: ranges,
      withinTargetTolerance: maxDelta <= 3,
      uniformWithinTolerance: Math.max(...ranges) <= 3,
    };
  }, { data: imageBytes.toString('base64'), type: mimeType, expected: BACKGROUND });
}

export async function inspectWebpBackground({ inputPath }) {
  const bytes = readFileSync(resolve(inputPath));
  const dimensions = inspectWebp(bytes);
  if (dimensions.width !== 512 || dimensions.height !== 512) throw new Error('candidate WebP must be 512x512');
  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    return { dimensions, ...(await sampleBackground(page, bytes, 'image/webp')) };
  } finally {
    await browser.close();
  }
}

export async function prepareBatchImage({ id, inputPath, masterPath, webpPath, rootDir = projectRoot, quality = 0.82 }) {
  if (!/^ew-\d{4}$/.test(id ?? '')) throw new Error('id must match ew-NNNN');
  const root = resolve(rootDir);
  const input = resolve(inputPath);
  const inputStat = lstatSync(input);
  if (!inputStat.isFile() || inputStat.isSymbolicLink()) throw new Error('source must be a regular non-symlink file');
  const sourceBytes = readFileSync(input);
  const sourceSize = pngDimensions(sourceBytes);
  if (sourceSize.width !== sourceSize.height) throw new Error(`source is ${sourceSize.width}x${sourceSize.height}; expected a square PNG`);

  const outputMaster = assertOutsidePublic(root, masterPath);
  const outputWebp = assertOutsidePublic(root, webpPath);
  if (outputMaster === outputWebp) throw new Error('master PNG and candidate WebP paths must be different');
  for (const output of [outputMaster, outputWebp]) {
    try {
      lstatSync(output);
      throw new Error(`refusing to overwrite existing output ${output}`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  const staging = mkdtempSync(resolve(root, 'assets/batches/.staging-'));
  const tempMaster = resolve(staging, `${id}.png`);
  const tempWebp = resolve(staging, `${id}.webp`);
  let browser;
  let masterCreated = false;
  let webpCreated = false;
  try {
    browser = await chromium.launch({
      headless: true,
      args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
    });
    const chromiumVersion = browser.version();
    const playwrightVersion = JSON.parse(readFileSync(resolve(root, 'node_modules/playwright/package.json'), 'utf8')).version;
    const page = await browser.newPage();
    const { bytes: masterBytes, normalization } = await makeMaster(page, sourceBytes);
    const masterSize = pngDimensions(masterBytes);
    if (masterSize.width !== MASTER_SIZE || masterSize.height !== MASTER_SIZE) throw new Error('generated master is not 1024x1024');
    const background = await sampleBackground(page, masterBytes, 'image/png');
    background.normalization = normalization;
    writeFileSync(tempMaster, masterBytes, { flag: 'wx' });
    await browser.close();
    browser = null;

    const webp = await convertPngToWebp({ inputPath: tempMaster, outputPath: tempWebp, id, rootDir: root, quality });
    const webpBackground = await inspectWebpBackground({ inputPath: tempWebp });
    mkdirSync(dirname(outputMaster), { recursive: true });
    mkdirSync(dirname(outputWebp), { recursive: true });
    linkSync(tempMaster, outputMaster);
    masterCreated = true;
    linkSync(tempWebp, outputWebp);
    webpCreated = true;
    const storedMaster = readFileSync(outputMaster);
    const storedWebp = readFileSync(outputWebp);
    return {
      id,
      source: { path: relative(root, input), width: sourceSize.width, height: sourceSize.height, bytes: sourceBytes.length, sha256: sha256(sourceBytes) },
      master: { path: relative(root, outputMaster), width: MASTER_SIZE, height: MASTER_SIZE, bytes: storedMaster.length, sha256: sha256(storedMaster), encoder: `Playwright ${playwrightVersion}; Chromium ${chromiumVersion}` },
      webp,
      background,
      webpBackground,
    };
  } catch (error) {
    if (webpCreated) rmSync(outputWebp, { force: true });
    if (masterCreated) rmSync(outputMaster, { force: true });
    throw error;
  } finally {
    if (browser) await browser.close();
    rmSync(staging, { recursive: true, force: true });
  }
}

function getArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (!['--id', '--input', '--master', '--webp', '--quality', '--inspect-webp'].includes(key)) throw new Error(`Unknown argument ${key}`);
    if (result[key]) throw new Error(`Duplicate argument ${key}`);
    result[key] = argv[index + 1];
    index += 1;
  }
  if (result['--inspect-webp']) return result;
  if (!result['--id'] || !result['--input'] || !result['--master'] || !result['--webp']) {
    throw new Error('Usage: node scripts/prepare-batch-image.mjs --id ew-0001 --input source.png --master master.png --webp candidate.webp [--quality 0.82]');
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = getArgs(process.argv.slice(2));
    if (args['--inspect-webp']) {
      if (Object.keys(args).length !== 1) throw new Error('--inspect-webp cannot be combined with preparation arguments');
      console.log(JSON.stringify(await inspectWebpBackground({ inputPath: args['--inspect-webp'] }), null, 2));
    } else {
      const result = await prepareBatchImage({
        id: args['--id'],
        inputPath: args['--input'],
        masterPath: args['--master'],
        webpPath: args['--webp'],
        quality: args['--quality'] === undefined ? 0.82 : Number(args['--quality']),
      });
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (error) {
    console.error(`Подготовка кандидата B01 остановлена: ${error.message}`);
    process.exitCode = 1;
  }
}
