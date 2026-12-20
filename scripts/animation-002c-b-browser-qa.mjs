import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const candidateRoot = 'assets/animation-pilot/002c-b/v1';
const outputDir = resolve(repoRoot, `${candidateRoot}/qa`);
const checkOnly = process.argv.includes('--check-only');
const errors = [];
const requestsByPage = new WeakMap();
const screenshots = [];
const mobileSamples = [];
const timingEvidence = [];
const browserChecks = [];
const mimeTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
};

function captureErrors(page) {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  return pageErrors;
}

function trackRequests(page) {
  const requests = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  requestsByPage.set(page, requests);
  return requests;
}

async function waitForState(page, state, timeout = 3000) {
  await page.waitForFunction((expected) => document.getElementById('media')?.dataset.state === expected, state, { timeout });
}

async function waitForPoster(page) {
  await page.waitForFunction(() => document.getElementById('media')?.dataset.state === 'poster'
    && document.getElementById('poster')?.naturalWidth === 512, null, { timeout: 5000 });
}

async function startByReplay(page) {
  if (await page.locator('#stop').isEnabled()) await page.locator('#stop').click();
  await page.locator('#replay').click();
  await waitForState(page, 'playing');
}

async function evaluateClockAngle(page, currentTimeMs) {
  return page.evaluate((time) => {
    const hand = document.querySelector('.ew-clock-hand');
    const animation = hand?.getAnimations()[0];
    if (!animation) return null;
    animation.pause();
    animation.currentTime = time;
    const matrix = new DOMMatrix(getComputedStyle(hand).transform);
    return Number((Math.atan2(matrix.b, matrix.a) * 180 / Math.PI).toFixed(3));
  }, currentTimeMs);
}

async function evaluateThreeOpacity(page, currentTimeMs) {
  return page.evaluate((time) => [...document.querySelectorAll('.ew-apple-left,.ew-apple-center,.ew-apple-right')].map((group) => {
    const animation = group.getAnimations()[0];
    if (!animation) return null;
    animation.pause();
    animation.currentTime = time;
    return Number(getComputedStyle(group).opacity);
  }), currentTimeMs);
}

function startServer() {
  const server = createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const filePath = resolve(repoRoot, `.${pathname}`);
    const relativePath = relative(repoRoot, filePath);
    if (relativePath === '..' || relativePath.startsWith(`..${sep}`) || !existsSync(filePath)) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, { 'content-type': mimeTypes[extname(filePath)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(filePath).pipe(response);
  });
  return new Promise((resolveServer) => server.listen(0, '127.0.0.1', () => resolveServer(server)));
}

const server = await startServer();
const address = server.address();
const baseUrl = `http://127.0.0.1:${address.port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const browserVersion = browser.version();

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const pageErrors = captureErrors(page);
  const requests = trackRequests(page);
  const decodedAt = await (async () => {
    await page.goto(`${baseUrl}/${candidateRoot}/preview/index.html`, { waitUntil: 'domcontentloaded' });
    await waitForPoster(page);
    return page.evaluate(() => performance.now());
  })();
  await page.waitForTimeout(240);
  assert.equal(await page.locator('#media').getAttribute('data-state'), 'poster', 'scene must wait for the 400ms poster-first delay');
  assert.equal(requests.filter((path) => path.endsWith('/clock-tick.svg')).length, 0, 'scene must not fetch before the 400ms delay');
  await waitForState(page, 'playing');
  const clockMountedAt = await page.evaluate(() => performance.now());
  assert.ok(clockMountedAt - decodedAt >= 380, 'autoplay must wait approximately 400ms after poster decode');
  assert.deepEqual(requests.filter((path) => path.endsWith('.svg')), [`/${candidateRoot}/ew-0040-clock/clock-tick.svg`], 'only the active SVG candidate may be fetched');
  browserChecks.push({ name: 'poster-first-400ms-single-active-svg', passed: true, measuredDelayMs: Math.round(clockMountedAt - decodedAt), requestedSvgCount: 1 });

  const clockSamples = [];
  for (const [timeMs, expectedAngle] of [[0, 0], [250, 1.5], [500, 3], [750, 4.5], [1000, 6], [2000, 6]]) {
    const angle = await evaluateClockAngle(page, timeMs);
    assert.ok(Math.abs(angle - expectedAngle) <= 0.15, `clock at ${timeMs}ms expected ${expectedAngle}°, got ${angle}°`);
    clockSamples.push({ timeMs, expectedAngleDeg: expectedAngle, actualAngleDeg: angle });
  }
  timingEvidence.push({ id: 'ew-0040', sceneId: 'clock-tick-v2', motionDurationMs: 1000, heldAt2000Ms: true, samples: clockSamples });
  await page.locator('#stop').click();
  await waitForState(page, 'poster');
  assert.equal(await page.locator('#svg-overlay svg').count(), 0, 'Stop must remove the SVG overlay and show the poster');
  assert.equal(await page.locator('#poster').evaluate((element) => element.naturalWidth), 512, 'Stop must retain the decoded approved poster');
  await page.locator('#replay').click();
  await waitForState(page, 'playing');
  const replayClockStart = await evaluateClockAngle(page, 0);
  assert.ok(Math.abs(replayClockStart) <= 0.15, 'clock Replay must restart at the 0-degree state');
  browserChecks.push({ name: 'clock-stop-poster-replay-start', passed: true, stopReturnsToPoster: true, replayStartsAtZeroDegrees: true });

  await page.locator('#word-select').selectOption('ew-0133');
  await waitForPoster(page);
  await waitForState(page, 'playing');
  const threeSamples = [];
  for (const [timeMs, expectedVisible, expectedCompleted] of [[0, 0, 0], [200, 1, 0], [400, 1, 1], [600, 2, 1], [800, 2, 2], [1000, 3, 2], [1200, 3, 3], [2400, 3, 3]]) {
    const opacity = await evaluateThreeOpacity(page, timeMs);
    assert.equal(opacity.length, 3, 'three overlay must contain exactly three apple marks');
    const visible = opacity.filter((value) => value > 0.02).length;
    const completed = opacity.filter((value) => value >= 0.98).length;
    assert.equal(visible, expectedVisible, `three at ${timeMs}ms expected ${expectedVisible} visible highlights, got ${visible}`);
    assert.equal(completed, expectedCompleted, `three at ${timeMs}ms expected ${expectedCompleted} completed highlights, got ${completed}`);
    threeSamples.push({ timeMs, expectedVisibleHighlights: expectedVisible, expectedCompletedHighlights: expectedCompleted, opacity: opacity.map((value) => Number(value.toFixed(3))) });
  }
  const targetBoxes = await page.locator('#svg-overlay rect').evaluateAll((rects) => rects.map((rect) => {
    const box = rect.getBBox();
    return { x: box.x, y: box.y, width: box.width, height: box.height };
  }));
  assert.deepEqual(targetBoxes, [
    { x: 27, y: 171, width: 146, height: 174 },
    { x: 179, y: 171, width: 152, height: 174 },
    { x: 337, y: 171, width: 148, height: 174 },
  ], 'three overlays must cover the complete three approved apple targets');
  assert.equal(await page.locator('#svg-overlay circle').count(), 0, 'three overlay must not introduce a fourth or extra vector object');
  assert.equal(await page.locator('#svg-overlay g').count(), 3, 'three overlay must contain exactly the three allowlisted apple groups');
  timingEvidence.push({ id: 'ew-0133', sceneId: 'three-count-v2', motionDurationMs: 1200, heldAt2400Ms: true, targetBoxes, samples: threeSamples });
  await page.locator('#stop').click();
  await waitForState(page, 'poster');
  assert.equal(await page.locator('#svg-overlay svg').count(), 0, 'three Stop must remove all outlines and retain its approved poster');
  await page.locator('#replay').click();
  await waitForState(page, 'playing');
  assert.deepEqual(await evaluateThreeOpacity(page, 0), [0, 0, 0], 'three Replay must restart with all three outlines hidden');
  browserChecks.push({ name: 'three-left-to-right-stop-replay', passed: true, exactAppleCount: 3, targetBoundsMatchSceneConfig: true, replayStartsWithoutHighlights: true });

  const quizContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const quizPage = await quizContext.newPage();
  const quizErrors = captureErrors(quizPage);
  const quizRequests = trackRequests(quizPage);
  await quizPage.goto(`${baseUrl}/${candidateRoot}/preview/index.html?quiz=1`, { waitUntil: 'domcontentloaded' });
  await waitForPoster(quizPage);
  assert.equal(await quizPage.locator('#lemma').getAttribute('aria-hidden'), 'true', 'quiz answer must remain hidden from assistive technology');
  await quizPage.waitForTimeout(550);
  assert.equal(quizRequests.filter((path) => path.endsWith('.svg')).length, 0, 'quiz must not fetch an SVG before answer reveal');
  await quizPage.locator('#reveal-answer').click();
  await waitForState(quizPage, 'playing');
  browserChecks.push({ name: 'quiz-no-early-animation', passed: true, svgRequestsBeforeReveal: 0, startsAfterReveal: true });

  const reducedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const reducedPage = await reducedContext.newPage();
  const reducedRequests = trackRequests(reducedPage);
  await reducedPage.goto(`${baseUrl}/${candidateRoot}/preview/index.html`, { waitUntil: 'domcontentloaded' });
  await waitForPoster(reducedPage);
  await reducedPage.waitForTimeout(600);
  assert.equal(reducedRequests.filter((path) => path.endsWith('.svg')).length, 0, 'reduced motion must keep the poster and avoid SVG fetch');
  assert.equal(await reducedPage.locator('#media').getAttribute('data-state'), 'poster');
  browserChecks.push({ name: 'reduced-motion-poster-only-no-fetch', passed: true });

  const inactiveContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const inactivePage = await inactiveContext.newPage();
  const inactiveRequests = trackRequests(inactivePage);
  await inactivePage.goto(`${baseUrl}/${candidateRoot}/preview/index.html`, { waitUntil: 'domcontentloaded' });
  await waitForState(inactivePage, 'playing');
  const svgCountBeforeInactive = inactiveRequests.filter((path) => path.endsWith('.svg')).length;
  await inactivePage.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await waitForState(inactivePage, 'poster');
  await inactivePage.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await inactivePage.waitForTimeout(550);
  assert.equal(inactiveRequests.filter((path) => path.endsWith('.svg')).length, svgCountBeforeInactive, 'returning from an inactive page must not fetch or resume automatically');
  assert.equal(await inactivePage.locator('#media').getAttribute('data-state'), 'poster');
  browserChecks.push({ name: 'inactive-stop-and-no-auto-resume', passed: true, noAutomaticResume: true });

  const slowContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const slowPage = await slowContext.newPage();
  await slowPage.route(`**/${candidateRoot}/ew-0040-clock/clock-tick.svg`, async (route) => {
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 650));
    try { await route.fulfill({ status: 200, contentType: 'image/svg+xml', body: readFileSync(resolve(repoRoot, `${candidateRoot}/ew-0040-clock/clock-tick.svg`)) }); } catch { /* The active request may have been aborted by Stop. */ }
  });
  await slowPage.goto(`${baseUrl}/${candidateRoot}/preview/index.html`, { waitUntil: 'domcontentloaded' });
  await waitForState(slowPage, 'loading');
  await slowPage.locator('#stop').click();
  await slowPage.waitForTimeout(750);
  assert.equal(await slowPage.locator('#media').getAttribute('data-state'), 'poster', 'Stop during a slow SVG request must keep the poster');
  assert.equal(await slowPage.locator('#svg-overlay svg').count(), 0, 'a stale slow response must not mount after Stop');
  browserChecks.push({ name: 'slow-svg-cancel-does-not-replace-poster', passed: true, delayMs: 650 });

  const errorContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const errorPage = await errorContext.newPage();
  await errorPage.route(`**/${candidateRoot}/ew-0040-clock/clock-tick.svg`, (route) => route.fulfill({ status: 503, body: 'unavailable' }));
  await errorPage.goto(`${baseUrl}/${candidateRoot}/preview/index.html`, { waitUntil: 'domcontentloaded' });
  await errorPage.waitForFunction(() => document.getElementById('status')?.textContent.includes('SVG не загрузилась'), null, { timeout: 4000 });
  assert.equal(await errorPage.locator('#media').getAttribute('data-state'), 'poster');
  assert.equal(await errorPage.locator('#svg-overlay svg').count(), 0);
  assert.equal(await errorPage.locator('#poster').evaluate((element) => element.naturalWidth), 512);
  browserChecks.push({ name: 'failed-svg-fetch-keeps-approved-poster', passed: true, failedCandidateResource: 'clock-tick.svg' });

  const viewportCases = [
    { width: 320, height: 568, orientation: 'portrait' },
    { width: 360, height: 640, orientation: 'portrait' },
    { width: 390, height: 844, orientation: 'portrait' },
    { width: 430, height: 932, orientation: 'portrait' },
    { width: 568, height: 320, orientation: 'landscape' },
    { width: 640, height: 360, orientation: 'landscape' },
    { width: 844, height: 390, orientation: 'landscape' },
  ];
  for (const dpr of [2, 3, 4]) {
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
    const mobilePage = await mobileContext.newPage();
    const mobileErrors = captureErrors(mobilePage);
    await mobilePage.goto(`${baseUrl}/${candidateRoot}/preview/index.html`, { waitUntil: 'domcontentloaded' });
    await waitForPoster(mobilePage);
    for (const id of expectedIdsForQA()) {
      if (await mobilePage.locator('#word-select').inputValue() !== id) {
        await mobilePage.locator('#word-select').selectOption(id);
        await waitForPoster(mobilePage);
      }
      await startByReplay(mobilePage);
      for (const viewport of viewportCases) {
        await mobilePage.setViewportSize({ width: viewport.width, height: viewport.height });
        for (const displaySize of [160, 200, 240]) {
          await mobilePage.locator('#size-select').selectOption(String(displaySize));
          const metrics = await mobilePage.evaluate(() => {
            const mediaRect = document.getElementById('media').getBoundingClientRect();
            const posterRect = document.getElementById('poster').getBoundingClientRect();
            const svgRect = document.querySelector('#svg-overlay svg').getBoundingClientRect();
            const mediaHeading = document.getElementById('lemma').getBoundingClientRect();
            const buttons = [...document.querySelectorAll('.controls button:not([hidden])')].map((button) => {
              const rect = button.getBoundingClientRect();
              return { width: rect.width, height: rect.height };
            });
            return {
              viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, dpr: devicePixelRatio,
              mediaWidth: mediaRect.width, mediaHeight: mediaRect.height,
              posterWidth: posterRect.width, posterHeight: posterRect.height,
              svgWidth: svgRect.width, svgHeight: svgRect.height,
              mediaBottom: mediaRect.bottom, headingTop: mediaHeading.top,
              buttonTargets: buttons, svgCount: document.querySelectorAll('#svg-overlay svg').length,
              rectCount: document.querySelectorAll('#svg-overlay rect').length,
              circleCount: document.querySelectorAll('#svg-overlay circle').length,
              groupCount: document.querySelectorAll('#svg-overlay g').length,
            };
          });
          assert.equal(metrics.dpr, dpr, 'mobile device scale factor must match the case');
          assert.ok(metrics.scrollWidth <= metrics.viewportWidth, `${id} ${viewport.width}x${viewport.height} DPR${dpr}: horizontal overflow`);
          assert.ok(Math.abs(metrics.mediaWidth - displaySize) < 1, `${id}: media box must use ${displaySize} CSS px`);
          assert.ok(Math.abs(metrics.posterWidth - metrics.svgWidth) < 1 && Math.abs(metrics.posterHeight - metrics.svgHeight) < 1, `${id}: poster and SVG layers must stay aligned`);
          assert.equal(metrics.svgCount, 1, `${id}: at most one candidate SVG may be active`);
          assert.ok(metrics.mediaBottom <= metrics.headingTop + 1, `${id}: image must not overlap its label`);
          assert.ok(metrics.buttonTargets.every((target) => target.width >= 44 && target.height >= 44), 'interactive controls must retain 44px touch targets');
          if (id === 'ew-0133') {
            assert.equal(metrics.rectCount, 3, 'three remains exactly three whole-object overlays at mobile size');
            assert.equal(metrics.circleCount, 0, 'three may not gain an extra circle or counted object');
            assert.equal(metrics.groupCount, 3, 'three must retain exactly three allowlisted apple groups');
          }
          mobileSamples.push({ candidateId: id, dpr, viewport, displaySizeCssPx: displaySize, ...metrics });
        }
      }
      if (!checkOnly && dpr === 3) {
        mkdirSync(resolve(outputDir, 'screenshots'), { recursive: true });
        for (const [name, viewport] of [['portrait', { width: 390, height: 844 }], ['landscape', { width: 844, height: 390 }]]) {
          await mobilePage.setViewportSize(viewport);
          await mobilePage.locator('#size-select').selectOption('240');
          await mobilePage.evaluate(() => {
            for (const animation of document.querySelector('#svg-overlay svg')?.getAnimations({ subtree: true }) ?? []) {
              try { animation.finish(); } catch { /* An animation already at its terminal time needs no adjustment. */ }
            }
          });
          await mobilePage.screenshot({ path: resolve(outputDir, 'screenshots', `${id}-${name}-dpr3.png`), fullPage: true });
          screenshots.push(`qa/screenshots/${id}-${name}-dpr3.png`);
        }
      }
    }
    assert.deepEqual(mobileErrors, [], `mobile QA console/runtime errors at DPR ${dpr}`);
    await mobileContext.close();
  }
  browserChecks.push({ name: 'mobile-portrait-landscape-size-and-dpr-matrix', passed: true, sampleCount: mobileSamples.length, dprValues: [2, 3, 4], displaySizeCssPx: [160, 200, 240], orientations: ['portrait', 'landscape'] });

  const combinedPageErrors = [...pageErrors, ...quizErrors];
  assert.deepEqual(combinedPageErrors, [], 'browser preview must not produce JavaScript errors');
  browserChecks.push({ name: 'preview-runtime-no-page-errors', passed: true });
  const report = {
    task: 'Task 002C-B', revision: 'v1', generatedAt: new Date().toISOString(),
    browser: { engine: 'Chromium', version: browserVersion, playwright: '1.66.0', deviceEmulationOnly: true },
    lifecycle: 'Кандидаты остаются вне app/public; Telegram WebView не проверялся.',
    browserChecks, timingEvidence, mobileViewportSamples: mobileSamples,
    screenshots,
    summary: { candidates: 2, passedChecks: browserChecks.length, mobileSamples: mobileSamples.length, reducedMotionPosterOnly: true, quizNoEarlyAnimation: true, stopAndReplay: true },
  };
  if (!checkOnly) {
    mkdirSync(resolve(outputDir, 'screenshots'), { recursive: true });
    writeFileSync(resolve(outputDir, 'browser-qa.json'), `${JSON.stringify(report, null, 2)}\n`);
  }
  console.log(JSON.stringify({ status: 'passed', browserVersion, checks: browserChecks.length, mobileSamples: mobileSamples.length, screenshots: screenshots.length, report: checkOnly ? null : `${candidateRoot}/qa/browser-qa.json` }, null, 2));
  await Promise.all([context.close(), quizContext.close(), reducedContext.close(), inactiveContext.close(), slowContext.close(), errorContext.close()]);
} catch (error) {
  errors.push(error.stack ?? error.message);
  console.error(`002C-B browser QA failed:\n${errors.join('\n')}`);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  await new Promise((resolveServer) => server.close(resolveServer));
}

function expectedIdsForQA() {
  return ['ew-0040', 'ew-0133'];
}
