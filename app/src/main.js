import { animationManifest, animatedWebpManifest, animatedWebpReview, catalog, manifest } from './content.js';
import { approvedAssetPath, isCurrentImageRequest, pickEntry, toCard } from './engine.js';
import { buildChoiceQuestion, isChoiceCorrect, summarizeProgress } from './learning-modes.js';
import { createLocalProgressStore } from './local-progress.js';
import { clearPendingDelete, readPendingDeleteExpectedGeneration, writePendingDelete } from './pending-delete.js';
import { hasProgressEndpoints, callEndpoint } from './progress-client.js';
import { initializeTelegram } from './platform.js';
import { hasSpeechVoice, speak, stopSpeech } from './speech.js';
import { createSvgAnimationRuntime } from './svg-animation.js';
import { createAnimatedWebpRuntime } from './animated-webp.js';

const tg = window.Telegram?.WebApp;
const $ = (id) => document.getElementById(id);
const imageArea = $('imageArea');
const mediaFrame = $('mediaFrame');
const imagePlaceholder = $('imagePlaceholder');
const animationOverlay = $('animationOverlay');
const animationControls = $('animationControls');
const animationStatus = $('animationStatus');
const animationStopButton = $('animationStop');
const animationReplayButton = $('animationReplay');
const animationEnabledToggle = $('animationEnabled');
const wordField = $('wordField');
const translationField = $('translationField');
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
const learningView = $('learningView');
const summaryView = $('summaryView');
const queueStatus = $('queueStatus');
const choiceArea = $('choiceArea');
const choicePrompt = $('choicePrompt');
const choiceOptions = $('choiceOptions');
const choiceFeedback = $('choiceFeedback');
const listeningButton = $('listeningButton');
const listeningNote = $('listeningNote');
const showAnswerButton = $('showAnswerBtn');
const summaryStatus = $('summaryStatus');
const modeButtons = {
  'en-ru': $('modeEnRu'),
  'ru-en': $('modeRuEn'),
  choice: $('modeChoice'),
  listening: $('modeListening'),
  summary: $('modeSummary'),
};
const summaryFields = {
  reviewed: $('summaryReviewed'),
  new: $('summaryNew'),
  due: $('summaryDue'),
  reviews: $('summaryReviews'),
  again: $('summaryAgain'),
};
function readAnimationPreference() {
  try {
    return window.localStorage.getItem('englishwords.animations') !== 'disabled';
  } catch {
    return true;
  }
}

animationEnabledToggle.checked = readAnimationPreference();
const svgAnimationRuntime = createSvgAnimationRuntime({
  overlay: animationOverlay,
  controls: animationControls,
  status: animationStatus,
  animationManifest,
  staticManifest: manifest,
  enabled: animationEnabledToggle.checked,
});
const animatedWebpRuntime = createAnimatedWebpRuntime({
  overlay: animationOverlay,
  controls: animationControls,
  status: animationStatus,
  productionManifest: animatedWebpManifest,
  reviewRecord: animatedWebpReview,
  reviewRecordSha256: __ENGLISHWORDS_B11_REVIEW_SHA256__,
  staticManifest: manifest,
  staticManifestSha256: __ENGLISHWORDS_STATIC_MANIFEST_SHA256__,
  enabled: animationEnabledToggle.checked,
});
let activeAnimationRuntime = svgAnimationRuntime;

function clearAnimationRuntimes() {
  svgAnimationRuntime.clear();
  animatedWebpRuntime.clear();
}

let currentEntry = null;
let currentCard = null;
let currentToken = null;
let revealed = false;
let currentRated = false;
let canAdvance = false;
let busy = false;
let currentLearningMode = 'ru-en';
let choiceQuestion = null;
let choiceAnswered = false;
let listeningAvailable = hasSpeechVoice('en-US', { localOnly: true });
let imageRequestId = 0;
let loadRequestId = 0;
let summaryRequestId = 0;
let speechAttemptId = 0;
const progressMode = hasProgressEndpoints(tg) ? 'telegram' : 'browser';
let currentGeneration = null;
let localProgressStore;
let pendingDeleteExpectedGeneration = null;
let pendingDeleteStorageError = false;
let pendingDeleteConflict = false;

if (progressMode === 'telegram') {
  try {
    pendingDeleteExpectedGeneration = readPendingDeleteExpectedGeneration(window.localStorage);
  } catch {
    pendingDeleteStorageError = true;
  }
}

const username = initializeTelegram(tg);
if (username) $('username').textContent = `Привет, ${username}!`;

privacyNotice.textContent = progressMode === 'telegram'
  ? 'Приватность: синхронизированный прогресс хранится в SQLite и связан с вашим числовым Telegram ID. Очистка удаляет карточки и оценки, но без срока ограничения сохраняет технические ID и generation для защиты от запоздавших запросов. До завершения очистки браузер хранит только expectedGeneration незавершённого запроса, чтобы безопасно восстановить очистку после перезагрузки. При сбое старые строки могут оставаться скрытыми до безопасного повтора очистки. Эта команда не удаляет все связанные персональные данные.'
  : 'Локальный режим: прогресс хранится только в localStorage этого браузерного профиля, не отправляется в Telegram и не синхронизируется между устройствами. Другой человек с доступом к этому профилю может увидеть записи. «Удалить прогресс» удаляет локальную запись.';

if (import.meta.env.MODE === 'draft') {
  contentStatus.textContent = 'Черновой каталог: содержание проверяется, иллюстрации готовятся.';
  contentStatus.hidden = false;
}

function setProgressStatus(message) {
  progressStatus.textContent = message;
}

function stopCurrentSpeech() {
  speechAttemptId += 1;
  stopSpeech();
}

function getLocalProgressStore() {
  if (!localProgressStore) {
    localProgressStore = createLocalProgressStore({ storage: window.localStorage, entries: catalog.entries });
  }
  return localProgressStore;
}

function updateControls() {
  const inSummary = currentLearningMode === 'summary';
  learningView.hidden = inSummary;
  summaryView.hidden = !inSummary;
  for (const [mode, button] of Object.entries(modeButtons)) {
    button.setAttribute('aria-pressed', String(currentLearningMode === mode));
    button.disabled = busy || (mode === 'listening' && !listeningAvailable);
  }
  modeButtons.listening.textContent = listeningAvailable ? 'Аудирование' : 'Аудирование — недоступно';

  ratingActions.hidden = !currentEntry || !currentToken || !revealed;
  enButton.hidden = !revealed;
  ruButton.hidden = !revealed;
  enButton.disabled = busy || !revealed;
  ruButton.disabled = busy || !revealed;
  rememberedButton.disabled = busy || currentRated || !revealed;
  againButton.disabled = busy || currentRated || !revealed;
  const hasChoiceMode = Boolean(currentEntry) && (currentLearningMode === 'choice' || currentLearningMode === 'listening');
  const choiceFallback = currentLearningMode === 'listening' && !choiceQuestion;
  choiceArea.hidden = !hasChoiceMode || (currentLearningMode === 'choice' && !choiceQuestion);
  listeningButton.hidden = currentLearningMode !== 'listening' || !currentEntry;
  listeningButton.disabled = busy || !listeningAvailable || !currentEntry;
  listeningNote.hidden = currentLearningMode !== 'listening' || !currentEntry;
  showAnswerButton.hidden = inSummary || !currentEntry || revealed
    || (hasChoiceMode && !choiceFallback);
  showAnswerButton.disabled = busy;
  for (const button of choiceOptions.querySelectorAll('button')) button.disabled = busy || choiceAnswered;
  deleteProgressButton.hidden = false;
  if (progressMode === 'telegram' && pendingDeleteExpectedGeneration !== null) {
    deleteProgressButton.textContent = pendingDeleteConflict ? 'Удалить актуальный прогресс' : 'Завершить очистку';
  } else {
    deleteProgressButton.textContent = 'Удалить прогресс';
  }
  deleteProgressButton.disabled = busy || (progressMode === 'telegram' && (pendingDeleteStorageError || !Number.isSafeInteger(currentGeneration)));
  nextButton.hidden = inSummary;
  nextButton.disabled = busy || !currentEntry || !canAdvance;
  wordField.setAttribute('aria-disabled', String(!currentEntry));
}

function showPlaceholder(entry, requestId) {
  if (!isCurrentImageRequest(requestId, imageRequestId, entry.id, currentEntry?.id)) return;
  clearAnimationRuntimes();
  mediaFrame.querySelector('.media-poster')?.remove();
  imagePlaceholder.hidden = false;
  imagePlaceholder.setAttribute('aria-label', `Иллюстрация для ${entry.lemma} готовится`);
  imagePlaceholder.textContent = import.meta.env.MODE === 'draft'
    ? 'Иллюстрация готовится'
    : 'Иллюстрация недоступна';
  imageArea.style.background = '#f3f4f6';
}

function renderVisual(entry) {
  const requestId = ++imageRequestId;
  const path = approvedAssetPath(entry, manifest);
  clearAnimationRuntimes();
  imageArea.hidden = false;
  imagePlaceholder.hidden = true;
  imageArea.style.background = '';
  if (!path) {
    showPlaceholder(entry, requestId);
    return;
  }

  const image = document.createElement('img');
  image.className = 'media-poster';
  image.alt = `${entry.lemma}: ${entry.meaning.ru}`;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    if (image.isConnected) showPlaceholder(entry, requestId);
  }, { once: true });
  mediaFrame.querySelector('.media-poster')?.remove();
  mediaFrame.insertBefore(image, animationOverlay);
  image.src = `./${path}`;
  activeAnimationRuntime = entry.id === 'ew-0117' || entry.id === 'ew-0118'
    ? animatedWebpRuntime
    : svgAnimationRuntime;
  void activeAnimationRuntime.activate(entry.id, image);
}

function clearVisual() {
  imageRequestId += 1;
  clearAnimationRuntimes();
  mediaFrame.querySelector('.media-poster')?.remove();
  imagePlaceholder.hidden = true;
  imageArea.hidden = true;
  imageArea.style.background = '';
}

function renderCardDetails(showAnswer) {
  if (!currentCard) return;
  const showEnglishPrompt = currentLearningMode === 'en-ru' && !showAnswer;
  const showRussianPrompt = currentLearningMode === 'ru-en' && !showAnswer;
  wordText.textContent = showAnswer || showEnglishPrompt ? currentCard.lemma : '';
  ipaText.textContent = showAnswer ? currentCard.ipa || 'Транскрипция проверяется' : '';
  exampleEn.textContent = showAnswer ? currentCard.exampleEn : '';
  translationText.textContent = showAnswer || showRussianPrompt ? currentCard.meaning : '';
  exampleRu.textContent = showAnswer ? currentCard.exampleRu : '';
  for (const node of [wordText, ipaText, exampleEn]) {
    node.classList.toggle('visible', Boolean(node.textContent));
  }
  enButton.classList.toggle('visible', showAnswer);
  wordText.setAttribute('aria-hidden', String(!wordText.textContent));
  ipaText.setAttribute('aria-hidden', String(!showAnswer));
  exampleEn.setAttribute('aria-hidden', String(!showAnswer));
  translationText.setAttribute('aria-hidden', String(!translationText.textContent));
  exampleRu.setAttribute('aria-hidden', String(!showAnswer));
  wordField.setAttribute('aria-expanded', String(showAnswer));
  const selectionMode = currentLearningMode === 'choice' || currentLearningMode === 'listening';
  wordField.hidden = !showAnswer && (currentLearningMode === 'ru-en' || selectionMode);
  translationField.hidden = !showAnswer && (currentLearningMode === 'en-ru' || selectionMode);
  if (showAnswer) renderVisual(currentEntry);
  else clearVisual();
}

function renderChoiceButtons() {
  choiceOptions.replaceChildren();
  for (const choice of choiceQuestion?.choices ?? []) {
    const button = document.createElement('button');
    button.className = 'choice-button';
    button.type = 'button';
    button.textContent = choice;
    button.addEventListener('click', () => selectChoice(choice));
    choiceOptions.append(button);
  }
}

function renderStudyQuestion() {
  stopCurrentSpeech();
  choiceQuestion = null;
  choiceAnswered = currentRated;
  choiceFeedback.textContent = '';
  if (!currentEntry || !currentCard) {
    updateControls();
    return;
  }

  if (currentLearningMode === 'choice' || currentLearningMode === 'listening') {
    choiceQuestion = buildChoiceQuestion(currentEntry, catalog.entries, 'en-to-ru');
    if (!choiceQuestion && currentLearningMode === 'choice') {
      currentLearningMode = 'en-ru';
      setProgressStatus('Для этой карточки нет трёх однозначных вариантов ответа. Используйте карточку с раскрытием.');
      renderStudyQuestion();
      return;
    }

    if (choiceQuestion) {
      choicePrompt.textContent = currentLearningMode === 'choice'
        ? currentEntry.lemma
        : 'Прослушайте английское слово и выберите перевод.';
      choiceFeedback.textContent = currentRated ? 'Оценка этой карточки уже сохранена.' : '';
      renderChoiceButtons();
    } else {
      choicePrompt.textContent = 'Прослушайте английское слово, затем откройте ответ.';
      choiceOptions.replaceChildren();
    }
    if (currentRated) {
      renderCardDetails(true);
    } else {
      renderCardDetails(false);
    }
    updateControls();
    return;
  }

  choiceArea.hidden = true;
  renderCardDetails(revealed);
  updateControls();
}

function revealAnswer() {
  if (!currentEntry || busy) return;
  if ((currentLearningMode === 'choice' || currentLearningMode === 'listening') && choiceQuestion) return;
  revealed = true;
  renderCardDetails(true);
  updateControls();
}

function selectChoice(selected) {
  if (!currentEntry || !choiceQuestion || choiceAnswered || busy) return;
  choiceAnswered = true;
  revealed = true;
  const correct = isChoiceCorrect(choiceQuestion, selected);
  choiceFeedback.textContent = correct
    ? 'Верно.'
    : `Неверно. Верный ответ: ${choiceQuestion.answer}.`;
  renderCardDetails(true);
  setProgressStatus('Правильность ответа — отдельная проверка. Выберите самооценку, чтобы обновить SRS.');
  updateControls();
}

function setLearningMode(mode) {
  if (mode === 'summary') {
    stopCurrentSpeech();
    svgAnimationRuntime.deactivate('summary');
    animatedWebpRuntime.deactivate('summary');
    currentLearningMode = 'summary';
    updateControls();
    void showProgressSummary();
    return;
  }
  if (!modeButtons[mode] || (mode === 'listening' && !hasSpeechVoice('en-US', { localOnly: true }))) {
    updateControls();
    setProgressStatus('Для аудирования нужен доступный локальный голос en-US; удалённые голоса не запускаются.');
    return;
  }
  stopCurrentSpeech();
  summaryRequestId += 1;
  currentLearningMode = mode;
  revealed = currentRated;
  renderStudyQuestion();
}

async function showProgressSummary() {
  const requestId = ++summaryRequestId;
  summaryStatus.textContent = 'Загружаем сводку…';
  for (const field of Object.values(summaryFields)) field.textContent = '—';
  try {
    const snapshot = progressMode === 'browser'
      ? getLocalProgressStore().getSnapshot(Math.floor(Date.now() / 1000))
      : await callEndpoint(tg, 'getProgress', {});
    if (requestId !== summaryRequestId || currentLearningMode !== 'summary') return;
    const summary = summarizeProgress(snapshot);
    summaryFields.reviewed.textContent = `${summary.reviewed} из ${summary.total}`;
    summaryFields.new.textContent = String(summary.new);
    summaryFields.due.textContent = String(summary.due);
    summaryFields.reviews.textContent = String(summary.reviewCount);
    summaryFields.again.textContent = String(summary.againCount);
    summaryStatus.textContent = progressMode === 'browser'
      ? 'Локальный прогресс этого браузерного профиля.'
      : 'Синхронизированный прогресс Telegram.';
  } catch (error) {
    if (requestId !== summaryRequestId || currentLearningMode !== 'summary') return;
    summaryStatus.textContent = errorStatus(error);
  }
}

function renderCard(entry, token = null, reason = null) {
  stopCurrentSpeech();
  currentEntry = entry;
  currentCard = toCard(entry);
  currentToken = token;
  currentRated = false;
  canAdvance = !token;
  revealed = false;
  queueStatus.textContent = reason === 'due'
    ? 'Срочный повтор: карточка с наступившим сроком.'
    : reason === 'new'
      ? 'Новая карточка: срочных повторов сейчас нет.'
      : 'Очередь новых и срочных карточек.';
  renderStudyQuestion();
}

function renderWaiting(nextDueAt) {
  stopCurrentSpeech();
  currentEntry = null;
  currentCard = null;
  currentToken = null;
  currentRated = false;
  canAdvance = false;
  choiceQuestion = null;
  choiceAnswered = false;
  wordText.textContent = 'Повторение завершено';
  ipaText.textContent = '';
  exampleEn.textContent = '';
  translationText.textContent = 'Новых карточек сейчас нет';
  exampleRu.textContent = nextDueAt
    ? `Следующая карточка будет доступна ${new Date(nextDueAt * 1000).toLocaleString('ru-RU')}.`
    : 'Вы прошли все карточки.';
  clearVisual();
  wordField.hidden = false;
  translationField.hidden = false;
  choiceArea.hidden = true;
  showAnswerButton.hidden = true;
  wordText.classList.add('visible');
  wordText.setAttribute('aria-hidden', 'false');
  translationText.setAttribute('aria-hidden', 'false');
  queueStatus.textContent = 'Очередь новых и срочных карточек';
  updateControls();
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
      : { mode: 'browser', expectedRevision: next.expectedRevision }, next.reason);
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
  if (progressMode === 'telegram' && pendingDeleteStorageError) {
    setProgressStatus('Не удалось прочитать маркер незавершённой очистки. Запрос не отправлен; очистите повреждённую запись браузера только после проверки состояния прогресса.');
    return;
  }
  const retryCleanupOnly = progressMode === 'telegram'
    && pendingDeleteExpectedGeneration !== null
    && !pendingDeleteConflict;
  const confirmation = progressMode === 'browser'
    ? 'Удалить локальный учебный прогресс из этого браузерного профиля? Записи не связаны с Telegram и не синхронизируются.'
    : retryCleanupOnly
      ? 'Завершить ранее начатую очистку? Будут удалены только строки старше текущего поколения. Активное и более новое поколение останется нетронутым.'
      : pendingDeleteExpectedGeneration !== null
        ? 'Предыдущий запрос не подтвердил смену поколения. Начать отдельную очистку актуального прогресса? Это удалит текущие карточки и оценки.'
        : 'Очистить карточки и оценки для этого Telegram ID? Технические ID и generation сохранятся без срока ограничения. При потере ответа повтор использует исходное поколение и не удалит новые записи.';
  if (!window.confirm(confirmation)) return;
  summaryRequestId += 1;
  busy = true;
  updateControls();
  try {
    let statusAfterLoad;
    if (progressMode === 'browser') {
      getLocalProgressStore().clearProgress();
      statusAfterLoad = 'Локальная запись прогресса удалена из этого браузерного профиля.';
    } else {
      const expectedGeneration = retryCleanupOnly ? pendingDeleteExpectedGeneration : currentGeneration;
      if (!retryCleanupOnly) {
        try {
          writePendingDelete(window.localStorage, expectedGeneration);
          pendingDeleteExpectedGeneration = expectedGeneration;
          pendingDeleteConflict = false;
        } catch {
          pendingDeleteStorageError = pendingDeleteExpectedGeneration === null;
          setProgressStatus('Маркер безопасного повтора не удалось сохранить. Запрос удаления не отправлен.');
          return;
        }
      }
      const result = await callEndpoint(tg, 'deleteProgress', {
        expectedGeneration,
        retryCleanupOnly,
      });
      currentGeneration = result.generation;
      try {
        clearPendingDelete(window.localStorage);
        pendingDeleteExpectedGeneration = null;
        pendingDeleteConflict = false;
      } catch {
        // A remaining marker can only trigger cleanup-only retries, which preserve the active generation.
      }
      statusAfterLoad = pendingDeleteExpectedGeneration !== null
        ? 'Очистка завершена, но маркер повтора не удалось убрать. Следующий повтор затронет только старые строки.'
        : result.alreadyApplied
          ? 'Предыдущая очистка завершена. Новые записи сохранены; удалены только старые строки.'
          : 'Карточки и оценки очищены. Технические ID и generation сохранены.';
    }
    busy = false;
    await loadNextWord(statusAfterLoad);
  } catch (error) {
    if (progressMode === 'telegram' && error?.code === 'GENERATION_CONFLICT') {
      try {
        const snapshot = await callEndpoint(tg, 'getProgress', {});
        currentGeneration = snapshot.generation;
        if (pendingDeleteExpectedGeneration !== null && currentGeneration <= pendingDeleteExpectedGeneration) {
          pendingDeleteConflict = true;
          busy = false;
          await loadNextWord('Сервер пока не подтверждает сдвиг поколения. Исходный маркер сохранён; повтор не удалял прогресс. Можно отдельно подтвердить новую очистку.');
          return;
        }
        busy = false;
        await loadNextWord('Поколение изменилось в другом запросе. Исходный маркер сохранён; можно безопасно завершить старую очистку или отдельно подтвердить новую.');
        return;
      } catch {
        // Keep the conflict visible if a fresh authenticated snapshot is unavailable.
      }
    }
    if (progressMode === 'telegram' && error?.code !== 'GENERATION_CONFLICT') {
      setProgressStatus(error?.code === 'CLEANUP_PENDING'
        ? 'Поколение уже сменено, но очистка старых строк не завершена. Исходное поколение сохранено; безопасно завершите очистку.'
        : 'Ответ на удаление не подтверждён. Исходное поколение сохранено; безопасный повтор не удалит более новые записи.');
    } else {
      setProgressStatus(errorStatus(error));
    }
  } finally {
    busy = false;
    updateControls();
    if (currentLearningMode === 'summary') void showProgressSummary();
  }
}

wordField.addEventListener('click', () => {
  if (currentEntry && !busy && (currentLearningMode === 'en-ru' || currentLearningMode === 'ru-en')) revealAnswer();
});
wordField.addEventListener('keydown', (event) => {
  if (event.target === wordField && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    if (currentEntry && !busy && (currentLearningMode === 'en-ru' || currentLearningMode === 'ru-en')) revealAnswer();
  }
});
showAnswerButton.addEventListener('click', revealAnswer);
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
modeButtons['en-ru'].addEventListener('click', () => setLearningMode('en-ru'));
modeButtons['ru-en'].addEventListener('click', () => setLearningMode('ru-en'));
modeButtons.choice.addEventListener('click', () => setLearningMode('choice'));
modeButtons.listening.addEventListener('click', () => setLearningMode('listening'));
modeButtons.summary.addEventListener('click', () => setLearningMode('summary'));
listeningButton.addEventListener('click', () => {
  if (!currentCard || !hasSpeechVoice('en-US', { localOnly: true })) {
    listeningAvailable = false;
    updateControls();
    setProgressStatus('Аудирование недоступно: локальный голос en-US не найден. Удалённые голоса не запускаются.');
    return;
  }
  const attemptId = ++speechAttemptId;
  const started = speak(currentCard.lemma, 'en-US', {
    requireVoice: true,
    localOnly: true,
    onError: () => {
      if (attemptId !== speechAttemptId) return;
      listeningAvailable = false;
      updateControls();
      setProgressStatus('Локальный голос en-US не удалось использовать. Аудирование стало недоступно.');
    },
  });
  if (!started) {
    listeningAvailable = false;
    updateControls();
    setProgressStatus('Локальный голос en-US не удалось использовать. Аудирование стало недоступно.');
  }
});
animationStopButton.addEventListener('click', () => { activeAnimationRuntime.stop(); });
animationReplayButton.addEventListener('click', () => { activeAnimationRuntime.replay(); });
animationEnabledToggle.addEventListener('change', () => {
  svgAnimationRuntime.setEnabled(animationEnabledToggle.checked);
  animatedWebpRuntime.setEnabled(animationEnabledToggle.checked);
  try {
    window.localStorage.setItem('englishwords.animations', animationEnabledToggle.checked ? 'enabled' : 'disabled');
  } catch {
    setProgressStatus('Настройка движения действует до закрытия страницы; браузер не разрешил её сохранить.');
  }
});

function refreshListeningAvailability() {
  const available = hasSpeechVoice('en-US', { localOnly: true });
  if (listeningAvailable && !available) stopCurrentSpeech();
  listeningAvailable = available;
  if (!available && currentLearningMode === 'listening') {
    setProgressStatus('Локальный голос en-US исчез или стал недоступен. Аудирование остановлено.');
  }
  updateControls();
}

window.speechSynthesis?.addEventListener?.('voiceschanged', refreshListeningAvailability);

function stopSpeechOnDeactivation(reason = 'inactive') {
  stopCurrentSpeech();
  svgAnimationRuntime.deactivate(reason);
  animatedWebpRuntime.deactivate(reason);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSpeechOnDeactivation('document-hidden');
  else {
    svgAnimationRuntime.setDocumentVisible();
    animatedWebpRuntime.setDocumentVisible();
  }
});
window.addEventListener('pagehide', () => stopSpeechOnDeactivation('pagehide'));
window.addEventListener('pageshow', () => {
  svgAnimationRuntime.setPageActive(true);
  animatedWebpRuntime.setPageActive(true);
});
tg?.onEvent?.('deactivated', () => stopSpeechOnDeactivation('telegram-deactivated'));
tg?.onEvent?.('activated', () => {
  svgAnimationRuntime.setPlatformActive(true);
  animatedWebpRuntime.setPlatformActive(true);
  refreshListeningAvailability();
});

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
    if (pendingDeleteStorageError) {
      setProgressStatus('Не удалось прочитать или проверить маркер незавершённой очистки. Запрос удаления заблокирован до восстановления состояния в этом браузере.');
    }
    await loadNextWord();
  } catch (error) {
    setProgressStatus(pendingDeleteStorageError
      ? 'Не удалось прочитать или проверить маркер незавершённой очистки. Запрос удаления заблокирован до восстановления состояния в этом браузере.'
      : errorStatus(error));
    renderLocalCard(null);
  }
}

updateControls();
void startApp();
