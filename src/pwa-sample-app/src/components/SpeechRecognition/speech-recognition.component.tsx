import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { listen } from '../../examples/speech';
import { Feedback, problem, Unavailable } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function SpeechRecognition() {
  const dialog = useRef<HTMLDialogElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const finish = useRef<() => void>();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const reset = useCapture();
  useEffect(() => {
    if (text && window.matchMedia?.('(max-width: 799px)').matches) {
      dialog.current?.showModal?.();
    }
  }, [text]);

  if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) return <Unavailable />;

  function start() {
    const session = reset();
    setError('');
    setText('');
    try {
      const recognition = listen(
        (value: string) => {
          if (!session.active()) return;
          const transcript = value.trim();
          if (transcript) setText(transcript);
          else setError(problem('no-speech'));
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
      // Stop requests a final transcript. Abort only when leaving the demo.
      finish.current = () => recognition.stop();
      session.own((mounted) => {
        finish.current = undefined;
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
        <button onClick={() => finish.current?.()}>
          <Square /> Stop listening
        </button>
      ) : (
        <button ref={startButton} className="primary" onClick={start}>
          <Mic /> Start listening
        </button>
      )}
      {text ? (
        <>
          <div className="transcript" role="status" aria-label="Transcript" aria-atomic="true">
            <strong>What we heard</strong>
            <p dir="auto">{text}</p>
          </div>
          <dialog
            className="transcript"
            ref={dialog}
            aria-labelledby="transcript-title"
            aria-describedby="transcript-text"
            onClose={() => startButton.current?.focus({ preventScroll: true })}
          >
            <strong id="transcript-title">What we heard</strong>
            <p id="transcript-text" dir="auto">
              {text}
            </p>
            <form method="dialog">
              <button className="primary">Done</button>
            </form>
          </dialog>
        </>
      ) : (
        <Feedback error={error}>
          {listening
            ? 'Listening…'
            : 'Allow microphone access when prompted. Your words will appear here.'}
        </Feedback>
      )}
    </>
  );
}
