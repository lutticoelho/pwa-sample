import React, { useEffect, useState } from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { checkSite, watchNetwork } from '../../examples/network';
import { Feedback } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function NetworkStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  const [result, setResult] = useState('Not tested');
  const [testedAt, setTestedAt] = useState<Date>();
  const [busy, setBusy] = useState(false);
  const begin = useCapture();

  useEffect(
    () =>
      watchNetwork((connected: boolean) => {
        begin();
        setOnline(connected);
        setResult('Not tested');
        setTestedAt(undefined);
      }),
    [begin]
  );

  async function test() {
    const session = begin();
    const controller = new AbortController();
    session.own((mounted) => {
      controller.abort();
      if (mounted) setBusy(false);
    });
    setBusy(true);
    try {
      const message = await checkSite('/network-check.txt', controller);
      if (session.active()) setResult(message);
    } catch {
      if (session.active()) setResult(controller.signal.aborted ? 'Timed out' : 'Site not reached');
    } finally {
      if (session.active()) {
        setTestedAt(new Date());
        setBusy(false);
      }
    }
  }

  return (
    <>
      <dl className="network-results" aria-live="polite">
        <div>
          <dt>Browser status</dt>
          <dd>
            {online ? <Wifi /> : <WifiOff />}
            {online ? 'Online' : 'Offline'}
          </dd>
        </div>
        <div>
          <dt>Site check</dt>
          <dd>
            {busy ? 'Checking…' : result}
            {!busy && testedAt && (
              <time dateTime={testedAt.toISOString()}>{testedAt.toLocaleTimeString()}</time>
            )}
          </dd>
        </div>
      </dl>
      <button className="primary" onClick={test} disabled={busy}>
        <RefreshCw /> Test connection
      </button>
      <Feedback>
        Online means your browser sees a network. The button requests a tiny file from this site
        without using the offline cache.
      </Feedback>
      <div className="guide">
        <h3>Try it in airplane mode</h3>
        <p>
          Test once, then turn on airplane mode and switch off Wi-Fi. Test again while the page
          stays open. Reconnect and repeat.
        </p>
      </div>
    </>
  );
}
