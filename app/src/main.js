import { catalog, manifest } from './content.js';
import { approvedAssetPath, isCurrentImageRequest, pickEntry, toCard } from './engine.js';
import { createLocalProgressStore } from './local-progress.js';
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
const privacyNotice = $('privacyNotice');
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
const progressMode = hasProgressEndpoints(tg) ? 'telegram' : 'browser';
let currentGeneration = null;
let localProgressStore;

const username = initializeTelegram(tg);
if (username) $('username').textContent = `Привет, ${username}!`;

privacyNotice.textContent = progressMode === 'telegram'
  ? 'Приватность: синхронизированный прогресс хранится в SQLite и связан с вашим числовым Telegram ID. Очистка удаляет карточки и оценки, но без срока ограничения сохраняет технические ID и generation для защиты от запоздавших запросов. При сбое старые строки могут оставаться скрытыми до безопасного повтора очистки. Эта команда не удаляет все связанные персональные данные.'
  : 'Локальный режим: прогресс хранится только в localStorage этого браузерного профиля, не отправляется в Telegram и не синхронизируется между устройствами. Другой человек с доступом к этому профилю может увидеть записи. «Удалить прогресс» удаляет локальную запись.';

if (import.meta.env.MODE === 'draft') {
  contentStatus.textContent = 'Черновой каталог: содержание проверяется, иллюстрации готовятся.';
  contentStatus.hidden = false;
}

function setProgressStatus(message) {
  progressStatus.textContent = message;
}

function getLocalProgressStore() {
  if (!localProgressStore) {
    localProgressStore = createLocalProgressStore({ storage: window.localStorage, entries: catalog.entries });
  }
  return localProgressStore;
}

function updateControls() {
  ratingActions.hidden = !currentEntry || !currentToken || !revealed;
  enButton.disabled = busy || !revealed;
  rememberedButton.disabled = busy || currentRated || !revealed;
  againButton.disabled = busy || currentRated || !revealed;
  deleteProgressButton.hidden = false;
  deleteProgressButton.disabled = busy || (progressMode === 'telegram' && !Number.isSafeInteger(currentGeneration));
  nextButton.disabled = busy || !currentEntry || !canAdvance;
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
  canAdvance = !token;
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
  if (error?.code === 'GENERATION_CONFLICT') return 'Состояние прогресса уже изменилось. Обновите карточку и подтвердите очистку ещё раз.';
  if (error?.code === 'CLEANUP_PENDING') return 'Прогресс скрыт, но физическая очистка старых строк не завершена. Повторите удаление: повтор безопасен и не затронет новые записи.';
  if (error?.code === 'UNAUTHORIZED') return 'Откройте приложение из Telegram, чтобы загрузить свой прогресс.';
  if (error?.code?.startsWith('LOCAL_')) return 'Локальное хранилище браузера недоступно или повреждено. Данные не изменены; можно удалить локальную запись и начать заново.';
  return 'Хранилище прогресса временно недоступно. Изменения не записаны; повторите попытку.';
}

async function loadNextWord(statusAfterLoad = '') {
  const requestId = ++loadRequestId;
  busy = true;
  updateControls();
  try {
    const next = progressMode === 'browser'
      ? getLocalProgressStore().getNextEntry(Math.floor(Date.now() / 1000))
      : await callEndpoint(tg, 'getNextEntry', {});
    if (requestId !== loadRequestId) return;
    if (progressMode === 'telegram' && Number.isSafeInteger(next?.generation)) currentGeneration = next.generation;
    if (!next || next.entryId === null) {
      renderWaiting(next?.nextDueAt ?? null);
      if (statusAfterLoad) setProgressStatus(statusAfterLoad);
      return;
    }
    const entry = catalog.entries.find((item) => item.id === next.entryId);
    if (!entry) throw new Error('SERVERLESS_CATALOG_MISMATCH');
    renderCard(entry, progressMode === 'telegram'
      ? { mode: 'telegram', generation: next.generation, expectedRevision: next.expectedRevision }
      : { mode: 'browser', expectedRevision: next.expectedRevision });
    if (statusAfterLoad) setProgressStatus(statusAfterLoad);
  } catch (error) {
    if (requestId !== loadRequestId) return;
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
  if (!currentEntry || !currentToken || !revealed || currentRated || busy) return;
  busy = true;
  updateControls();
  try {
    let saved;
    if (progressMode === 'browser') {
      saved = getLocalProgressStore().saveReview({
        entryId: currentEntry.id,
        result,
        expectedRevision: currentToken.expectedRevision,
        now: Math.floor(Date.now() / 1000),
      });
      currentToken = { mode: 'browser', expectedRevision: saved.revision };
    } else {
      saved = await callEndpoint(tg, 'saveReview', {
        entryId: currentEntry.id,
        result,
        expectedRevision: currentToken.expectedRevision,
        expectedGeneration: currentToken.generation,
      });
      currentGeneration = saved.generation;
      currentToken = { mode: 'telegram', generation: saved.generation, expectedRevision: saved.revision };
    }
    currentRated = true;
    canAdvance = true;
    setProgressStatus(progressMode === 'browser' ? 'Оценка сохранена локально в этом браузерном профиле.' : 'Оценка синхронизирована с Telegram.');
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
  if (busy) return;
  const confirmation = progressMode === 'browser'
    ? 'Удалить локальный учебный прогресс из этого браузерного профиля? Записи не связаны с Telegram и не синхронизируются.'
    : 'Очистить карточки и оценки для этого Telegram ID? Технические ID и generation сохранятся без срока ограничения. Повтор после сбоя безопасен; новые записи запоздавший запрос не удалит.';
  if (!window.confirm(confirmation)) return;
  busy = true;
  updateControls();
  try {
    let statusAfterLoad;
    if (progressMode === 'browser') {
      getLocalProgressStore().clearProgress();
      statusAfterLoad = 'Локальная запись прогресса удалена из этого браузерного профиля.';
    } else {
      const result = await callEndpoint(tg, 'deleteProgress', { expectedGeneration: currentGeneration });
      currentGeneration = result.generation;
      statusAfterLoad = result.alreadyApplied
        ? 'Предыдущая очистка уже применена. Новые записи сохранены; удалены только старые строки.'
        : 'Карточки и оценки очищены. Технические ID и generation сохранены.';
    }
    busy = false;
    await loadNextWord(statusAfterLoad);
  } catch (error) {
    if (progressMode === 'telegram' && error?.code === 'GENERATION_CONFLICT') {
      try {
        const snapshot = await callEndpoint(tg, 'getProgress', {});
        currentGeneration = snapshot.generation;
        busy = false;
        await loadNextWord('Поколение изменилось в другом запросе. Загружено актуальное состояние; повторите удаление при необходимости.');
        return;
      } catch {
        // Keep the conflict visible if a fresh authenticated snapshot is unavailable.
      }
    }
    if (progressMode === 'telegram' && error?.code !== 'CLEANUP_PENDING' && error?.code !== 'GENERATION_CONFLICT') {
      setProgressStatus('Ответ на удаление не подтверждён. Повторите запрос с тем же generation: он безопасен и не удалит более новые записи.');
    } else {
      setProgressStatus(errorStatus(error));
    }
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
  void loadNextWord();
});
rememberedButton.addEventListener('click', () => { void saveRating('remembered'); });
againButton.addEventListener('click', () => { void saveRating('again'); });
deleteProgressButton.addEventListener('click', () => { void deleteProgress(); });

if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
  enButton.hidden = true;
  ruButton.hidden = true;
}

async function startApp() {
  try {
    const snapshot = progressMode === 'browser'
      ? getLocalProgressStore().getSnapshot(Math.floor(Date.now() / 1000))
      : await callEndpoint(tg, 'getProgress', {});
    if (progressMode === 'telegram') currentGeneration = snapshot.generation;
    setProgressStatus(progressMode === 'browser'
      ? `Локальный прогресс: изучено ${snapshot.summary.reviewed} из ${snapshot.summary.total}; повторить сейчас: ${snapshot.summary.due}.`
      : `Прогресс Telegram: изучено ${snapshot.summary.reviewed} из ${snapshot.summary.total}; повторить сейчас: ${snapshot.summary.due}.`);
    await loadNextWord();
  } catch (error) {
    setProgressStatus(errorStatus(error));
    renderLocalCard(null);
  }
}

updateControls();
void startApp();
