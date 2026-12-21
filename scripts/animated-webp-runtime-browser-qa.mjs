import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const root = process.cwd();
const baseUrl = 'http://127.0.0.1:4179/';
const vite = join(root, 'node_modules/vite/bin/vite.js');
const candidateManifestBytes = readFileSync(join(root, 'assets/batches/B11/v1/animation/manifest.json'));
const candidateManifest = JSON.parse(candidateManifestBytes.toString('utf8'));
const staticManifestBytes = readFileSync(join(root, 'data/content/assets-v1.json'));
const staticManifest = JSON.parse(staticManifestBytes.toString('utf8'));
const candidateManifestSha256 = createHash('sha256').update(candidateManifestBytes).digest('hex');
const staticManifestSha256 = createHash('sha256').update(staticManifestBytes).digest('hex');
const reviewRecord = {
  schemaVersion: 1,
  task: 'Task 004C',
  status: 'ACCEPT',
  reviewer: 'Browser QA fixture only',
  reviewedHead: 'b'.repeat(40),
  candidateManifestPath: 'assets/batches/B11/v1/animation/manifest.json',
  candidateManifestSha256,
  sceneConfigSha256: candidateManifest.entries[0].sceneConfigSha256,
  staticManifestSha256,
  entries: candidateManifest.entries.map((entry) => ({
    candidateId: entry.id,
    posterSha256: entry.poster.sha256,
    sourceArtworkSha256: entry.sourceArtworkSha256,
    sourceFrameSha256s: entry.prototypes.sourceFrames.map((frame) => frame.sha256),
    variantSha256s: entry.prototypes.raster.map((variant) => variant.sha256),
  })),
};

const server = spawn(process.execPath, [vite, '--mode', 'draft', '--host', '127.0.0.1', '--port', '4179', '--strictPort'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
server.stdout.on('data', (data) => { serverOutput += data.toString(); });
server.stderr.on('data', (data) => { serverOutput += data.toString(); });
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Animated WebP runtime QA Vite server exited early: ${serverOutput}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) { ready = true; break; }
    } catch {
      await delay(250);
    }
  }
  assert.ok(ready, `Animated WebP runtime QA Vite server did not start: ${serverOutput}`);
  browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });

  async function createRuntimePage(id, dpr = 1, reducedMotion = 'no-preference') {
    const context = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: dpr, reducedMotion });
    const page = await context.newPage();
    const errors = [];
    await page.route('**/assets/batches/B11/v1/animation/webp/*.webp', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      const relativePath = decodeURIComponent(pathname.slice(1));
      await route.fulfill({ status: 200, contentType: 'image/webp', body: readFileSync(join(root, relativePath)) });
    });
    await page.addInitScript(() => {
      const requests = [];
      const originalFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input, location.href);
        if (url.pathname.includes('/assets/batches/B11/v1/animation/webp/')) requests.push(url.pathname);
        return originalFetch(input, init);
      };
      window.__webpCandidateRequests = requests;
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    const result = await page.evaluate(async ({ id, candidateManifestData, reviewRecordData, staticManifestData, candidateDigest, staticDigest }) => {
      const module = await import('/src/animated-webp.js');
      const frame = document.createElement('div');
      frame.style.width = '200px';
      frame.style.height = '200px';
      frame.style.position = 'relative';
      const poster = document.createElement('img');
      poster.id = 'poster';
      poster.width = 512;
      poster.height = 512;
      poster.style.width = '200px';
      poster.style.height = '200px';
      poster.src = `/assets/vocabulary/${id}.webp`;
      const overlay = document.createElement('div');
      overlay.id = 'overlay';
      const controls = document.createElement('div');
      controls.id = 'controls';
      const status = document.createElement('p');
      frame.append(poster, overlay);
      document.body.append(frame, controls, status);
      await poster.decode();
      const runtime = module.createAnimatedWebpRuntime({
        overlay,
        controls,
        status,
        candidateManifest: candidateManifestData,
        reviewRecord: reviewRecordData,
        staticManifest: staticManifestData,
        candidateManifestSha256: candidateDigest,
        staticManifestSha256: staticDigest,
      });
      window.__webpRuntime = runtime;
      await runtime.activate(id, poster);
      return { initialState: overlay.dataset.state, posterWidth: poster.naturalWidth };
    }, {
      id,
      candidateManifestData: candidateManifest,
      reviewRecordData: reviewRecord,
      staticManifestData: staticManifest,
      candidateDigest: candidateManifestSha256,
      staticDigest: staticManifestSha256,
    });
    assert.equal(result.posterWidth, 512);
    return { context, page, errors, initialState: result.initialState };
  }

  for (const [id, dpr, expectedWidth] of [
    ['ew-0117', 1, 512],
    ['ew-0117', 2, 512],
    ['ew-0117', 3, 768],
    ['ew-0117', 4, 1024],
    ['ew-0118', 3, 768],
  ]) {
    const sample = await createRuntimePage(id, dpr);
    assert.equal(sample.initialState, 'delay');
    await sample.page.waitForFunction(() => document.getElementById('overlay')?.dataset.state === 'playing', null, { timeout: 5000 });
    assert.equal(await sample.page.locator('#overlay img').evaluate((image) => image.naturalWidth), expectedWidth);
    assert.deepEqual(await sample.page.evaluate(() => window.__webpCandidateRequests.map((url) => url.split('/').at(-1))), [
      `${id}-${expectedWidth}-q82-one-shot.webp`,
    ]);
    await sample.page.locator('#overlay').evaluate(() => window.__webpRuntime.stop());
    assert.equal(await sample.page.locator('#overlay img').count(), 0);
    const requestCount = await sample.page.evaluate(() => window.__webpCandidateRequests.length);
    await sample.page.locator('#overlay').evaluate(() => window.__webpRuntime.replay());
    await sample.page.waitForFunction(() => document.getElementById('overlay')?.dataset.state === 'playing', null, { timeout: 3000 });
    assert.equal(await sample.page.evaluate(() => window.__webpCandidateRequests.length), requestCount,
      'Replay must reuse only the already SHA-verified bytes');
    assert.deepEqual(sample.errors, []);
    await sample.context.close();
  }

  const reduced = await createRuntimePage('ew-0117', 1, 'reduce');
  assert.equal(reduced.initialState, 'reduced-motion');
  assert.equal(await reduced.page.evaluate(() => window.__webpCandidateRequests.length), 0);
  await reduced.page.emulateMedia({ reducedMotion: 'no-preference' });
  await delay(500);
  assert.equal(await reduced.page.locator('#overlay img').count(), 0, 'reduced-motion exit must not auto-start');
  await reduced.page.locator('#overlay').evaluate(() => window.__webpRuntime.replay());
  await reduced.page.waitForFunction(() => document.getElementById('overlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  assert.deepEqual(reduced.errors, []);
  await reduced.context.close();

  const blocked = await createRuntimePage('ew-0118');
  await blocked.page.locator('#overlay').evaluate(() => window.__webpRuntime.setPlatformActive(false));
  assert.equal(await blocked.page.locator('#overlay').evaluate(() => window.__webpRuntime.replay()), false);
  await blocked.page.locator('#overlay').evaluate(() => window.__webpRuntime.setPlatformActive(true));
  assert.equal(await blocked.page.locator('#overlay img').count(), 0, 'activation must not resume automatically');
  await blocked.page.locator('#overlay').evaluate(() => window.__webpRuntime.replay());
  await blocked.page.waitForFunction(() => document.getElementById('overlay')?.dataset.state === 'playing', null, { timeout: 3000 });
  assert.deepEqual(blocked.errors, []);
  await blocked.context.close();

  console.log('Animated WebP Runtime QA passed: SHA-bound gate fixture, actual poster bytes, DPR variant selection, decode, one-shot candidate bytes, Stop/Replay, reduced motion and lifecycle.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
}
