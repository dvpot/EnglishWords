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
  baseUrl = globalThis.document?.baseURI ?? 'http://localhost/',
  setTimer = globalThis.setTimeout,
  clearTimer = globalThis.clearTimeout,
} = {}) {
  let active = null;
  let generation = 0;
  let delayTimer = null;
  let completionTimer = null;
  let activeFetch = null;
  let decodedPoster = false;
  const sourceCache = new Map();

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

  async function loadAndMount(requestId) {
    if (!active || requestId !== generation) return false;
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
    if (requestId !== generation || !active || reducedMotionEnabled(matchMediaRef)) return false;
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

  async function activate(id, posterImage) {
    generation += 1;
    const requestId = generation;
    cancelPending();
    clearOverlay();
    decodedPoster = false;
    active = resolveApprovedSvgAnimation(id, animationManifest, staticManifest);
    if (!active) {
      state('poster');
      return false;
    }
    if (reducedMotionEnabled(matchMediaRef)) {
      state('reduced-motion', 'Анимация отключена настройкой уменьшенного движения. Показан статический постер.');
      return false;
    }
    if (!posterImage || typeof posterImage.decode !== 'function') {
      if (!posterImage?.complete || posterImage.naturalWidth !== 512) {
        state('error', 'Постер не декодирован; анимация не запущена.');
        return false;
      }
    } else {
      try {
        await posterImage.decode();
      } catch {
        if (requestId === generation) state('error', 'Постер не декодирован; анимация не запущена.');
        return false;
      }
    }
    if (requestId !== generation || !active || reducedMotionEnabled(matchMediaRef)) return false;
    if (posterImage.naturalWidth !== 512 || posterImage.naturalHeight !== 512) {
      state('error', 'Размер постера не прошёл проверку; анимация не запущена.');
      return false;
    }
    decodedPoster = true;
    state('delay', 'Постер декодирован. Анимация начнётся через 400 мс.', true);
    delayTimer = setTimer(() => {
      if (requestId === generation) void loadAndMount(requestId);
    }, active.autoplayDelayMs);
    return true;
  }

  function stop() {
    if (!active) return false;
    generation += 1;
    cancelPending();
    clearOverlay();
    state('stopped', 'Анимация остановлена. Нажмите «Повторить», чтобы запустить её вручную.', decodedPoster);
    return true;
  }

  function replay() {
    if (!active || !decodedPoster || reducedMotionEnabled(matchMediaRef)) return false;
    generation += 1;
    const requestId = generation;
    cancelPending();
    clearOverlay();
    void loadAndMount(requestId);
    return true;
  }

  function deactivate(reason = 'inactive') {
    if (!active) return false;
    generation += 1;
    cancelPending();
    clearOverlay();
    const reduced = reason === 'reduced-motion' || reducedMotionEnabled(matchMediaRef);
    state(reduced ? 'reduced-motion' : 'suspended', reduced
      ? 'Анимация отключена настройкой уменьшенного движения. Показан статический постер.'
      : 'Анимация остановлена при деактивации. Нажмите «Повторить» после возврата.', decodedPoster && !reduced);
    return true;
  }

  function clear() {
    generation += 1;
    cancelPending();
    active = null;
    decodedPoster = false;
    clearOverlay();
    state('poster');
  }

  const motionQuery = typeof matchMediaRef === 'function' ? matchMediaRef('(prefers-reduced-motion: reduce)') : null;
  motionQuery?.addEventListener?.('change', (event) => {
    if (event.matches) deactivate('reduced-motion');
  });

  return Object.freeze({ activate, clear, deactivate, replay, stop });
}
