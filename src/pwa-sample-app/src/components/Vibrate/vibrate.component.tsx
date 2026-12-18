import React, { useState } from 'react';
import { Vibrate } from 'lucide-react';
import { vibrate } from '../../examples/vibrate';
import { Feedback, problem, Unavailable } from '../../ui/Feedback';

export default function Vibration() {
  const [result, setResult] = useState('');
  if (!navigator.vibrate) return <Unavailable />;
  return (
    <>
      <button
        className="primary"
        onClick={() => {
          try {
            setResult(
              vibrate()
                ? 'Pattern sent. If you felt nothing, check your device’s vibration settings.'
                : 'Your browser declined the vibration request.'
            );
          } catch (error) {
            setResult(problem(error));
          }
        }}
      >
        <Vibrate /> Vibrate device
      </button>
      <Feedback>{result || 'This demo needs a device with vibration hardware.'}</Feedback>
    </>
  );
}
