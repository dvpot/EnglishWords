export function stopSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Speech synthesis may be present in a WebView but not callable yet.
  }
}

export function speak(text, lang) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const Utterance = window.SpeechSynthesisUtterance;
  if (typeof Utterance !== 'function') return false;

  let voices = [];
  try {
    voices = window.speechSynthesis.getVoices?.() ?? [];
  } catch {
    voices = [];
  }

  const requested = lang.toLowerCase();
  const language = requested.split('-')[0];
  const voice = voices.find((candidate) => typeof candidate.lang === 'string'
      && candidate.lang.toLowerCase() === requested)
    ?? voices.find((candidate) => typeof candidate.lang === 'string'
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
