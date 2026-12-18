import React, { useState } from 'react';
import { Square, Sun } from 'lucide-react';
import { measureLight } from '../../examples/light';
import { Feedback, problem, Unavailable } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function Light() {
  const [lux, setLux] = useState<number>();
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const reset = useCapture();
  if (!('AmbientLightSensor' in window)) return <Unavailable />;

  function start() {
    const session = reset();
    setError('');
    setLux(undefined);
    try {
      const stop = measureLight(
        (value: number) => {
          if (session.active()) setLux(value);
        },
        (e: Error) => {
          if (session.active()) {
            reset();
            setError(problem(e));
          }
        }
      );
      session.own((mounted) => {
        stop();
        if (mounted) setActive(false);
      });
      setActive(true);
    } catch (e) {
      setError(problem(e));
    }
  }
  return (
    <>
      {active ? (
        <button onClick={() => reset()}>
          <Square /> Stop sensor
        </button>
      ) : (
        <button className="primary" onClick={start}>
          <Sun /> Start sensor
        </button>
      )}
      {lux != null && (
        <output>
          {lux} lux <meter min="0" max="1000" value={lux} aria-label="Light level up to 1,000 lux" />
        </output>
      )}
      <Feedback error={error}>
        {active
          ? 'Cover the sensor and watch the reading change.'
          : 'Start the sensor to read the light level.'}
      </Feedback>
    </>
  );
}
