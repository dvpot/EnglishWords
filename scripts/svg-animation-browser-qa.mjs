import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const baseUrl = 'http://127.0.0.1:4178/';
const vite = join(process.cwd(), 'node_modules/vite/bin/vite.js');
const staticManifest = JSON.parse(readFileSync(join(process.cwd(), 'data/content/assets-v1.json'), 'utf8'));
const posterShaById = Object.fromEntries(staticManifest.assets.map((asset) => [asset.id, asset.sha256]));
const server = spawn(process.execPath, [vite, '--mode', 'draft', '--host', '127.0.0.1', '--port', '4178', '--strictPort'], {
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
    if (server.exitCode !== null) throw new Error(`SVG runtime QA Vite server exited early: ${serverOutput}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) { ready = true; break; }
    } catch {
      await delay(250);
    }
  }
  assert.ok(ready, `SVG runtime QA Vite server did not start: ${serverOutput}`);

  browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });

  async function createPage(ids, contextOptions = {}) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...contextOptions });
    const page = await context.newPage();
    const pageErrors = [];
    await page.addInitScript(({ entryIds, posterShaMap }) => {
      let nextIndex = 0;
      let currentId = entryIds[0];
      const events = {};
      const svgFetches = [];
      const posterDecodeTimes = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = (...args) => {
        const url = new URL(args[0] instanceof Request ? args[0].url : args[0], location.href);
        if (url.pathname.endsWith('.svg')) svgFetches.push({
          path: url.pathname,
          at: performance.now(),
          decodedAt: posterDecodeTimes.at(-1),
        });
        return originalFetch(...args);
      };
      const originalDecode = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = async function decodeTracked() {
        await originalDecode.call(this);
        if (this.classList.contains('media-poster')) posterDecodeTimes.push(performance.now());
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
                const entryId = entryIds[Math.min(nextIndex, entryIds.length - 1)];
                nextIndex += 1;
                currentId = entryId;
                window.__svgRuntimeQa.currentId = entryId;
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
      window.__svgRuntimeQa = { events, svgFetches, posterDecodeTimes, currentId, posterShaMap };
    }, { entryIds: ids, posterShaMap: posterShaById });
    await page.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.locator('#showAnswerBtn').waitFor({ state: 'visible' });
    return { context, page, pageErrors };
  }

  async function revealAndWait(page, state = 'playing') {
    await page.locator('#showAnswerBtn').click();
    await page.locator('#imageArea img.media-poster').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'delay');
    const displayedPoster = await page.evaluate(async () => {
      const image = document.querySelector('#imageArea img.media-poster');
      const bytes = await (await fetch(image.src)).arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const sha256 = [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
      return { src: image.src, sha256, expected: window.__svgRuntimeQa.posterShaMap[window.__svgRuntimeQa.currentId] };
    });
    assert.match(displayedPoster.src, /^blob:/, 'SVG Runtime must display the poster from verified bytes');
    assert.equal(displayedPoster.sha256, displayedPoster.expected, 'displayed SVG poster Blob must match its bound SHA');
    await page.waitForFunction((expected) => document.getElementById('animationOverlay')?.dataset.state === expected, state, { timeout: 5000 });
  }

  const clock = await createPage(['ew-0040']);
  assert.equal(await clock.page.locator('#imageArea').isVisible(), false);
  assert.equal(await clock.page.locator('#wordText').textContent(), '', 'RU→EN must hide the English answer before reveal');
  assert.equal(await clock.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), 0,
    'a hidden card must not request the approved SVG');
  await clock.page.locator('#modeChoice').click();
  assert.equal(await clock.page.locator('#imageArea').isVisible(), false, 'choice mode must not reveal the image before answer selection');
  assert.equal(await clock.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), 0);
  await clock.page.locator('#choiceOptions button').first().click();
  await clock.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 5000 });
  assert.equal(await clock.page.locator('#animationOverlay svg').count(), 1);
  await clock.page.locator('#modeRuEn').click();
  await clock.page.locator('#showAnswerBtn').click();
  await clock.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 5000 });
  const posterAndFetchTimes = await clock.page.evaluate(() => window.__svgRuntimeQa.svgFetches);
  assert.ok(posterAndFetchTimes.length >= 1);
  assert.ok(posterAndFetchTimes[0].at - posterAndFetchTimes[0].decodedAt >= 390,
    `clock SVG must wait 400ms after decode (actual ${posterAndFetchTimes[0].at - posterAndFetchTimes[0].decodedAt}ms)`);
  assert.equal(posterAndFetchTimes[0].path, '/assets/animations/ew-0040-clock.svg');
  const clockAngle = await clock.page.evaluate(() => {
    const hand = document.querySelector('.ew-clock-hand');
    const animation = hand?.getAnimations()[0];
    if (!animation) return null;
    animation.pause();
    animation.currentTime = 500;
    const matrix = new DOMMatrix(getComputedStyle(hand).transform);
    return Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
  });
  assert.ok(Math.abs(clockAngle - 3) < 0.15, `clock must move 0→6 degrees in 1000ms; got ${clockAngle}`);
  await clock.page.locator('#animationStop').click();
  assert.equal(await clock.page.locator('#animationOverlay svg').count(), 0, 'Stop must remove SVG and leave the poster');
  assert.equal(await clock.page.locator('#imageArea img').evaluate((image) => image.naturalWidth), 512);
  assert.equal(await clock.page.locator('#animationOverlay').getAttribute('data-state'), 'stopped');
  const fetchCountAfterStop = await clock.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length);
  await clock.page.locator('#modeChoice').click();
  await clock.page.locator('#modeRuEn').click();
  await clock.page.locator('#showAnswerBtn').click();
  await clock.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'stopped', null, { timeout: 3000 });
  assert.equal(await clock.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), fetchCountAfterStop,
    'an explicit Stop must survive a same-card mode switch and rerender');
  await clock.page.locator('#animationReplay').click();
  await clock.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  assert.equal(await clock.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), 1,
    'Replay should use the already verified local scene bytes');
  await clock.context.close();

  const three = await createPage(['ew-0133']);
  await revealAndWait(three.page);
  const threeTiming = await three.page.locator('#animationOverlay svg').evaluate((svg) => {
    const groups = [...svg.querySelectorAll('.ew-apple-left,.ew-apple-center,.ew-apple-right')];
    return groups.map((group) => {
      const animation = group.getAnimations()[0];
      return {
        delayMs: animation.effect.getTiming().delay,
        durationMs: animation.effect.getTiming().duration,
        iterations: animation.effect.getTiming().iterations,
      };
    });
  });
  assert.deepEqual(threeTiming, [
    { delayMs: 0, durationMs: 400, iterations: 1 },
    { delayMs: 400, durationMs: 400, iterations: 1 },
    { delayMs: 800, durationMs: 400, iterations: 1 },
  ]);
  assert.equal(await three.page.locator('#animationOverlay rect').count(), 3);
  await three.page.locator('#animationStop').click();
  assert.equal(await three.page.locator('#animationOverlay svg').count(), 0);
  await three.page.locator('#animationReplay').click();
  await three.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  assert.deepEqual(await three.page.locator('#animationOverlay svg').evaluate((svg) => [...svg.querySelectorAll('g')]
    .map((group) => group.getAnimations()[0].effect.getTiming().currentTime ?? 0)), [0, 0, 0]);
  await three.context.close();

  const reduced = await createPage(['ew-0040'], { reducedMotion: 'reduce' });
  await reduced.page.locator('#showAnswerBtn').click();
  await reduced.page.locator('#imageArea img.media-poster').waitFor({ state: 'visible' });
  await reduced.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'reduced-motion');
  await delay(500);
  assert.equal(await reduced.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), 0,
    'reduced motion must avoid fetching and mounting the SVG');
  assert.equal(await reduced.page.locator('#animationControls').isVisible(), false);
  await reduced.page.emulateMedia({ reducedMotion: 'no-preference' });
  await reduced.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'stopped');
  assert.equal(await reduced.page.locator('#animationControls').isVisible(), true,
    'leaving reduced motion must expose manual Replay without starting automatically');
  assert.equal(await reduced.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), 0);
  await reduced.page.locator('#animationReplay').click();
  await reduced.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  await reduced.context.close();

  const lifecycle = await createPage(['ew-0040']);
  await revealAndWait(lifecycle.page);
  const fetchCountBeforeHide = await lifecycle.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length);
  await lifecycle.page.evaluate(() => window.__svgRuntimeQa.events.deactivated());
  assert.equal(await lifecycle.page.locator('#animationOverlay svg').count(), 0,
    'Telegram deactivation must remove the animation overlay');
  assert.equal(await lifecycle.page.locator('#animationOverlay').getAttribute('data-state'), 'suspended');
  await lifecycle.page.evaluate(() => window.__svgRuntimeQa.events.activated());
  await delay(500);
  assert.equal(await lifecycle.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), fetchCountBeforeHide,
    'activation must not fetch or resume automatically');
  assert.equal(await lifecycle.page.locator('#animationOverlay svg').count(), 0);
  await lifecycle.page.evaluate(() => window.__svgRuntimeQa.events.deactivated());
  await lifecycle.page.locator('#modeChoice').click();
  await lifecycle.page.locator('#modeEnRu').click();
  await lifecycle.page.locator('#showAnswerBtn').click();
  await delay(500);
  assert.equal(await lifecycle.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), fetchCountBeforeHide,
    'a card reveal while Telegram is deactivated must not fetch or mount motion');
  assert.equal(await lifecycle.page.locator('#animationOverlay svg').count(), 0);
  await lifecycle.page.evaluate(() => window.__svgRuntimeQa.events.activated());
  assert.equal(await lifecycle.page.locator('#animationOverlay svg').count(), 0,
    'Telegram activation must leave motion stopped');
  await lifecycle.page.locator('#animationReplay').click();
  await lifecycle.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  await lifecycle.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await lifecycle.page.locator('#animationOverlay svg').count(), 0,
    'document visibility loss must stop and remove the running SVG overlay');
  assert.equal(await lifecycle.page.locator('#animationOverlay').getAttribute('data-state'), 'suspended');
  await lifecycle.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await delay(450);
  assert.equal(await lifecycle.page.locator('#animationOverlay svg').count(), 0,
    'document visibility restoration must not resume an SVG automatically');
  await lifecycle.page.locator('#animationReplay').click();
  await lifecycle.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  await lifecycle.context.close();

  const wrongPoster = await createPage(['ew-0040']);
  const differentPosterBytes = readFileSync(new URL('../app/public/assets/vocabulary/ew-0133.webp', import.meta.url));
  await wrongPoster.page.route('**/assets/vocabulary/ew-0040.webp', (route) => route.fulfill({
    status: 200,
    contentType: 'image/webp',
    body: differentPosterBytes,
  }));
  await wrongPoster.page.locator('#showAnswerBtn').click();
  await wrongPoster.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'error');
  assert.equal(await wrongPoster.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), 0,
    'a decoded but non-approved poster must block the scene request');
  assert.equal(await wrongPoster.page.locator('#animationOverlay svg').count(), 0);
  await wrongPoster.context.close();

  const globalSetting = await createPage(['ew-0040']);
  await revealAndWait(globalSetting.page);
  await globalSetting.page.locator('#animationEnabled').uncheck();
  assert.equal(await globalSetting.page.locator('#animationOverlay svg').count(), 0,
    'the shared animation setting must stop current motion immediately');
  assert.equal(await globalSetting.page.locator('#animationOverlay').getAttribute('data-state'), 'disabled');
  await globalSetting.page.reload({ waitUntil: 'networkidle' });
  await globalSetting.page.locator('#showAnswerBtn').click();
  await globalSetting.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'disabled');
  assert.equal(await globalSetting.page.locator('#animationEnabled').isChecked(), false,
    'the shared animation setting must persist across reload');
  assert.equal(await globalSetting.page.evaluate(() => window.__svgRuntimeQa.svgFetches.length), 0);
  await globalSetting.page.locator('#animationEnabled').check();
  await globalSetting.page.locator('#animationReplay').click();
  await globalSetting.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  await globalSetting.context.close();

  const tampered = await createPage(['ew-0040']);
  await tampered.page.route('**/assets/animations/ew-0040-clock.svg', (route) => route.fulfill({
    status: 200,
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"></svg>',
  }));
  await tampered.page.locator('#showAnswerBtn').click();
  await tampered.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'delay');
  await tampered.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'error', null, { timeout: 5000 });
  assert.equal(await tampered.page.locator('#animationOverlay svg').count(), 0,
    'an SVG with the wrong SHA must fail closed');
  assert.equal(await tampered.page.locator('#imageArea img').evaluate((image) => image.naturalWidth), 512,
    'the approved poster must remain as fallback after an SVG hash error');
  await tampered.context.close();

  const stale = await createPage(['ew-0040', 'ew-0133']);
  await stale.page.route('**/assets/animations/ew-0040-clock.svg', async (route) => {
    await delay(800);
    try {
      await route.fulfill({ status: 200, contentType: 'image/svg+xml', body: await (await fetch(new URL('/assets/animations/ew-0040-clock.svg', baseUrl))).text() });
    } catch {
      // A card switch should abort this stale scene request.
    }
  });
  await stale.page.locator('#showAnswerBtn').click();
  await stale.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'loading');
  await stale.page.locator('#rememberedBtn').click();
  await stale.page.locator('#nextBtn').click();
  await stale.page.waitForFunction(() => document.querySelector('#translationText')?.textContent === 'три');
  await stale.page.locator('#showAnswerBtn').click();
  await stale.page.waitForFunction(() => document.getElementById('animationOverlay')?.dataset.state === 'playing', null, { timeout: 5000 });
  await delay(900);
  assert.equal(await stale.page.locator('#animationOverlay svg').getAttribute('data-scene-id'), 'three-count-v2',
    'a stale slow clock response must not mount after switching to three');
  await stale.context.close();

  const summary = await createPage(['ew-0040']);
  await revealAndWait(summary.page);
  await summary.page.locator('#modeSummary').click();
  assert.equal(await summary.page.locator('#animationOverlay svg').count(), 0,
    'entering summary must stop motion in the hidden learning view');
  assert.equal(await summary.page.locator('#animationOverlay').getAttribute('data-state'), 'suspended');
  assert.equal(await summary.page.locator('#summaryView').isVisible(), true);
  await summary.context.close();

  for (const item of [clock, three, reduced, lifecycle, wrongPoster, globalSetting, tampered, stale, summary]) assert.deepEqual(item.pageErrors, []);
  console.log('SVG Animation Runtime QA passed: actual poster SHA, exact one-shot timing, persistent Stop, global disable, manual Replay, reduced motion, lifecycle and stale-request cancellation.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
}
