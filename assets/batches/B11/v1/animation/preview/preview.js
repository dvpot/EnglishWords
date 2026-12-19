const root = '/assets/batches/B11/v1/';
const manifestUrl = `${root}animation/manifest.json`;
const manifest = await fetch(manifestUrl).then((response) => {
  if (!response.ok) throw new Error(`manifest load failed: ${response.status}`);
  return response.json();
});
const entries = new Map(manifest.entries.map((entry) => [entry.id, entry]));
const media = document.querySelector('#media');
const status = document.querySelector('#status');
const candidateSelect = document.querySelector('#candidate');
const enabled = document.querySelector('#enabled');
const active = document.querySelector('#active');
const quiz = document.querySelector('#quiz');
const reveal = document.querySelector('#reveal');
const stop = document.querySelector('#stop');
const replay = document.querySelector('#replay');
const resources = document.querySelector('#resources');
const query = new URLSearchParams(location.search);
if (query.has('css')) {
  const css = Number(query.get('css'));
  if (Number.isFinite(css) && css >= 100 && css <= 512) {
    media.style.width = `${css}px`;
    media.style.height = `${css}px`;
  }
}
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let selectedId = query.get('id') || candidateSelect.value;
let quizRevealed = false;
let stoppedByUser = false;
let blockedAfterInterruption = false;
let state = 'poster';
let autoplayTimer = null;
let completionTimer = null;
let replayCounter = 0;
let imageSequence = 0;

function candidate() {
  return entries.get(selectedId);
}

function variantFor(entry) {
  const box = media.getBoundingClientRect();
  const target = Math.max(box.width, box.height) * devicePixelRatio;
  const width = target <= 512 ? 512 : target <= 768 ? 768 : 1024;
  return entry.prototypes.raster.find((variant) => variant.width === width);
}

function setState(next, message) {
  state = next;
  status.textContent = message;
  window.__b11Preview = {
    id: selectedId,
    state,
    selectedRaster: variantFor(candidate())?.path ?? null,
    activeAnimationCount: state === 'playing' ? 1 : 0,
  };
}

function canAutoplay() {
  return enabled.checked && active.checked && (!quiz.checked || quizRevealed)
    && !motionPreference.matches && document.visibilityState === 'visible'
    && !window.__forceHidden && !stoppedByUser && !blockedAfterInterruption;
}

function cancelTimers() {
  if (autoplayTimer !== null) clearTimeout(autoplayTimer);
  if (completionTimer !== null) clearTimeout(completionTimer);
  autoplayTimer = null;
  completionTimer = null;
}

function posterUrl(entry) {
  return `/${entry.poster.path}?poster=${imageSequence}`;
}

function showPoster(message = 'Static poster fallback') {
  cancelTimers();
  imageSequence += 1;
  media.src = posterUrl(candidate());
  media.alt = `${candidate().lemma} · static poster`;
  setState('poster', message);
}

async function startAnimation({ userAction = false } = {}) {
  const entry = candidate();
  if (!entry || !enabled.checked || !active.checked || (quiz.checked && !quizRevealed)
      || motionPreference.matches || document.visibilityState !== 'visible' || window.__forceHidden) {
    showPoster('Static poster fallback');
    return false;
  }
  if (userAction) {
    stoppedByUser = false;
    blockedAfterInterruption = false;
  } else if (!canAutoplay()) return false;
  cancelTimers();
  const raster = variantFor(entry);
  replayCounter += 1;
  media.src = `/${raster.path}?play=${replayCounter}`;
  media.alt = `${entry.lemma} · Animated WebP candidate`;
  setState('playing', 'Animation is playing; the static poster remains the fallback.');
  completionTimer = setTimeout(() => setState('complete', 'One-shot motion complete; final frame held.'), raster.durationMs);
  return true;
}

async function loadPosterAndSchedule() {
  cancelTimers();
  selectedId = candidateSelect.value = selectedId;
  const entry = candidate();
  imageSequence += 1;
  media.src = posterUrl(entry);
  media.alt = `${entry.lemma} · static poster fallback`;
  await media.decode();
  setState('poster', 'Static poster decoded.');
  if (quiz.checked && !quizRevealed) {
    reveal.hidden = false;
    return;
  }
  reveal.hidden = true;
  if (canAutoplay()) autoplayTimer = setTimeout(() => startAnimation(), manifest.playback.autoplayDelayMs);
}

function interrupt(message) {
  blockedAfterInterruption = true;
  showPoster(message);
}

candidateSelect.value = selectedId;
if (!entries.has(selectedId)) selectedId = candidateSelect.value;
if (query.get('quiz') === '1') quiz.checked = true;
quizRevealed = false;

candidateSelect.addEventListener('change', async () => {
  selectedId = candidateSelect.value;
  stoppedByUser = false;
  blockedAfterInterruption = false;
  await loadPosterAndSchedule();
});
enabled.addEventListener('change', () => enabled.checked ? loadPosterAndSchedule() : interrupt('Animation disabled; static poster shown.'));
active.addEventListener('change', () => active.checked ? blockedAfterInterruption = true : interrupt('Card inactive; static poster shown.'));
quiz.addEventListener('change', () => {
  quizRevealed = false;
  reveal.hidden = !quiz.checked;
  if (quiz.checked) interrupt('Quiz mode before reveal; static poster shown.');
  else loadPosterAndSchedule();
});
reveal.addEventListener('click', async () => {
  quizRevealed = true;
  reveal.hidden = true;
  if (!stoppedByUser) blockedAfterInterruption = false;
  if (canAutoplay()) autoplayTimer = setTimeout(() => startAnimation(), manifest.playback.autoplayDelayMs);
});
stop.addEventListener('click', () => {
  stoppedByUser = true;
  showPoster('Stopped by user; static poster shown.');
});
replay.addEventListener('click', () => startAnimation({ userAction: true }));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || window.__forceHidden) interrupt('Page hidden; static poster shown.');
  else blockedAfterInterruption = true;
});
motionPreference.addEventListener('change', () => {
  if (motionPreference.matches) interrupt('Reduced motion; static poster shown.');
});

await loadPosterAndSchedule();
