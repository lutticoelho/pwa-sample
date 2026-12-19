export function readAloud(text, voice) {
  const message = new SpeechSynthesisUtterance(text);
  if (voice) {
    message.voice = voice;
    message.lang = voice.lang;
  }
  speechSynthesis.cancel();
  speechSynthesis.speak(message);
  return message;
}

export function watchVoices(onChange) {
  const refresh = () => onChange(speechSynthesis.getVoices?.() || []);
  speechSynthesis.addEventListener?.('voiceschanged', refresh);
  refresh();
  return () => speechSynthesis.removeEventListener?.('voiceschanged', refresh);
}
