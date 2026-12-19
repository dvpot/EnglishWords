import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { inspectAnimatedWebp } from './animation-webp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = join(root, 'assets/animation-pilot/v1');
const benchmark = JSON.parse(readFileSync(join(pilotDir, 'benchmark.json'), 'utf8'));
const limitArg = process.argv.indexOf('--limit');
const limit = limitArg >= 0 ? Number(process.argv[limitArg + 1]) : benchmark.animatedVariants.length;
assert.ok(Number.isInteger(limit) && limit > 0, '--limit must be a positive integer');
const browser = await chromium.launch({
  headless: true,
  args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
});
const results = [];

try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
  await page.setContent('<!doctype html><html><meta charset="utf-8"><body></body></html>');
  for (const variant of benchmark.animatedVariants.slice(0, limit)) {
    const bytes = readFileSync(join(root, variant.path));
    const parsed = inspectAnimatedWebp(bytes);
    assert.equal(parsed.frameCount, variant.frameCount);
    const playback = await page.evaluate(async ({ base64, expectedWidth, expectedHeight }) => {
      document.querySelector('#animation-probe')?.remove();
      const image = new Image();
      image.id = 'animation-probe';
      image.decoding = 'async';
      image.style.position = 'fixed';
      image.style.left = '0';
      image.style.top = '0';
      image.style.width = `${expectedWidth}px`;
      image.style.height = `${expectedHeight}px`;
      image.style.opacity = '1';
      document.body.append(image);
      const decodeStart = performance.now();
      image.src = `data:image/webp;base64,${base64}`;
      await image.decode();
      const firstFrameDecodeMs = performance.now() - decodeStart;
      if (image.naturalWidth !== expectedWidth || image.naturalHeight !== expectedHeight) {
        throw new Error(`decoded image is ${image.naturalWidth}x${image.naturalHeight}, expected ${expectedWidth}x${expectedHeight}`);
      }
      return { width: expectedWidth, height: expectedHeight, firstFrameDecodeMs, startedAt: decodeStart };
    }, { base64: bytes.toString('base64'), expectedWidth: variant.size, expectedHeight: variant.size });
    const samples = [];
    for (const targetMs of [0, 125, 250, 375, 500, 625, 750, 875, 1000, 1125, 1250, 1375, 1600, 2200, 3000, 3400]) {
      const elapsed = await page.evaluate((startedAt) => performance.now() - startedAt, playback.startedAt);
      if (targetMs > elapsed) await page.waitForTimeout(targetMs - elapsed);
      const screenshot = await page.screenshot({ clip: { x: 0, y: 0, width: variant.size, height: variant.size } });
      const actualMs = await page.evaluate((startedAt) => performance.now() - startedAt, playback.startedAt);
      samples.push({ targetMs, actualMs: Number(actualMs.toFixed(3)), hash: createHash('sha256').update(screenshot).digest('hex') });
    }
    await page.locator('#animation-probe').evaluate((image) => image.remove());
    const result = { ...playback, samples };
    const pauseSamples = result.samples.filter(({ targetMs }) => targetMs >= 1600 && targetMs <= 3400).map(({ hash }) => hash);
    const activeSamples = result.samples.filter(({ targetMs }) => targetMs < 1500).map(({ hash }) => hash);
    console.log(JSON.stringify({ probe: `${variant.id}-${variant.size}`, samples: result.samples.map(({ targetMs, hash }) => ({ targetMs, hash })) }));
    assert.ok(new Set(activeSamples).size >= 3, `${variant.id} ${variant.size}px: animated frames did not visibly change`);
    assert.equal(new Set(pauseSamples).size, 1, `${variant.id} ${variant.size}px: cycle pause did not hold the poster frame`);
    results.push({
      id: variant.id,
      size: variant.size,
      firstFrameDecodeMs: Number(result.firstFrameDecodeMs.toFixed(3)),
      uniqueActiveSamples: new Set(activeSamples).size,
      stablePauseSamples: new Set(pauseSamples).size === 1,
      observedSamples: result.samples,
      sha256: createHash('sha256').update(bytes).digest('hex'),
    });
  }
} finally {
  await browser.close();
}

const verification = {
  generatedAt: new Date().toISOString(),
  browser: { engine: 'Chromium', version: browser.version() },
  method: 'HTMLImageElement.decode и повторные SHA-256 скриншотов видимой области во время воспроизведения; Chromium ImageDecoder API в этой сборке недоступен.',
  results,
};
writeFileSync(join(pilotDir, 'animated-webp-decode-qa.json'), `${JSON.stringify(verification, null, 2)}\n`);
console.log(JSON.stringify({ count: results.length, verified: results.length, resultFile: 'assets/animation-pilot/v1/animated-webp-decode-qa.json' }, null, 2));
