export function stopSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Speech synthesis may be present in a WebView but not callable yet.
  }
}

function getVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    return window.speechSynthesis.getVoices?.() ?? [];
  } catch {
    return [];
  }
}

function matchesLocale(voice, requested) {
  if (typeof voice?.lang !== 'string') return false;
  const locale = voice.lang.toLowerCase();
  return locale === requested || locale.startsWith(`${requested}-`);
}

export function hasSpeechVoice(lang) {
  if (typeof lang !== 'string' || !lang.trim()) return false;
  const requested = lang.toLowerCase();
  return getVoices().some((voice) => matchesLocale(voice, requested));
}

export function speak(text, lang, { requireVoice = false } = {}) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  if (typeof lang !== 'string' || !lang.trim()) return false;
  const Utterance = window.SpeechSynthesisUtterance;
  if (typeof Utterance !== 'function') return false;

  const requested = lang.toLowerCase();
  const language = requested.split('-')[0];
  const voices = getVoices();
  const exactVoice = voices.find((candidate) => matchesLocale(candidate, requested));
  if (requireVoice && !exactVoice) return false;
  const voice = exactVoice
    ?? voices.find((candidate) => typeof candidate?.lang === 'string'
      && candidate.lang.toLowerCase().split('-')[0] === language);

  try {
    const utterance = new Utterance(text);
    utterance.lang = lang;
    if (voice) utterance.voice = voice;
    stopSpeech();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
