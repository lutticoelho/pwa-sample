export function listen(onText, onError, onEnd) {
  const Recognition = typeof window.SpeechRecognition === "function"
    ? window.SpeechRecognition : window.webkitSpeechRecognition;
  const recognition = new Recognition();
  recognition.lang = 'en-US';
  recognition.onresult = event => {
    onText(event.results[0][0].transcript);
  };
  recognition.onerror = event => onError(event.error);
  recognition.onend = onEnd;
  recognition.start();
  return recognition;
}
