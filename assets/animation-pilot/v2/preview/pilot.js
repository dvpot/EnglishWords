import { animationTiming, mountTrustedScene } from './scenes.js';

const byId = (id) => document.getElementById(id);
const manifestResponse = await fetch('/assets/animation-pilot/v2/manifest.json', { cache: 'no-store' });
if (!manifestResponse.ok) throw new Error(`pilot manifest load failed: ${manifestResponse.status}`);
const manifest = await manifestResponse.json();
const entries = new Map(manifest.entries.map((entry) => [entry.id, entry]));
const wordSelect = byId('word-select');
const sizeSelect = byId('size-select');
const modeSelect = byId('mode-select');
const animationEnabled = byId('animation-enabled');
const quizMode = byId('quiz-mode');
const revealAnswerButton = byId('reveal-answer');
const media = byId('media');
const poster = byId('poster');
const animation = byId('animation');
const spriteViewport = byId('sprite-viewport');
const spriteImage = byId('sprite-image');
const overlay = byId('svg-overlay');
const placeholder = byId('artwork-placeholder');
const status = byId('status');
const pauseButton = byId('pause');
const replayButton = byId('replay');
const stopButton = byId('stop');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let activeEntry = null;
let autoTimer = 0;
let motionTimer = 0;
let animationFrame = 0;
let generation = 0;
let explicitlyStopped = true;
let pageInactive = false;
let posterReady = false;
let answerRevealed = true;
let activeScene = null;

const isPageVisible = () => !document.hidden && !pageInactive;
const hasAnswer = () => !quizMode.checked || answerRevealed;
const animationModes = () => ({
  'animated-webp': Boolean(activeEntry?.prototypes?.raster?.length),
  'css-sprite': Boolean(activeEntry?.prototypes?.sprite),
  'trusted-svg': Boolean(activeEntry?.prototypes?.composition),
});
const currentModeSupported = () => Boolean(animationModes()[modeSelect.value]);
const canAnimate = () => Boolean(activeEntry && posterReady && currentModeSupported()
  && animationEnabled.checked && !reducedMotion.matches && isPageVisible() && hasAnswer());

function posterUrl(path) {
  const local = path.startsWith('app/public/') ? path.slice('app/public/'.length) : path;
  return `/${local}`;
}

function setOptionLabels(hidden) {
  for (const [index, option] of [...wordSelect.options].entries()) {
    const entry = entries.get(option.value);
    option.textContent = hidden ? `Карточка ${index + 1}` : `${entry.lemma} — ${entry.meaningRu}`;
  }
  wordSelect.setAttribute('aria-label', hidden ? 'Выбрать карточку' : 'Выбрать слово');
  byId('word-label').firstChild.textContent = hidden ? 'Карточка для проверки' : 'Слово';
}

function updateAnswerVisibility() {
  const hidden = quizMode.checked && !answerRevealed;
  for (const id of ['lemma', 'meaning']) {
    const answer = byId(id);
    answer.hidden = hidden;
    answer.setAttribute('aria-hidden', String(hidden));
  }
  revealAnswerButton.hidden = !quizMode.checked || answerRevealed;
  if (activeEntry) poster.alt = hidden ? 'Иллюстрация, ответ скрыт' : `${activeEntry.lemma}: ${activeEntry.meaningRu}`;
  setOptionLabels(hidden);
  setControlAvailability();
}

function setControlAvailability() {
  const supported = Boolean(activeEntry?.status === 'candidate-animation' && canAnimate());
  const running = ['animated-webp', 'css-sprite', 'trusted-svg'].includes(media.dataset.state);
  pauseButton.disabled = !supported || !running;
  stopButton.disabled = !supported || !running;
  replayButton.disabled = !supported;
}

function preferredRaster(entry) {
  const requiredPixels = Number(sizeSelect.value) * (window.devicePixelRatio || 1);
  return entry.prototypes.raster.find((variant) => variant.width >= requiredPixels)
    ?? entry.prototypes.raster.at(-1);
}

function updateSize() {
  media.style.setProperty('--display-size', `${sizeSelect.value}px`);
}

function clearMotion() {
  clearTimeout(autoTimer);
  clearTimeout(motionTimer);
  cancelAnimationFrame(animationFrame);
  autoTimer = 0;
  motionTimer = 0;
  animationFrame = 0;
  generation += 1;
  animation.onerror = null;
  animation.removeAttribute('src');
  spriteImage.onerror = null;
  spriteImage.removeAttribute('src');
  spriteImage.style.removeProperty('--motion-duration');
  spriteImage.style.removeProperty('animation');
  activeScene?.destroy();
  activeScene = null;
  overlay.replaceChildren();
  media.dataset.loop = 'false';
  media.dataset.state = activeEntry?.poster ? 'poster' : 'empty';
  setControlAvailability();
}

function showPosterState(message = '') {
  clearMotion();
  status.textContent = message;
}

function callbackIsCurrent(runId, entryId) {
  return runId === generation && activeEntry?.id === entryId;
}

function stopForLoadFailure(runId, entryId, message) {
  if (!callbackIsCurrent(runId, entryId)) return;
  clearMotion();
  status.textContent = message;
  media.dataset.state = 'poster';
}

function scheduleAutoplay() {
  clearTimeout(autoTimer);
  autoTimer = 0;
  if (!activeEntry || activeEntry.status !== 'candidate-animation' || !posterReady
      || !animationEnabled.checked || reducedMotion.matches || !isPageVisible()
      || explicitlyStopped || !hasAnswer() || !currentModeSupported()) return;
  const entryId = activeEntry.id;
  const scheduledGeneration = generation;
  autoTimer = window.setTimeout(() => {
    autoTimer = 0;
    if (document.hidden || !isPageVisible() || explicitlyStopped
        || !callbackIsCurrent(scheduledGeneration, entryId)) return;
    void startMotion();
  }, animationTiming.autoplayDelayMs);
}

async function startMotion() {
  if (!canAnimate() || activeEntry?.status !== 'candidate-animation') return;
  clearMotion();
  const entry = activeEntry;
  const entryId = entry.id;
  const runId = generation;
  const mode = modeSelect.value;
  status.textContent = '';

  if (document.hidden || !isPageVisible() || !hasAnswer()) return;

  if (mode === 'trusted-svg') {
    const duration = entry.prototypes.raster[0].durationMs;
    const transitionDuration = entry.prototypes.raster[0].transitionDurationMs;
    const startedAt = performance.now();
    activeScene = mountTrustedScene(entry.prototypes.composition.sceneId, overlay);
    const update = (now) => {
      if (!callbackIsCurrent(runId, entryId) || document.hidden || !isPageVisible()) return;
      const elapsed = Math.max(0, now - startedAt);
      activeScene?.render(Math.min(1, elapsed / transitionDuration));
      media.dataset.state = 'trusted-svg';
      if (elapsed < duration) animationFrame = requestAnimationFrame(update);
    };
    media.dataset.state = 'trusted-svg';
    setControlAvailability();
    animationFrame = requestAnimationFrame(update);
    return;
  }

  if (mode === 'css-sprite') {
    const sprite = entry.prototypes.sprite;
    const onFailure = () => stopForLoadFailure(runId, entryId, 'Кадры не загрузились. Показан исходный постер.');
    spriteImage.onerror = onFailure;
    spriteImage.src = posterUrl(sprite.path);
    try {
      await spriteImage.decode();
      if (!callbackIsCurrent(runId, entryId) || document.hidden || !isPageVisible()) return;
      const spriteDuration = sprite.frameDurationsMs.reduce((sum, value) => sum + value, 0);
      spriteImage.style.setProperty('--motion-duration', `${spriteDuration}ms`);
      media.dataset.loop = String(sprite.loopCount === 0);
      media.dataset.state = 'css-sprite';
      if (sprite.loopCount !== 0) {
        motionTimer = window.setTimeout(() => {
          if (callbackIsCurrent(runId, entryId)) motionTimer = 0;
        }, sprite.frameDurationsMs.reduce((sum, value) => sum + value, 0));
      }
      setControlAvailability();
    } catch {
      onFailure();
    }
    return;
  }

  const variant = preferredRaster(entry);
  const onFailure = () => stopForLoadFailure(runId, entryId, 'Анимация не загрузилась. Показан исходный постер.');
  animation.onerror = onFailure;
  animation.src = posterUrl(variant.path);
  try {
    await animation.decode();
    if (!callbackIsCurrent(runId, entryId) || document.hidden || !isPageVisible()) return;
    media.dataset.state = 'animated-webp';
    setControlAvailability();
    if (variant.loopCount !== 0) {
      motionTimer = window.setTimeout(() => {
        if (callbackIsCurrent(runId, entryId)) motionTimer = 0;
      }, variant.durationMs);
    }
  } catch {
    onFailure();
  }
}

function applySupportedModes(entry) {
  const supported = animationModes();
  for (const option of modeSelect.options) option.hidden = !supported[option.value];
  if (!supported[modeSelect.value]) modeSelect.value = supported['animated-webp'] ? 'animated-webp'
    : supported['css-sprite'] ? 'css-sprite' : supported['trusted-svg'] ? 'trusted-svg' : 'animated-webp';
  modeSelect.disabled = entry.status !== 'candidate-animation';
}

function loadEntry(id, { userSelected = false } = {}) {
  clearMotion();
  activeEntry = entries.get(id) ?? null;
  explicitlyStopped = !userSelected;
  answerRevealed = !quizMode.checked;
  posterReady = false;
  placeholder.hidden = true;
  poster.removeAttribute('src');
  media.dataset.state = 'empty';

  if (!activeEntry) {
    status.textContent = 'Кандидат не найден в пилотном manifest.';
    setControlAvailability();
    return;
  }
  byId('lemma').textContent = activeEntry.lemma;
  byId('meaning').textContent = activeEntry.meaningRu;
  applySupportedModes(activeEntry);
  updateAnswerVisibility();
  updateSize();
  wordSelect.value = id;

  if (!activeEntry.poster) {
    placeholder.hidden = false;
    media.dataset.state = 'empty';
    status.textContent = 'Для этого кандидата artwork пока отсутствует.';
    setControlAvailability();
    return;
  }

  const expectedGeneration = generation;
  poster.onerror = () => {
    if (!callbackIsCurrent(expectedGeneration, id)) return;
    poster.removeAttribute('src');
    placeholder.hidden = false;
    media.dataset.state = 'empty';
    status.textContent = 'Постер недоступен. Показана текстовая заглушка.';
    setControlAvailability();
  };
  poster.onload = () => {
    if (!callbackIsCurrent(expectedGeneration, id)) return;
    posterReady = true;
    if (activeEntry.status === 'static-only' || activeEntry.status === 'rejected-static-only'
        || activeEntry.status === 'candidate-static-only' || activeEntry.status === 'superseded-static-candidate') {
      status.textContent = activeEntry.status === 'rejected-static-only'
        ? 'Для этой карточки показан статический постер.'
        : 'Дополнительная динамика в этом пилоте не используется.';
    }
    if (userSelected && activeEntry.status === 'candidate-animation') scheduleAutoplay();
    setControlAvailability();
  };
  poster.alt = hasAnswer() ? `${activeEntry.lemma}: ${activeEntry.meaningRu}` : 'Иллюстрация, ответ скрыт';
  poster.src = posterUrl(activeEntry.poster.path);
  media.dataset.state = 'poster';
  setControlAvailability();
}

pauseButton.addEventListener('click', () => {
  explicitlyStopped = true;
  showPosterState('Для этого формата пауза возвращает к статическому постеру. Нажмите «Повторить», чтобы запустить заново.');
});

stopButton.addEventListener('click', () => {
  explicitlyStopped = true;
  showPosterState('Остановлено. Автовоспроизведение не возобновится без действия пользователя.');
});

replayButton.addEventListener('click', () => {
  explicitlyStopped = false;
  void startMotion();
});

revealAnswerButton.addEventListener('click', () => {
  answerRevealed = true;
  updateAnswerVisibility();
  explicitlyStopped = false;
  status.textContent = 'Ответ раскрыт.';
  scheduleAutoplay();
});

wordSelect.addEventListener('change', () => loadEntry(wordSelect.value, { userSelected: true }));
modeSelect.addEventListener('change', () => {
  if (activeEntry?.status === 'candidate-animation' && !explicitlyStopped) {
    if (['animated-webp', 'css-sprite', 'trusted-svg'].includes(media.dataset.state)) showPosterState('');
    explicitlyStopped = false;
    scheduleAutoplay();
  }
});
sizeSelect.addEventListener('change', () => {
  updateSize();
  if (activeEntry?.status === 'candidate-animation' && !explicitlyStopped
      && ['animated-webp', 'css-sprite', 'trusted-svg'].includes(media.dataset.state)) {
    void startMotion();
  }
});
animationEnabled.addEventListener('change', () => {
  if (!animationEnabled.checked) {
    explicitlyStopped = true;
    showPosterState('Анимация отключена настройкой.');
  } else {
    explicitlyStopped = false;
    scheduleAutoplay();
  }
});

quizMode.addEventListener('change', () => {
  answerRevealed = !quizMode.checked;
  updateAnswerVisibility();
  if (quizMode.checked) {
    explicitlyStopped = true;
    showPosterState('Режим проверки: ответ и движение скрыты до раскрытия.');
  } else {
    explicitlyStopped = false;
    status.textContent = '';
    scheduleAutoplay();
  }
});

function stopOnInactivePage() {
  if (document.hidden || pageInactive) {
    explicitlyStopped = true;
    showPosterState('Страница скрыта или неактивна. Показан постер.');
  } else setControlAvailability();
}

document.addEventListener('visibilitychange', stopOnInactivePage);
window.addEventListener('pagehide', () => { pageInactive = true; stopOnInactivePage(); });
window.addEventListener('pageshow', () => { pageInactive = false; setControlAvailability(); });
window.addEventListener('ew:deactivated', () => { pageInactive = true; stopOnInactivePage(); });
window.addEventListener('ew:activated', () => { pageInactive = false; setControlAvailability(); });
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    explicitlyStopped = true;
    showPosterState('Системная настройка уменьшения движения включена.');
  } else setControlAvailability();
});

const requestedId = new URLSearchParams(location.search).get('id');
loadEntry(entries.has(requestedId) ? requestedId : wordSelect.value, { userSelected: true });
window.__animationPilot = {
  get state() { return media.dataset.state; },
  get id() { return activeEntry?.id ?? null; },
  get explicitlyStopped() { return explicitlyStopped; },
  get generation() { return generation; },
  get pageInactive() { return pageInactive; },
  get visible() { return isPageVisible(); },
};
