import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { convertPngToWebp } from '../scripts/process-image.mjs';
import { inspectWebp } from '../scripts/content-validation.mjs';

async function syntheticPng() {
  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    const base64 = await page.evaluate(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
      const gradient = context.createLinearGradient(0, 0, 1024, 1024);
      gradient.addColorStop(0, '#F7F8FA');
      gradient.addColorStop(0.5, '#E53935');
      gradient.addColorStop(1, '#344054');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 1024, 1024);
      const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
        if (value) resolve(value);
        else reject(new Error('Could not create synthetic PNG fixture'));
      }, 'image/png'));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    });
    return Buffer.from(base64, 'base64');
  } finally {
    await browser.close();
  }
}

test('image processing converts an external 1024px PNG into a decoded metadata-free 512px sRGB WebP', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-image-conversion-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const input = join(root, 'source.png');
  const output = join(root, 'processed.webp');
  const repeatedOutput = join(root, 'processed-again.webp');
  writeFileSync(input, await syntheticPng());

  const result = await convertPngToWebp({ inputPath: input, outputPath: output, id: 'ew-test-0001' });
  const repeated = await convertPngToWebp({ inputPath: input, outputPath: repeatedOutput, id: 'ew-test-0001' });
  const bytes = readFileSync(output);
  assert.equal(result.sourceWidth, 1024);
  assert.equal(result.sourceHeight, 1024);
  assert.equal(result.width, 512);
  assert.equal(result.height, 512);
  assert.equal(result.colorSpace, 'sRGB');
  assert.equal(result.metadata, 'stripped');
  assert.ok(result.sha256.match(/^[a-f0-9]{64}$/));
  assert.equal(repeated.sha256, result.sha256, 'the pinned encoder must produce identical output for identical input');
  assert.deepEqual(inspectWebp(bytes), { width: 512, height: 512 });
  assert.match(result.encoder, /^Playwright 1\.66\.0; Chromium 160\./);
  assert.ok(['below-target', 'target', 'above-target'].includes(result.budget));
  const chunkNames = [];
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const kind = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    chunkNames.push(kind);
    offset += 8 + size + (size % 2);
  }
  assert.equal(chunkNames.some((kind) => ['ICCP', 'EXIF', 'XMP '].includes(kind)), false, 'metadata chunks must not be emitted');
});

test('image processing rejects wrong source dimensions and refuses output in the deployable public tree', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-image-guards-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const input = join(root, 'source.png');
  writeFileSync(input, await syntheticPng());

  await assert.rejects(
    convertPngToWebp({ inputPath: input, outputPath: join(root, 'wrong.webp'), quality: 0.49 }),
    /quality must be between/,
  );
  await assert.rejects(
    convertPngToWebp({ inputPath: input, outputPath: resolve('app/public/wrong.webp') }),
    /refusing to write generated or unreviewed artwork under app\/public/,
  );
});

test('image processing rejects non-square source PNGs and never overwrites output files', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-image-no-overwrite-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const invalid = join(root, 'invalid.png');
  writeFileSync(invalid, Buffer.from('89504e470d0a1a0a0000000d494844520000020000000200', 'hex'));
  await assert.rejects(convertPngToWebp({ inputPath: invalid, outputPath: join(root, 'bad.webp') }), /expected 1024x1024/);

  const input = join(root, 'source.png');
  const output = join(root, 'existing.webp');
  writeFileSync(input, await syntheticPng());
  writeFileSync(output, 'keep');
  await assert.rejects(convertPngToWebp({ inputPath: input, outputPath: output }), { code: 'EEXIST' });
  assert.equal(readFileSync(output, 'utf8'), 'keep');
});
