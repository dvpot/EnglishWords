import catalog from '../../data/catalog.json';
import { pickEntry } from './engine.js';
import { speak, stopSpeech } from './speech.js';

const tg = window.Telegram?.WebApp;
const $ = (id) => document.getElementById(id);
const imageArea = $('imageArea');
const wordText = $('wordText');
const transText = $('transText');
const translationText = $('translationText');
const en = $('speakEN_small');
const ru = $('speakRU_small');
const wordField = $('wordField');
const next = $('nextBtn');
let current = null;
let revealed = false;

function renderText(entry) {
  const label = document.createElement('div');
  label.className = 'image-placeholder';
  label.textContent = entry.visual.kind === 'number'
    ? String(entry.visual.value) : entry.translation.toUpperCase();
  imageArea.style.background = '#f3f4f6';
  imageArea.replaceChildren(label);
}

function renderVisual(entry) {
  imageArea.replaceChildren();
  imageArea.style.background = '';
  const visual = entry.visual;
  if (visual.kind === 'color') {
    imageArea.style.background = visual.value;
  } else if (visual.kind === 'image') {
    const img = document.createElement('img');
    img.src = './' + visual.src;
    img.alt = entry.translation;
    img.addEventListener('error', () => {
      if (current?.id === entry.id && img.isConnected) renderText(entry);
    }, { once: true });
    imageArea.append(img);
  } else {
    renderText(entry);
  }
}

function setRevealed(value) {
  revealed = value;
  for (const node of [wordText, transText, en]) node.classList.toggle('visible', value);
  wordText.setAttribute('aria-hidden', String(!value));
  transText.setAttribute('aria-hidden', String(!value));
  en.disabled = !value;
  wordField.setAttribute('aria-expanded', String(value));
}
function nextWord() {
  stopSpeech();
  current = pickEntry(catalog.entries, current?.id);
  if (!current) return;
  wordText.textContent = current.word;
  transText.textContent = current.transcription ? '[' + current.transcription + ']' : '—';
  translationText.textContent = current.translation;
  renderVisual(current);
  setRevealed(false);
}
wordField.addEventListener('click', () => setRevealed(true));
wordField.addEventListener('keydown', (event) => {
  if (event.target === wordField && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    setRevealed(true);
  }
});
en.addEventListener('click', (event) => {
  event.stopPropagation();
  if (revealed && current) speak(current.word, 'en-US');
});
ru.addEventListener('click', (event) => {
  event.stopPropagation();
  if (current) speak(current.translation, 'ru-RU');
});
next.addEventListener('click', nextWord);
if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
  en.hidden = true;
  ru.hidden = true;
}
nextWord();
tg?.ready();
