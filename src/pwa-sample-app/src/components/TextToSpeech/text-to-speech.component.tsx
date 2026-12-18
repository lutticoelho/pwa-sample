import React, { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { readAloud } from '../../examples/speak';
import { Feedback, Unavailable } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

function languageName(locale: string) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(locale) || locale;
  } catch {
    return locale;
  }
}

function availableVoices() {
  const languages = new Map<string, SpeechSynthesisVoice>();
  for (const voice of window.speechSynthesis?.getVoices?.() || []) {
    const locale = voice.lang?.replace(/_/g, '-').toLowerCase();
    if (locale && (!languages.has(locale) || voice.default)) languages.set(locale, voice);
  }
  return Array.from(languages, ([locale, voice]) => ({
    locale,
    voice,
    name: languageName(locale),
  })).sort((a, b) => a.name.localeCompare(b.name));
}

export default function TextToSpeech() {
  const [text, setText] = useState('Hello from the web!');
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const [languages, setLanguages] = useState(availableVoices);
  const [choice, setChoice] = useState('');
  const selected =
    languages.find((l) => l.locale === choice) ||
    languages.find((l) => l.locale === 'en-us') ||
    languages.find((l) => l.voice.default) ||
    languages[0];
  const reset = useCapture();
  useEffect(() => {
    const synth = window.speechSynthesis;
    const refresh = () => setLanguages(availableVoices());
    synth?.addEventListener?.('voiceschanged', refresh);
    refresh();
    return () => synth?.removeEventListener?.('voiceschanged', refresh);
  }, []);
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return <Unavailable />;

  function play() {
    const session = reset();
    setError('');
    try {
      const message = readAloud(text, selected?.voice);
      setPlaying(true);
      session.own((mounted) => {
        speechSynthesis.cancel();
        if (mounted) setPlaying(false);
      });
      message.onend = () => {
        if (session.active()) setPlaying(false);
      };
      message.onerror = () => {
        if (session.active()) {
          setPlaying(false);
          setError(
            'Could not play this sentence. Try a different language or check your device’s voices.'
          );
        }
      };
    } catch {
      setError('Speech playback failed. Check your device’s voice settings and try again.');
    }
  }
  return (
    <>
      <label className="line" htmlFor="sentence">
        Text to read
      </label>
      <textarea id="sentence" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      <label htmlFor="language">Language</label>
      <select
        id="language"
        value={selected?.locale || ''}
        disabled={!languages.length}
        onChange={(event) => {
          reset();
          setChoice(event.target.value);
          setError('');
        }}
      >
        {!languages.length && <option value="">Device default</option>}
        {languages.map(({ locale, name }) => (
          <option key={locale} value={locale}>
            {name}
          </option>
        ))}
      </select>
      <div className="actions">
        <button className="primary" disabled={!text.trim()} onClick={play}>
          <Volume2 /> Read aloud
        </button>
        <button disabled={!playing} onClick={() => reset()}>
          <Square /> Stop
        </button>
      </div>
      <Feedback error={error}>
        {playing
          ? 'Reading aloud…'
          : 'Enter text in the selected language. The voice reads it as written, without translation.'}
      </Feedback>
    </>
  );
}
