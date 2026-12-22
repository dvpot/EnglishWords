const APPROVED_STATIC_MANIFEST_SHA256 = '902706b826612dc17b912728687b2a990ec26b8b6726a877b0325ef1c6b443f1';

const SVG_ALLOWLIST = Object.freeze({
  'ew-0040': Object.freeze({
    candidateId: 'ew-0040',
    path: 'assets/animations/ew-0040-clock.svg',
    sha256: '932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9',
    bytes: 792,
    posterPath: 'assets/vocabulary/ew-0040.webp',
    posterSha256: '9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b',
    sceneId: 'clock-tick-v2',
    autoplayDelayMs: 400,
    transitionDurationMs: 1000,
    terminalHoldMs: 1000,
  }),
  'ew-0133': Object.freeze({
    candidateId: 'ew-0133',
    path: 'assets/animations/ew-0133-three.svg',
    sha256: 'b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77',
    bytes: 1467,
    posterPath: 'assets/vocabulary/ew-0133.webp',
    posterSha256: '8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e',
    sceneId: 'three-count-v2',
    autoplayDelayMs: 400,
    transitionDurationMs: 1200,
    terminalHoldMs: 1200,
  }),
});

const ALLOWED_TAGS = new Set(['svg', 'style', 'g', 'line', 'circle', 'rect']);
const ALLOWED_ATTRIBUTES = Object.freeze({
  svg: new Set(['xmlns', 'width', 'height', 'viewBox', 'role', 'aria-hidden', 'focusable', 'class', 'data-scene-id']),
  style: new Set(),
  g: new Set(['class', 'opacity']),
  line: new Set(['x1', 'y1', 'x2', 'y2', 'stroke', 'stroke-width', 'stroke-linecap']),
  circle: new Set(['cx', 'cy', 'r', 'fill']),
  rect: new Set(['x', 'y', 'width', 'height', 'rx', 'fill', 'fill-opacity', 'stroke', 'stroke-width']),
});

function sameKeys(actual, expected) {
  return Object.keys(actual ?? {}).sort().join('|') === Object.keys(expected).sort().join('|');
}

export function resolveApprovedSvgAnimation(id, animationManifest, staticManifest) {
  const allowlisted = SVG_ALLOWLIST[id];
  if (!allowlisted || animationManifest?.kind !== 'approved-animation-manifest'
      || animationManifest.staticManifestSha256 !== APPROVED_STATIC_MANIFEST_SHA256
      || !Array.isArray(animationManifest.entries) || animationManifest.entries.length !== 2) return null;

  const row = animationManifest.entries.find((entry) => entry?.candidateId === id);
  const staticAsset = staticManifest?.assets?.find((entry) => entry?.id === id);
  if (!row || !staticAsset || row.status !== 'approved' || staticAsset.status !== 'approved') return null;
  if (row.animation?.format !== 'image/svg+xml' || row.animation.path !== allowlisted.path
      || row.animation.sha256 !== allowlisted.sha256 || row.animation.bytes !== allowlisted.bytes
      || row.animation.width !== 512 || row.animation.height !== 512) return null;
  if (row.poster?.path !== allowlisted.posterPath || row.poster.sha256 !== allowlisted.posterSha256
      || row.poster.width !== 512 || row.poster.height !== 512) return null;
  if (staticAsset.path !== allowlisted.posterPath || staticAsset.sha256 !== allowlisted.posterSha256) return null;
  if (row.scene?.id !== allowlisted.sceneId || row.review?.result !== 'ACCEPT'
      || row.ownerApproval?.candidateSha256 !== allowlisted.sha256) return null;
  if (row.timeline?.autoplayDelayMs !== allowlisted.autoplayDelayMs
      || row.timeline?.transitionDurationMs !== allowlisted.transitionDurationMs
      || row.timeline?.terminalHoldMs !== allowlisted.terminalHoldMs
      || row.timeline?.loopCount !== 1) return null;
  if (!sameKeys(row.animation, { format: 1, path: 1, sha256: 1, bytes: 1, width: 1, height: 1 })) return null;
  return allowlisted;
}

function asArrayBuffer(bytes) {
  if (bytes instanceof ArrayBuffer) return bytes;
  if (ArrayBuffer.isView(bytes)) return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return null;
}

export async function verifySvgBytes(bytes, binding, cryptoRef = globalThis.crypto) {
  const buffer = asArrayBuffer(bytes);
  if (!binding || !buffer || buffer.byteLength !== binding.bytes || !cryptoRef?.subtle?.digest) return null;
  try {
    const digest = new Uint8Array(await cryptoRef.subtle.digest('SHA-256', buffer));
    const actual = [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    if (actual !== binding.sha256) return null;
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return null;
  }
}

export async function verifyPosterBytes(bytes, binding, cryptoRef = globalThis.crypto) {
  const buffer = asArrayBuffer(bytes);
  if (!binding?.posterSha256 || !buffer || !cryptoRef?.subtle?.digest) return false;
  try {
    const digest = new Uint8Array(await cryptoRef.subtle.digest('SHA-256', buffer));
    const actual = [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return actual === binding.posterSha256;
  } catch {
    return false;
  }
}

export function parseApprovedSvgScene(source, binding, ParserRef = globalThis.DOMParser) {
  if (typeof source !== 'string' || !binding || typeof ParserRef !== 'function'
      || new TextEncoder().encode(source).byteLength > 16 * 1024
      || /<!DOCTYPE|<!ENTITY|<script\b|<foreignObject\b|\bon[a-z]+\s*=|\b(?:href|src)\s*=|url\s*\(|@import|javascript:|data:/i.test(source)) return null;
  try {
    const parsed = new ParserRef().parseFromString(source, 'image/svg+xml');
    const root = parsed.documentElement;
    if (parsed.querySelector('parsererror') || root?.localName !== 'svg'
        || root.namespaceURI !== 'http://www.w3.org/2000/svg'
        || root.getAttribute('width') !== '512' || root.getAttribute('height') !== '512'
        || root.getAttribute('viewBox') !== '0 0 512 512'
        || root.getAttribute('data-scene-id') !== binding.sceneId) return null;
    let styleCount = 0;
    for (const element of [root, ...root.querySelectorAll('*')]) {
      if (!ALLOWED_TAGS.has(element.localName)) return null;
      if (element.localName === 'style') styleCount += 1;
      for (const attribute of element.attributes) {
        if (!ALLOWED_ATTRIBUTES[element.localName]?.has(attribute.name)) return null;
        if (/url\s*\(|javascript:|data:|<|>/i.test(attribute.value)) return null;
      }
    }
    if (styleCount !== 1) return null;
    const style = root.querySelector('style')?.textContent ?? '';
    if (!style.includes('.ew-svg-scene.is-playing') || /@import|url\s*\(|expression\s*\(/i.test(style)) return null;
    return root;
  } catch {
    return null;
  }
}

function reducedMotionEnabled(matchMediaRef) {
  try {
    return Boolean(matchMediaRef?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

export function createSvgAnimationRuntime({
  overlay,
  controls,
  status,
  animationManifest,
  staticManifest,
  fetchImpl = globalThis.fetch,
  cryptoRef = globalThis.crypto,
  ParserRef = globalThis.DOMParser,
  matchMediaRef = globalThis.matchMedia?.bind(globalThis),
  documentRef = globalThis.document,
  baseUrl = globalThis.document?.baseURI ?? 'http://localhost/',
  BlobRef = globalThis.Blob,
  URLRef = globalThis.URL,
  setTimer = globalThis.setTimeout,
  clearTimer = globalThis.clearTimeout,
  enabled = true,
} = {}) {
  let active = null;
  let generation = 0;
  let delayTimer = null;
  let completionTimer = null;
  let activeFetch = null;
  let decodedPoster = false;
  let posterVerified = false;
  let posterImage = null;
  let posterObjectUrl = null;
  let pendingPosterCandidate = null;
  let stoppedCandidateId = null;
  let platformActive = true;
  let pageActive = true;
  let animationsEnabled = Boolean(enabled);
  const sourceCache = new Map();

  function reduced() {
    return reducedMotionEnabled(matchMediaRef);
  }

  function lifecycleAllowed() {
    return platformActive && pageActive && !documentRef?.hidden;
  }

  function canRun() {
    return animationsEnabled && !reduced() && lifecycleAllowed();
  }

  function lifecycleState() {
    if (!animationsEnabled) {
      state('disabled', 'Анимации отключены общей настройкой. Показан статический постер.');
    } else if (reduced()) {
      state('reduced-motion', 'Анимация отключена настройкой уменьшенного движения. Показан статический постер.');
    } else {
      state('suspended', 'Анимация остановлена при деактивации. Нажмите «Повторить» после возврата.', decodedPoster);
    }
  }

  function prepareManualReplay() {
    if (!active) return;
    if (!animationsEnabled || reduced()) {
      lifecycleState();
      return;
    }
    state('stopped', 'Анимация готова к ручному запуску. Нажмите «Повторить».', true);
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
    if (overlay) overlay.hidden = true;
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

  async function verifyDisplayedPoster(requestId) {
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
      if (image.naturalWidth !== 512 || image.naturalHeight !== 512) {
        throw new Error('poster dimensions failed');
      }
      const posterUrl = new URL(originalSrc, baseUrl);
      const expectedPosterUrl = new URL(`./${binding.posterPath}`, baseUrl);
      if (posterUrl.origin !== expectedPosterUrl.origin || posterUrl.pathname !== expectedPosterUrl.pathname) {
        throw new Error('poster path failed');
      }
      if (typeof fetchImpl !== 'function') throw new Error('poster bytes unavailable');
      activeFetch = new AbortController();
      const response = await fetchImpl(posterUrl, { signal: activeFetch.signal, cache: 'force-cache' });
      if (requestId !== generation || !active || posterImage !== image) return false;
      if (!response?.ok || !/^image\/webp(?:\s*;|$)/i.test(response.headers?.get('content-type') ?? '')) {
        throw new Error('poster MIME failed');
      }
      const bytes = await response.arrayBuffer();
      if (requestId !== generation || !active || posterImage !== image) return false;
      const shaValid = await verifyPosterBytes(bytes, binding, cryptoRef);
      if (requestId !== generation || !active || posterImage !== image) return false;
      if (!shaValid) throw new Error('poster SHA failed');
      if (!BlobRef || !URLRef?.createObjectURL) throw new Error('verified poster URL unavailable');
      const candidateUrl = URLRef.createObjectURL(new BlobRef([bytes], { type: 'image/webp' }));
      if (requestId !== generation || !active || posterImage !== image) {
        URLRef.revokeObjectURL(candidateUrl);
        return false;
      }
      candidate = { image, url: candidateUrl, originalSrc, released: false };
      pendingPosterCandidate = candidate;
      image.src = candidateUrl;
      if (typeof image.decode === 'function') await image.decode();
      else if (!image.complete) throw new Error('verified poster decode failed');
      if (requestId !== generation || !active || posterImage !== image) {
        releasePendingPoster(candidate);
        return false;
      }
      if (image.naturalWidth !== 512 || image.naturalHeight !== 512
          || image.currentSrc !== candidate.url || image.src !== candidate.url) {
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
      if (error?.name !== 'AbortError' && requestId === generation) {
        state('error', 'Проверка постера не прошла; анимация не запущена.');
      }
      return false;
    } finally {
      if (requestId === generation) activeFetch = null;
    }
  }

  async function loadAndMount(requestId) {
    if (!active || requestId !== generation) return false;
    if (!canRun()) {
      lifecycleState();
      return false;
    }
    state('loading', 'Загружаю утверждённую SVG-сцену…', decodedPoster && !reducedMotionEnabled(matchMediaRef));
    let source = sourceCache.get(active.candidateId);
    if (!source) {
      if (typeof fetchImpl !== 'function') {
        state('error', 'SVG-сцена недоступна; оставлен статический постер.', decodedPoster);
        return false;
      }
      activeFetch = new AbortController();
      try {
        const response = await fetchImpl(new URL(`./${active.path}`, baseUrl), {
          signal: activeFetch.signal,
          cache: 'force-cache',
        });
        if (requestId !== generation || !active) return false;
        if (!response?.ok || !/^image\/svg\+xml(?:\s*;|$)/i.test(response.headers?.get('content-type') ?? '')) {
          state('error', 'SVG-сцена недоступна; оставлен статический постер.', decodedPoster);
          return false;
        }
        const bytes = await response.arrayBuffer();
        if (requestId !== generation || !active) return false;
        source = await verifySvgBytes(bytes, active, cryptoRef);
        if (requestId !== generation || !active) return false;
        if (!source) {
          state('error', 'Проверка SHA-256 SVG не прошла; оставлен статический постер.', decodedPoster);
          return false;
        }
        sourceCache.set(active.candidateId, source);
      } catch (error) {
        if (error?.name !== 'AbortError' && requestId === generation) {
          state('error', 'SVG-сцена не загрузилась; оставлен статический постер.', decodedPoster);
        }
        return false;
      } finally {
        if (requestId === generation) activeFetch = null;
      }
    }
    if (requestId !== generation || !active) return false;
    if (!canRun()) {
      lifecycleState();
      return false;
    }
    const root = parseApprovedSvgScene(source, active, ParserRef);
    if (!root || requestId !== generation) {
      state('error', 'SVG-разметка не прошла allowlist; оставлен статический постер.', decodedPoster);
      return false;
    }
    root.classList.add('is-playing');
    overlay.replaceChildren(globalThis.document.importNode(root, true));
    state('playing', 'Анимация воспроизводится.', decodedPoster);
    completionTimer = setTimer(() => {
      if (requestId !== generation || !active) return;
      state('complete', 'Анимация завершена; финальный кадр сохранён.', decodedPoster);
    }, active.transitionDurationMs + active.terminalHoldMs);
    return true;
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
    posterImage = image ?? null;
    if (stoppedCandidateId !== id) stoppedCandidateId = null;
    active = resolveApprovedSvgAnimation(id, animationManifest, staticManifest);
    if (!active) {
      posterImage = null;
      state('poster');
      return false;
    }
    if (!await verifyDisplayedPoster(requestId)) return false;
    if (requestId !== generation || !active) return false;
    if (!animationsEnabled || reduced() || !lifecycleAllowed()) {
      lifecycleState();
      return false;
    }
    if (stoppedCandidateId === id) {
      state('stopped', 'Анимация остановлена. Нажмите «Повторить», чтобы запустить её вручную.', true);
      return false;
    }
    if (!canRun()) {
      lifecycleState();
      return false;
    }
    state('delay', 'Постер декодирован. Анимация начнётся через 400 мс.', true);
    delayTimer = setTimer(() => {
      if (requestId === generation) void loadAndMount(requestId);
    }, active.autoplayDelayMs);
    return true;
  }

  function stop() {
    if (!active) return false;
    releasePendingPoster();
    generation += 1;
    stoppedCandidateId = active.candidateId;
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
      if (!await verifyDisplayedPoster(requestId) || requestId !== generation || !active) return;
      if (!canRun()) {
        lifecycleState();
        return;
      }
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

  function setEnabled(value) {
    animationsEnabled = Boolean(value);
    if (!animationsEnabled) {
      deactivate('disabled');
    } else if (active) {
      state('stopped', 'Анимации включены. Нажмите «Повторить», чтобы запустить вручную.', true);
    }
  }

  function clear() {
    releasePendingPoster();
    generation += 1;
    cancelPending();
    active = null;
    decodedPoster = false;
    posterVerified = false;
    posterImage = null;
    releasePosterUrl();
    clearOverlay();
    state('poster');
  }

  const motionQuery = typeof matchMediaRef === 'function' ? matchMediaRef('(prefers-reduced-motion: reduce)') : null;
  motionQuery?.addEventListener?.('change', (event) => {
    if (event.matches) deactivate('reduced-motion');
    else if (active) {
      state('stopped', 'Уменьшенное движение выключено. Нажмите «Повторить», чтобы запустить вручную.', true);
    }
  });

  return Object.freeze({ activate, clear, deactivate, replay, setDocumentVisible, setEnabled, setPageActive, setPlatformActive, stop });
}
