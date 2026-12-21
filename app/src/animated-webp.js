const STATIC_MANIFEST_SHA256 = '902706b826612dc17b912728687b2a990ec26b8b6726a877b0325ef1c6b443f1';
const CANDIDATE_MANIFEST_SHA256 = 'b231473860e1abddd1f5186498c14e9614e83eeae3430cf480e37e19f4e49737';
const SCENE_CONFIG_SHA256 = '6e129b082cc9e1b9cd88880e86a23bb5fa0b53bd6aa73b002fa966707930ab05';
const FRAME_DURATIONS_MS = Object.freeze([400, 500, 600, 1400]);
const PLAYBACK = Object.freeze({ autoplayDelayMs: 400, transitionDurationMs: 1500, terminalHoldMs: 1400, loopCount: 1 });

const CANDIDATE_BINDINGS = Object.freeze({
  'ew-0117': Object.freeze({
    id: 'ew-0117',
    posterPath: 'assets/vocabulary/ew-0117.webp',
    posterSha256: 'c6782ae05fa3cc58295ba9d4e2186838a845ba4502c8fcc692f46dfd806bdc95',
    sourceArtworkPath: 'assets/batches/B11/v1/master/ew-0117.png',
    sourceArtworkSha256: 'e634ded78ce3926aebb3f078dce6463de83d0341c9a3bd9d40c9cbfc637d3f70',
    sourceFrames: Object.freeze([
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0117/512/frame-01.png', sha256: 'c231c6a271fc071363fbf19bc28003e6e2265999732b917c91b7e0155d9683a0' }),
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0117/512/frame-02.png', sha256: '3075e7841f2d23451697e8cc87c3e5723e730f4e0b6834f1f5c30c0808908d0c' }),
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0117/512/frame-03.png', sha256: '14562e5939847c3b7a89424e74145cd2d6dddaf8c2f439fe998bc17709a35d8f' }),
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0117/512/frame-04.png', sha256: 'd5d6c553c90d39de0a889205c6e819527bd5260ea4bdd2ea9f9d542876bc8221' }),
    ]),
    variants: Object.freeze([
      Object.freeze({ width: 512, path: 'assets/batches/B11/v1/animation/webp/ew-0117-512-q82-one-shot.webp', sha256: '2c375b10724142fbf866a237b1b56c953ff43427b48042813a304af9394c668f', bytes: 34164 }),
      Object.freeze({ width: 768, path: 'assets/batches/B11/v1/animation/webp/ew-0117-768-q82-one-shot.webp', sha256: '90e1107ab3be490b927c1539087efad6b9a99032707dbd6a5124f7a61e8cdefa', bytes: 53810 }),
      Object.freeze({ width: 1024, path: 'assets/batches/B11/v1/animation/webp/ew-0117-1024-q82-one-shot.webp', sha256: '4c993f272375d0218c2f31ea9e2de8021b8affbdac7f7fd8892bd65b4183395b', bytes: 72104 }),
    ]),
  }),
  'ew-0118': Object.freeze({
    id: 'ew-0118',
    posterPath: 'assets/vocabulary/ew-0118.webp',
    posterSha256: '59fcc4b48c6a6791acf39e2ea58d476a44b8f9a70836f57a682ed436d757593a',
    sourceArtworkPath: 'assets/batches/B11/v1/master/ew-0118.png',
    sourceArtworkSha256: '1740522aa0cf3b77f4bbe2dc7f50c5abc41b720e280a44fab4dd1ebbbc8ee0c8',
    sourceFrames: Object.freeze([
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0118/512/frame-01.png', sha256: '26e0a5fab084ad0e66ec288d426bf0582ae59d60922f5e271eba514edc00d566' }),
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0118/512/frame-02.png', sha256: '547efc9d2ffc7cb1c517844c7a0668b5296d0610a94db28b49228a84c9fbb2e0' }),
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0118/512/frame-03.png', sha256: '40d2a06a13559774ef3f2e778d9a3ee8f7f879bc851f9f801e291275fe5d60b9' }),
      Object.freeze({ path: 'assets/batches/B11/v1/animation/frames/ew-0118/512/frame-04.png', sha256: 'ff52bca64e2b25073cdeb2aea9791c18ec7ea4f91353a7e4f1e31c60a57512ad' }),
    ]),
    variants: Object.freeze([
      Object.freeze({ width: 512, path: 'assets/batches/B11/v1/animation/webp/ew-0118-512-q82-one-shot.webp', sha256: '6a6651b99f1931be51f038586f92525e2acf2d41b40af433ebab9505f7c7ea48', bytes: 44400 }),
      Object.freeze({ width: 768, path: 'assets/batches/B11/v1/animation/webp/ew-0118-768-q82-one-shot.webp', sha256: 'd93304dc7b597d936d5ecadef54d2d0965a583ad128413de01c7dfa3e684c830', bytes: 70260 }),
      Object.freeze({ width: 1024, path: 'assets/batches/B11/v1/animation/webp/ew-0118-1024-q82-one-shot.webp', sha256: '5dff99444d050f23c76dce6c5121136fbe73bf0eb4aba39fc0c02fc23b13bcec', bytes: 94668 }),
    ]),
  }),
});

function arrayBufferOf(value) {
  if (value instanceof ArrayBuffer) return value;
  if (ArrayBuffer.isView(value)) return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength);
  return null;
}

function readAscii(bytes, start, length) {
  let value = '';
  for (let index = start; index < start + length; index += 1) value += String.fromCharCode(bytes[index]);
  return value;
}

function read24(view, offset) {
  return view.getUint8(offset) | (view.getUint8(offset + 1) << 8) | (view.getUint8(offset + 2) << 16);
}

export function inspectAnimatedWebpBytes(input) {
  const buffer = arrayBufferOf(input);
  if (!buffer) throw new Error('invalid WebP input');
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  if (bytes.length < 12 || readAscii(bytes, 0, 4) !== 'RIFF' || readAscii(bytes, 8, 4) !== 'WEBP'
      || view.getUint32(4, true) + 8 !== bytes.length) throw new Error('invalid WebP RIFF header or length');

  let vp8x = null;
  let anim = null;
  const frames = [];
  for (let offset = 12; offset < bytes.length;) {
    if (offset + 8 > bytes.length) throw new Error('truncated WebP chunk header');
    const fourcc = readAscii(bytes, offset, 4);
    const length = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + length;
    const paddedEnd = end + (length % 2);
    if (paddedEnd > bytes.length) throw new Error(`truncated ${fourcc} chunk`);
    const payload = bytes.subarray(start, end);
    if (fourcc === 'VP8X') vp8x = payload;
    if (fourcc === 'ANIM') anim = payload;
    if (fourcc === 'ANMF') frames.push(payload);
    offset = paddedEnd;
  }
  if (!vp8x || vp8x.length !== 10 || (vp8x[0] & 0x02) === 0 || !anim || anim.length !== 6 || frames.length < 2) {
    throw new Error('missing animated WebP chunks');
  }
  const width = 1 + read24(new DataView(vp8x.buffer, vp8x.byteOffset, vp8x.byteLength), 4);
  const height = 1 + read24(new DataView(vp8x.buffer, vp8x.byteOffset, vp8x.byteLength), 7);
  const durations = frames.map((payload, index) => {
    if (payload.length < 24) throw new Error(`ANMF ${index} is too short`);
    const frameX = read24(new DataView(payload.buffer, payload.byteOffset, payload.byteLength), 0) * 2;
    const frameY = read24(new DataView(payload.buffer, payload.byteOffset, payload.byteLength), 3) * 2;
    const frameWidth = 1 + read24(new DataView(payload.buffer, payload.byteOffset, payload.byteLength), 6);
    const frameHeight = 1 + read24(new DataView(payload.buffer, payload.byteOffset, payload.byteLength), 9);
    const duration = read24(new DataView(payload.buffer, payload.byteOffset, payload.byteLength), 12);
    if (frameWidth < 1 || frameHeight < 1 || frameX + frameWidth > width || frameY + frameHeight > height
        || duration < 1 || (payload[15] & 0xfc) !== 0) throw new Error(`ANMF ${index} metadata is invalid`);
    return duration;
  });
  return {
    width,
    height,
    frameCount: frames.length,
    durations,
    durationMs: durations.reduce((sum, value) => sum + value, 0),
    loopCount: anim[4] | (anim[5] << 8),
  };
}

function sameArray(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function matchesReviewEntry(reviewEntry, expected) {
  return reviewEntry?.candidateId === expected.id
    && reviewEntry.posterSha256 === expected.posterSha256
    && reviewEntry.sourceArtworkSha256 === expected.sourceArtworkSha256
    && sameArray(reviewEntry.sourceFrameSha256s, expected.sourceFrames.map(({ sha256 }) => sha256))
    && sameArray(reviewEntry.variantSha256s, expected.variants.map(({ sha256 }) => sha256));
}

export function resolveApprovedAnimatedWebp(id, {
  productionManifest,
  reviewRecord,
  reviewRecordSha256,
  staticManifest,
  staticManifestSha256,
} = {}) {
  const expected = CANDIDATE_BINDINGS[id];
  if (!expected || productionManifest?.schemaVersion !== 1
      || productionManifest.kind !== 'approved-animated-webp-manifest'
      || productionManifest.sourceManifestSha256 !== CANDIDATE_MANIFEST_SHA256
      || productionManifest.staticManifestSha256 !== STATIC_MANIFEST_SHA256
      || staticManifestSha256 !== STATIC_MANIFEST_SHA256
      || !/^[a-f0-9]{64}$/.test(reviewRecordSha256 ?? '')
      || productionManifest.review?.status !== 'ACCEPT'
      || productionManifest.review.path !== 'codex/reviews/004c-b11-animated-webp-sha-review.json'
      || productionManifest.review.documentSha256 !== reviewRecordSha256
      || reviewRecord?.schemaVersion !== 1 || reviewRecord.task !== 'Task 004C' || reviewRecord.status !== 'ACCEPT'
      || typeof reviewRecord.reviewer !== 'string' || !reviewRecord.reviewer.trim()
      || !/^[a-f0-9]{40}$/.test(reviewRecord.reviewedHead ?? '')
      || reviewRecord.candidateManifestPath !== 'assets/batches/B11/v1/animation/manifest.json'
      || reviewRecord.candidateManifestSha256 !== CANDIDATE_MANIFEST_SHA256
      || reviewRecord.sceneConfigSha256 !== SCENE_CONFIG_SHA256
      || reviewRecord.staticManifestSha256 !== STATIC_MANIFEST_SHA256
      || productionManifest.review.reviewedHead !== reviewRecord.reviewedHead
      || !Array.isArray(productionManifest.entries) || productionManifest.entries.length !== 2
      || !Array.isArray(reviewRecord.entries) || reviewRecord.entries.length !== 2) return null;

  const row = productionManifest.entries.find((entry) => entry?.candidateId === id);
  const reviewEntry = reviewRecord.entries.find((entry) => entry?.candidateId === id);
  const poster = staticManifest?.assets?.find((asset) => asset?.id === id);
  if (!row || row.status !== 'approved' || row.poster?.path !== expected.posterPath
      || row.poster?.sha256 !== expected.posterSha256 || row.poster?.width !== 512 || row.poster?.height !== 512
      || row.scene?.configSha256 !== SCENE_CONFIG_SHA256
      || row.playback?.posterFirst !== true || row.playback.autoplayDelayMs !== PLAYBACK.autoplayDelayMs
      || !sameArray(row.playback.frameDurationsMs, FRAME_DURATIONS_MS)
      || row.playback.transitionDurationMs !== PLAYBACK.transitionDurationMs
      || row.playback.terminalHoldMs !== PLAYBACK.terminalHoldMs || row.playback.loopCount !== PLAYBACK.loopCount
      || !Array.isArray(row.variants) || row.variants.length !== expected.variants.length
      || !matchesReviewEntry(reviewEntry, expected)
      || poster?.status !== 'approved' || poster.path !== expected.posterPath || poster.sha256 !== expected.posterSha256
      || poster.width !== 512 || poster.height !== 512 || poster.format !== 'webp') return null;
  const variants = row.variants.map((variant, index) => {
    const bound = expected.variants[index];
    if (!variant || variant.path !== `assets/animations/webp/${id}-${bound.width}-q82-one-shot.webp`
        || variant.format !== 'image/webp' || variant.sha256 !== bound.sha256 || variant.bytes !== bound.bytes
        || variant.width !== bound.width || variant.height !== bound.width || variant.frameCount !== 4
        || !sameArray(variant.frameDurationsMs, FRAME_DURATIONS_MS) || variant.durationMs !== 2900
        || variant.transitionDurationMs !== PLAYBACK.transitionDurationMs
        || variant.terminalHoldMs !== PLAYBACK.terminalHoldMs || variant.loopCount !== PLAYBACK.loopCount
        || variant.quality !== 0.82) return null;
    return Object.freeze({ width: variant.width, path: variant.path, sha256: variant.sha256, bytes: variant.bytes });
  });
  if (variants.some((variant) => !variant)) return null;
  return Object.freeze({
    id,
    posterPath: expected.posterPath,
    posterSha256: expected.posterSha256,
    variants: Object.freeze(variants),
    frameCount: 4,
    frameDurationsMs: FRAME_DURATIONS_MS,
    transitionDurationMs: PLAYBACK.transitionDurationMs,
    terminalHoldMs: PLAYBACK.terminalHoldMs,
    autoplayDelayMs: PLAYBACK.autoplayDelayMs,
    loopCount: PLAYBACK.loopCount,
  });
}

export function selectAnimatedWebpVariant(binding, cssWidth, cssHeight, dpr = 1) {
  if (!binding?.variants?.length || !Number.isFinite(cssWidth) || !Number.isFinite(cssHeight)
      || !Number.isFinite(dpr) || cssWidth < 0 || cssHeight < 0 || dpr <= 0) return null;
  const target = Math.max(cssWidth, cssHeight) * dpr;
  return binding.variants.find((variant) => variant.width >= target) ?? binding.variants.at(-1);
}

export async function verifyAnimatedWebpBytes(bytes, binding, selectedVariant, cryptoRef = globalThis.crypto) {
  const buffer = arrayBufferOf(bytes);
  if (!buffer || !binding || !selectedVariant || !cryptoRef?.subtle?.digest) return false;
  const variant = binding.variants.find((item) => item.path === selectedVariant.path
    && item.width === selectedVariant.width && item.bytes === selectedVariant.bytes
    && item.sha256 === selectedVariant.sha256);
  if (!variant || buffer.byteLength !== variant.bytes) return false;
  try {
    const digest = new Uint8Array(await cryptoRef.subtle.digest('SHA-256', buffer));
    const sha256 = [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    if (sha256 !== variant.sha256) return false;
    const metadata = inspectAnimatedWebpBytes(buffer);
    return metadata.width === variant.width && metadata.height === variant.width
      && metadata.frameCount === binding.frameCount
      && sameArray(metadata.durations, binding.frameDurationsMs)
      && metadata.loopCount === binding.loopCount;
  } catch {
    return false;
  }
}

function reducedMotionEnabled(matchMediaRef) {
  try {
    return Boolean(matchMediaRef?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

export function createAnimatedWebpRuntime({
  overlay,
  controls,
  status,
  productionManifest,
  reviewRecord,
  reviewRecordSha256,
  staticManifest,
  staticManifestSha256,
  fetchImpl = globalThis.fetch,
  cryptoRef = globalThis.crypto,
  matchMediaRef = globalThis.matchMedia?.bind(globalThis),
  documentRef = globalThis.document,
  baseUrl = globalThis.document?.baseURI ?? 'http://localhost/',
  BlobRef = globalThis.Blob,
  ImageRef = globalThis.Image,
  URLRef = globalThis.URL,
  dprRef = () => globalThis.devicePixelRatio || 1,
  setTimer = globalThis.setTimeout,
  clearTimer = globalThis.clearTimeout,
  enabled = true,
} = {}) {
  let active = null;
  let posterImage = null;
  let decodedPoster = false;
  let posterVerified = false;
  let generation = 0;
  let delayTimer = null;
  let completionTimer = null;
  let activeFetch = null;
  let posterObjectUrl = null;
  let pendingPosterCandidate = null;
  let activePlayback = null;
  let stoppedCandidateId = null;
  let platformActive = true;
  let pageActive = true;
  let animationsEnabled = Boolean(enabled);
  const verifiedBytes = new Map();

  function reduced() {
    return reducedMotionEnabled(matchMediaRef);
  }

  function canRun() {
    return animationsEnabled && !reduced() && platformActive && pageActive && !documentRef?.hidden;
  }

  function state(value, message = '', showControls = false) {
    if (!overlay) return;
    overlay.dataset.state = value;
    overlay.hidden = value !== 'playing' && value !== 'complete';
    if (controls) controls.hidden = !showControls;
    if (status) status.textContent = message;
  }

  function cancelPending() {
    if (delayTimer !== null) clearTimer(delayTimer);
    if (completionTimer !== null) clearTimer(completionTimer);
    delayTimer = null;
    completionTimer = null;
    activeFetch?.abort();
    activeFetch = null;
  }

  function clearOverlay() {
    overlay?.replaceChildren();
    if (activePlayback) {
      revokePlaybackUrl(activePlayback);
      activePlayback = null;
    }
    if (overlay) overlay.hidden = true;
  }

  function revokePlaybackUrl(playback) {
    if (playback?.url && !playback.revoked) {
      URLRef?.revokeObjectURL?.(playback.url);
      playback.revoked = true;
    }
  }

  function releasePosterUrl() {
    if (!posterObjectUrl) return;
    if (posterObjectUrl.image?.src === posterObjectUrl.url) {
      posterObjectUrl.image.src = posterObjectUrl.originalSrc;
    }
    URLRef?.revokeObjectURL?.(posterObjectUrl.url);
    posterObjectUrl = null;
  }

  function releasePendingPoster(candidate = pendingPosterCandidate) {
    if (!candidate || candidate.released) return;
    if (candidate.image?.src === candidate.url) candidate.image.src = candidate.originalSrc;
    URLRef?.revokeObjectURL?.(candidate.url);
    candidate.released = true;
    if (pendingPosterCandidate === candidate) pendingPosterCandidate = null;
  }

  function lifecycleState() {
    if (!animationsEnabled) state('disabled', 'Анимации отключены общей настройкой. Показан статический постер.');
    else if (reduced()) state('reduced-motion', 'Анимация отключена настройкой уменьшенного движения. Показан статический постер.');
    else state('suspended', 'Анимация остановлена при деактивации. Нажмите «Повторить» после возврата.', decodedPoster);
  }

  async function verifyPoster(requestId) {
    if (posterVerified) return true;
    if (!active || !posterImage) return false;
    const image = posterImage;
    const binding = active;
    const originalSrc = image.currentSrc || image.src;
    let candidate = null;
    try {
      if (typeof image.decode === 'function') await image.decode();
      else if (!image.complete || image.naturalWidth !== 512) throw new Error('poster decode failed');
      if (requestId !== generation || !active || posterImage !== image) return false;
      if (image.naturalWidth !== 512 || image.naturalHeight !== 512) throw new Error('poster size failed');
      const actual = new URL(originalSrc, baseUrl);
      const expected = new URL(`./${binding.posterPath}`, baseUrl);
      if (actual.origin !== expected.origin || actual.pathname !== expected.pathname || typeof fetchImpl !== 'function') {
        throw new Error('poster path failed');
      }
      activeFetch = new AbortController();
      const response = await fetchImpl(actual, { signal: activeFetch.signal, cache: 'force-cache' });
      if (requestId !== generation || !active || posterImage !== image) return false;
      if (!response?.ok || !/^image\/webp(?:\s*;|$)/i.test(response.headers?.get('content-type') ?? '')) {
        throw new Error('poster response failed');
      }
      const bytes = await response.arrayBuffer();
      if (requestId !== generation || !active || posterImage !== image) return false;
      const shaValid = await verifyPosterSha(bytes, binding.posterSha256, cryptoRef);
      if (requestId !== generation || !active || posterImage !== image) return false;
      if (!shaValid) throw new Error('poster SHA failed');
      if (!BlobRef || !URLRef?.createObjectURL) throw new Error('verified poster URL unavailable');
      const verifiedUrl = URLRef.createObjectURL(new BlobRef([bytes], { type: 'image/webp' }));
      if (requestId !== generation || !active || posterImage !== image) {
        URLRef.revokeObjectURL(verifiedUrl);
        return false;
      }
      candidate = { image, url: verifiedUrl, originalSrc, released: false };
      pendingPosterCandidate = candidate;
      image.src = verifiedUrl;
      if (typeof image.decode === 'function') await image.decode();
      else if (!image.complete) throw new Error('verified poster decode failed');
      if (requestId !== generation || !active || posterImage !== image) {
        releasePendingPoster(candidate);
        return false;
      }
      if (image.naturalWidth !== 512 || image.naturalHeight !== 512
          || image.currentSrc !== verifiedUrl || image.src !== verifiedUrl) {
        throw new Error('verified poster display binding failed');
      }
      releasePosterUrl();
      posterObjectUrl = candidate;
      pendingPosterCandidate = null;
      candidate = null;
      posterVerified = true;
      decodedPoster = true;
      return true;
    } catch (error) {
      if (candidate) releasePendingPoster(candidate);
      else if (requestId === generation && active && posterImage === image && image.src !== originalSrc) image.src = originalSrc;
      if (error?.name !== 'AbortError' && requestId === generation) state('error', 'Проверка постера не прошла; оставлен статический постер.');
      return false;
    } finally {
      if (requestId === generation) activeFetch = null;
    }
  }

  async function verifyPosterSha(bytes, expectedSha, cryptoRefValue) {
    const buffer = arrayBufferOf(bytes);
    if (!buffer || !cryptoRefValue?.subtle?.digest) return false;
    try {
      const digest = new Uint8Array(await cryptoRefValue.subtle.digest('SHA-256', buffer));
      return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('') === expectedSha;
    } catch {
      return false;
    }
  }

  async function getVerifiedVariant(binding, variant, requestId) {
    let bytes = verifiedBytes.get(variant.path);
    if (!bytes) {
      if (typeof fetchImpl !== 'function') return null;
      activeFetch = new AbortController();
      try {
        const response = await fetchImpl(new URL(`./${variant.path}`, baseUrl), {
          signal: activeFetch.signal,
          cache: 'force-cache',
        });
        if (requestId !== generation || !active || !response?.ok
            || !/^image\/webp(?:\s*;|$)/i.test(response.headers?.get('content-type') ?? '')) return null;
        bytes = await response.arrayBuffer();
        if (requestId !== generation || !active) return null;
        const validBytes = await verifyAnimatedWebpBytes(bytes, binding, variant, cryptoRef);
        if (requestId !== generation || !active || !validBytes) return null;
        verifiedBytes.set(variant.path, bytes);
      } catch (error) {
        if (error?.name !== 'AbortError' && requestId === generation) state('error', 'Animated WebP не прошёл проверку; оставлен постер.', decodedPoster);
        return null;
      } finally {
        if (requestId === generation) activeFetch = null;
      }
    }
    return bytes;
  }

  async function loadAndMount(requestId) {
    if (!active || requestId !== generation) return false;
    if (!canRun()) {
      lifecycleState();
      return false;
    }
    const frameBox = posterImage?.getBoundingClientRect?.();
    const variant = selectAnimatedWebpVariant(active, frameBox?.width || 512, frameBox?.height || 512, dprRef());
    if (!variant) {
      state('error', 'Подходящий вариант Animated WebP не найден; оставлен постер.', decodedPoster);
      return false;
    }
    state('loading', 'Загружаю проверенный вариант Animated WebP…', decodedPoster);
    const bytes = await getVerifiedVariant(active, variant, requestId);
    if (!bytes || requestId !== generation || !active) {
      if (requestId === generation) state('error', 'Animated WebP не прошёл проверку; оставлен постер.', decodedPoster);
      return false;
    }
    if (!canRun()) {
      lifecycleState();
      return false;
    }
    let playback = null;
    try {
      if (!BlobRef || !ImageRef || !URLRef?.createObjectURL) throw new Error('animated WebP decode unavailable');
      playback = {
        url: URLRef.createObjectURL(new BlobRef([bytes], { type: 'image/webp' })),
        image: null,
        requestId,
        revoked: false,
      };
      if (requestId !== generation || !active) {
        revokePlaybackUrl(playback);
        return false;
      }
      const image = new ImageRef();
      playback.image = image;
      image.alt = '';
      image.setAttribute('aria-hidden', 'true');
      image.decoding = 'async';
      activePlayback = playback;
      overlay.replaceChildren(image);
      overlay.hidden = false;
      image.src = playback.url;
      await image.decode();
      if (requestId !== generation || !active || activePlayback !== playback) return false;
      if (!canRun()) {
        revokePlaybackUrl(playback);
        activePlayback = null;
        overlay.replaceChildren();
        lifecycleState();
        return false;
      }
      if (image.naturalWidth !== variant.width || image.naturalHeight !== variant.width
          || image.currentSrc !== playback.url || image.src !== playback.url) throw new Error('animated WebP dimensions failed');
      state('playing', 'Анимация воспроизводится.', true);
      completionTimer = setTimer(() => {
        if (requestId === generation && active) state('complete', 'Анимация завершена; финальный кадр сохранён.', true);
      }, active.transitionDurationMs + active.terminalHoldMs);
      return true;
    } catch {
      if (playback) {
        revokePlaybackUrl(playback);
        if (activePlayback === playback) {
          if (overlay?.firstChild === playback.image) overlay.replaceChildren();
          activePlayback = null;
        }
      }
      if (requestId === generation) state('error', 'Animated WebP не декодировался; оставлен постер.', decodedPoster);
      return false;
    }
  }

  async function activate(id, image) {
    releasePendingPoster();
    generation += 1;
    const requestId = generation;
    cancelPending();
    clearOverlay();
    releasePosterUrl();
    decodedPoster = false;
    posterVerified = false;
    if (stoppedCandidateId !== id) stoppedCandidateId = null;
    posterImage = image ?? null;
    active = resolveApprovedAnimatedWebp(id, {
      productionManifest,
      reviewRecord,
      reviewRecordSha256,
      staticManifest,
      staticManifestSha256,
    });
    if (!active) {
      state('poster');
      return false;
    }
    if (!await verifyPoster(requestId) || requestId !== generation || !active) return false;
    if (!canRun()) {
      lifecycleState();
      return false;
    }
    if (stoppedCandidateId === id) {
      state('stopped', 'Анимация остановлена. Нажмите «Повторить», чтобы запустить её вручную.', true);
      return false;
    }
    state('delay', 'Постер проверен. Анимация начнётся через 400 мс.', true);
    delayTimer = setTimer(() => { if (requestId === generation) void loadAndMount(requestId); }, active.autoplayDelayMs);
    return true;
  }

  function stop() {
    if (!active) return false;
    releasePendingPoster();
    generation += 1;
    stoppedCandidateId = active.id;
    cancelPending();
    clearOverlay();
    state('stopped', 'Анимация остановлена. Нажмите «Повторить», чтобы запустить её вручную.', decodedPoster);
    return true;
  }

  function replay() {
    if (!active || !canRun()) return false;
    releasePendingPoster();
    generation += 1;
    const requestId = generation;
    cancelPending();
    clearOverlay();
    stoppedCandidateId = null;
    void (async () => {
      if (!await verifyPoster(requestId) || requestId !== generation || !active || !canRun()) return;
      void loadAndMount(requestId);
    })();
    return true;
  }

  function deactivate(reason = 'inactive') {
    if (reason === 'telegram-deactivated') platformActive = false;
    if (reason === 'pagehide') pageActive = false;
    if (!active) return false;
    releasePendingPoster();
    generation += 1;
    cancelPending();
    clearOverlay();
    lifecycleState();
    return true;
  }

  function prepareManualReplay() {
    if (!active) return;
    if (!animationsEnabled || reduced()) lifecycleState();
    else state('stopped', 'Анимация готова к ручному запуску. Нажмите «Повторить».', true);
  }

  function setEnabled(value) {
    animationsEnabled = Boolean(value);
    if (!animationsEnabled) deactivate('disabled');
    else prepareManualReplay();
  }

  function setPlatformActive(value) {
    platformActive = Boolean(value);
    if (!platformActive) deactivate('telegram-deactivated');
    else prepareManualReplay();
  }

  function setPageActive(value) {
    pageActive = Boolean(value);
    if (pageActive) prepareManualReplay();
  }

  function setDocumentVisible() {
    if (!documentRef?.hidden) prepareManualReplay();
  }

  function clear() {
    releasePendingPoster();
    generation += 1;
    cancelPending();
    active = null;
    posterImage = null;
    releasePosterUrl();
    decodedPoster = false;
    posterVerified = false;
    clearOverlay();
    state('poster');
  }

  const motionQuery = typeof matchMediaRef === 'function' ? matchMediaRef('(prefers-reduced-motion: reduce)') : null;
  motionQuery?.addEventListener?.('change', (event) => {
    if (event.matches) deactivate('reduced-motion');
    else prepareManualReplay();
  });

  return Object.freeze({ activate, clear, deactivate, replay, setDocumentVisible, setEnabled, setPageActive, setPlatformActive, stop });
}
