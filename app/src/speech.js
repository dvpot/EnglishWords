export function stopSpeech() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

export function speak(text, lang) {
  if (!text || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return false;
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find(v => v.lang.toLowerCase() === lang.toLowerCase())
    ?? voices.find(v => v.lang.toLowerCase().split('-')[0] === lang.toLowerCase().split('-')[0]);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  if (voice) utterance.voice = voice;
  try {
    stopSpeech();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
