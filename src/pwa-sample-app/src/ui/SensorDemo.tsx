import React, { useEffect, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { Feedback, problem } from './Feedback';
import { useCapture } from './useCapture';

interface Props<T> {
  watch: (read: (value: T) => void) => Promise<() => void>;
  hint: string;
  children: (value: T | undefined) => React.ReactNode;
}

export function formatReading(value: number | null | undefined, unit = '') {
  if (value == null || !Number.isFinite(value)) return '—';
  return (Math.round(value * 10) / 10).toFixed(1) + unit;
}

const labels = {
  idle: 'Stopped',
  starting: 'Starting…',
  waiting: 'Waiting for data…',
  live: 'Live',
};

export default function SensorDemo<T>({ watch, hint, children }: Props<T>) {
  const begin = useCapture();
  const [state, setState] = useState<keyof typeof labels>('idle');
  const [reading, setReading] = useState<T>();
  const [error, setError] = useState('');
  const active = state !== 'idle';

  useEffect(() => {
    function hide() {
      if (document.hidden) begin();
    }
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [begin]);

  async function start() {
    const session = begin();
    setReading(undefined);
    setError('');
    setState('starting');
    let timeout: number | undefined;
    let frame: number | undefined;
    let stop: (() => void) | undefined;
    session.own((mounted) => {
      window.clearTimeout(timeout);
      window.clearTimeout(frame);
      stop?.();
      if (mounted) setState('idle');
    });

    try {
      let latest: T;
      let nextFrame = 0;
      function renderLatest() {
        frame = undefined;
        nextFrame = performance.now() + 100;
        setReading(latest);
      }
      stop = await watch((value) => {
        if (!session.active()) return;
        if (timeout !== undefined) {
          window.clearTimeout(timeout);
          timeout = undefined;
          setState('live');
        }
        // Render at most 10 times per second without losing the final angle.
        latest = value;
        if (frame !== undefined) return;
        const delay = nextFrame - performance.now();
        if (delay > 0) frame = window.setTimeout(renderLatest, delay);
        else renderLatest();
      });
      if (!session.active()) {
        stop();
        return;
      }
      setState('waiting');
      timeout = window.setTimeout(() => {
        if (!session.active()) return;
        begin();
        setError(
          'No readings received. Try a phone with motion sensors, check site permissions and start again.'
        );
      }, 5000);
    } catch (reason) {
      if (!session.active()) return;
      begin();
      setError(problem(reason));
    }
  }

  return (
    <div className="sensor-demo">
      <div className="sensor-controls">
        <button className={active ? '' : 'primary'} onClick={active ? () => begin() : start}>
          {active ? <Square /> : <Play />}
          {active ? 'Stop' : 'Start'}
        </button>
        <span role="status" className={state === 'live' ? 'live' : ''}>
          {state === 'idle' && reading ? 'Last reading' : labels[state]}
        </span>
      </div>
      {error && <Feedback error={error} />}
      {children(reading)}
      {!error && <Feedback>{hint} Readings stay in this tab.</Feedback>}
    </div>
  );
}
