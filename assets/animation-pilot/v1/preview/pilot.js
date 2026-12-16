import { animationTiming, createSceneSvg } from './scenes.js';

const byId = (id) => document.getElementById(id);
const manifestResponse = await fetch('/assets/animation-pilot/v1/manifest.json', { cache: 'no-store' });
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
const overlay = byId('svg-overlay');
const placeholder = byId('artwork-placeholder');
const status = byId('status');
const pauseButton = byId('pause');
const replayButton = byId('replay');
const stopButton = byId('stop');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let activeEntry = null;
let autoTimer = 0;
let frameTimer = 0;
let generation = 0;
let explicitlyStopped = false;
let pageInactive = false;
let posterReady = false;
let answerRevealed = true;

function clearMotion() {
  clearTimeout(autoTimer);
  clearInterval(frameTimer);
  autoTimer = 0;
  frameTimer = 0;
  generation += 1;
  animation.removeAttribute('src');
  overlay.replaceChildren();
  media.dataset.state = activeEntry?.poster ? 'poster' : 'empty';
  setControlAvailability();
}

function setControlAvailability() {
  const canAnimate = activeEntry?.status === 'animated' && animationEnabled.checked && !reducedMotion.matches && !pageInactive && (!quizMode.checked || answerRevealed);
  pauseButton.disabled = !canAnimate;
  replayButton.disabled = !canAnimate;
  stopButton.disabled = !canAnimate;
}

function updateAnswerVisibility() {
  const hidden = quizMode.checked && !answerRevealed;
  for (const id of ['lemma', 'meaning']) {
    const answer = byId(id);
    answer.classList.toggle('answer-hidden', hidden);
    answer.setAttribute('aria-hidden', String(hidden));
  }
  revealAnswerButton.hidden = !quizMode.checked || answerRevealed;
  setControlAvailability();
}

function preferredVariant(entry) {
  const requiredPixels = Number(sizeSelect.value) * (window.devicePixelRatio || 1);
  return entry.prototypes.raster.find((variant) => variant.width >= requiredPixels)
    ?? entry.prototypes.raster.at(-1);
}

function updateSize() {
  media.style.setProperty('--display-size', `${sizeSelect.value}px`);
}

function showPosterState(message = '') {
  clearMotion();
  status.textContent = message;
}

async function startMotion({ immediate = false } = {}) {
  if (!activeEntry || activeEntry.status !== 'animated' || !posterReady || (quizMode.checked && !answerRevealed)) return;
  if (!animationEnabled.checked || reducedMotion.matches || pageInactive) return;
  clearMotion();
  const runId = generation;
  const mode = modeSelect.value;
  status.textContent = '';

  if (mode === 'svg-scene') {
    const cycleStarted = performance.now();
    const updateFrame = () => {
      if (runId !== generation) return;
      const elapsed = (performance.now() - cycleStarted) % (animationTiming.motionDurationMs + animationTiming.cyclePauseMs);
      if (elapsed < animationTiming.motionDurationMs) {
        const progress = elapsed / animationTiming.motionDurationMs;
        overlay.innerHTML = createSceneSvg(activeEntry.prototypes.composition.scene, progress);
      } else overlay.replaceChildren();
      media.dataset.state = 'svg-scene';
    };
    updateFrame();
    frameTimer = window.setInterval(updateFrame, 1000 / animationTiming.framesPerSecond);
    setControlAvailability();
    return;
  }

  const variant = preferredVariant(activeEntry);
  const onFailure = () => {
    if (runId !== generation) return;
    clearMotion();
    status.textContent = 'Анимация не загрузилась. Показан утверждённый постер.';
    media.dataset.state = 'poster';
  };
  animation.onerror = onFailure;
  animation.src = `/${variant.path}`;
  try {
    await animation.decode();
    if (runId !== generation) return;
    media.dataset.state = 'animated-webp';
    setControlAvailability();
  } catch {
    onFailure();
  }
  if (immediate) status.textContent = '';
}

function scheduleAutoplay() {
  clearTimeout(autoTimer);
  if (!activeEntry || activeEntry.status !== 'animated' || !posterReady || (quizMode.checked && !answerRevealed)) return;
  if (!animationEnabled.checked || reducedMotion.matches || pageInactive || explicitlyStopped) return;
  autoTimer = window.setTimeout(() => { void startMotion(); }, manifest.timing.autoplayDelayMs);
}

function loadEntry(id, { userSelected = false } = {}) {
  clearMotion();
  activeEntry = entries.get(id) ?? null;
  explicitlyStopped = !userSelected;
  answerRevealed = !quizMode.checked;
  placeholder.hidden = true;
  posterReady = false;
  poster.removeAttribute('src');
  animation.removeAttribute('src');
  overlay.replaceChildren();
  media.dataset.state = 'empty';

  if (!activeEntry) {
    status.textContent = 'Кандидат не найден в пилотном manifest.';
    return;
  }
  byId('lemma').textContent = activeEntry.lemma;
  byId('meaning').textContent = activeEntry.meaningRu;
  updateAnswerVisibility();
  poster.alt = `${activeEntry.lemma}: ${activeEntry.meaningRu}`;
  updateSize();
  wordSelect.value = id;

  if (!activeEntry.poster) {
    placeholder.hidden = false;
    media.dataset.state = 'empty';
    status.textContent = 'Для этого кандидата artwork пока отсутствует.';
    setControlAvailability();
    return;
  }

  poster.onerror = () => {
    poster.removeAttribute('src');
    placeholder.hidden = false;
    media.dataset.state = 'empty';
    status.textContent = 'Постер недоступен. Показана текстовая заглушка.';
    setControlAvailability();
  };
  poster.onload = () => {
    if (activeEntry?.id !== id) return;
    posterReady = true;
    if (activeEntry?.id === id && activeEntry.status === 'static-only') status.textContent = 'Статический постер: дополнительная динамика не рекомендована.';
    if (userSelected && activeEntry.status === 'animated') scheduleAutoplay();
  };
  poster.src = `/${activeEntry.poster.path}`;
  media.dataset.state = 'poster';
  setControlAvailability();
}

pauseButton.addEventListener('click', () => {
  explicitlyStopped = true;
  showPosterState('Пауза: показан статический постер. Нажмите «Повторить», чтобы запустить движение.');
});

stopButton.addEventListener('click', () => {
  explicitlyStopped = true;
  showPosterState('Остановлено. Автовоспроизведение не возобновится без действия пользователя.');
});

replayButton.addEventListener('click', () => {
  explicitlyStopped = false;
  void startMotion({ immediate: true });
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
  if (activeEntry?.status === 'animated' && !explicitlyStopped) {
    clearMotion();
    scheduleAutoplay();
  }
});
sizeSelect.addEventListener('change', () => {
  updateSize();
  if (activeEntry?.status === 'animated' && media.dataset.state !== 'poster' && media.dataset.state !== 'empty') {
    explicitlyStopped = false;
    void startMotion({ immediate: true });
  }
});
animationEnabled.addEventListener('change', () => {
  setControlAvailability();
  if (!animationEnabled.checked) showPosterState('Анимация отключена настройкой.');
  else {
    explicitlyStopped = false;
    scheduleAutoplay();
  }
});

quizMode.addEventListener('change', () => {
  answerRevealed = !quizMode.checked;
  updateAnswerVisibility();
  if (quizMode.checked) {
    explicitlyStopped = true;
    showPosterState('Режим проверки: движение остановлено до раскрытия ответа.');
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
  }
}
document.addEventListener('visibilitychange', stopOnInactivePage);
window.addEventListener('pagehide', () => { pageInactive = true; stopOnInactivePage(); });
window.addEventListener('pageshow', () => { pageInactive = false; setControlAvailability(); });
window.addEventListener('ew:deactivated', () => { pageInactive = true; stopOnInactivePage(); });
window.addEventListener('ew:activated', () => { pageInactive = false; setControlAvailability(); });
reducedMotion.addEventListener('change', () => {
  setControlAvailability();
  if (reducedMotion.matches) {
    explicitlyStopped = true;
    showPosterState('Системная настройка уменьшения движения включена.');
  }
});

const requestedId = new URLSearchParams(location.search).get('id');
loadEntry(entries.has(requestedId) ? requestedId : wordSelect.value, { userSelected: true });
window.__animationPilot = {
  get state() { return media.dataset.state; },
  get id() { return activeEntry?.id ?? null; },
  get explicitlyStopped() { return explicitlyStopped; },
  get pageInactive() { return pageInactive; },
};
