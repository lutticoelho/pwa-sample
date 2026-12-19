import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { keepScreenAwake } from '../../examples/wakeLock';
import { Feedback } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function WakeLock() {
  const [state, setState] = useState<'idle' | 'pending' | 'active' | 'released'>('idle');
  const [error, setError] = useState('');
  const begin = useCapture();

  useEffect(() => {
    function onVisibility() {
      if (document.hidden) begin();
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [begin]);

  async function enable() {
    const request = begin();
    setState('pending');
    setError('');
    let lock: WakeLockSentinel | undefined;
    function released() {
      if (request.active()) setState('released');
    }
    request.own((mounted) => {
      lock?.removeEventListener('release', released);
      if (lock && !lock.released) void lock.release();
      if (mounted) setState('released');
    });
    try {
      lock = await keepScreenAwake();
      if (!request.active()) {
        await lock.release();
        return;
      }
      if (lock.released) return released();
      lock.addEventListener('release', released, { once: true });
      setState('active');
    } catch {
      if (!request.active()) return;
      setState('idle');
      setError('Wake lock unavailable. Keep this tab visible, check battery saver and try again.');
    }
  }

  const active = state === 'active';
  return (
    <>
      <div className="wake-status" role="status">
        {active ? <Sun /> : <Moon />}
        {active
          ? 'Screen kept awake'
          : state === 'pending'
            ? 'Requesting wake lock…'
            : 'Normal screen timeout'}
      </div>
      {active ? (
        <button onClick={() => begin()}>Release wake lock</button>
      ) : (
        <button className="primary" disabled={state === 'pending'} onClick={enable}>
          Keep screen awake
        </button>
      )}
      <Feedback error={error}>
        {state === 'released'
          ? 'Wake lock released. Select Keep screen awake to start again.'
          : 'Uses extra battery. Leaving this demo releases the lock. Your device can also end it.'}
      </Feedback>
    </>
  );
}
