export function readAloud(text) {
  const message = new SpeechSynthesisUtterance(text);
  message.lang = 'en-US';
  speechSynthesis.cancel();
  speechSynthesis.speak(message);
  return message;
}
