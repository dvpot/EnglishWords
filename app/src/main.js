import { catalog, manifest } from './content.js';
import { approvedAssetPath, isCurrentImageRequest, pickEntry, toCard } from './engine.js';
import { hasProgressEndpoints, callEndpoint } from './progress-client.js';
import { initializeTelegram } from './platform.js';
import { speak, stopSpeech } from './speech.js';

const tg = window.Telegram?.WebApp;
const $ = (id) => document.getElementById(id);
const imageArea = $('imageArea');
const wordField = $('wordField');
const wordText = $('wordText');
const ipaText = $('transText');
const exampleEn = $('exampleEn');
const translationText = $('translationText');
const exampleRu = $('exampleRu');
const contentStatus = $('contentStatus');
const progressStatus = $('progressStatus');
const enButton = $('speakEN_small');
const ruButton = $('speakRU_small');
const nextButton = $('nextBtn');
const ratingActions = $('ratingActions');
const rememberedButton = $('rememberedBtn');
const againButton = $('againBtn');
const deleteProgressButton = $('deleteProgressBtn');

let currentEntry = null;
let currentCard = null;
let currentToken = null;
let revealed = false;
let currentRated = false;
let canAdvance = false;
let busy = false;
let imageRequestId = 0;
let loadRequestId = 0;
let telegramProgressEnabled = hasProgressEndpoints(tg);

const username = initializeTelegram(tg);
if (username) $('username').textContent = `Привет, ${username}!`;

if (import.meta.env.MODE === 'draft') {
  contentStatus.textContent = 'Черновой каталог: содержание проверяется, иллюстрации готовятся.';
  contentStatus.hidden = false;
}

function setProgressStatus(message) {
  progressStatus.textContent = message;
}

function updateControls() {
  ratingActions.hidden = !telegramProgressEnabled || !currentEntry || !revealed;
  enButton.disabled = busy || !revealed;
  rememberedButton.disabled = busy || currentRated || !revealed;
  againButton.disabled = busy || currentRated || !revealed;
  deleteProgressButton.hidden = !telegramProgressEnabled;
  deleteProgressButton.disabled = busy;
  nextButton.disabled = busy || !currentEntry || (telegramProgressEnabled && !canAdvance);
  wordField.setAttribute('aria-disabled', String(!currentEntry));
}

function showPlaceholder(entry, requestId) {
  if (!isCurrentImageRequest(requestId, imageRequestId, entry.id, currentEntry?.id)) return;
  const placeholder = document.createElement('div');
  placeholder.className = 'image-placeholder';
  placeholder.setAttribute('role', 'img');
  placeholder.setAttribute('aria-label', `Иллюстрация для ${entry.lemma} готовится`);
  placeholder.textContent = import.meta.env.MODE === 'draft'
    ? 'Иллюстрация готовится'
    : 'Иллюстрация недоступна';
  imageArea.style.background = '#f3f4f6';
  imageArea.replaceChildren(placeholder);
}

function renderVisual(entry) {
  const requestId = ++imageRequestId;
  const path = approvedAssetPath(entry, manifest);
  imageArea.style.background = '';
  if (!path) {
    showPlaceholder(entry, requestId);
    return;
  }

  const image = document.createElement('img');
  image.alt = `${entry.lemma}: ${entry.meaning.ru}`;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    if (image.isConnected) showPlaceholder(entry, requestId);
  }, { once: true });
  imageArea.replaceChildren(image);
  image.src = `./${path}`;
}

function setRevealed(value) {
  revealed = value;
  for (const node of [wordText, ipaText, exampleEn, enButton]) node.classList.toggle('visible', value);
  wordText.setAttribute('aria-hidden', String(!value));
  ipaText.setAttribute('aria-hidden', String(!value));
  exampleEn.setAttribute('aria-hidden', String(!value));
  wordField.setAttribute('aria-expanded', String(value));
  updateControls();
}

function renderCard(entry, token = null) {
  stopSpeech();
  currentEntry = entry;
  currentCard = toCard(entry);
  currentToken = token;
  currentRated = false;
  canAdvance = !telegramProgressEnabled;
  wordText.textContent = currentCard.lemma;
  ipaText.textContent = currentCard.ipa || 'Транскрипция проверяется';
  exampleEn.textContent = currentCard.exampleEn;
  translationText.textContent = currentCard.meaning;
  exampleRu.textContent = currentCard.exampleRu;
  renderVisual(entry);
  setRevealed(false);
}

function renderWaiting(nextDueAt) {
  stopSpeech();
  currentEntry = null;
  currentCard = null;
  currentToken = null;
  currentRated = false;
  canAdvance = false;
  wordText.textContent = 'Повторение завершено';
  ipaText.textContent = '';
  exampleEn.textContent = '';
  translationText.textContent = 'Новых карточек сейчас нет';
  exampleRu.textContent = nextDueAt
    ? `Следующая карточка будет доступна ${new Date(nextDueAt * 1000).toLocaleString('ru-RU')}.`
    : 'Вы прошли все карточки.';
  imageArea.replaceChildren();
  setRevealed(true);
  setProgressStatus('Проверьте приложение позже, чтобы продолжить повторение.');
}

function renderLocalCard(previousId = currentEntry?.id) {
  const entry = pickEntry(catalog.entries, previousId);
  if (entry) renderCard(entry);
}

function errorStatus(error) {
  if (error?.code === 'REVISION_CONFLICT') {
    return 'Прогресс изменился на другом устройстве. Нажмите «Следующее слово», чтобы загрузить актуальное состояние.';
  }
  if (error?.code === 'UNAUTHORIZED') return 'Откройте приложение из Telegram, чтобы загрузить свой прогресс.';
  return 'Прогресс Telegram временно недоступен. Изменения не записаны.';
}

async function loadNextWord(statusAfterLoad = '') {
  const requestId = ++loadRequestId;
  busy = true;
  updateControls();
  try {
    const next = await callEndpoint(tg, 'getNextEntry', {});
    if (requestId !== loadRequestId) return;
    if (!next || next.entryId === null) {
      renderWaiting(next?.nextDueAt ?? null);
      return;
    }
    const entry = catalog.entries.find((item) => item.id === next.entryId);
    if (!entry) throw new Error('SERVERLESS_CATALOG_MISMATCH');
    renderCard(entry, { generation: next.generation, expectedRevision: next.expectedRevision });
    if (statusAfterLoad) setProgressStatus(statusAfterLoad);
  } catch (error) {
    if (requestId !== loadRequestId) return;
    telegramProgressEnabled = false;
    setProgressStatus(errorStatus(error));
    renderLocalCard();
  } finally {
    if (requestId === loadRequestId) {
      busy = false;
      updateControls();
    }
  }
}

async function saveRating(result) {
  if (!telegramProgressEnabled || !currentEntry || !currentToken || !revealed || currentRated || busy) return;
  busy = true;
  updateControls();
  try {
    const saved = await callEndpoint(tg, 'saveReview', {
      entryId: currentEntry.id,
      result,
      expectedRevision: currentToken.expectedRevision,
      expectedGeneration: currentToken.generation,
    });
    currentToken = { generation: saved.generation, expectedRevision: saved.revision };
    currentRated = true;
    canAdvance = true;
    setProgressStatus('Оценка сохранена.');
  } catch (error) {
    if (error?.code === 'REVISION_CONFLICT') {
      canAdvance = true;
      currentRated = true;
    }
    setProgressStatus(errorStatus(error));
  } finally {
    busy = false;
    updateControls();
  }
}

async function deleteProgress() {
  if (!telegramProgressEnabled || busy || !window.confirm('Удалить прогресс? Для защиты от запоздавших запросов останется техническая запись без карточек и оценок.')) return;
  busy = true;
  updateControls();
  try {
    await callEndpoint(tg, 'deleteProgress', {});
    busy = false;
    await loadNextWord('Прогресс удалён.');
  } catch (error) {
    setProgressStatus(errorStatus(error));
  } finally {
    busy = false;
    updateControls();
  }
}

wordField.addEventListener('click', () => {
  if (currentEntry && !busy) setRevealed(true);
});
wordField.addEventListener('keydown', (event) => {
  if (event.target === wordField && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    if (currentEntry && !busy) setRevealed(true);
  }
});
enButton.addEventListener('click', (event) => {
  event.stopPropagation();
  if (revealed && currentCard) speak(currentCard.lemma, 'en-US');
});
ruButton.addEventListener('click', (event) => {
  event.stopPropagation();
  if (currentCard) speak(currentCard.meaning, 'ru-RU');
});
nextButton.addEventListener('click', () => {
  if (busy) return;
  if (telegramProgressEnabled) void loadNextWord();
  else renderLocalCard();
});
rememberedButton.addEventListener('click', () => { void saveRating('remembered'); });
againButton.addEventListener('click', () => { void saveRating('again'); });
deleteProgressButton.addEventListener('click', () => { void deleteProgress(); });

if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
  enButton.hidden = true;
  ruButton.hidden = true;
}

async function startApp() {
  if (!telegramProgressEnabled) {
    setProgressStatus('Прогресс не сохраняется в браузере. Откройте приложение через Telegram, чтобы сохранять оценки.');
    renderLocalCard(null);
    return;
  }
  try {
    const snapshot = await callEndpoint(tg, 'getProgress', {});
    setProgressStatus(`Прогресс: изучено ${snapshot.summary.reviewed} из ${snapshot.summary.total}; повторить сейчас: ${snapshot.summary.due}.`);
    await loadNextWord();
  } catch (error) {
    telegramProgressEnabled = false;
    setProgressStatus(errorStatus(error));
    renderLocalCard(null);
  }
}

updateControls();
void startApp();
