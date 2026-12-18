import React, { useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { listen } from '../../examples/speech';
import { Feedback, problem, Unavailable } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function SpeechRecognition() {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const reset = useCapture();
  if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) return <Unavailable />;

  function start() {
    const session = reset();
    setError('');
    setText('');
    try {
      const recognition = listen(
        (value: string) => {
          if (session.active()) setText(value);
        },
        (reason: string) => {
          if (session.active()) {
            setError(problem(reason));
            setListening(false);
          }
        },
        () => {
          if (session.active()) setListening(false);
        }
      );
      session.own((mounted) => {
        if (mounted) setListening(false);
        recognition.abort();
      });
      setListening(true);
    } catch (e) {
      setError(problem(e));
    }
  }

  return (
    <>
      <p className="hint">
        Speak in English. Your browser may send audio to a speech service for transcription.
      </p>
      {listening ? (
        <button onClick={() => reset()}>
          <Square /> Stop listening
        </button>
      ) : (
        <button className="primary" onClick={start}>
          <Mic /> Start listening
        </button>
      )}
      <Feedback error={error}>
        {listening
          ? 'Listening…'
          : text || 'Allow microphone access when prompted. Your words will appear here.'}
      </Feedback>
    </>
  );
}
