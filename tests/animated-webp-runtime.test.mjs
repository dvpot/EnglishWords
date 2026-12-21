import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createAnimatedWebpImportPlan } from '../scripts/animated-webp-import.mjs';
import {
  inspectAnimatedWebpBytes,
  createAnimatedWebpRuntime,
  resolveApprovedAnimatedWebp,
  selectAnimatedWebpVariant,
  verifyAnimatedWebpBytes,
} from '../app/src/animated-webp.js';

const candidateManifestBytes = readFileSync(new URL('../assets/batches/B11/v1/animation/manifest.json', import.meta.url));
const candidateManifest = JSON.parse(candidateManifestBytes.toString('utf8'));
const staticManifestBytes = readFileSync(new URL('../data/content/assets-v1.json', import.meta.url));
const staticManifest = JSON.parse(staticManifestBytes.toString('utf8'));
const candidateManifestSha256 = createHash('sha256').update(candidateManifestBytes).digest('hex');
const staticManifestSha256 = createHash('sha256').update(staticManifestBytes).digest('hex');
const reviewRecord = {
  schemaVersion: 1,
  task: 'Task 004C',
  status: 'ACCEPT',
  reviewer: 'Runtime test fixture',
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
const reviewRecordBytes = Buffer.from(`${JSON.stringify(reviewRecord, null, 2)}\n`);
const reviewRecordSha256 = createHash('sha256').update(reviewRecordBytes).digest('hex');
const productionManifest = createAnimatedWebpImportPlan({ review: reviewRecord, reviewBytes: reviewRecordBytes }).manifest;

const resolve = (id, overrides = {}) => resolveApprovedAnimatedWebp(id, {
  productionManifest,
  reviewRecord,
  reviewRecordSha256,
  staticManifest,
  staticManifestSha256,
  ...overrides,
});

function fakeRuntimeDom() {
  const overlay = {
    dataset: {},
    hidden: true,
    children: [],
    replaceChildren(...children) { this.children = children; },
  };
  const controls = { hidden: true };
  const status = { textContent: '' };
  const makePoster = (id) => {
    let source = `https://qa.test/assets/vocabulary/${id}.webp`;
    return {
      naturalWidth: 512,
      naturalHeight: 512,
      complete: true,
      get src() { return source; },
      set src(value) { source = value; this.currentSrc = value; },
      currentSrc: source,
      async decode() {},
      getBoundingClientRect() { return { width: 200, height: 200 }; },
    };
  };
  return { overlay, controls, status, makePoster };
}

function responseFor(bytes) {
  return {
    ok: true,
    headers: { get: () => 'image/webp' },
    async arrayBuffer() { return bytes; },
  };
}

function candidateBytesByProductionPath() {
  return new Map(candidateManifest.entries.flatMap((entry) => entry.prototypes.raster.map((variant) => [
    `assets/animations/webp/${entry.id}-${variant.width}-q82-one-shot.webp`,
    readFileSync(new URL(`../${variant.path}`, import.meta.url)),
  ])));
}

function fakeUrlApi() {
  let next = 0;
  const blobs = new Map();
  const revoked = [];
  return {
    blobs,
    revoked,
    createObjectURL(blob) {
      const url = `blob:qa-${++next}`;
      blobs.set(url, blob);
      return url;
    },
    revokeObjectURL(url) { revoked.push(url); blobs.delete(url); },
  };
}

test('B11 Animated WebP runtime fails closed until the exact SHA-bound ACCEPT record is present', () => {
  const withoutReview = resolveApprovedAnimatedWebp('ew-0117', {
    productionManifest,
    staticManifest,
    staticManifestSha256,
  });
  assert.equal(withoutReview, null);
  assert.equal(resolveApprovedAnimatedWebp('ew-0117', {
    reviewRecord,
    reviewRecordSha256,
    staticManifest,
    staticManifestSha256,
  }), null, 'the empty production-manifest fallback must keep the gate closed');
  assert.ok(resolve('ew-0117'));
  assert.ok(resolve('ew-0118'));
  assert.equal(resolve('ew-0117', { reviewRecordSha256: '0'.repeat(64) }), null);
  assert.equal(resolve('ew-0117', { staticManifestSha256: '0'.repeat(64) }), null);

  const changedReview = structuredClone(reviewRecord);
  changedReview.entries[0].variantSha256s[0] = '0'.repeat(64);
  assert.equal(resolve('ew-0117', { reviewRecord: changedReview }), null);
  const pendingReview = { ...reviewRecord, status: 'PENDING' };
  assert.equal(resolve('ew-0117', { reviewRecord: pendingReview }), null);
  const changedManifest = structuredClone(productionManifest);
  changedManifest.entries[0].variants[2].sha256 = '0'.repeat(64);
  assert.equal(resolve('ew-0117', { productionManifest: changedManifest }), null);
});

test('B11 runtime selects the smallest native source covering CSS size times DPR, capped at 1024', () => {
  const binding = resolve('ew-0117');
  assert.equal(selectAnimatedWebpVariant(binding, 200, 150, 1).width, 512);
  assert.equal(selectAnimatedWebpVariant(binding, 256, 256, 2).width, 512);
  assert.equal(selectAnimatedWebpVariant(binding, 257, 256, 2).width, 768);
  assert.equal(selectAnimatedWebpVariant(binding, 384, 200, 2).width, 768);
  assert.equal(selectAnimatedWebpVariant(binding, 385, 200, 2).width, 1024);
  assert.equal(selectAnimatedWebpVariant(binding, 600, 600, 4).width, 1024);
  assert.equal(selectAnimatedWebpVariant(binding, Number.NaN, 200, 2), null);
});

test('all six B11 candidates match their SHA, four frame durations, dimensions and one-shot loop metadata', async () => {
  for (const id of ['ew-0117', 'ew-0118']) {
    const binding = resolve(id);
    for (const variant of binding.variants) {
      const candidatePath = candidateManifest.entries.find((entry) => entry.id === id)
        .prototypes.raster.find((item) => item.width === variant.width).path;
      const bytes = readFileSync(new URL(`../${candidatePath}`, import.meta.url));
      const metadata = inspectAnimatedWebpBytes(bytes);
      assert.deepEqual(metadata, {
        width: variant.width,
        height: variant.width,
        frameCount: 4,
        durations: [400, 500, 600, 1400],
        durationMs: 2900,
        loopCount: 1,
      });
      assert.equal(await verifyAnimatedWebpBytes(bytes, binding, variant), true, `${id} ${variant.width}px`);
      const tampered = Buffer.from(bytes);
      tampered[tampered.length - 1] ^= 1;
      assert.equal(await verifyAnimatedWebpBytes(tampered, binding, variant), false, `${id} ${variant.width}px tamper`);
      const wrongVariant = binding.variants.find((item) => item !== variant);
      assert.equal(await verifyAnimatedWebpBytes(bytes, binding, wrongVariant), false,
        `${id} ${variant.width}px bytes must not pass under another variant binding`);
    }
  }
});

test('fast 1024 candidate SHA is the 64-character digest of the reviewed bytes', () => {
  const path = 'assets/batches/B11/v1/animation/webp/ew-0117-1024-q82-one-shot.webp';
  const actual = createHash('sha256').update(readFileSync(new URL(`../${path}`, import.meta.url))).digest('hex');
  assert.equal(actual, '4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b');
  assert.equal(actual.length, 64);
  assert.equal(productionManifest.entries.find((entry) => entry.candidateId === 'ew-0117')
    .variants.find((variant) => variant.width === 1024).sha256, actual);
});

test('a stale poster SHA completion cannot replace the newer request state or poster', async () => {
  const dom = fakeRuntimeDom();
  const posterBytes = new Map(['ew-0117', 'ew-0118'].map((id) => [
    `/assets/vocabulary/${id}.webp`,
    readFileSync(new URL(`../app/public/assets/vocabulary/${id}.webp`, import.meta.url)),
  ]));
  let digestCalls = 0;
  let releaseFirstDigest;
  let markFirstDigestStarted;
  const firstDigestStarted = new Promise((resolveStarted) => { markFirstDigestStarted = resolveStarted; });
  const firstDigestGate = new Promise((resolveDigest) => { releaseFirstDigest = resolveDigest; });
  const cryptoRef = {
    subtle: {
      async digest(algorithm, bytes) {
        digestCalls += 1;
        if (digestCalls === 1) {
          markFirstDigestStarted();
          await firstDigestGate;
        }
        return webcrypto.subtle.digest(algorithm, bytes);
      },
    },
  };
  const URLRef = fakeUrlApi();
  const runtime = createAnimatedWebpRuntime({
    ...dom,
    productionManifest,
    reviewRecord,
    reviewRecordSha256,
    staticManifest,
    staticManifestSha256,
    fetchImpl: async (url) => responseFor(posterBytes.get(new URL(url).pathname)),
    cryptoRef,
    URLRef,
    baseUrl: 'https://qa.test/',
    matchMediaRef: () => ({ matches: false }),
    documentRef: { hidden: false },
    setTimer: () => 1,
    clearTimer() {},
  });

  const staleRequest = runtime.activate('ew-0117', dom.makePoster('ew-0117'));
  await firstDigestStarted;
  const currentPoster = dom.makePoster('ew-0118');
  assert.equal(await runtime.activate('ew-0118', currentPoster), true);
  assert.equal(dom.overlay.dataset.state, 'delay');
  assert.match(currentPoster.src, /^blob:/);
  releaseFirstDigest();
  assert.equal(await staleRequest, false);
  assert.equal(dom.overlay.dataset.state, 'delay', 'old SHA completion must not replace the current status');
  assert.match(currentPoster.src, /^blob:/);
  assert.equal(URLRef.blobs.has(currentPoster.src), true, 'old request must not revoke the newer poster URL');
});

test('a stale Animated WebP decode rejection cannot revoke the current Replay Blob URL', async () => {
  const dom = fakeRuntimeDom();
  const candidateBytes = candidateBytesByProductionPath();
  const posterBytes = new Map(['ew-0117', 'ew-0118'].map((id) => [
    `/assets/vocabulary/${id}.webp`,
    readFileSync(new URL(`../app/public/assets/vocabulary/${id}.webp`, import.meta.url)),
  ]));
  const URLRef = fakeUrlApi();
  let rejectFirstDecode;
  let markFirstDecodeStarted;
  let markSecondDecodeStarted;
  const firstDecodeStarted = new Promise((resolveStarted) => { markFirstDecodeStarted = resolveStarted; });
  const secondDecodeStarted = new Promise((resolveStarted) => { markSecondDecodeStarted = resolveStarted; });
  let imageNumber = 0;
  class MockAnimationImage {
    constructor() { imageNumber += 1; this.number = imageNumber; this.naturalWidth = 512; this.naturalHeight = 512; }
    setAttribute() {}
    set src(value) { this._src = value; this.currentSrc = value; }
    get src() { return this._src; }
    decode() {
      if (this.number === 1) {
        markFirstDecodeStarted();
        return new Promise((resolveDecode, rejectDecode) => { rejectFirstDecode = rejectDecode; });
      }
      markSecondDecodeStarted();
      return Promise.resolve();
    }
  }
  const timers = [];
  const runtime = createAnimatedWebpRuntime({
    ...dom,
    productionManifest,
    reviewRecord,
    reviewRecordSha256,
    staticManifest,
    staticManifestSha256,
    fetchImpl: async (url) => {
      const path = new URL(url).pathname;
      return responseFor(path.startsWith('/assets/vocabulary/') ? posterBytes.get(path) : candidateBytes.get(path.slice(1)));
    },
    cryptoRef: webcrypto,
    URLRef,
    ImageRef: MockAnimationImage,
    baseUrl: 'https://qa.test/',
    matchMediaRef: () => ({ matches: false }),
    documentRef: { hidden: false },
    setTimer: (callback) => { timers.push(callback); return timers.length - 1; },
    clearTimer() {},
  });

  assert.equal(await runtime.activate('ew-0117', dom.makePoster('ew-0117')), true);
  timers[0]();
  await firstDecodeStarted;
  const staleUrl = dom.overlay.children[0].src;
  assert.equal(dom.overlay.hidden, false, 'animation image must be connected and visible before decode starts');
  assert.equal(runtime.replay(), true);
  await secondDecodeStarted;
  await new Promise((resolveTurn) => setImmediate(resolveTurn));
  const replayUrl = dom.overlay.children[0].src;
  assert.notEqual(replayUrl, staleUrl, 'Replay must own a fresh Blob URL and image decode');
  assert.equal(dom.overlay.dataset.state, 'playing');
  assert.ok(URLRef.revoked.includes(staleUrl), 'replacing the old generation revokes its own URL');

  rejectFirstDecode(new Error('stale decode rejection'));
  await new Promise((resolveTurn) => setImmediate(resolveTurn));
  assert.equal(dom.overlay.children[0].src, replayUrl, 'old catch must preserve the newer visible image');
  assert.equal(dom.overlay.dataset.state, 'playing', 'old catch must not overwrite the newer state');
  assert.equal(URLRef.revoked.includes(replayUrl), false, 'old catch must not revoke the newer generation URL');
});
