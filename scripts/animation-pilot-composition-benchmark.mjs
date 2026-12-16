import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createSceneSvg, animationTiming } from '../assets/animation-pilot/v1/preview/scenes.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = join(root, 'assets/animation-pilot/v1');
const qaDir = join(pilotDir, 'benchmark/qa');
mkdirSync(qaDir, { recursive: true });
const sources = [
  { id: 'ew-0040', scene: 'clock', master: 'assets/batches/B04/v1/master/ew-0040.png' },
  { id: 'ew-0042', scene: 'eye', master: 'assets/batches/B05/v1/master/ew-0042.png' },
  { id: 'ew-0133', scene: 'three', master: 'assets/pilot/v1/master/ew-0133.png' },
];
const sizes = [512, 768, 1024];
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const readSource = (path) => readFileSync(join(root, path));
const codePaths = ['assets/animation-pilot/v1/preview/scenes.js', 'assets/animation-pilot/v1/preview/pilot.js'];
const sharedCode = codePaths.map((path) => {
  const bytes = readSource(path);
  return { path, bytes: bytes.length, gzipBytes: gzipSync(bytes, { level: 9 }).length, sha256: sha256(bytes) };
});
const compositionResults = [];

const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
  for (const source of sources) {
    const master = readSource(source.master);
    for (const size of sizes) {
      const svgFrames = Array.from({ length: 12 }, (_, index) => createSceneSvg(source.scene, index / 12));
      const result = await page.evaluate(async ({ masterBase64, size, svgFrames, motionDurationMs, cyclePauseMs }) => {
        document.body.replaceChildren();
        const root = document.createElement('div');
        root.style.cssText = `position:relative;width:${size}px;height:${size}px;background:#F7F8FA`;
        const image = new Image();
        image.src = `data:image/png;base64,${masterBase64}`;
        image.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
        root.append(image, overlay);
        document.body.append(root);
        await image.decode();
        const updateDurations = [];
        const frameTimes = [];
        const start = performance.now();
        let lastUpdate = start;
        for (let index = 0; index < svgFrames.length; index += 1) {
          const frameStart = performance.now();
          overlay.innerHTML = svgFrames[index];
          const now = performance.now();
          updateDurations.push(now - frameStart);
          if (index > 0) frameTimes.push(now - lastUpdate);
          lastUpdate = now;
          const nextTarget = start + (index + 1) * 125;
          const wait = nextTarget - performance.now();
          if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        }
        overlay.replaceChildren();
        const motionElapsedMs = performance.now() - start;
        const pauseStarted = performance.now();
        await new Promise((resolve) => setTimeout(resolve, cyclePauseMs));
        const pauseElapsedMs = performance.now() - pauseStarted;
        updateDurations.sort((a, b) => a - b);
        frameTimes.sort((a, b) => a - b);
        return {
          updates: updateDurations.length,
          updateMedianMs: updateDurations[Math.floor(updateDurations.length / 2)],
          updateP95Ms: updateDurations[Math.floor(updateDurations.length * 0.95)],
          observedFrameMedianMs: frameTimes[Math.floor(frameTimes.length / 2)],
          motionElapsedMs,
          cyclePauseElapsedMs: pauseElapsedMs,
          finalOverlayEmpty: overlay.childElementCount === 0,
        };
      }, {
        masterBase64: master.toString('base64'), size, svgFrames,
        motionDurationMs: animationTiming.motionDurationMs,
        cyclePauseMs: animationTiming.cyclePauseMs,
      });
      assert.equal(result.updates, 12, `${source.id} ${size}px: expected 12 SVG frame updates`);
      assert.equal(result.finalOverlayEmpty, true, `${source.id} ${size}px: poster must be clean during cycle pause`);
      compositionResults.push({ id: source.id, scene: source.scene, size, quality: null, format: 'approved WebP poster + trusted runtime SVG overlay', ...Object.fromEntries(Object.entries(result).map(([key, value]) => [key, typeof value === 'number' ? Number(value.toFixed(3)) : value])) });
    }
  }
} finally {
  await browser.close();
}

const report = {
  generatedAt: new Date().toISOString(),
  browser: { engine: 'Chromium', version: browser.version() },
  method: 'Один и тот же approved master 1024px и 12 SVG overlay при 8 fps; измерены время обновления DOM в главном потоке, интервал кадров, активные 1,5 с и чистый постер в течение 2 с.',
  timing: animationTiming,
  sharedCode,
  nativeComposition: compositionResults,
  animatedWebp: JSON.parse(readFileSync(join(pilotDir, 'benchmark.json'), 'utf8')).animatedVariants.map(({ id, size, bytes, sha256: digest, encoderElapsedMs, decode }) => ({ id, size, bytes, sha256: digest, encoderElapsedMs, firstFrameDecodeMs: decode.firstFrameDecodeMs })),
  notes: [
    'Замеры главного потока Playwright сделаны в настольном headless Chromium; это не результат для CPU телефона или Telegram WebView.',
    'SVG-композиция не добавляет растровый payload на карточку; approved poster загружается один раз. Размер общего кода приведён отдельно и не является замером production bundle.',
    'Animated WebP — самостоятельный файл; элемент img не останавливается на произвольном кадре, поэтому pause/stop переключает на approved poster.',
  ],
};
writeFileSync(join(pilotDir, 'composition-benchmark.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ nativeSamples: compositionResults.length, sharedCode, file: 'assets/animation-pilot/v1/composition-benchmark.json' }, null, 2));
