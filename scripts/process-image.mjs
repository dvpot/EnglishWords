import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { inspectWebp } from './content-validation.mjs';

const projectRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const publicRoot = resolve(projectRoot, 'app/public');
const TARGET_MIN = 25 * 1024;
const TARGET_MAX = 70 * 1024;
const HARD_MAX = 100 * 1024;

function inside(parent, child) {
  const path = relative(parent, child);
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`));
}

function getArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (!['--input', '--output', '--id', '--quality'].includes(key)) throw new Error(`Unknown argument ${key}`);
    if (result[key]) throw new Error(`Duplicate argument ${key}`);
    result[key] = argv[index + 1];
    index += 1;
  }
  if (!result['--input'] || !result['--output']) throw new Error('Usage: npm run assets:process -- --input source.png --output target.webp [--id ew-0001] [--quality 0.82]');
  return result;
}

function pngDimensions(bytes) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('input is not a PNG with a valid IHDR');
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function metadataChunks(bytes) {
  const chunks = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const name = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const end = offset + 8 + size;
    if (end > bytes.length) throw new Error('truncated WebP output chunk');
    chunks.push(name);
    offset = end + (size % 2);
  }
  return chunks;
}

function stripWebpMetadata(bytes) {
  const chunks = [];
  let offset = 12;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) throw new Error('truncated WebP chunk header');
    const kind = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const end = offset + 8 + size;
    const paddedEnd = end + (size % 2);
    if (paddedEnd > bytes.length) throw new Error('truncated WebP chunk');
    if (!['ICCP', 'EXIF', 'XMP '].includes(kind)) {
      const chunk = Buffer.from(bytes.subarray(offset, paddedEnd));
      if (kind === 'VP8X') chunk[8] &= ~(0x20 | 0x08 | 0x04);
      chunks.push(chunk);
    }
    offset = paddedEnd;
  }
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0);
  header.writeUInt32LE(body.length + 4, 4);
  header.write('WEBP', 8);
  return Buffer.concat([header, body]);
}

export async function convertPngToWebp({ inputPath, outputPath, id = null, quality = 0.82, rootDir = projectRoot }) {
  if (!Number.isFinite(quality) || quality < 0.5 || quality > 1) throw new Error('quality must be between 0.5 and 1');
  const input = resolve(inputPath);
  const output = resolve(outputPath);
  const sourceBytes = readFileSync(input);
  const sourceDimensions = pngDimensions(sourceBytes);
  if (sourceDimensions.width !== 1024 || sourceDimensions.height !== 1024) {
    throw new Error(`source PNG is ${sourceDimensions.width}x${sourceDimensions.height}; expected 1024x1024`);
  }

  mkdirSync(dirname(output), { recursive: true });
  const outputDirectory = realpathSync(dirname(output));
  const configuredPublicRoot = resolve(rootDir, 'app/public');
  const realOutput = resolve(outputDirectory, output.slice(dirname(output).length + 1));
  if (inside(configuredPublicRoot, output)
    || (existsSync(configuredPublicRoot) && inside(realpathSync(configuredPublicRoot), realOutput))) {
    throw new Error('refusing to write generated or unreviewed artwork under app/public');
  }

  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  let outputBytes;
  let decoded;
  const chromiumVersion = browser.version();
  try {
    const page = await browser.newPage();
    const base64 = sourceBytes.toString('base64');
    const conversion = await page.evaluate(async ({ sourceBase64, selectedQuality }) => {
      const binary = atob(sourceBase64);
      const source = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) source[index] = binary.charCodeAt(index);
      const bitmap = await createImageBitmap(new Blob([source], { type: 'image/png' }));
      if (bitmap.width !== 1024 || bitmap.height !== 1024) throw new Error('decoded PNG dimensions do not match the header');
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
      if (!context) throw new Error('Chromium could not create an sRGB canvas');
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.fillStyle = '#F7F8FA';
      context.fillRect(0, 0, 512, 512);
      context.drawImage(bitmap, 0, 0, 512, 512);
      bitmap.close();
      const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
        if (value) resolve(value);
        else reject(new Error('Chromium failed to encode WebP'));
      }, 'image/webp', selectedQuality));
      const encoded = new Uint8Array(await blob.arrayBuffer());
      let outputBinary = '';
      for (const byte of encoded) outputBinary += String.fromCharCode(byte);
      return { base64: btoa(outputBinary), width: 512, height: 512 };
    }, { sourceBase64: base64, selectedQuality: quality });
    outputBytes = stripWebpMetadata(Buffer.from(conversion.base64, 'base64'));
    const finalBase64 = outputBytes.toString('base64');
    decoded = await page.evaluate(async (webpBase64) => {
      const binary = atob(webpBase64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }));
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d', { alpha: true, willReadFrequently: true });
      context.drawImage(bitmap, 0, 0, 1, 1);
      const firstPixelAlpha = context.getImageData(0, 0, 1, 1).data[3];
      const result = { width: bitmap.width, height: bitmap.height, firstPixelAlpha };
      bitmap.close();
      return result;
    }, finalBase64);
  } finally {
    await browser.close();
  }

  const dimensions = inspectWebp(outputBytes);
  if (dimensions.width !== 512 || dimensions.height !== 512 || decoded.width !== 512 || decoded.height !== 512) {
    throw new Error('output WebP is not 512x512');
  }
  if (decoded.firstPixelAlpha !== 255) throw new Error('output WebP is not opaque');
  const chunks = metadataChunks(outputBytes);
  if (chunks.some((chunk) => ['ICCP', 'EXIF', 'XMP '].includes(chunk))) throw new Error('output WebP contains a metadata chunk');
  if (outputBytes.length > HARD_MAX) throw new Error(`output is ${outputBytes.length} bytes; hard maximum is ${HARD_MAX} bytes`);

  const sha256 = createHash('sha256').update(outputBytes).digest('hex');
  writeFileSync(output, outputBytes, { flag: 'wx' });
  return {
    id,
    source: input,
    output,
    sourceWidth: sourceDimensions.width,
    sourceHeight: sourceDimensions.height,
    width: dimensions.width,
    height: dimensions.height,
    format: 'webp',
    colorSpace: 'sRGB',
    metadata: 'stripped',
    bytes: outputBytes.length,
    kib: Number((outputBytes.length / 1024).toFixed(2)),
    budget: outputBytes.length < TARGET_MIN ? 'below-target' : outputBytes.length <= TARGET_MAX ? 'target' : 'above-target',
    targetRangeKib: [25, 70],
    hardMaximumBytes: HARD_MAX,
    sha256,
    encoder: `Playwright ${JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version}; Chromium ${chromiumVersion}`,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = getArgs(process.argv.slice(2));
    const result = await convertPngToWebp({
      inputPath: args['--input'],
      outputPath: args['--output'],
      id: args['--id'] ?? null,
      quality: args['--quality'] === undefined ? 0.82 : Number(args['--quality']),
    });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`Image processing failed: ${error.message}`);
    process.exitCode = 1;
  }
}
