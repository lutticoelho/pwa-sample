import React from 'react';
import type { useUpdates } from './useUpdates';

export default function UpdateNotice({ state }: { state: ReturnType<typeof useUpdates> }) {
  if (state.activationError && !state.ready && !state.dismissed)
    return (
      <aside className="update-notice" aria-label="App update">
        <p role="alert">{state.activationError}</p>
        <button onClick={state.later}>Dismiss</button>
      </aside>
    );
  if ((!state.ready || state.dismissed) && !state.applying) return null;
  return (
    <aside className="update-notice" aria-label="App update">
      <div role="status">
        <strong>
          {state.reload ? 'A new version is active in another tab.' : 'An update is ready.'}
        </strong>
        <p>Save unfinished work before reloading. Your saved data stays on this device.</p>
      </div>
      {state.activationError && <p role="alert">{state.activationError}</p>}
      <div className="actions">
        <button className="primary" disabled={state.applying} onClick={state.apply}>
          {state.applying ? 'Updating…' : state.reload ? 'Reload now' : 'Update now'}
        </button>
        <button disabled={state.applying} onClick={state.later}>
          Later
        </button>
      </div>
    </aside>
  );
}
