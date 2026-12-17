import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const captureDir = resolve(qaDir, 'captures');
const frameDir = resolve(qaDir, 'animation-frames');
const ids = ['ew-0061', 'ew-0062', 'ew-0063', 'ew-0064', 'ew-0065', 'ew-0066', 'ew-0068', 'ew-0069', 'ew-0070'];
const sizes = [160, 200, 240, 512];
const motionSizes = [160, 200, 240];
const animations = [
  { id: 'ew-0065', scene: 'rain', path: resolve(batchDir, 'animation-candidates/ew-0065-rain.svg'), durationMs: 1500, frames: 15 },
  { id: 'ew-0066', scene: 'snow', path: resolve(batchDir, 'animation-candidates/ew-0066-snow.svg'), durationMs: 1800, frames: 18 },
];

function fileUrl(relativePath) {
  return pathToFileURL(resolve(rootDir, relativePath)).href;
}

function htmlFor(size) {
  const rows = ids.map((id) => {
    const lemma = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries.find((entry) => entry.id === id).lemma;
    const refs = [
      [`${id} · ${lemma}`, fileUrl(`assets/batches/B07/v1/review-webp/${id}.webp`), 'candidate'],
      ['Approved · house', fileUrl('app/public/assets/vocabulary/ew-0011.webp'), 'house'],
      ['Approved · cup', fileUrl('app/public/assets/vocabulary/ew-0036.webp'), 'cup'],
    ];
    return `<article><h2>${id} · ${lemma}</h2><div class="images">${refs.map(([label, src, role]) => `<figure><figcaption>${label}</figcaption><img data-id="${id}" data-role="${role}" src="${src}" width="${size}" height="${size}" alt="${label}"></figure>`).join('')}</div></article>`;
  }).join('');
  const pageWidth = 3 * size + 72;
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B07 mobile ${size}px</title><style>
    *{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:${pageWidth}px;margin:0 auto;padding:18px}h1{font-size:21px;margin:0 0 6px}header{margin-bottom:16px;color:#5b6673}article{background:#fff;border:1px solid #d8dde3;border-radius:10px;padding:12px;margin:0 0 12px}h2{font-size:15px;margin:0 0 8px}.images{display:grid;grid-template-columns:repeat(3,${size}px);gap:12px}figure{margin:0;width:${size}px}figcaption{height:30px;font-size:12px;line-height:1.2;color:#5b6673}img{display:block;width:${size}px;height:${size}px;object-fit:contain;background:#F7F8FA;border:1px solid #d8dde3;border-radius:4px}
  </style></head><body><main><h1>B07 · сравнение при ${size} × ${size} CSS px</h1><header>Chromium, DPR 1. Кандидаты показаны рядом с утверждёнными стилевыми референсами house и cup.</header>${rows}</main></body></html>`;
}

mkdirSync(captureDir, { recursive: true });
rmSync(frameDir, { recursive: true, force: true });
mkdirSync(frameDir, { recursive: true });
const browser = await chromium.launch({ args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const browserVersion = browser.version();
const staticResults = [];
const staticDprResults = [];
const animationResults = [];
const motionResolutionResults = [];
try {
  for (const size of sizes) {
    const htmlPath = resolve(qaDir, `mobile-${size}.html`);
    writeFileSync(htmlPath, htmlFor(size));
    const page = await browser.newPage({ viewport: { width: 3 * size + 72, height: 900 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id,
      role: image.dataset.role,
      cssWidth: image.getBoundingClientRect().width,
      cssHeight: image.getBoundingClientRect().height,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      complete: image.complete,
    })));
    if (samples.length !== ids.length * 3 || samples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== size || sample.cssHeight !== size)) {
      throw new Error(`${size}px: image decode or CSS dimensions failed: ${JSON.stringify(samples.filter((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== size || sample.cssHeight !== size))}`);
    }
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, pageHeight: document.documentElement.scrollHeight }));
    if (dimensions.scrollWidth > dimensions.viewportWidth) throw new Error(`${size}px: horizontal overflow ${JSON.stringify(dimensions)}`);
    const screenshot = resolve(captureDir, `mobile-${size}.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
    staticResults.push({ cssSize: size, dpr: 1, decodedImages: samples.length, candidates: ids.length, referenceImages: 2, horizontalOverflow: false, screenshot: `captures/mobile-${size}.png` });
    await page.close();
  }

  for (const dpr of [2, 3, 4]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
    const page = await context.newPage();
    const rows = ids.map((id) => {
      const lemma = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries.find((entry) => entry.id === id).lemma;
      return `<article><h2>${id} · ${lemma}</h2><img data-id="${id}" src="${fileUrl(`assets/batches/B07/v1/review-webp/${id}.webp`)}" width="240" height="240" alt="${id} ${lemma}"></article>`;
    }).join('');
    const dprHtmlPath = resolve(qaDir, `dpr-${dpr}.html`);
    writeFileSync(dprHtmlPath, `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:390px;min-height:844px;overflow-x:hidden;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:390px;padding:18px}article{width:276px;padding:12px;margin:0 0 12px;background:#fff;border:1px solid #d8dde3;border-radius:10px}h2{font-size:15px;margin:0 0 8px}img{display:block;width:240px;height:240px;object-fit:contain;background:#F7F8FA;border:1px solid #d8dde3;border-radius:4px}</style></head><body><main><h1>B07 · WebP 240 CSS px, DPR ${dpr}</h1>${rows}</main></body></html>`);
    await page.goto(pathToFileURL(dprHtmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id,
      cssWidth: image.getBoundingClientRect().width,
      cssHeight: image.getBoundingClientRect().height,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      complete: image.complete,
    })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio }));
    if (samples.length !== ids.length || samples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== 240 || sample.cssHeight !== 240)
      || dimensions.devicePixelRatio !== dpr || dimensions.scrollWidth > dimensions.viewportWidth) {
      throw new Error(`DPR ${dpr}: static image decode/render failed: ${JSON.stringify({ samples, dimensions })}`);
    }
    const screenshot = resolve(captureDir, `dpr-${dpr}-240.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
    staticDprResults.push({ cssSize: 240, dpr, physicalDisplaySizePx: 240 * dpr, sourceSizePx: 512, sourceToPhysicalScale: Number((512 / (240 * dpr)).toFixed(3)), decodedCandidates: samples.length, horizontalOverflow: false, screenshot: `captures/dpr-${dpr}-240.png` });
    await context.close();
  }

  const reducedContext = await browser.newContext({ viewport: { width: 512, height: 512 }, reducedMotion: 'reduce' });
  const reducedPage = await reducedContext.newPage();
  const reducedResults = [];
  for (const animation of animations) {
    const svg = readFileSync(animation.path, 'utf8');
    if (/<script\b|<foreignObject\b|\bhref\s*=\s*['"](?:https?:|data:)/iu.test(svg)) throw new Error(`${animation.scene}: SVG contains executable or external content`);
    const normalPage = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
    await normalPage.setContent(`<style>html,body{margin:0;width:512px;height:512px;overflow:hidden}svg{display:block}</style>${svg}`);
    await normalPage.locator('svg').evaluate((root) => root.classList.add('is-playing'));
    const selector = animation.scene === 'rain' ? '.rain-drop' : '.snowflake';
    const before = await normalPage.locator(selector).evaluateAll((nodes) => nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, opacity: Number(getComputedStyle(node).opacity), animationName: getComputedStyle(node).animationName };
    }));
    if (!before.length || before.some((item) => item.animationName === 'none')) throw new Error(`${animation.scene}: CSS animation did not start`);
    await normalPage.waitForTimeout(250);
    const after = await normalPage.locator(selector).evaluateAll((nodes) => nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, opacity: Number(getComputedStyle(node).opacity) };
    }));
    const movingNodes = before.filter((item, index) => Math.abs(item.x - after[index].x) > 1 || Math.abs(item.y - after[index].y) > 1 || Math.abs(item.opacity - after[index].opacity) > 0.05).length;
    if (movingNodes < Math.min(3, before.length)) throw new Error(`${animation.scene}: too few animated objects moved (${movingNodes}/${before.length})`);

    for (const cssSize of motionSizes) {
      for (const dpr of [1, 2, 3, 4]) {
        const resolutionContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
        const resolutionPage = await resolutionContext.newPage();
        await resolutionPage.setContent(`<style>html,body{margin:0;width:390px;height:844px;overflow:hidden}.scene-wrap svg{display:block;width:${cssSize}px;height:${cssSize}px}</style><div class="scene-wrap">${svg}</div>`);
        await resolutionPage.locator('svg').evaluate((root) => root.classList.add('is-playing'));
        const startState = await resolutionPage.locator(selector).evaluateAll((nodes) => nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { x: rect.x, y: rect.y, opacity: Number(getComputedStyle(node).opacity) };
        }));
        await resolutionPage.waitForTimeout(250);
        const endState = await resolutionPage.locator(selector).evaluateAll((nodes) => nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { x: rect.x, y: rect.y, opacity: Number(getComputedStyle(node).opacity) };
        }));
        const moved = startState.filter((item, index) => Math.abs(item.x - endState[index].x) > 0.5
          || Math.abs(item.y - endState[index].y) > 0.5
          || Math.abs(item.opacity - endState[index].opacity) > 0.05).length;
        const viewportState = await resolutionPage.evaluate(() => ({
          cssWidth: document.querySelector('svg').getBoundingClientRect().width,
          cssHeight: document.querySelector('svg').getBoundingClientRect().height,
          devicePixelRatio,
          viewportWidth: innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
        }));
        if (moved < Math.min(3, startState.length) || viewportState.cssWidth !== cssSize || viewportState.cssHeight !== cssSize
          || viewportState.devicePixelRatio !== dpr || viewportState.scrollWidth > viewportState.viewportWidth) {
          throw new Error(`${animation.scene}: mobile/DPR motion check failed at ${cssSize}px DPR ${dpr}: ${JSON.stringify({ moved, viewportState })}`);
        }
        motionResolutionResults.push({ scene: animation.scene, cssSize, dpr, cssViewport: '390x844', movingObjects: moved, totalObjects: startState.length, horizontalOverflow: false });
        await resolutionContext.close();
      }
    }

    const framePaths = [];
    const frameDelay = Math.round(animation.durationMs / animation.frames);
    await normalPage.locator('svg').evaluate((root) => {
      root.classList.remove('is-playing');
      void root.getBoundingClientRect();
      root.classList.add('is-playing');
    });
    for (let frame = 0; frame < animation.frames; frame += 1) {
      const framePath = resolve(frameDir, `${animation.scene}-${String(frame).padStart(2, '0')}.png`);
      await normalPage.screenshot({ path: framePath });
      framePaths.push(`animation-frames/${animation.scene}-${String(frame).padStart(2, '0')}.png`);
      if (frame < animation.frames - 1) await normalPage.waitForTimeout(frameDelay);
    }
    await normalPage.close();

    await reducedPage.setContent(`<style>html,body{margin:0;width:512px;height:512px;overflow:hidden}svg{display:block}</style>${svg}`);
    await reducedPage.locator('svg').evaluate((root) => root.classList.add('is-playing'));
    const reduced = await reducedPage.locator(selector).evaluateAll((nodes) => nodes.map((node) => ({
      animationName: getComputedStyle(node).animationName,
      animationDuration: getComputedStyle(node).animationDuration,
      opacity: Number(getComputedStyle(node).opacity),
    })));
    if (reduced.some((item) => item.animationName !== 'none' || item.opacity < 0.95)) throw new Error(`${animation.scene}: reduced-motion did not preserve the static composition`);
    reducedResults.push({ scene: animation.scene, stoppedByReducedMotion: true, staticCompositionVisible: true, movingObjectsAt512: movingNodes, testedResolutionSamples: motionResolutionResults.filter(({ scene }) => scene === animation.scene).length, frameCount: animation.frames, durationMs: animation.durationMs, posterPauseMs: 2000, fpsPreview: Number((animation.frames * 1000 / animation.durationMs).toFixed(2)), framePaths });
  }
  await reducedContext.close();
  animationResults.push(...reducedResults);
} finally {
  await browser.close();
}

const report = {
  generatedAt: new Date().toISOString(),
  browser: `Chromium ${browserVersion}`,
  playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version,
  static: staticResults,
  staticDpr: staticDprResults,
  animation: animationResults,
  animationResolutionSamples: motionResolutionResults,
};
writeFileSync(resolve(qaDir, 'browser-results.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ static: staticResults.length, viewportSamples: sizes.length, decodedImages: staticResults.reduce((sum, item) => sum + item.decodedImages, 0), staticDpr: staticDprResults.length, animations: animationResults.map(({ scene, movingObjectsAt512, testedResolutionSamples, frameCount, durationMs, stoppedByReducedMotion }) => ({ scene, movingObjectsAt512, testedResolutionSamples, frameCount, durationMs, stoppedByReducedMotion })), animationResolutionSamples: motionResolutionResults.length, resultFile: 'assets/batches/B07/v1/qa/browser-results.json' }, null, 2));
