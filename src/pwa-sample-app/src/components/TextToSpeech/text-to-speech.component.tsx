import React, { useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { readAloud } from '../../examples/speak';
import { Feedback, Unavailable } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function TextToSpeech() {
  const [text, setText] = useState('Hello from the web!');
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const reset = useCapture();
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return <Unavailable />;

  function play() {
    const session = reset();
    setError('');
    try {
      const message = readAloud(text);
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
          setError('Could not play this sentence. Check that an English voice is installed.');
        }
      };
    } catch {
      setError('Speech playback failed. Check your device’s voice settings and try again.');
    }
  }
  return (
    <>
      <label className="line" htmlFor="sentence">
        Text to read <small>English (US)</small>
      </label>
      <textarea id="sentence" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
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
          : 'Try changing the sentence above. If you hear nothing, check the media volume on your device.'}
      </Feedback>
    </>
  );
}
