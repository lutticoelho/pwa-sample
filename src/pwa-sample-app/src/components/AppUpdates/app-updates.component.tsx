import React, { useContext, useState } from 'react';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { Updates } from '../../ui/useUpdates';
import UpdateNotice from '../../ui/UpdateNotice';

function releaseLabel(release: typeof __RELEASE__) {
  const date = new Date(release.buildDate);
  return (
    <>
      {release.version}
      {release.commit && ' · ' + release.commit}
      <time dateTime={release.buildDate}>{date.toLocaleString()}</time>
    </>
  );
}

const noteKey = 'pwa-samples.update-demo';
function Simulation() {
  const [note, setNote] = useState('');
  const [step, setStep] = useState<'edit' | 'saved' | 'ready' | 'done'>(() => {
    try {
      return localStorage.getItem(noteKey) ? 'saved' : 'edit';
    } catch {
      return 'edit';
    }
  });
  const [error, setError] = useState('');
  function save() {
    try {
      localStorage.setItem(noteKey, note.trim());
      setError('');
      setStep('saved');
    } catch {
      setError('Allow site storage to save a test message.');
    }
  }
  function apply() {
    try {
      const saved = localStorage.getItem(noteKey);
      if (!saved) throw new Error();
      setNote(saved);
      setStep('done');
      setError('');
    } catch {
      setError('Could not read the message. Check site storage and try again.');
    }
  }
  return (
    <div className="guide">
      <h3>Simulate an update</h3>
      <p>This exercise uses local storage. It works offline and leaves the app version unchanged.</p>
      {step === 'edit' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) save();
          }}
        >
          <label htmlFor="note">Test message</label>
          <input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={150} />
          <button disabled={!note.trim()}>Save in version 1</button>
        </form>
      )}
      <div role="status">
        {step === 'saved' && <p>Version 1 saved your message on this device.</p>}
        {step === 'ready' && <p>Version 2 is ready to try.</p>}
        {step === 'done' && (
          <p>
            Version 2 read your saved message
            <br />
            <strong dir="auto">{note}</strong>
          </p>
        )}
      </div>
      {step === 'saved' && (
        <button
          onClick={() => {
            setNote('');
            setStep('ready');
          }}
        >
          Simulate release
        </button>
      )}
      {step === 'ready' && <button onClick={apply}>Apply simulated update</button>}
      {step !== 'edit' && (
        <button
          className="link"
          onClick={() => {
            try {
              localStorage.removeItem(noteKey);
              setError('');
              setNote('');
              setStep('edit');
            } catch {
              setError('Could not remove the test message.');
            }
          }}
        >
          Clear test message
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default function AppUpdates() {
  const state = useContext(Updates)!;
  const { latest, lastCheck, online, supported, ready, checking, offlineReady } = state;
  function status() {
    if (!supported) return 'Use a production build to check for updates.';
    if (state.applying) return 'Updating…';
    if (ready) return state.reload ? 'Reload to switch versions.' : 'Ready to install.';
    if (!online) return 'Offline. We’ll check again when you reconnect.';
    if (checking) return 'Checking for updates…';
    if (state.error) return state.error;
    if (!latest) return 'Waiting for a check.';
    return latest.buildDate === __RELEASE__.buildDate
      ? 'You’re up to date.'
      : 'A different build is published. Check again if the download does not finish.';
  }
  return (
    <div className="updates">
      <dl>
        <div>
          <dt>Current build</dt>
          <dd>{releaseLabel(__RELEASE__)}</dd>
        </div>
        <div>
          <dt>Latest published</dt>
          <dd>{latest ? releaseLabel(latest) : 'Unknown'}</dd>
        </div>
        <div>
          <dt>Connection</dt>
          <dd>{online ? 'Online' : 'Offline'}</dd>
        </div>
        <div>
          <dt>Service worker</dt>
          <dd>{offlineReady ? 'Active' : supported ? 'Not active' : 'Disabled'}</dd>
        </div>
        <div>
          <dt>Offline access</dt>
          <dd>{offlineReady ? 'Ready' : 'Not ready'}</dd>
        </div>
        <div>
          <dt>Last checked</dt>
          <dd>{lastCheck ? lastCheck.toLocaleTimeString() : 'Not yet'}</dd>
        </div>
      </dl>
      <p role="status">{status()}</p>
      {state.error && ready && <p role="alert">{state.error}</p>}
      <div className="actions">
        <button onClick={state.check} disabled={!supported || !online || checking || state.applying}>
          <RefreshCw /> Check for updates
        </button>
        {ready && state.dismissed && (
          <button className="primary" onClick={state.apply} disabled={state.applying}>
            {state.reload ? 'Reload now' : 'Update now'}
          </button>
        )}
      </div>
      <UpdateNotice state={state} />
      <Simulation />
      <div className="guide">
        <h3>Try a real service worker</h3>
        <p>Switch between two sample releases in a separate tab. Only the demo page updates.</p>
        {online ? (
          <a className="link" href="/update-lab/" target="_blank" rel="noreferrer">
            Open update lab <ArrowUpRight />
          </a>
        ) : (
          <p>Reconnect to open the lab.</p>
        )}
      </div>
    </div>
  );
}
