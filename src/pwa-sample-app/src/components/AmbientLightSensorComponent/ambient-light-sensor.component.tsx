import React, { useState } from 'react';
import { Square, Sun } from 'lucide-react';
import { measureLight } from '../../examples/light';
import { Feedback, problem } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function Light() {
  const [lux, setLux] = useState<number>();
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const reset = useCapture();
  const supported = typeof Reflect.get(window, 'AmbientLightSensor') === 'function';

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
      {supported ? (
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
      ) : (
        <Feedback>
          This browser isn’t exposing the ambient light sensor. You can still view the code.
        </Feedback>
      )}
      <div className="guide">
        <h3>Sensor setup</h3>
        <p>
          Some devices require experimental browser features. You also need a compatible light sensor.
        </p>
        <details>
          <summary>How to enable it in Chrome</summary>
          <ol>
            <li>
              Type <code>chrome://flags</code> in the address bar.
            </li>
            <li>
              Search for <strong>Experimental Web Platform features</strong>. If available, select
              Enabled and relaunch Chrome.
            </li>
            <li>Return to this page and select Start sensor.</li>
          </ol>
          <p>
            This switch affects other experimental features too. Use a test browser and restore Default
            afterward.
          </p>
        </details>
        <a
          className="link"
          href="https://developer.chrome.com/docs/web-platform/chrome-flags"
          target="_blank"
          rel="noreferrer"
        >
          Chrome’s guide to experimental features
        </a>
      </div>
    </>
  );
}
