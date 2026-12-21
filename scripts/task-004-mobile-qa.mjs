import assert from 'node:assert/strict';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const baseUrl = 'http://127.0.0.1:4180/';
const vite = join(process.cwd(), 'node_modules/vite/bin/vite.js');
const server = spawn(process.execPath, [vite, '--mode', 'draft', '--host', '127.0.0.1', '--port', '4180', '--strictPort'], {
  cwd: process.cwd(),
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
server.stdout.on('data', (data) => { serverOutput += data.toString(); });
server.stderr.on('data', (data) => { serverOutput += data.toString(); });
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`004D mobile QA Vite server exited early: ${serverOutput}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) { ready = true; break; }
    } catch {
      await delay(250);
    }
  }
  assert.ok(ready, `004D mobile QA Vite server did not start: ${serverOutput}`);
  browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });

  const viewports = [
    { name: '320x568 portrait', width: 320, height: 568 },
    { name: '360x640 portrait', width: 360, height: 640 },
    { name: '390x844 portrait', width: 390, height: 844 },
    { name: '430x932 portrait', width: 430, height: 932 },
    { name: '844x390 landscape', width: 844, height: 390 },
    { name: '932x430 landscape', width: 932, height: 430 },
  ];
  const results = [];

  async function openStudyPage(context, entryIds = ['ew-0040']) {
    const page = await context.newPage();
    const errors = [];
    await page.addInitScript((ids) => {
      let nextIndex = 0;
      const events = {};
      const requests = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = (...args) => {
        const url = new URL(args[0] instanceof Request ? args[0].url : args[0], location.href);
        if (url.pathname.endsWith('.svg')) requests.push(url.pathname);
        return originalFetch(...args);
      };
      window.Telegram = {
        WebApp: {
          initDataUnsafe: { user: { first_name: 'QA' } },
          ready() {},
          onEvent(name, handler) { events[name] = handler; },
          Serverless: {
            call(name, input, callback) {
              if (name === 'getProgress') {
                callback(null, { generation: 0, entries: [], summary: { reviewed: 0, due: 0, new: 150, total: 150 } });
                return;
              }
              if (name === 'getNextEntry') {
                const entryId = ids[Math.min(nextIndex, ids.length - 1)];
                nextIndex += 1;
                callback(null, entryId
                  ? { entryId, generation: 0, expectedRevision: 0, reason: 'new' }
                  : { entryId: null, generation: 0, nextDueAt: null });
                return;
              }
              if (name === 'saveReview') {
                callback(null, { generation: input.expectedGeneration, revision: input.expectedRevision + 1 });
                return;
              }
              callback(new Error(`Unexpected endpoint ${name}`));
            },
          },
        },
      };
      window.__mobileQa = { events, requests };
    }, entryIds);
    await page.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.locator('#showAnswerBtn').waitFor({ state: 'visible' });
    return { page, errors };
  }

  for (const viewport of viewports) {
    for (const dpr of [1, 2, 3, 4]) {
      for (const colorScheme of ['light', 'dark']) {
        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          deviceScaleFactor: dpr,
          colorScheme,
        });
        const sample = await openStudyPage(context);
        const initial = await sample.page.evaluate(() => ({
          width: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          preferenceMatches: matchMedia('(prefers-color-scheme: dark)').matches,
          viewportMeta: document.querySelector('meta[name="viewport"]')?.content ?? '',
          safeAreaPadding: getComputedStyle(document.querySelector('.app')).padding,
        }));
        assert.ok(initial.scrollWidth <= initial.width, `${viewport.name} DPR ${dpr} ${colorScheme} preference has horizontal overflow before reveal`);
        assert.equal(initial.preferenceMatches, colorScheme === 'dark');
        assert.match(initial.viewportMeta, /viewport-fit=cover/);
        assert.ok(initial.safeAreaPadding.includes('px'));

        await sample.page.locator('#modeChoice').click();
        const hiddenAnswer = await sample.page.evaluate(() => ({
          imageHidden: document.getElementById('imageArea').hidden,
          posterCount: document.querySelectorAll('.media-poster').length,
          translation: document.getElementById('translationText').textContent,
          englishAnswer: document.getElementById('wordText').textContent,
          aria: [...document.querySelectorAll('[aria-label]')].map((node) => node.getAttribute('aria-label')).join('|'),
        }));
        assert.equal(hiddenAnswer.imageHidden, true, `${viewport.name} DPR ${dpr} ${colorScheme} image must stay hidden before answer`);
        assert.equal(hiddenAnswer.posterCount, 0);
        assert.equal(hiddenAnswer.translation, '');
        assert.equal(hiddenAnswer.englishAnswer, '');
        assert.equal(await sample.page.evaluate(() => window.__mobileQa.requests.length), 0,
          `${viewport.name} DPR ${dpr} ${colorScheme} must not request SVG before reveal`);
        assert.ok(!hiddenAnswer.aria.includes('clock'), 'hidden image alt must not disclose the answer');

        await sample.page.locator('#modeRuEn').click();
        await sample.page.locator('#showAnswerBtn').click();
        await sample.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 5000 });
        const revealed = await sample.page.evaluate(() => {
          const controls = document.getElementById('animationControls').getBoundingClientRect();
          const stop = document.getElementById('animationStop').getBoundingClientRect();
          const replay = document.getElementById('animationReplay').getBoundingClientRect();
          return {
            width: document.documentElement.clientWidth,
            scrollWidth: document.documentElement.scrollWidth,
            posterWidth: document.querySelector('.media-poster')?.naturalWidth,
            posterAlt: document.querySelector('.media-poster')?.alt,
            controlsWidth: controls.width,
            buttonsInsideViewport: stop.left >= 0 && replay.right <= document.documentElement.clientWidth,
            buttonsHaveTouchHeight: stop.height >= 40 && replay.height >= 40,
          };
        });
        assert.ok(revealed.scrollWidth <= revealed.width, `${viewport.name} DPR ${dpr} ${colorScheme} overflows after reveal`);
        assert.equal(revealed.posterWidth, 512);
        assert.match(revealed.posterAlt, /clock|часы/i);
        assert.ok(revealed.controlsWidth > 0);
        assert.ok(revealed.buttonsInsideViewport, `${viewport.name} DPR ${dpr} ${colorScheme} animation controls overflow horizontally`);
        assert.ok(revealed.buttonsHaveTouchHeight, `${viewport.name} DPR ${dpr} ${colorScheme} animation controls are too short for touch`);
        assert.deepEqual(sample.errors, []);
        results.push({ viewport: viewport.name, dpr, systemColorSchemePreference: colorScheme, width: initial.width, scrollWidth: revealed.scrollWidth });
        await context.close();
      }
    }
  }

  assert.equal(results.length, 48, 'matrix must cover 6 viewports × 4 DPR values × 2 system color-scheme preferences');

  const shortViewport = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 3 });
  const keyboardSample = await openStudyPage(shortViewport);
  await keyboardSample.page.locator('#showAnswerBtn').click();
  await keyboardSample.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 5000 });
  await keyboardSample.page.setViewportSize({ width: 320, height: 320 });
  await keyboardSample.page.locator('#animationStop').scrollIntoViewIfNeeded();
  assert.ok(await keyboardSample.page.locator('#animationStop').isVisible());
  assert.ok(await keyboardSample.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  assert.deepEqual(keyboardSample.errors, []);
  await shortViewport.close();

  const slowMedia = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
  const slowSample = await openStudyPage(slowMedia, ['ew-0040', 'ew-0133']);
  await slowSample.page.route('**/assets/animations/ew-0040-clock.svg', async (route) => {
    await delay(900);
    try { await route.continue(); } catch { /* stale request cancellation is expected */ }
  });
  await slowSample.page.locator('#showAnswerBtn').click();
  await slowSample.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'loading');
  await slowSample.page.locator('#rememberedBtn').click();
  await slowSample.page.locator('#nextBtn').click();
  await slowSample.page.waitForFunction(() => document.getElementById('translationText')?.textContent === 'три');
  await slowSample.page.locator('#showAnswerBtn').click();
  await slowSample.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 5000 });
  await delay(1000);
  assert.equal(await slowSample.page.locator('#animationOverlay svg').getAttribute('data-scene-id'), 'three-count-v2');
  assert.deepEqual(slowSample.errors, []);
  await slowMedia.close();

  console.log(`Task 004D Chromium mobile matrix passed: ${results.length} viewport×DPR×system color-scheme preference combinations plus short viewport and slow stale media.`);
  console.log('Matrix:', JSON.stringify(results));
  console.log('The light/dark values are emulated system color-scheme preferences; the application does not implement a dark theme.');
  console.log('Browser QA does not cover physical safe-area insets, a native keyboard, or Telegram WebView/device lifecycle.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
}
