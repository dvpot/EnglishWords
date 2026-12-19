import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = join(root, 'assets/animation-pilot/v1');
const qaDir = join(pilotDir, 'qa');
mkdirSync(qaDir, { recursive: true });
const mimeTypes = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp',
};
const server = createServer((request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  let filePath;
  if (pathname === '/') filePath = join(pilotDir, 'preview/index.html');
  else if (['/pilot.css', '/pilot.js', '/scenes.js'].includes(pathname)) filePath = join(pilotDir, 'preview', pathname.slice(1));
  else if (pathname.startsWith('/assets/vocabulary/')) filePath = join(root, 'app/public', pathname.slice(1));
  else if (pathname.startsWith('/assets/animation-pilot/v1/')) filePath = join(root, pathname.slice(1));
  else {
    response.writeHead(404).end('Not found');
    return;
  }
  const safePath = resolve(filePath);
  if (!safePath.startsWith(root + '/') && !safePath.startsWith(root + '\\')) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  response.setHeader('Content-Type', mimeTypes[extname(safePath)] ?? 'application/octet-stream');
  response.setHeader('Cache-Control', 'no-store');
  const stream = createReadStream(safePath);
  stream.on('error', () => response.writeHead(404).end('Not found'));
  stream.pipe(response);
});
await new Promise((resolveServer) => server.listen(0, '127.0.0.1', resolveServer));
const address = server.address();
const baseUrl = `http://127.0.0.1:${address.port}/`;
const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const checks = [];
const errors = [];
const collect = (page) => {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
};
const waitForApp = async (page) => {
  try {
    await page.waitForFunction(() => Boolean(window.__animationPilot?.id), null, { timeout: 5000 });
  } catch (error) {
    const state = await page.evaluate(() => ({ ready: document.readyState, title: document.title, body: document.body.innerText, pilot: window.__animationPilot ?? null })).catch(() => null);
    throw new Error(`${error.message}; page state: ${JSON.stringify(state)}; browser errors: ${errors.join(' | ')}`);
  }
};
const animationRequests = (requests) => requests.filter((url) => url.includes('/benchmark/animated/'));
const getLayout = (page) => page.evaluate(() => {
  const rect = (selector) => {
    const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
    return { x, y, width, height };
  };
  return {
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    scrollWidth: document.documentElement.scrollWidth,
    image: rect('#media'),
    controls: ['#pause', '#replay', '#stop'].map((selector) => rect(selector)),
    heading: rect('#lemma'),
    status: rect('#status'),
  };
});

try {
  const mainContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'light' });
  const page = await mainContext.newPage();
  collect(page);
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto(`${baseUrl}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
  await waitForApp(page);
  await page.waitForFunction(() => document.querySelector('#poster').naturalWidth === 512);
  await page.waitForTimeout(120);
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'autoplay must wait for poster load and 400 ms delay');
  assert.equal(animationRequests(requests).length, 0, 'animated payload must not be requested before autoplay delay');
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 3000 });
  const selectedRequest = animationRequests(requests);
  assert.equal(selectedRequest.length, 1, 'only the selected animation may be fetched');
  assert.ok(selectedRequest[0].includes('ew-0040-768-q82'), '240 CSS px at DPR 3 should select the 768px candidate');
  const initialLayout = await getLayout(page);
  assert.ok(initialLayout.controls.every(({ width, height }) => width >= 44 && height >= 44), 'touch controls must be at least 44×44 CSS px');
  checks.push({ name: 'autoplay-delay-selected-payload-and-touch-targets', passed: true, layout: initialLayout, request: selectedRequest[0] });

  await page.locator('#pause').click();
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await page.evaluate(() => window.__animationPilot.explicitlyStopped), true);
  await page.waitForTimeout(3600);
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'explicit stop/pause must not autoplay again');
  await page.locator('#replay').click();
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 3000 });
  await page.locator('#mode-select').selectOption('svg-scene');
  await page.waitForFunction(() => window.__animationPilot.state === 'svg-scene', null, { timeout: 3000 });
  assert.ok(await page.locator('#svg-overlay svg').count());
  await page.locator('#pause').click();
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await page.locator('#svg-overlay').innerHTML(), '');
  checks.push({ name: 'pause-replay-stop-and-svg-composition', passed: true });

  await page.locator('#word-select').selectOption('ew-0087');
  assert.equal(await page.evaluate(() => window.__animationPilot.id), 'ew-0087');
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await page.locator('#replay').isDisabled(), true, 'static-only drink must not expose active motion controls');
  const beforeDrinkRequestCount = animationRequests(requests).length;
  await page.locator('#word-select').selectOption('ew-0074');
  await page.waitForFunction(() => document.querySelector('#poster').naturalWidth === 512);
  assert.equal(await page.evaluate(() => window.__animationPilot.id), 'ew-0074');
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await page.locator('#replay').isDisabled(), true, 'static-only give must not expose active motion controls');
  assert.equal(animationRequests(requests).length, beforeDrinkRequestCount, 'static-only give must not request animation');
  checks.push({ name: 'static-only-production-poster-and-no-animation-request', passed: true });

  await page.locator('#mode-select').selectOption('animated-webp');
  await page.locator('#word-select').selectOption('ew-0040');
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 3000 });
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'hidden page must stop animation');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'visibility restore must not resume without an explicit action');
  await page.locator('#replay').click();
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 3000 });
  await page.evaluate(() => window.dispatchEvent(new Event('ew:deactivated')));
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'deactivation must stop animation');
  await page.evaluate(() => window.dispatchEvent(new Event('ew:activated')));
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'activation must not resume automatically');
  await page.locator('#animation-enabled').uncheck();
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await page.locator('#replay').isDisabled(), true);
  checks.push({ name: 'hidden-deactivated-and-global-disable', passed: true });
  await mainContext.close();

  const reducedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
  const reducedPage = await reducedContext.newPage();
  collect(reducedPage);
  const reducedRequests = [];
  reducedPage.on('request', (request) => reducedRequests.push(request.url()));
  await reducedPage.goto(`${baseUrl}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
  await waitForApp(reducedPage);
  await reducedPage.waitForTimeout(800);
  assert.equal(await reducedPage.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(animationRequests(reducedRequests).length, 0, 'reduced-motion mode must not load animation');
  assert.equal(await reducedPage.locator('#replay').isDisabled(), true);
  checks.push({ name: 'prefers-reduced-motion', passed: true });
  await reducedContext.close();

  const quizContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const quizPage = await quizContext.newPage();
  collect(quizPage);
  const quizRequests = [];
  quizPage.on('request', (request) => quizRequests.push(request.url()));
  await quizPage.goto(`${baseUrl}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
  await waitForApp(quizPage);
  await quizPage.waitForFunction(() => document.querySelector('#poster').naturalWidth === 512);
  await quizPage.locator('#quiz-mode').check();
  await quizPage.waitForTimeout(650);
  assert.equal(await quizPage.locator('#lemma').evaluate((element) => getComputedStyle(element).visibility), 'hidden');
  assert.equal(await quizPage.locator('#lemma').getAttribute('aria-hidden'), 'true');
  assert.equal(await quizPage.locator('#reveal-answer').isVisible(), true);
  assert.equal(await quizPage.locator('#replay').isDisabled(), true);
  assert.equal(animationRequests(quizRequests).length, 0, 'test mode must not prefetch or autoplay before answer reveal');
  await quizPage.locator('#reveal-answer').click();
  await quizPage.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 3000 });
  assert.equal(await quizPage.locator('#lemma').evaluate((element) => getComputedStyle(element).visibility), 'visible');
  checks.push({ name: 'test-mode-withholds-animation-and-answer-until-explicit-reveal', passed: true });
  await quizContext.close();

  const errorContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errorPage = await errorContext.newPage();
  errorPage.on('pageerror', (error) => errors.push(error.message));
  await errorPage.route('**/benchmark/animated/ew-0040-512-q82-8fps-pause2s.webp', (route) => route.abort());
  await errorPage.goto(`${baseUrl}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
  await waitForApp(errorPage);
  await errorPage.waitForFunction(() => document.querySelector('#status').textContent.includes('не загрузилась'), null, { timeout: 3000 });
  assert.equal(await errorPage.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await errorPage.locator('#poster').evaluate((image) => image.naturalWidth), 512, 'animation failure must retain the poster');
  await errorContext.close();

  const brokenPosterContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const brokenPosterPage = await brokenPosterContext.newPage();
  brokenPosterPage.on('pageerror', (error) => errors.push(error.message));
  await brokenPosterPage.route('**/assets/vocabulary/ew-0040.webp', (route) => route.abort());
  await brokenPosterPage.goto(`${baseUrl}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
  await waitForApp(brokenPosterPage);
  await brokenPosterPage.waitForFunction(() => document.querySelector('#artwork-placeholder').hidden === false, null, { timeout: 3000 });
  assert.equal(await brokenPosterPage.getByRole('img', { name: 'Artwork для этого пилота отсутствует' }).isVisible(), true);
  await brokenPosterContext.close();
  checks.push({ name: 'animation-and-poster-load-error-fallback', passed: true });

  const matrix = [];
  for (const dpr of [2, 3, 4]) {
    for (const displaySize of [160, 200, 240]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
      const matrixPage = await context.newPage();
      collect(matrixPage);
      const matrixRequests = [];
      matrixPage.on('request', (request) => matrixRequests.push(request.url()));
      await matrixPage.goto(`${baseUrl}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
      await waitForApp(matrixPage);
      await matrixPage.locator('#size-select').selectOption(String(displaySize));
      await matrixPage.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 3000 });
      const selected = animationRequests(matrixRequests);
      assert.equal(selected.length, 1);
      const expectedWidth = [512, 768, 1024].find((width) => width >= displaySize * dpr) ?? 1024;
      assert.ok(selected[0].includes(`ew-0040-${expectedWidth}-q82`), `${displaySize}px at DPR ${dpr} must use ${expectedWidth}px source`);
      await matrixPage.locator('#stop').click();
      const layout = await getLayout(matrixPage);
      assert.ok(layout.scrollWidth <= layout.viewport.width, `${displaySize}px at DPR ${dpr}: horizontal overflow`);
      const shotName = `mobile-css${displaySize}-dpr${dpr}.png`;
      await matrixPage.screenshot({ path: join(qaDir, shotName), fullPage: true });
      matrix.push({ displaySizeCssPx: displaySize, dpr, selectedSourcePx: expectedWidth, selectedPath: selected[0].replace(baseUrl, ''), screenshot: `assets/animation-pilot/v1/qa/${shotName}`, image: layout.image });
      await context.close();
    }
  }
  checks.push({ name: 'resolution-selection-512-768-1024-at-dpr-2-3-4', passed: true, samples: matrix.length });

  const viewportMatrix = [];
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: 'dark' });
  const mobilePage = await mobileContext.newPage();
  collect(mobilePage);
  await mobilePage.goto(`${baseUrl}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
  await waitForApp(mobilePage);
  for (const [width, height] of [[320, 568], [360, 640], [390, 844], [430, 932], [568, 320]]) {
    await mobilePage.setViewportSize({ width, height });
    for (const displaySize of [160, 200, 240]) {
      await mobilePage.locator('#size-select').selectOption(String(displaySize));
      const layout = await getLayout(mobilePage);
      assert.ok(layout.scrollWidth <= width, `${width}×${height} at ${displaySize}px: horizontal overflow`);
      assert.ok(layout.controls.every(({ width: controlWidth, height: controlHeight }) => controlWidth >= 44 && controlHeight >= 44), `${width}×${height}: touch control too small`);
      assert.ok(layout.image.x >= 0 && layout.image.x + layout.image.width <= width, `${width}×${height}: media outside viewport width`);
      viewportMatrix.push({ width, height, displaySizeCssPx: displaySize, scrollWidth: layout.scrollWidth, touchTargetsMinCssPx: 44 });
    }
  }
  await mobileContext.close();
  checks.push({ name: 'mobile-viewport-matrix-light-dark-landscape', passed: true, samples: viewportMatrix.length });

  if (errors.length) throw new Error(`browser console/page errors:\n${errors.join('\n')}`);
  const report = {
    task: 'Task 002C-A',
    generatedAt: new Date().toISOString(),
    browser: { engine: 'Chromium', version: browser.version() },
    deviceEmulationOnly: true,
    assertions: checks,
    mobileViewportSamples: viewportMatrix,
    highDensityResolutionSamples: matrix,
    totalBrowserErrors: errors.length,
    notes: [
      'Эти Playwright viewport/DPR проверки не являются испытанием реального Telegram WebView или физического устройства.',
      'Animated WebP показан только после загрузки poster и задержки 400 ms; native SVG-композиция обновляется с целевым шагом 125 ms.',
      'При скрытии/деактивации движение удаляется; восстановление страницы не запускает его без действия пользователя.',
    ],
  };
  writeFileSync(join(qaDir, 'browser-qa.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ assertions: checks.length, viewportSamples: viewportMatrix.length, resolutionSamples: matrix.length, errors: errors.length, file: 'assets/animation-pilot/v1/qa/browser-qa.json' }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolveClose, rejectClose) => server.close((error) => error ? rejectClose(error) : resolveClose()));
}
