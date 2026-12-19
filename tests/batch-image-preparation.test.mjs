import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { inspectWebp } from '../scripts/content-validation.mjs';
import { inspectWebpBackground, prepareBatchImage } from '../scripts/prepare-batch-image.mjs';

async function syntheticPng(width = 1254, height = 1254) {
  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    const base64 = await page.evaluate(async ({ width: canvasWidth, height: canvasHeight }) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
      context.fillStyle = '#F1F3F8';
      context.fillRect(0, 0, canvasWidth, canvasHeight);
      context.fillStyle = '#E53935';
      context.beginPath();
      context.arc(canvasWidth / 2, canvasHeight / 2, 180, 0, Math.PI * 2);
      context.fill();
      const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
        if (value) resolve(value);
        else reject(new Error('Could not create synthetic PNG fixture'));
      }, 'image/png'));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary);
    }, { width, height });
    return Buffer.from(base64, 'base64');
  } finally {
    await browser.close();
  }
}

function testProjectRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-batch-image-'));
  mkdirSync(join(root, 'app/public'), { recursive: true });
  mkdirSync(join(root, 'assets/batches'), { recursive: true });
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('batch image preparation creates a checked 1024px master and 512px WebP outside public', async (t) => {
  const root = testProjectRoot(t);
  const input = join(root, 'source.png');
  const master = join(root, 'assets/batches/ew-0001.png');
  const webp = join(root, 'assets/batches/ew-0001.webp');
  writeFileSync(input, await syntheticPng());

  const result = await prepareBatchImage({ id: 'ew-0001', inputPath: input, masterPath: master, webpPath: webp, rootDir: root });
  assert.deepEqual([result.source.width, result.source.height], [1254, 1254]);
  assert.deepEqual([result.master.width, result.master.height], [1024, 1024]);
  assert.match(result.source.sha256, /^[a-f0-9]{64}$/);
  assert.match(result.master.sha256, /^[a-f0-9]{64}$/);
  assert.equal(result.background.withinTargetTolerance, true);
  assert.ok(result.background.normalization.normalizedPixels > 0);
  assert.deepEqual(result.background.samples[0].rgb, [247, 248, 250]);
  assert.equal(result.webp.width, 512);
  assert.equal(result.webp.height, 512);
  assert.equal(result.webp.format, 'webp');
  assert.equal(result.webp.metadata, 'stripped');
  assert.deepEqual(inspectWebp(readFileSync(webp)), { width: 512, height: 512 });
  assert.equal(result.webpBackground.withinTargetTolerance, true);
  assert.ok(result.webpBackground.maxChannelDeltaFromTarget <= 3);
  assert.equal((await inspectWebpBackground({ inputPath: webp })).withinTargetTolerance, true);
});

test('batch image preparation rejects non-square inputs, deployable outputs, and overwrites', async (t) => {
  const root = testProjectRoot(t);
  const nonSquare = join(root, 'non-square.png');
  writeFileSync(nonSquare, Buffer.from('89504e470d0a1a0a0000000d49484452000004e600000200', 'hex'));
  await assert.rejects(
    prepareBatchImage({ id: 'ew-0001', inputPath: nonSquare, masterPath: join(root, 'assets/batches/bad.png'), webpPath: join(root, 'assets/batches/bad.webp'), rootDir: root }),
    /expected a square PNG/,
  );

  const input = join(root, 'source.png');
  writeFileSync(input, await syntheticPng());
  await assert.rejects(
    prepareBatchImage({ id: 'ew-0001', inputPath: input, masterPath: join(root, 'app/public/ew-0001.png'), webpPath: join(root, 'assets/batches/ew-0001.webp'), rootDir: root }),
    /refusing to write generated or unreviewed artwork under app\/public/,
  );

  const master = join(root, 'assets/batches/ew-0001.png');
  const webp = join(root, 'assets/batches/ew-0001.webp');
  writeFileSync(master, 'preserve');
  await assert.rejects(
    prepareBatchImage({ id: 'ew-0001', inputPath: input, masterPath: master, webpPath: webp, rootDir: root }),
    /refusing to overwrite existing output/,
  );
  assert.equal(readFileSync(master, 'utf8'), 'preserve');
});
