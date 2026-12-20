const rootPath = 'assets/animation-pilot/002c-b/v1';
const initialQuery = new URLSearchParams(location.search);
const byId = (id) => document.getElementById(id);
const media = byId('media');
const poster = byId('poster');
const overlay = byId('svg-overlay');
const select = byId('word-select');
const size = byId('size-select');
const enabled = byId('animation-enabled');
const quiz = byId('quiz-mode');
const reveal = byId('reveal-answer');
const replay = byId('replay');
const stop = byId('stop');
const status = byId('status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let index;
let active = null;
let posterReady = false;
let answerRevealed = true;
let explicitlyStopped = true;
let pageInactive = false;
let autoplayTimer = 0;
let generation = 0;
let requestController = null;

function clearAnimation() {
  generation += 1;
  clearTimeout(autoplayTimer);
  autoplayTimer = 0;
  requestController?.abort();
  requestController = null;
  overlay.replaceChildren();
  media.dataset.state = posterReady ? 'poster' : 'empty';
  updateControls();
}

function canAnimate() {
  return Boolean(active && posterReady && enabled.checked && !reducedMotion.matches
    && !document.hidden && !pageInactive && (!quiz.checked || answerRevealed));
}

function updateControls() {
  const running = media.dataset.state === 'playing';
  replay.disabled = !active || !posterReady || !canAnimate();
  stop.disabled = !running && !requestController;
}

function updateAnswer() {
  const hidden = quiz.checked && !answerRevealed;
  byId('lemma').hidden = hidden;
  byId('meaning').hidden = hidden;
  byId('lemma').setAttribute('aria-hidden', String(hidden));
  byId('meaning').setAttribute('aria-hidden', String(hidden));
  poster.alt = hidden ? 'Иллюстрация, ответ скрыт' : active ? `${active.lemma}: ${active.meaningRu}` : '';
  reveal.hidden = !quiz.checked || answerRevealed;
  if (!hidden && posterReady && !explicitlyStopped) scheduleAutoplay();
  updateControls();
}

function scheduleAutoplay() {
  clearTimeout(autoplayTimer);
  if (!canAnimate() || explicitlyStopped) return;
  const token = generation;
  autoplayTimer = window.setTimeout(() => {
    autoplayTimer = 0;
    mountScene(token);
  }, 400);
}

async function mountScene(token) {
  if (token !== generation || !canAnimate() || !active) return;
  const controller = new AbortController();
  requestController = controller;
  media.dataset.state = 'loading';
  status.textContent = 'Загружается локальная SVG-сцена…';
  updateControls();
  try {
    const response = await fetch(`/${active.candidatePath}`, { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) throw new Error(`SVG request failed (${response.status})`);
    const text = await response.text();
    if (token !== generation || !canAnimate()) return;
    const documentSvg = new DOMParser().parseFromString(text, 'image/svg+xml');
    const svg = documentSvg.documentElement;
    if (svg.localName !== 'svg' || documentSvg.querySelector('parsererror') || svg.dataset.sceneId !== active.sceneId) {
      throw new Error('SVG scene identity or XML is invalid');
    }
    const mounted = document.importNode(svg, true);
    mounted.classList.add('is-playing');
    overlay.replaceChildren(mounted);
    media.dataset.state = 'playing';
    status.textContent = 'Воспроизводится одна локальная candidate-сцена.';
  } catch (error) {
    if (error.name !== 'AbortError' && token === generation) {
      overlay.replaceChildren();
      media.dataset.state = 'poster';
      status.textContent = 'SVG не загрузилась. Показан утверждённый статический постер.';
    }
  } finally {
    if (token === generation) {
      requestController = null;
      updateControls();
    }
  }
}

async function loadPoster() {
  const token = generation;
  posterReady = false;
  media.dataset.state = 'empty';
  poster.removeAttribute('src');
  overlay.replaceChildren();
  status.textContent = 'Загружается утверждённый статический постер…';
  poster.src = `/${active.posterPath}`;
  try {
    await poster.decode();
    if (token !== generation || !active) return;
    posterReady = true;
    media.dataset.state = 'poster';
    status.textContent = 'Постер декодирован; автостарт доступен после задержки 400 мс.';
    if (!explicitlyStopped) scheduleAutoplay();
  } catch {
    if (token === generation) {
      posterReady = false;
      media.dataset.state = 'error';
      status.textContent = 'Постер не загрузился; движение отключено.';
    }
  }
  updateControls();
}

function selectCandidate(id) {
  clearAnimation();
  active = index.entries.find((entry) => entry.candidateId === id) ?? null;
  posterReady = false;
  explicitlyStopped = false;
  answerRevealed = !quiz.checked;
  byId('lemma').textContent = active?.lemma ?? '';
  byId('meaning').textContent = active?.meaningRu ?? '';
  updateAnswer();
  if (!active || document.hidden || pageInactive) return;
  loadPoster();
}

function stopByUser() {
  explicitlyStopped = true;
  clearAnimation();
  status.textContent = posterReady ? 'Остановлено. Показан утверждённый статический постер.' : 'Остановлено.';
}

async function replayByUser() {
  if (!active || !posterReady || !canAnimate()) return;
  clearAnimation();
  explicitlyStopped = false;
  status.textContent = 'Повтор запускается с состояния утверждённого постера.';
  await mountScene(generation);
}

select.addEventListener('change', () => selectCandidate(select.value));
size.addEventListener('change', () => media.style.setProperty('--display-size', `${size.value}px`));
enabled.addEventListener('change', () => {
  if (!enabled.checked) stopByUser();
  else updateControls();
});
quiz.addEventListener('change', () => {
  answerRevealed = !quiz.checked;
  if (!answerRevealed) {
    explicitlyStopped = true;
    clearAnimation();
  }
  updateAnswer();
});
reveal.addEventListener('click', () => {
  answerRevealed = true;
  updateAnswer();
});
replay.addEventListener('click', replayByUser);
stop.addEventListener('click', stopByUser);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pageInactive = true;
    explicitlyStopped = true;
    clearAnimation();
  }
  updateControls();
});
window.addEventListener('pagehide', () => {
  pageInactive = true;
  explicitlyStopped = true;
  clearAnimation();
});
window.addEventListener('pageshow', () => {
  pageInactive = false;
  updateControls();
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    explicitlyStopped = true;
    clearAnimation();
  }
  updateControls();
});

index = await fetch(`/${rootPath}/candidate-index.json`, { cache: 'no-store' }).then(async (response) => {
  if (!response.ok) throw new Error(`candidate index load failed: ${response.status}`);
  return response.json();
});
if (index.status !== 'reviewed sources; exact candidates approved and imported separately') throw new Error('candidate index is not dev-only');
media.style.setProperty('--display-size', `${size.value}px`);
if (initialQuery.has('quiz')) quiz.checked = true;
selectCandidate(select.value);
