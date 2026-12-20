import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { geometry } from '../assets/animation-pilot/v2/preview/scenes.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = resolve(root, 'assets/animation-pilot/v2');
const previewUrlPath = '/assets/animation-pilot/v2/preview/index.html';
const manifest = JSON.parse(readFileSync(resolve(pilotDir, 'manifest.json'), 'utf8'));
const qaDir = resolve(pilotDir, 'qa');
const spriteTimelineDir = resolve(qaDir, 'sprite-timeline');
mkdirSync(qaDir, { recursive: true });
mkdirSync(spriteTimelineDir, { recursive: true });
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const mimeTypes = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
let delayedPosterPath = null;
let delayedPosterMs = 0;
const server = createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  if (pathname === '/favicon.ico') { response.writeHead(204).end(); return; }
  const servedPath = pathname.startsWith('/assets/vocabulary/') ? `/app/public${pathname}` : pathname;
  const file = resolve(root, `.${servedPath}`);
  if (!file.startsWith(`${root}${sep}`)) { response.writeHead(403).end(); return; }
  const respond = () => {
    try {
      const bytes = readFileSync(file);
      response.writeHead(200, { 'content-type': `${mimeTypes[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' });
      response.end(bytes);
    } catch { response.writeHead(404).end(); }
  };
  if (pathname === delayedPosterPath && delayedPosterMs > 0) setTimeout(respond, delayedPosterMs);
  else respond();
});

await new Promise((resolveListen, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolveListen);
});
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const checks = [];
const mobileViewports = [];
const resolutionSamples = [];
const errors = [];
const expectedNetworkFailures = [];
const entryById = new Map(manifest.entries.map((entry) => [entry.id, entry]));

function collect(page, { expectedAnimationFailure = false } = {}) {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => {
    if (expectedAnimationFailure && /\/assets\/animation-pilot\/v2\/animated\//.test(request.url())) {
      expectedNetworkFailures.push({ url: request.url(), reason: request.failure()?.errorText ?? 'unknown' });
    } else errors.push(`request failed: ${request.url()} (${request.failure()?.errorText ?? 'unknown'})`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      if (expectedAnimationFailure && /Failed to load resource: net::ERR_FAILED/.test(message.text())) {
        expectedNetworkFailures.push({ console: message.text() });
      } else errors.push(message.text());
    }
  });
}

function selectedAnimationUrls(requests) {
  return requests.filter((url) => /\/assets\/animation-pilot\/v2\/(animated|sprites)\//.test(url));
}

async function waitForApp(page) {
  await page.waitForFunction(() => Boolean(window.__animationPilot?.id), null, { timeout: 5000 });
  await page.waitForFunction(() => {
    const image = document.querySelector('#poster');
    return image && image.complete && image.naturalWidth > 0;
  }, null, { timeout: 5000 });
}

async function replaySelectedMode(page, expectedState) {
  await page.waitForFunction(() => !document.querySelector('#replay').disabled, null, { timeout: 10000 });
  await page.locator('#replay').click();
  await page.waitForFunction((state) => window.__animationPilot.state === state, expectedState, { timeout: 10000 });
}

async function layout(page) {
  return page.evaluate(() => {
    const rect = (element) => {
      const box = element.getBoundingClientRect();
      return { x: box.x, y: box.y, width: box.width, height: box.height, right: box.right, bottom: box.bottom };
    };
    const width = document.documentElement.clientWidth;
    const image = rect(document.querySelector('#media'));
    const controls = [...document.querySelectorAll('.controls button:not([hidden])')].map((button) => rect(button));
    const touchTargets = [...document.querySelectorAll('select, .settings .toggle, .controls button:not([hidden])')].map(rect);
    const card = rect(document.querySelector('.card'));
    return { viewport: { width, height: window.innerHeight }, scrollWidth: document.documentElement.scrollWidth,
      image, card, controls, touchTargets, safeTop: getComputedStyle(document.querySelector('main')).paddingTop,
      safeBottom: getComputedStyle(document.querySelector('main')).paddingBottom };
  });
}

async function screenshotSha(page, selector = '#media') {
  return sha256(await page.locator(selector).screenshot());
}

try {
  const baseContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  const page = await baseContext.newPage();
  collect(page);
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto(`${baseUrl}${previewUrlPath}?id=ew-0149`, { waitUntil: 'domcontentloaded' });
  await waitForApp(page);
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 5000 });
  const upRaster = entryById.get('ew-0149').prototypes.raster[0];
  assert.ok(selectedAnimationUrls(requests).some((url) => url.includes('ew-0149-512-q82-one-shot.webp')),
    'up should load its single native-resolution animation at 240 CSS px and DPR 3');
  assert.equal(selectedAnimationUrls(requests).length, 1, 'the active card alone should request an animation');
  await page.waitForTimeout(upRaster.durationMs + 100);
  const finalUpHash1 = await screenshotSha(page);
  await page.waitForTimeout(300);
  const finalUpHash2 = await screenshotSha(page);
  assert.equal(finalUpHash1, finalUpHash2, 'up one-shot must hold the final upward position');
  const finalUpState = { frameHash: finalUpHash1, status: await page.locator('#status').textContent() };
  await page.locator('#pause').click();
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  await page.waitForTimeout(500);
  assert.equal(selectedAnimationUrls(requests).length, 1, 'pause must not schedule another animation request');
  await page.locator('#replay').click();
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 5000 });
  checks.push({ name: 'up-webp-one-shot-hold-pause-replay', passed: true, loopCount: upRaster.loopCount,
    durationMs: upRaster.durationMs, networkAnimationRequestsAfterReplay: selectedAnimationUrls(requests).length });

  await page.locator('#pause').click();
  await page.locator('#mode-select').selectOption('css-sprite');
  await page.locator('#replay').click();
  await page.waitForFunction(() => window.__animationPilot.state === 'css-sprite', null, { timeout: 5000 });
  const upSprite = entryById.get('ew-0149').prototypes.sprite;
  const spriteDurations = upSprite.frameDurationsMs;
  const spriteDurationMs = spriteDurations.reduce((sum, value) => sum + value, 0);
  assert.deepEqual(spriteDurations, [300, 350, 450, 1400], 'up sprite must use the reviewed manifest frame durations');
  const cumulativeBoundaries = [];
  for (const duration of spriteDurations.slice(0, -1)) {
    cumulativeBoundaries.push((cumulativeBoundaries.at(-1) ?? 0) + duration);
  }
  const expectedOffsets = [0, ...cumulativeBoundaries.map((time) => time / spriteDurationMs), 1];
  const cssTimeline = await page.evaluate(() => {
    const animation = [...document.querySelector('#sprite-image').getAnimations()]
      .find((candidate) => candidate.animationName === 'sprite-sequence');
    if (!animation) throw new Error('up CSS sprite animation is missing');
    return { durationMs: animation.effect.getTiming().duration,
      offsets: animation.effect.getKeyframes().map(({ offset }) => offset) };
  });
  assert.equal(cssTimeline.durationMs, spriteDurationMs, 'CSS sprite duration must equal the manifest frame durations');
  assert.deepEqual(cssTimeline.offsets.map((offset) => Math.round(offset * 1_000_000) / 1_000_000), expectedOffsets,
    'CSS keyframe offsets must be derived from cumulative manifest frame durations');

  const captureSpriteAt = async (timeMs, fileName = null) => {
    const state = await page.evaluate((time) => {
      const image = document.querySelector('#sprite-image');
      const animation = [...image.getAnimations()].find((candidate) => candidate.animationName === 'sprite-sequence');
      if (!animation) throw new Error('up CSS sprite animation disappeared during timeline sampling');
      animation.pause();
      animation.currentTime = time;
      const bounds = document.querySelector('#sprite-viewport').getBoundingClientRect();
      const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
      return { timeMs: time, translateX: matrix.m41, viewportWidth: bounds.width,
        frameIndex: Math.max(0, Math.round(-matrix.m41 / bounds.width)), state: window.__animationPilot.state };
    }, timeMs);
    const screenshot = await page.locator('#sprite-viewport').screenshot();
    if (fileName) writeFileSync(resolve(spriteTimelineDir, fileName), screenshot);
    return { ...state, screenshotSha256: sha256(screenshot) };
  };

  const firstSpriteFrame = await captureSpriteAt(0, 'up-frame-01.png');
  assert.equal(firstSpriteFrame.frameIndex, 0, 'sprite must begin on frame 1');
  const spriteBoundaryChecks = [];
  for (let index = 0; index < cumulativeBoundaries.length; index += 1) {
    const boundaryMs = cumulativeBoundaries[index];
    const before = await captureSpriteAt(boundaryMs - 5);
    const after = await captureSpriteAt(boundaryMs + 5, `up-frame-${String(index + 2).padStart(2, '0')}.png`);
    assert.equal(before.frameIndex, index, `frame ${index + 1} must remain visible 5 ms before ${boundaryMs} ms`);
    assert.equal(after.frameIndex, index + 1, `frame ${index + 2} must appear 5 ms after ${boundaryMs} ms`);
    assert.notEqual(before.screenshotSha256, after.screenshotSha256, `sprite pixels must change at ${boundaryMs} ms`);
    spriteBoundaryChecks.push({ boundaryMs, beforeFrame: before.frameIndex + 1, afterFrame: after.frameIndex + 1,
      beforeSha256: before.screenshotSha256, afterSha256: after.screenshotSha256 });
  }
  const spriteAtEnd = await captureSpriteAt(spriteDurationMs);
  const spriteAfterEnd = await captureSpriteAt(spriteDurationMs + 500, 'up-frame-04-terminal.png');
  assert.equal(spriteAtEnd.frameIndex, 3, 'CSS sprite must finish on frame 4');
  assert.equal(spriteAfterEnd.frameIndex, 3, 'CSS sprite must retain frame 4 after the manifest duration');
  assert.equal(spriteAfterEnd.screenshotSha256, spriteAtEnd.screenshotSha256, 'CSS sprite terminal hold must be visually stable');

  await captureSpriteAt(700);
  assert.equal(await page.locator('#stop').isDisabled(), false, 'stop must remain available during sprite playback');
  await page.locator('#stop').click();
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'stop must return to the approved poster');
  assert.equal(await page.locator('#sprite-image').evaluate((image) => image.getAnimations().length), 0,
    'stop must cancel the CSS sprite animation');

  await page.locator('#replay').click();
  await page.waitForFunction(() => window.__animationPilot.state === 'css-sprite', null, { timeout: 5000 });
  const replayStart = await page.locator('#sprite-image').evaluate((image) => {
    const animation = [...image.getAnimations()].find((candidate) => candidate.animationName === 'sprite-sequence');
    if (!animation) throw new Error('CSS sprite replay did not create an animation');
    const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
    return { currentTime: animation.currentTime, translateX: matrix.m41 };
  });
  assert.ok(replayStart.currentTime >= 0 && replayStart.currentTime < spriteDurations[0], 'replay must restart inside frame 1');
  assert.equal(replayStart.translateX, 0, 'replay must restart at the first sprite frame');
  await page.waitForTimeout(spriteDurationMs + 100);
  const spriteReplayFinalHash = await screenshotSha(page, '#sprite-viewport');
  assert.equal(await page.locator('#sprite-image').evaluate((image) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
    const viewportWidth = document.querySelector('#sprite-viewport').getBoundingClientRect().width;
    return Math.round(-matrix.m41 / viewportWidth);
  }), 3, 'replayed sprite must finish at frame 4');
  await page.waitForTimeout(300);
  assert.equal(spriteReplayFinalHash, await screenshotSha(page, '#sprite-viewport'), 'replay must hold the terminal frame');
  checks.push({ name: 'up-css-sprite-timeline-and-terminal-hold', passed: true,
    animatedWebpBytes: upRaster.bytes, cssSpriteBytes: upSprite.bytes, frameDurationsMs: spriteDurations,
    durationMs: spriteDurationMs, cssKeyframeOffsets: cssTimeline.offsets, boundaryToleranceMs: 5,
    boundaryChecks: spriteBoundaryChecks, terminalFrameHeld: true,
    stopReturnsToPoster: true, replayStartsAtFrameOne: true, replayFinalSha256: spriteReplayFinalHash });

  await page.locator('#pause').click();
  await page.locator('#mode-select').selectOption('animated-webp');
  const sceneChecks = [];
  for (const [id, expectedState, expectedVariantName] of [
    ['ew-0093', 'poster', 'ew-0093-512-q82-one-shot.webp'],
    ['ew-0089', 'poster', 'ew-0089-512-q82-loop.webp'],
    ['ew-0149', 'animated-webp', 'ew-0149-512-q82-one-shot.webp'],
  ]) {
    await page.locator('#word-select').selectOption(id);
    const entry = entryById.get(id);
    if (entry.status === 'superseded-candidate') {
      await page.waitForFunction((expectedId) => window.__animationPilot.id === expectedId
        && window.__animationPilot.state === 'poster'
        && document.querySelector('#poster')?.complete
        && document.querySelector('#poster')?.naturalWidth > 0, id, { timeout: 5000 });
      assert.equal(await page.locator('#mode-select').isDisabled(), true, `${id} superseded prototype must not be selectable for playback`);
      await page.waitForTimeout(600);
      assert.ok(!selectedAnimationUrls(requests).some((url) => url.includes(expectedVariantName)),
        `${id} superseded prototype must not load an animation resource`);
      sceneChecks.push({ id, status: entry.status, motionSuppressed: true, staleAnimationNotRequested: true });
      continue;
    }
    await page.waitForFunction((state) => window.__animationPilot.state === state, expectedState, { timeout: 5000 });
    assert.ok(selectedAnimationUrls(requests).some((url) => url.includes(expectedVariantName)), `${id} expected motion resource`);
    if (id !== 'ew-0089') {
      const initial = await screenshotSha(page);
      await page.waitForTimeout(entry.prototypes.raster[0].durationMs + 100);
      const end1 = await screenshotSha(page);
      await page.waitForTimeout(300);
      const end2 = await screenshotSha(page);
      assert.notEqual(initial, end1, `${id} must demonstrate its semantic change`);
      assert.equal(end1, end2, `${id} must hold its final state instead of reversing`);
      sceneChecks.push({ id, frameHashChanged: true, finalStateHeld: true });
    } else {
      await page.waitForTimeout(1600);
      const firstCycleHash = await screenshotSha(page);
      await page.waitForTimeout(500);
      assert.notEqual(firstCycleHash, await screenshotSha(page), 'walk loop should continue moving through its gait phases');
      sceneChecks.push({ id, loopingGait: true });
    }
  }
  checks.push({ name: 'active-scenes-semantic-art-movement', passed: true, scenes: sceneChecks });

  await page.locator('#word-select').selectOption('ew-0040');
  await page.locator('#mode-select').selectOption('trusted-svg');
  await replaySelectedMode(page, 'trusted-svg');
  const clockStartHash = await screenshotSha(page);
  await page.waitForTimeout(1100);
  const clockFinalHash = await screenshotSha(page);
  assert.notEqual(clockStartHash, clockFinalHash, 'one 6-degree second-hand tick must change visible pixels at 240 CSS px');
  const clockTransform = await page.locator('#svg-overlay line').getAttribute('transform');
  assert.match(clockTransform ?? '', /rotate\(6(?:\.000)? 256 250\)/, 'second hand should finish one minute tick later at 6 degrees');
  await page.waitForTimeout(1050);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#svg-overlay line').getAttribute('transform'), clockTransform, 'clock overlay should hold the final angle');
  assert.equal(await screenshotSha(page), clockFinalHash, 'clock tick should hold a stable visible endpoint');
  assert.equal(await page.locator('#pause').isDisabled(), false, 'SVG playback controls should stay available after its transition completes');
  await page.locator('#pause').click();
  assert.equal(await page.locator('#svg-overlay svg').count(), 0, 'poster state must remove the clock overlay');

  delayedPosterPath = '/assets/vocabulary/ew-0133.webp';
  delayedPosterMs = 1500;
  const delayedPosterRequest = page.waitForRequest((request) => request.url().endsWith('/assets/vocabulary/ew-0133.webp'));
  await page.locator('#word-select').selectOption('ew-0133');
  await delayedPosterRequest;
  await page.locator('#mode-select').selectOption('animated-webp');
  await page.locator('#mode-select').selectOption('trusted-svg');
  assert.equal(await page.locator('#replay').isDisabled(), true, 'replay stays disabled until the delayed poster can be displayed');
  await replaySelectedMode(page, 'trusted-svg');
  delayedPosterPath = null;
  delayedPosterMs = 0;
  const actualBoxes = await page.locator('#svg-overlay rect').evaluateAll((nodes) => nodes.map((node) => ({
    x: Number(node.getAttribute('x')), y: Number(node.getAttribute('y')),
    width: Number(node.getAttribute('width')), height: Number(node.getAttribute('height')),
  })));
  assert.deepEqual(actualBoxes, geometry.three.map(({ x, y, width, height }) => ({ x, y, width, height })));
  const appleTargets = await page.evaluate(async () => {
    const image = document.querySelector('#poster');
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512;
    const context = canvas.getContext('2d', { willReadFrequently: true }); context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, 512, 512);
    const bands = [[0, 173], [179, 331], [337, 485]];
    return bands.map(([left, right]) => {
      let minX = 512, minY = 512, maxX = 0, maxY = 0, count = 0;
      for (let y = 150; y < 360; y++) for (let x = left; x < right; x++) {
        const offset = (y * 512 + x) * 4;
        const r = data[offset], g = data[offset + 1], b = data[offset + 2];
        if (Math.max(r, g, b) - Math.min(r, g, b) > 35 && Math.max(r, g, b) < 250) {
          minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); count++;
        }
      }
      return { minX, minY, maxX, maxY, count };
    });
  });
  assert.equal(appleTargets.length, 3);
  for (let index = 0; index < 3; index += 1) {
    const box = geometry.three[index]; const target = appleTargets[index];
    assert.ok(target.count > 3000, `apple ${index + 1} target should contain a substantial colored object`);
    assert.ok(box.x <= target.minX && box.y <= target.minY && box.x + box.width >= target.maxX && box.y + box.height >= target.maxY,
      `apple ${index + 1} target box must cover the full colored fruit and leaf bounds`);
  }
  await page.waitForTimeout(1300);
  const visibleCountTargets = await page.locator('#svg-overlay rect').evaluateAll((nodes) => nodes.filter((node) => node.getAttribute('visibility') === 'visible').length);
  assert.equal(visibleCountTargets, 3, 'count overlay should finish with exactly three whole-object targets');
  checks.push({ name: 'clock-pivot-and-three-whole-apple-geometry', passed: true,
    clockFinalTransform: clockTransform, appleTargets, posterFormatSwitchDuringDelayedLoad: true, delayedPosterMs: 1500 });

  await page.locator('#word-select').selectOption('ew-0042');
  assert.equal(await page.locator('#replay').isDisabled(), true, 'rejected eye overlay must not be available');
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  await page.locator('#word-select').selectOption('ew-0087');
  assert.equal(await page.locator('#replay').isDisabled(), true, 'static-only drink must not expose motion');
  await page.locator('#word-select').selectOption('ew-0119');
  assert.equal(await page.locator('#replay').isDisabled(), true, 'full remains static so animation does not imply filling');
  const requestsBeforeSuperseded = selectedAnimationUrls(requests).length;
  await page.locator('#word-select').selectOption('ew-0074');
  await page.waitForFunction(() => document.querySelector('#poster').naturalWidth === 512);
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await page.locator('#replay').isDisabled(), true, 'superseded give prototype must remain static');
  assert.equal(selectedAnimationUrls(requests).length, requestsBeforeSuperseded, 'superseded give must not request animation');
  checks.push({ name: 'superseded-give-stays-static', passed: true });
  checks.push({ name: 'static-and-rejected-scenes-remain-static', passed: true });

  await page.locator('#word-select').selectOption('ew-0149');
  await page.locator('#mode-select').selectOption('animated-webp');
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 5000 });
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'hidden document should immediately stop motion');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster', 'visibility restore must not resume an explicit stop');
  assert.equal(await page.locator('#replay').isDisabled(), false, 'visibility restore should enable a manual replay without auto-resuming');
  await page.locator('#replay').click();
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 5000 });
  await page.locator('#animation-enabled').uncheck();
  assert.equal(await page.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(await page.locator('#replay').isDisabled(), true);
  await page.locator('#animation-enabled').check();
  await page.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 5000 });
  checks.push({ name: 'hidden-no-resume-global-setting-stop-replay', passed: true });
  await baseContext.close();

  const reducedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
  const reducedPage = await reducedContext.newPage(); collect(reducedPage);
  const reducedRequests = [];
  reducedPage.on('request', (request) => reducedRequests.push(request.url()));
  await reducedPage.goto(`${baseUrl}${previewUrlPath}?id=ew-0149`, { waitUntil: 'domcontentloaded' });
  await waitForApp(reducedPage); await reducedPage.waitForTimeout(850);
  assert.equal(await reducedPage.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(selectedAnimationUrls(reducedRequests).length, 0, 'reduced motion must prevent animation requests');
  assert.equal(await reducedPage.locator('#replay').isDisabled(), true);
  checks.push({ name: 'prefers-reduced-motion-no-fetch', passed: true });
  await reducedContext.close();

  const initiallyHiddenContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await initiallyHiddenContext.addInitScript(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }));
  const hiddenPage = await initiallyHiddenContext.newPage(); collect(hiddenPage);
  const hiddenRequests = [];
  hiddenPage.on('request', (request) => hiddenRequests.push(request.url()));
  await hiddenPage.goto(`${baseUrl}${previewUrlPath}?id=ew-0149`, { waitUntil: 'domcontentloaded' });
  await waitForApp(hiddenPage); await hiddenPage.waitForTimeout(800);
  assert.equal(await hiddenPage.evaluate(() => window.__animationPilot.state), 'poster');
  assert.equal(selectedAnimationUrls(hiddenRequests).length, 0, 'initially hidden document must not schedule a raster request');
  await hiddenPage.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await hiddenPage.waitForTimeout(600);
  assert.equal(selectedAnimationUrls(hiddenRequests).length, 0, 'initially hidden document must not autoplay after becoming visible');
  checks.push({ name: 'initially-hidden-document-no-fetch-no-resume', passed: true });
  await initiallyHiddenContext.close();

  const delayedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const delayedPage = await delayedContext.newPage(); collect(delayedPage);
  const delayedRequests = [];
  delayedPage.on('request', (request) => delayedRequests.push(request.url()));
  await delayedPage.goto(`${baseUrl}${previewUrlPath}?id=ew-0149`, { waitUntil: 'domcontentloaded' });
  await waitForApp(delayedPage);
  await delayedPage.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await delayedPage.waitForTimeout(650);
  assert.equal(selectedAnimationUrls(delayedRequests).length, 0, 'hiding before the autoplay delay must prevent the fetch');
  await delayedPage.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await delayedPage.waitForTimeout(600);
  assert.equal(selectedAnimationUrls(delayedRequests).length, 0, 'the cleared autoplay timer must not revive after visibility restore');
  checks.push({ name: 'hidden-before-autoplay-delay-cancels-fetch', passed: true });
  await delayedContext.close();

  const slowContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const slowPage = await slowContext.newPage(); collect(slowPage, { expectedAnimationFailure: true });
  let releaseSlowRoute;
  let slowRouteStarted;
  const slowStarted = new Promise((resolveStarted) => { slowRouteStarted = resolveStarted; });
  const holdRoute = new Promise((resolveRoute) => { releaseSlowRoute = resolveRoute; });
  await slowPage.route('**/assets/animation-pilot/v2/animated/ew-0149-512-q82-one-shot.webp', async (route) => {
    slowRouteStarted(); await holdRoute; await route.continue();
  });
  await slowPage.goto(`${baseUrl}${previewUrlPath}?id=ew-0149`, { waitUntil: 'domcontentloaded' });
  await waitForApp(slowPage);
  await slowStarted;
  await slowPage.locator('#word-select').selectOption('ew-0087');
  assert.equal(await slowPage.evaluate(() => window.__animationPilot.id), 'ew-0087');
  releaseSlowRoute();
  await slowPage.waitForTimeout(700);
  assert.equal(await slowPage.evaluate(() => window.__animationPilot.state), 'poster', 'late decoded frame must not replace the newer static card');
  assert.equal(await slowPage.locator('#status').textContent(), 'Статический утверждённый постер уже показывает стакан у рта; дополнительное действие без корректной сцены руки/стакана не добавляется.'.slice(0, 0) || 'Дополнительная динамика в этом пилоте не используется.');
  checks.push({ name: 'slow-request-rapid-switch-generation-guard', passed: true });
  await slowContext.close();

  const failureContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const failurePage = await failureContext.newPage(); collect(failurePage, { expectedAnimationFailure: true });
  await failurePage.route('**/assets/animation-pilot/v2/animated/ew-0149-512-q82-one-shot.webp', (route) => route.abort());
  await failurePage.goto(`${baseUrl}${previewUrlPath}?id=ew-0149`, { waitUntil: 'domcontentloaded' });
  await waitForApp(failurePage);
  await failurePage.waitForFunction(() => document.querySelector('#status').textContent.includes('не загрузилась'), null, { timeout: 5000 });
  const firstFailure = await failurePage.locator('#status').textContent();
  await failurePage.locator('#replay').click();
  await failurePage.waitForTimeout(250);
  assert.equal(await failurePage.locator('#status').textContent(), firstFailure, 'failed replay must not clear or replace the failure message');
  checks.push({ name: 'failed-replay-preserves-error-status', passed: true });
  await failureContext.close();

  const quizContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const quizPage = await quizContext.newPage(); collect(quizPage);
  const quizRequests = [];
  quizPage.on('request', (request) => quizRequests.push(request.url()));
  await quizPage.goto(`${baseUrl}${previewUrlPath}?id=ew-0149`, { waitUntil: 'domcontentloaded' });
  await waitForApp(quizPage);
  await quizPage.locator('#quiz-mode').check();
  await quizPage.waitForTimeout(650);
  assert.equal(await quizPage.locator('#lemma').isHidden(), true);
  assert.equal(await quizPage.locator('#meaning').isHidden(), true);
  assert.equal(await quizPage.locator('#lemma').getAttribute('aria-hidden'), 'true');
  assert.equal(await quizPage.locator('#meaning').getAttribute('aria-hidden'), 'true');
  assert.equal(await quizPage.locator('#poster').getAttribute('alt'), 'Иллюстрация, ответ скрыт');
  const selectEvidence = await quizPage.locator('#word-select').evaluate((select) => ({
    ariaLabel: select.getAttribute('aria-label'), options: [...select.options].map((option) => option.textContent).join(' '),
  }));
  assert.equal(selectEvidence.ariaLabel, 'Выбрать карточку');
  assert.ok(!/up|вверх/i.test(selectEvidence.options), 'quiz selector must not name the answer');
  assert.equal(selectedAnimationUrls(quizRequests).length, 0, 'quiz mode must not preload before revealing the answer');
  assert.equal(await quizPage.locator('#replay').isDisabled(), true);
  await quizPage.locator('#reveal-answer').click();
  await quizPage.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 5000 });
  assert.equal(await quizPage.locator('#lemma').isHidden(), false);
  checks.push({ name: 'quiz-answer-hidden-visually-and-accessibly-until-reveal', passed: true,
    hiddenOptionLabels: selectEvidence.options });
  await quizContext.close();

  const matrixContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: 'dark' });
  const matrixPage = await matrixContext.newPage(); collect(matrixPage);
  await matrixPage.goto(`${baseUrl}${previewUrlPath}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
  await waitForApp(matrixPage);
  for (const [width, height] of [[320, 568], [360, 640], [390, 844], [430, 932], [568, 320]]) {
    await matrixPage.setViewportSize({ width, height });
    for (const displaySize of [160, 200, 240]) {
      await matrixPage.locator('#size-select').selectOption(String(displaySize));
      await matrixPage.evaluate(() => window.scrollTo(0, 0));
      const metrics = await layout(matrixPage);
      assert.ok(metrics.scrollWidth <= width, `${width}×${height} at ${displaySize}px: horizontal overflow`);
      assert.ok(metrics.touchTargets.every((control) => control.width >= 44 && control.height >= 44), `${width}×${height}: interactive touch target below 44×44`);
      assert.ok(metrics.image.x >= 0 && metrics.image.right <= width, `${width}×${height}: image outside viewport`);
      assert.ok(metrics.card.x >= 0 && metrics.card.right <= width, `${width}×${height}: card outside viewport`);
      assert.ok(metrics.touchTargets.every((target) => target.bottom <= metrics.image.y || target.y >= metrics.image.bottom),
        `${width}×${height}: interactive controls must not overlap the artwork`);
      for (const [leftIndex, left] of metrics.touchTargets.entries()) {
        for (const right of metrics.touchTargets.slice(leftIndex + 1)) {
          const overlaps = left.x < right.right && left.right > right.x && left.y < right.bottom && left.bottom > right.y;
          assert.equal(overlaps, false, `${width}×${height}: interactive controls must not overlap`);
        }
      }
      for (const locator of [matrixPage.locator('#word-select'), matrixPage.locator('.controls button:not([hidden])').last()]) {
        await locator.scrollIntoViewIfNeeded();
        const reachable = await locator.boundingBox();
        assert.ok(reachable && reachable.y >= 0 && reachable.y + reachable.height <= height,
          `${width}×${height}: interactive control must scroll into view`);
      }
      mobileViewports.push({ width, height, displaySizeCssPx: displaySize, scrollWidth: metrics.scrollWidth,
        touchTargetsMinCssPx: Math.min(...metrics.touchTargets.map((item) => Math.min(item.width, item.height))) });
    }
  }
  await matrixPage.addStyleTag({ content: ':root { --safe-area-top: 32px; --safe-area-bottom: 28px; } html { font-size: 200%; }' });
  const largeText = await layout(matrixPage);
  assert.ok(Number.parseFloat(largeText.safeTop) >= 32 && Number.parseFloat(largeText.safeBottom) >= 28, 'safe-area spacing should remain available under large text');
  assert.ok(largeText.scrollWidth <= largeText.viewport.width, 'large text must not cause horizontal overflow');
  checks.push({ name: 'mobile-viewports-dpr-safe-area-large-text', passed: true, samples: mobileViewports.length,
    largeText: { scrollWidth: largeText.scrollWidth, viewportWidth: largeText.viewport.width,
      safeTop: largeText.safeTop, safeBottom: largeText.safeBottom } });
  await matrixContext.close();

  for (const dpr of [2, 3, 4]) {
    for (const displaySize of [160, 200, 240]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
      const matrix = await context.newPage(); collect(matrix);
      const matrixRequests = [];
      matrix.on('request', (request) => matrixRequests.push(request.url()));
      await matrix.goto(`${baseUrl}${previewUrlPath}?id=ew-0040`, { waitUntil: 'domcontentloaded' });
      await waitForApp(matrix);
      await matrix.locator('#size-select').selectOption(String(displaySize));
      await matrix.waitForFunction(() => window.__animationPilot.state === 'animated-webp', null, { timeout: 5000 });
      const selected = selectedAnimationUrls(matrixRequests);
      const expectedWidth = [512, 768, 1024].find((width) => width >= displaySize * dpr) ?? 1024;
      assert.equal(selected.length, 1, 'resolution matrix must request one selected animation only');
      assert.ok(selected[0].includes(`ew-0040-${expectedWidth}-q82-one-shot.webp`), `${displaySize}px at DPR ${dpr} should use ${expectedWidth}px source`);
      const metrics = await layout(matrix);
      assert.ok(metrics.scrollWidth <= 390, `${displaySize}px at DPR ${dpr}: horizontal overflow`);
      const shot = `mobile-css${displaySize}-dpr${dpr}.png`;
      await matrix.screenshot({ path: resolve(qaDir, shot), fullPage: true });
      resolutionSamples.push({ displaySizeCssPx: displaySize, dpr, selectedSourcePx: expectedWidth,
        selectedPath: selected[0].replace(baseUrl, ''), screenshot: `assets/animation-pilot/v2/qa/${shot}`, image: metrics.image });
      await context.close();
    }
  }
  checks.push({ name: 'dpr-2-3-4-resolution-selection-and-screenshots', passed: true, samples: resolutionSamples.length });

  if (errors.length) throw new Error(`browser console/page errors:\n${errors.join('\n')}`);
  const report = {
    task: 'Task 002C-A', revision: 'v2', generatedAt: new Date().toISOString(),
    browser: { engine: 'Chromium', version: browser.version() }, deviceEmulationOnly: true,
    assertions: checks, mobileViewportSamples: mobileViewports, highDensityResolutionSamples: resolutionSamples,
    totalBrowserErrors: errors.length, expectedNetworkFailureEvents: expectedNetworkFailures,
    notes: [
      'Playwright viewport/DPR результаты не являются испытанием Telegram WebView или физического устройства.',
      'Для state-change WebP запускается один раз и удерживает финальный кадр; остановка возвращает к poster, повтор начинается по действию пользователя.',
      'SVG сцены используют постоянные элементы и меняют transform/visibility; eye остаётся static-only по Review v1.',
      'Кандидаты generated-art имеют только native 512px мастер; при DPR 3/4 выбирается 512px без искусственного увеличения входного изображения.',
    ],
  };
  writeFileSync(resolve(qaDir, 'browser-qa.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ assertions: checks.length, viewportSamples: mobileViewports.length,
    resolutionSamples: resolutionSamples.length, errors: errors.length,
    file: 'assets/animation-pilot/v2/qa/browser-qa.json' }, null, 2));
} finally {
  await browser.close();
  await new Promise((resolveClose, rejectClose) => server.close((error) => error ? rejectClose(error) : resolveClose()));
}
