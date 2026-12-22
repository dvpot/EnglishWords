import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createAnimatedWebpImportPlan } from '../scripts/animated-webp-import.mjs';
import { createAnimatedWebpRuntime } from '../app/src/animated-webp.js';
import { createSvgAnimationRuntime } from '../app/src/svg-animation.js';

const staticManifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));
const animationManifest = JSON.parse(readFileSync(new URL('../data/content/animations-v1.json', import.meta.url), 'utf8'));
const candidateManifestBytes = readFileSync(new URL('../assets/batches/B11/v1/animation/manifest.json', import.meta.url));
const candidateManifest = JSON.parse(candidateManifestBytes.toString('utf8'));
const staticManifestBytes = readFileSync(new URL('../data/content/assets-v1.json', import.meta.url));
const candidateManifestSha256 = createHash('sha256').update(candidateManifestBytes).digest('hex');
const staticManifestSha256 = createHash('sha256').update(staticManifestBytes).digest('hex');
const reviewRecord = {
  schemaVersion: 1,
  task: 'Task 004C',
  status: 'ACCEPT',
  reviewer: 'Poster ownership test fixture',
  reviewedHead: 'a'.repeat(40),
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
const reviewBytes = Buffer.from(`${JSON.stringify(reviewRecord, null, 2)}\n`);
const reviewRecordSha256 = createHash('sha256').update(reviewBytes).digest('hex');
const productionManifest = createAnimatedWebpImportPlan({ review: reviewRecord, reviewBytes }).manifest;

function deferred() {
  let resolve;
  const promise = new Promise((resolvePromise) => { resolve = resolvePromise; });
  return { promise, resolve };
}

function within(promise, milliseconds = 1000) {
  return Promise.race([
    promise.then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), milliseconds)),
  ]);
}

function responseFor(bytes) {
  return { ok: true, headers: { get: () => 'image/webp' }, async arrayBuffer() { return bytes; } };
}

function fakeUrlApi() {
  let serial = 0;
  const blobs = new Map();
  const revoked = [];
  return {
    blobs,
    revoked,
    createObjectURL(blob) {
      const url = `blob:poster-${++serial}`;
      blobs.set(url, blob);
      return url;
    },
    revokeObjectURL(url) { revoked.push(url); blobs.delete(url); },
  };
}

function fakePoster(id, decodes) {
  let source = `https://qa.test/assets/vocabulary/${id}.webp`;
  return {
    naturalWidth: 512,
    naturalHeight: 512,
    complete: true,
    currentSrc: source,
    get src() { return source; },
    set src(value) { source = value; this.currentSrc = value; },
    decode() {
      const index = decodes.count++;
      if (index === 1) {
        decodes.markFirstBlobStarted();
        return decodes.firstBlob.promise;
      }
      if (index === 3) {
        decodes.markSecondBlobStarted();
        return decodes.secondBlob.promise;
      }
      return Promise.resolve();
    },
    getBoundingClientRect() { return { width: 200, height: 200 }; },
  };
}

function createDecodes() {
  const firstBlob = deferred();
  const secondBlob = deferred();
  let markFirstBlobStarted;
  let markSecondBlobStarted;
  return {
    count: 0,
    firstBlob,
    secondBlob,
    firstBlobStarted: new Promise((resolve) => { markFirstBlobStarted = resolve; }),
    secondBlobStarted: new Promise((resolve) => { markSecondBlobStarted = resolve; }),
    markFirstBlobStarted() { markFirstBlobStarted(); },
    markSecondBlobStarted() { markSecondBlobStarted(); },
  };
}

function makeDom(decodes) {
  const overlay = {
    dataset: {}, hidden: true, children: [],
    replaceChildren(...children) { this.children = children; },
  };
  return {
    overlay,
    controls: { hidden: true },
    status: { textContent: '' },
    poster: fakePoster('ew-0117', decodes),
  };
}

function createRuntime(kind, dom, posterBytes, urlApi) {
  const timers = [];
  const options = {
    ...dom,
    fetchImpl: async (url) => {
      const path = new URL(url).pathname;
      return path.startsWith('/assets/vocabulary/') ? responseFor(posterBytes) : {
        ok: false, headers: { get: () => '' }, async arrayBuffer() { return new ArrayBuffer(0); },
      };
    },
    cryptoRef: webcrypto,
    URLRef: urlApi,
    baseUrl: 'https://qa.test/',
    matchMediaRef: () => ({ matches: false }),
    documentRef: { hidden: false },
    setTimer: (callback) => { timers.push(callback); return timers.length - 1; },
    clearTimer() {},
  };
  if (kind === 'svg') return createSvgAnimationRuntime({
    ...options, animationManifest, staticManifest,
  });
  return createAnimatedWebpRuntime({
    ...options,
    productionManifest,
    reviewRecord,
    reviewRecordSha256,
    staticManifest,
    staticManifestSha256,
  });
}

for (const kind of ['SVG', 'Animated WebP']) {
  for (const action of ['Stop', 'page deactivation']) {
    test(`${kind} poster Blob ownership restores its source after ${action} and permits Replay during decode`, async () => {
      const runtimeKind = kind === 'SVG' ? 'svg' : 'webp';
      const id = runtimeKind === 'svg' ? 'ew-0040' : 'ew-0117';
      const decodes = createDecodes();
      const dom = makeDom(decodes);
      dom.poster = fakePoster(id, decodes);
      const posterBytes = readFileSync(new URL(`../app/public/assets/vocabulary/${id}.webp`, import.meta.url));
      const urlApi = fakeUrlApi();
      const runtime = createRuntime(runtimeKind, dom, posterBytes, urlApi);
      const originalSrc = dom.poster.src;

      const pendingActivation = runtime.activate(id, dom.poster);
      assert.equal(await within(decodes.firstBlobStarted), true, 'verified poster decode must begin');
      const staleUrl = dom.poster.src;
      assert.match(staleUrl, /^blob:/u);
      assert.equal(urlApi.blobs.has(staleUrl), true);

      if (action === 'Stop') runtime.stop();
      else runtime.deactivate('pagehide');

      const restoredDuringCancellation = dom.poster.src === originalSrc;
      const revokedDuringCancellation = urlApi.revoked.includes(staleUrl);
      if (action === 'page deactivation') runtime.setPageActive(true);

      assert.equal(runtime.replay(), true, 'Replay can start a fresh poster verification');
      const replayDecodeStarted = await within(decodes.secondBlobStarted, 100);
      if (!replayDecodeStarted) {
        decodes.firstBlob.resolve();
        await pendingActivation;
        assert.equal(restoredDuringCancellation, true, 'cancelling poster decode restores its non-Blob source');
        assert.equal(revokedDuringCancellation, true, 'cancelled poster Blob URL is released immediately');
        assert.fail('Replay did not start a new verified poster Blob decode');
      }
      assert.equal(restoredDuringCancellation, true, 'cancelling poster decode restores its non-Blob source');
      assert.equal(revokedDuringCancellation, true, 'cancelled poster Blob URL is released immediately');
      const replayUrl = dom.poster.src;
      assert.match(replayUrl, /^blob:/u);
      assert.notEqual(replayUrl, staleUrl);

      decodes.firstBlob.resolve();
      await new Promise((resolveTurn) => setImmediate(resolveTurn));
      await new Promise((resolveTurn) => setImmediate(resolveTurn));
      assert.equal(dom.poster.src, replayUrl, 'stale decode completion cannot replace the Replay poster');
      assert.equal(urlApi.blobs.has(replayUrl), true, 'stale decode completion cannot revoke the Replay URL');
      assert.ok(urlApi.revoked.includes(staleUrl));

      decodes.secondBlob.resolve();
      await Promise.all([pendingActivation, new Promise((resolveTurn) => setImmediate(resolveTurn))]);
    });
  }
}
