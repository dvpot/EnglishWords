import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { inspectAnimatedWebp } from '../../../../../scripts/animation-webp.mjs';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const manifest = JSON.parse(readFileSync(resolve(batchDir, 'animation/manifest.json'), 'utf8'));
const entries = new Map(manifest.entries.map((entry) => [entry.id, entry]));
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
const errors = [];
const server = createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  if (pathname === '/favicon.ico') { response.writeHead(204).end(); return; }
  const file = resolve(rootDir, `.${pathname}`);
  if (!file.startsWith(`${rootDir}${sep}`)) { response.writeHead(403).end(); return; }
  try {
    const content = readFileSync(file);
    response.writeHead(200, { 'content-type': `${mime[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' });
    response.end(content);
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolveListen);
});
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const browserVersion = browser.version();
const checks = [];

function captureErrors(page) {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', (request) => errors.push(`request failed: ${request.url()}`));
}

function animationRequests(requests) {
  return requests.filter((url) => /\/assets\/batches\/B11\/v1\/animation\/webp\//.test(url));
}

async function waitForPoster(page) {
  await page.waitForFunction(() => window.__b11Preview?.state === 'poster' && document.querySelector('#media')?.complete
    && document.querySelector('#media')?.naturalWidth === 512, null, { timeout: 5000 });
}

async function screenshotHash(page) {
  return sha256(await page.locator('#media').screenshot({ animations: 'allow' }));
}

async function openPage({ id, css = 160, dpr = 1, quiz = false, reducedMotion = 'no-preference' }) {
  const context = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: dpr, reducedMotion });
  const page = await context.newPage();
  captureErrors(page);
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto(`${baseUrl}/assets/batches/B11/v1/animation/preview/index.html?id=${id}&css=${css}${quiz ? '&quiz=1' : ''}`, { waitUntil: 'domcontentloaded' });
  await waitForPoster(page);
  return { context, page, requests };
}

try {
  const summaries = [];
  const previewScreenshots = [];
  for (const id of ['ew-0117', 'ew-0118']) {
    const entry = entries.get(id);
    const { context, page, requests } = await openPage({ id });
    const posterUrl = new URL(requests.find((url) => url.includes(`/review-webp/${id}.webp`)) ?? '').pathname;
    assert.ok(posterUrl.endsWith(`/review-webp/${id}.webp`), `${id}: static poster loaded first`);
    await page.waitForTimeout(200);
    assert.equal(animationRequests(requests).length, 0, `${id}: no animation before 400ms poster delay`);
    await page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
    assert.equal(animationRequests(requests).length, 1, `${id}: one selected animation loaded`);
    assert.ok(animationRequests(requests)[0].includes(`${id}-512-q82-one-shot.webp`), `${id}: use 512px at 160 CSS px and DPR 1`);
    assert.equal(await page.evaluate(() => window.__b11Preview.activeAnimationCount), 1, `${id}: at most one scene is playing`);
    const initialHash = await screenshotHash(page);
    await page.waitForTimeout(1050);
    const motionHash = await screenshotHash(page);
    assert.notEqual(motionHash, initialHash, `${id}: animation changes actual pixels from the poster`);
    const midPath = resolve(qaDir, `animation-${id}-mid.png`);
    await page.locator('#media').screenshot({ path: midPath, animations: 'allow' });
    previewScreenshots.push({ path: relative(rootDir, midPath), sha256: sha256(readFileSync(midPath)), moment: 'motion' });
    await page.waitForFunction(() => window.__b11Preview?.state === 'complete', null, { timeout: 6000 });
    const finalHash = await screenshotHash(page);
    assert.notEqual(finalHash, motionHash, `${id}: terminal frame differs from the captured motion frame`);
    await page.waitForTimeout(250);
    assert.equal(await screenshotHash(page), finalHash, `${id}: final animation frame is held`);
    const finalPath = resolve(qaDir, `animation-${id}-final.png`);
    await page.locator('#media').screenshot({ path: finalPath, animations: 'allow' });
    previewScreenshots.push({ path: relative(rootDir, finalPath), sha256: sha256(readFileSync(finalPath)), moment: 'terminal hold' });

    await page.locator('#stop').click();
    await waitForPoster(page);
    assert.equal(await page.evaluate(() => window.__b11Preview.state), 'poster', `${id}: Stop returns to poster`);
    const requestsAfterStop = animationRequests(requests).length;
    await page.waitForTimeout(500);
    assert.equal(animationRequests(requests).length, requestsAfterStop, `${id}: Stop does not autoplay again`);
    await page.locator('#replay').click();
    await page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
    assert.equal(animationRequests(requests).length, requestsAfterStop + 1, `${id}: Replay is user-triggered`);
    await page.locator('#active').uncheck();
    await waitForPoster(page);
    await page.locator('#active').check();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__b11Preview.state), 'poster', `${id}: reactivation does not autoplay`);
    const beforeQuizRequests = animationRequests(requests).length;
    await page.locator('#quiz').check();
    await waitForPoster(page);
    await page.waitForTimeout(500);
    assert.equal(animationRequests(requests).length, beforeQuizRequests, `${id}: quiz before reveal has no motion hint`);
    await page.locator('#reveal').click();
    await page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
    await page.locator('#enabled').uncheck();
    await waitForPoster(page);
    await page.locator('#enabled').check();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__b11Preview.state), 'poster', `${id}: enabled/static fallback return does not autoplay after interruption`);
    await context.close();
    summaries.push({ id, posterFirst: true, delayMs: 400, stopAndReplay: true, reducedMotionAndVisibility: 'verified separately', activeQuizRevealFallback: true, finalFrameHeld: true });
  }

  for (const id of ['ew-0117', 'ew-0118']) {
    const reduced = await openPage({ id, reducedMotion: 'reduce' });
    await reduced.page.waitForTimeout(600);
    assert.equal(animationRequests(reduced.requests).length, 0, `${id}: reduced-motion stays on poster`);
    assert.equal(await reduced.page.evaluate(() => window.__b11Preview.state), 'poster', `${id}: reduced-motion poster-only`);
    await reduced.context.close();

    const reduceDuring = await openPage({ id });
    await reduceDuring.page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
    await reduceDuring.page.emulateMedia({ reducedMotion: 'reduce' });
    await waitForPoster(reduceDuring.page);
    await reduceDuring.page.emulateMedia({ reducedMotion: 'no-preference' });
    await reduceDuring.page.waitForTimeout(500);
    assert.equal(await reduceDuring.page.evaluate(() => window.__b11Preview.state), 'poster', `${id}: reduced-motion interrupt does not auto-resume`);
    await reduceDuring.context.close();

    const hidden = await openPage({ id });
    await hidden.page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
    await hidden.page.evaluate(() => { window.__forceHidden = true; document.dispatchEvent(new Event('visibilitychange')); });
    await waitForPoster(hidden.page);
    await hidden.page.evaluate(() => { window.__forceHidden = false; document.dispatchEvent(new Event('visibilitychange')); });
    const hiddenRequests = animationRequests(hidden.requests).length;
    await hidden.page.waitForTimeout(500);
    assert.equal(await hidden.page.evaluate(() => window.__b11Preview.state), 'poster', `${id}: returning from hidden page does not autoplay`);
    assert.equal(animationRequests(hidden.requests).length, hiddenRequests, `${id}: hidden page does not fetch another motion resource`);
    await hidden.context.close();
    summaries.find((item) => item.id === id).reducedMotionAndVisibility = 'poster-only before autoplay; reduced-motion and hidden-state interruption stop motion without auto-resume';
  }

  const resolutionSelections = [];
  for (const [dpr, expectedWidth] of [[2, 512], [3, 768], [4, 1024]]) {
    const { context, page, requests } = await openPage({ id: 'ew-0117', css: 240, dpr });
    await page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
    assert.ok(animationRequests(requests).some((url) => url.includes(`ew-0117-${expectedWidth}-q82-one-shot.webp`)), `240 CSS px × DPR ${dpr}: selects ${expectedWidth}px`);
    assert.equal(animationRequests(requests).length, 1, `DPR ${dpr}: only the selected motion variant loads`);
    resolutionSelections.push({ cssSize: 240, dpr, selectedWidth: expectedWidth, onlySelectedVariantFetched: true });
    await context.close();
  }

  const activeSwitch = await openPage({ id: 'ew-0117' });
  await activeSwitch.page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
  await activeSwitch.page.locator('#candidate').selectOption('ew-0118');
  await activeSwitch.page.waitForFunction(() => window.__b11Preview?.id === 'ew-0118', null, { timeout: 5000 });
  await activeSwitch.page.waitForFunction(() => window.__b11Preview?.state === 'playing', null, { timeout: 5000 });
  assert.equal(await activeSwitch.page.evaluate(() => window.__b11Preview.activeAnimationCount), 1, 'switching cards stops the previous scene before starting the next');
  await activeSwitch.context.close();

  assert.deepEqual(errors, [], `browser errors: ${errors.join('; ')}`);
  const report = {
    schemaVersion: 1,
    batchId: 'B11',
    generatedAt: new Date().toISOString(),
    environment: { browser: 'Chromium', version: browserVersion, playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version },
    previewOnly: true,
    applicationRuntimeIntegrated: false,
    checks: summaries,
    resolutionSelections,
    activeSceneSwitch: { passed: true, concurrentScenesObserved: 1 },
    screenshots: previewScreenshots,
    errors,
    limitations: ['Это QA development-only preview-контроллера и raster candidates, не интеграционный тест приложения.', 'Физические iOS/Android устройства и Telegram WebView не проверялись.'],
  };
  writeFileSync(resolve(qaDir, 'animation-browser-results.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({
    checks: summaries,
    resolutionSelections,
    activeSceneSwitch: report.activeSceneSwitch,
    screenshots: previewScreenshots,
    errors,
  }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
