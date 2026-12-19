import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { inspectAnimatedWebp } from './animation-webp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = resolve(root, 'assets/animation-pilot/v2');
const manifest = JSON.parse(readFileSync(resolve(pilotDir, 'manifest.json'), 'utf8'));
const assetBuild = JSON.parse(readFileSync(resolve(pilotDir, 'asset-build.json'), 'utf8'));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const mimeTypes = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };

const server = createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  if (pathname === '/favicon.ico') { response.writeHead(204).end(); return; }
  const servedPath = pathname.startsWith('/assets/vocabulary/') ? `/app/public${pathname}` : pathname;
  const file = resolve(root, `.${servedPath}`);
  if (!file.startsWith(`${root}${sep}`)) { response.writeHead(403).end(); return; }
  try {
    const bytes = readFileSync(file);
    response.writeHead(200, { 'content-type': `${mimeTypes[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' });
    response.end(bytes);
  } catch { response.writeHead(404).end(); }
});

await new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolveListen);
});
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });

async function measureFile(page, resource, { animated }) {
  const repeats = 7;
  const path = `/${resource.path}`;
  return page.evaluate(async ({ path, animated, repeats }) => {
    const fetchDecodeMs = [];
    let width = 0;
    let height = 0;
    for (let index = 0; index < repeats; index += 1) {
      const start = performance.now();
      const response = await fetch(`${path}?sample=${index}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`fetch failed: ${response.status}`);
      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob);
      fetchDecodeMs.push(performance.now() - start);
      width = bitmap.width;
      height = bitmap.height;
      bitmap.close();
    }
    fetchDecodeMs.sort((a, b) => a - b);
    let decoder = { supported: false, frameCount: null, decodedFrames: 0, frameDecodeMs: [] };
    if (animated && 'ImageDecoder' in window) {
      const response = await fetch(path, { cache: 'no-store' });
      const data = await response.arrayBuffer();
      const instance = new ImageDecoder({ data, type: 'image/webp' });
      await instance.tracks.ready;
      const count = instance.tracks.selectedTrack.frameCount;
      const times = [];
      for (let frameIndex = 0; frameIndex < count; frameIndex += 1) {
        const frameStarted = performance.now();
        const result = await instance.decode({ frameIndex });
        times.push(performance.now() - frameStarted);
        result.image.close();
      }
      instance.close();
      times.sort((a, b) => a - b);
      decoder = { supported: true, frameCount: count, decodedFrames: count,
        frameDecodeMedianMs: times[Math.floor(times.length / 2)],
        frameDecodeP95Ms: times[Math.floor(times.length * 0.95)], frameDecodeMs: times };
    }
    return { width, height,
      fetchDecodeMedianMs: fetchDecodeMs[Math.floor(fetchDecodeMs.length / 2)],
      fetchDecodeP95Ms: fetchDecodeMs[Math.floor(fetchDecodeMs.length * 0.95)],
      repetitions: repeats, decoder };
  }, { path, animated, repeats });
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${baseUrl}/assets/animation-pilot/v2/preview/index.html?id=ew-0087`, { waitUntil: 'domcontentloaded' });
  const rasterVariants = [];
  const decodeResults = [];
  const spriteVariants = [];

  for (const entry of manifest.entries) {
    if (!entry.prototypes) continue;
    for (const variant of entry.prototypes.raster) {
      const bytes = readFileSync(resolve(root, variant.path));
      const parsed = inspectAnimatedWebp(bytes);
      const browserMeasure = await measureFile(page, variant, { animated: true });
      assert.equal(browserMeasure.width, variant.width, `${entry.id} ${variant.width}px browser decode width`);
      assert.equal(browserMeasure.height, variant.height, `${entry.id} ${variant.width}px browser decode height`);
      assert.equal(browserMeasure.decoder.supported, true, `${entry.id} ${variant.width}px ImageDecoder support`);
      assert.equal(browserMeasure.decoder.frameCount, variant.frameCount, `${entry.id} ${variant.width}px browser frame count`);
      assert.equal(browserMeasure.decoder.decodedFrames, variant.frameCount, `${entry.id} ${variant.width}px all frames decoded`);
      const decodedMiBPerFrame = (variant.width * variant.height * 4) / (1024 * 1024);
      rasterVariants.push({ id: entry.id, width: variant.width, format: variant.format, path: variant.path,
        sha256: variant.sha256, bytes: variant.bytes, frameCount: variant.frameCount,
        frameDurationsMs: parsed.durations, durationMs: parsed.durationMs, loopCount: parsed.loopCount,
        transitionDurationMs: variant.transitionDurationMs, terminalHoldMs: variant.terminalHoldMs,
        quality: variant.quality, decodedMiBPerFrame: Number(decodedMiBPerFrame.toFixed(3)),
        allFramesDecodedUpperBoundMiB: Number((decodedMiBPerFrame * variant.frameCount).toFixed(3)),
        browserMeasure });
      decodeResults.push({ id: entry.id, width: variant.width, path: variant.path, sha256: variant.sha256,
        frameCount: variant.frameCount, frameDurationsMs: parsed.durations,
        decodedFrames: browserMeasure.decoder.decodedFrames,
        firstFrameDecodeMs: browserMeasure.fetchDecodeMedianMs,
        frameDecodeMedianMs: browserMeasure.decoder.frameDecodeMedianMs ?? null,
        frameDecodeP95Ms: browserMeasure.decoder.frameDecodeP95Ms ?? null,
        supported: browserMeasure.decoder.supported });
    }
    if (entry.prototypes.sprite) {
      const sprite = entry.prototypes.sprite;
      const browserMeasure = await measureFile(page, sprite, { animated: false });
      assert.equal(browserMeasure.width, sprite.width, `${entry.id} sprite decode width`);
      assert.equal(browserMeasure.height, sprite.height, `${entry.id} sprite decode height`);
      spriteVariants.push({ id: entry.id, format: sprite.format, path: sprite.path, sha256: sprite.sha256,
        bytes: sprite.bytes, width: sprite.width, height: sprite.height, frameCount: sprite.frameCount,
        decodedImageMiB: Number(((sprite.width * sprite.height * 4) / (1024 * 1024)).toFixed(3)),
        browserMeasure });
    }
  }

  const give = manifest.entries.find((entry) => entry.id === 'ew-0074');
  const giveRaster = rasterVariants.find((variant) => variant.id === 'ew-0074' && variant.width === 512);
  const giveSprite = spriteVariants.find((variant) => variant.id === 'ew-0074');
  assert.ok(giveRaster && giveSprite, 'same-artwork comparison requires both give implementations');
  const frameBytes = give.prototypes.sourceFrames.reduce((sum, frame) => sum + frame.bytes, 0);
  const allRuntimeResources = manifest.entries.flatMap((entry) => [
    entry.poster,
    ...(entry.prototypes?.raster ?? []), entry.prototypes?.sprite ?? null,
  ].filter(Boolean));
  const uniqueRuntimeBytes = [...new Map(allRuntimeResources.map((resource) => [resource.path, resource.bytes])).values()]
    .reduce((sum, value) => sum + value, 0);
  const retainedFrameSources = [...new Map(Object.values(assetBuild.entries).flatMap((entry) => entry.frames ?? [])
    .map((frame) => [frame.path, frame])).values()];
  const retainedStoryboards = [...new Set(manifest.entries.flatMap((entry) => entry.attempts.map((attempt) => attempt.sourcePath)))];
  const retainedFramePngBytes = retainedFrameSources.reduce((sum, frame) => sum + readFileSync(resolve(root, frame.path)).length, 0);
  const retainedStoryboardPngBytes = retainedStoryboards.reduce((sum, path) => sum + readFileSync(resolve(root, path)).length, 0);
  const selectedRasterBytesAtDpr = (dpr) => manifest.entries.flatMap((entry) => {
    if (!entry.prototypes?.raster.length) return [];
    const requiredPixels = 240 * dpr;
    return [entry.prototypes.raster.find((variant) => variant.width >= requiredPixels) ?? entry.prototypes.raster.at(-1)];
  }).reduce((sum, variant) => sum + variant.bytes, 0);
  const approachComparison = {
    id: 'ew-0074', sameArtwork: true,
    sourceFrames: give.prototypes.sourceFrames.map(({ path, sha256: digest, bytes }) => ({ path, sha256: digest, bytes })),
    animatedWebp: { path: giveRaster.path, bytes: giveRaster.bytes, firstFrameFetchDecodeMedianMs: giveRaster.browserMeasure.fetchDecodeMedianMs,
      frameDecodeMedianMs: giveRaster.browserMeasure.decoder.frameDecodeMedianMs ?? null,
      frameDecodeP95Ms: giveRaster.browserMeasure.decoder.frameDecodeP95Ms ?? null,
      decodedFrameMiB: giveRaster.decodedMiBPerFrame, allFramesDecodedUpperBoundMiB: giveRaster.allFramesDecodedUpperBoundMiB,
      loopCount: giveRaster.loopCount, frameDurationsMs: giveRaster.frameDurationsMs },
    cssSprite: { path: giveSprite.path, bytes: giveSprite.bytes, firstFrameFetchDecodeMedianMs: giveSprite.browserMeasure.fetchDecodeMedianMs,
      decodedImageMiB: giveSprite.decodedImageMiB, frameCount: giveSprite.frameCount, loopCount: give.prototypes.sprite.loopCount,
      frameDurationsMs: give.prototypes.sprite.frameDurationsMs },
    sharedArtSourcePngBytes: frameBytes,
    limitations: ['Измерения выполнены в headless Chromium на локальном loopback, а не в Telegram WebView или на физическом телефоне.',
      'Память декодированных кадров рассчитана по ширине×высоте×4; реальную стратегию кэширования кадров браузера эти цифры не измеряют.',
      'Измерено время локальной загрузки и декодирования, но не CPU телефона или расход энергии.'],
  };
  const report = {
    task: 'Task 002C-A', revision: 'v2', generatedAt: new Date().toISOString(),
    browser: { engine: 'Chromium', version: browser.version(), headless: true, host: 'local loopback' },
    rasterVariants, spriteVariants, approachComparison,
    payload: { uniqueRuntimeResourceCount: new Set(allRuntimeResources.map((resource) => resource.path)).size,
      uniqueRuntimeBytes, storedRasterBytesAcrossAllSizes: rasterVariants.reduce((sum, variant) => sum + variant.bytes, 0),
      storedSpriteBytes: spriteVariants.reduce((sum, variant) => sum + variant.bytes, 0),
      approvedPosterBytes: allRuntimeResources.filter((resource) => resource.path.startsWith('app/public/')).reduce((sum, item) => sum + item.bytes, 0),
      generatedPosterBytes: allRuntimeResources.filter((resource) => resource.path.includes('/posters/')).reduce((sum, item) => sum + item.bytes, 0),
      selectedRasterBytesAt240CssPxDpr2: selectedRasterBytesAtDpr(2),
      selectedRasterBytesAt240CssPxDpr4: selectedRasterBytesAtDpr(4),
      retainedFramePngCount: retainedFrameSources.length, retainedFramePngBytes,
      retainedStoryboardPngCount: retainedStoryboards.length, retainedStoryboardPngBytes,
      fullDevImageBytes: uniqueRuntimeBytes + retainedFramePngBytes + retainedStoryboardPngBytes },
  };
  writeFileSync(resolve(pilotDir, 'benchmark.json'), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(resolve(pilotDir, 'decode-qa.json'), `${JSON.stringify({ generatedAt: report.generatedAt,
    browser: report.browser, results: decodeResults }, null, 2)}\n`);
  console.log(JSON.stringify({ rasterVariants: rasterVariants.length, spriteVariants: spriteVariants.length,
    payload: report.payload, comparison: { animatedWebpBytes: giveRaster.bytes, cssSpriteBytes: giveSprite.bytes },
    files: ['assets/animation-pilot/v2/benchmark.json', 'assets/animation-pilot/v2/decode-qa.json'] }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolveClose, rejectClose) => server.close((error) => error ? rejectClose(error) : resolveClose()));
}
