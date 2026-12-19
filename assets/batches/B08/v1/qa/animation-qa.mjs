import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const frameDir = resolve(qaDir, 'animation-frames');
const ids = ['ew-0071', 'ew-0072', 'ew-0073', 'ew-0074', 'ew-0075', 'ew-0085'];
const sizes = [160, 200, 240];
const dprs = [1, 2, 3, 4];
const framesPerScene = 15;
const motionDurationMs = 1500;

function scenePath(id) {
  const name = { 'ew-0071': 'go', 'ew-0072': 'come', 'ew-0073': 'get', 'ew-0074': 'give', 'ew-0075': 'take', 'ew-0085': 'write' }[id];
  return resolve(batchDir, `animation-candidates/${id}-${name}.svg`);
}

function assertSafeSvg(id, svg) {
  if (/<script\b|<foreignObject\b|\bhref\s*=|url\s*\(\s*['"]?(?:https?:|data:)/iu.test(svg)) throw new Error(`${id}: SVG has executable, external, or embedded image content`);
  if ((svg.match(/class="motion"/gu) ?? []).length !== 1) throw new Error(`${id}: expected exactly one moving layer`);
}

const scenes = Object.fromEntries(ids.map((id) => [id, readFileSync(scenePath(id), 'utf8')]));
for (const [id, svg] of Object.entries(scenes)) assertSafeSvg(id, svg);
mkdirSync(frameDir, { recursive: true });
const browser = await chromium.launch({ args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const browserVersion = browser.version();
const responsiveResults = [];
const motionResults = [];
const reducedMotionResults = [];
try {
  for (const dpr of dprs) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
    const page = await context.newPage();
    for (const size of sizes) {
      for (const id of ids) {
        await page.setContent(`<style>*{box-sizing:border-box}html,body{margin:0;width:390px;height:844px;overflow:hidden;background:#eef1f4}.scene-wrap{width:${size}px;height:${size}px}.scene-wrap svg{display:block;width:100%;height:100%}</style><div class="scene-wrap">${scenes[id]}</div>`);
        const root = page.locator('svg');
        await root.evaluate((element) => element.classList.add('is-playing'));
        const sample = await page.locator('.motion').evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, transform: style.transform, dashOffset: style.strokeDashoffset, animationName: style.animationName, animationDuration: style.animationDuration, iterationCount: style.animationIterationCount };
        });
        if (sample.animationName === 'none' || sample.animationDuration !== '1.5s' || sample.iterationCount !== '1') throw new Error(`${id}: motion timing or CSS animation failed`);
        await page.waitForTimeout(350);
        const after = await page.locator('.motion').evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return { x: rect.x, y: rect.y, transform: style.transform, dashOffset: style.strokeDashoffset };
        });
        const movement = Math.max(Math.abs(after.x - sample.x), Math.abs(after.y - sample.y), Math.abs(Number.parseFloat(after.dashOffset) - Number.parseFloat(sample.dashOffset)) || 0);
        const viewport = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio }));
        if (movement <= 0.5 || viewport.devicePixelRatio !== dpr || viewport.scrollWidth > viewport.width) throw new Error(`${id}: motion not visible at ${size}px DPR ${dpr}`);
        responsiveResults.push({ id, cssSize: size, dpr, physicalDisplaySizePx: size * dpr, movementCssPx: Number(movement.toFixed(2)), oneMovingLayer: true, horizontalOverflow: false });
      }
    }
    await context.close();
  }

  const reducedContext = await browser.newContext({ viewport: { width: 512, height: 512 }, reducedMotion: 'reduce' });
  const reducedPage = await reducedContext.newPage();
  for (const id of ids) {
    await reducedPage.setContent(`<style>html,body{margin:0;width:512px;height:512px;overflow:hidden}svg{display:block}</style>${scenes[id]}`);
    await reducedPage.locator('svg').evaluate((element) => element.classList.add('is-playing'));
    const state = await reducedPage.locator('.motion').evaluate((element) => ({ animationName: getComputedStyle(element).animationName, opacity: Number(getComputedStyle(element).opacity), strokeDashoffset: getComputedStyle(element).strokeDashoffset }));
    if (state.animationName !== 'none' || state.opacity < 0.95) throw new Error(`${id}: reduced-motion did not stop movement`);
    reducedMotionResults.push({ id, stoppedByReducedMotion: true, staticCompositionVisible: true, state });
  }
  await reducedContext.close();

  for (const id of ids) {
    const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
    await page.setContent(`<style>html,body{margin:0;width:512px;height:512px;overflow:hidden}svg{display:block;width:512px;height:512px}</style>${scenes[id]}`);
    await page.locator('svg').evaluate((element) => element.classList.add('is-playing'));
    const framePaths = [];
    for (let frame = 0; frame < framesPerScene; frame += 1) {
      await page.waitForTimeout(motionDurationMs / framesPerScene);
      const framePath = resolve(frameDir, `${id}-${String(frame).padStart(2, '0')}.png`);
      await page.screenshot({ path: framePath });
      framePaths.push(`animation-frames/${id}-${String(frame).padStart(2, '0')}.png`);
    }
    motionResults.push({ id, oneShot: true, autoplayDelayAfterPosterDecodeMs: 400, motionDurationMs, posterPauseBetweenCyclesMs: 2000, frameCount: framesPerScene, frameIntervalMs: motionDurationMs / framesPerScene, framePaths, reducedMotion: true, responsiveSamples: responsiveResults.filter((sample) => sample.id === id).length });
    await page.close();
  }
} finally {
  await browser.close();
}

const result = { generatedAt: new Date().toISOString(), browser: `Chromium ${browserVersion}`, playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version, candidateScenes: ids.length, responsiveSamples: responsiveResults, motion: motionResults, reducedMotion: reducedMotionResults };
writeFileSync(resolve(qaDir, 'animation-results.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ candidateScenes: ids.length, responsiveSamples: responsiveResults.length, reducedMotion: reducedMotionResults.length, frames: motionResults.reduce((sum, scene) => sum + scene.frameCount, 0), resultFile: 'assets/batches/B08/v1/qa/animation-results.json' }, null, 2));
