import catalog from '../../data/content/starter-v1.json';
import manifest from '../../data/content/assets-v1.json';
import { approvedAssetPath, isCurrentImageRequest, pickEntry, toCard } from './engine.js';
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
const status = $('contentStatus');
const enButton = $('speakEN_small');
const ruButton = $('speakRU_small');
const nextButton = $('nextBtn');
let currentEntry = null;
let currentCard = null;
let revealed = false;
let imageRequestId = 0;

const username = initializeTelegram(tg);
if (username) $('username').textContent = `Привет, ${username}!`;

if (import.meta.env.MODE === 'draft') {
  status.textContent = 'Черновой каталог: содержание проверяется, иллюстрации готовятся.';
  status.hidden = false;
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
  enButton.disabled = !value;
  wordField.setAttribute('aria-expanded', String(value));
}

function nextWord() {
  stopSpeech();
  currentEntry = pickEntry(catalog.entries, currentEntry?.id);
  if (!currentEntry) return;

  currentCard = toCard(currentEntry);
  wordText.textContent = currentCard.lemma;
  ipaText.textContent = currentCard.ipa ? `[${currentCard.ipa}]` : 'Транскрипция проверяется';
  exampleEn.textContent = currentCard.exampleEn;
  translationText.textContent = currentCard.meaning;
  exampleRu.textContent = currentCard.exampleRu;
  renderVisual(currentEntry);
  setRevealed(false);
}

wordField.addEventListener('click', () => setRevealed(true));
wordField.addEventListener('keydown', (event) => {
  if (event.target === wordField && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    setRevealed(true);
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
nextButton.addEventListener('click', nextWord);

if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
  enButton.hidden = true;
  ruButton.hidden = true;
}

nextWord();
