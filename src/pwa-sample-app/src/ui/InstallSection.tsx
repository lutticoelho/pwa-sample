import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Listen at the app level so a direct visit to a demo doesn't lose the one-shot event.
export function useInstallation() {
  const [offer, setOffer] = useState<InstallEvent>();
  const [installed, setInstalled] = useState(false);
  const [standalone, setStandalone] = useState(
    () =>
      !!window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
  );

  useEffect(() => {
    const mode = window.matchMedia?.('(display-mode: standalone)');
    const changed = (e: MediaQueryListEvent) => setStandalone(e.matches);
    const available = (event: Event) => {
      event.preventDefault();
      setInstalled(false);
      setOffer(event as InstallEvent);
    };
    const complete = () => {
      setInstalled(true);
      setOffer(undefined);
    };
    window.addEventListener('beforeinstallprompt', available);
    window.addEventListener('appinstalled', complete);
    mode?.addEventListener?.('change', changed);
    return () => {
      window.removeEventListener('beforeinstallprompt', available);
      window.removeEventListener('appinstalled', complete);
      mode?.removeEventListener?.('change', changed);
    };
  }, []);

  return { installed: standalone || installed, offer, consume: () => setOffer(undefined) };
}

export default function InstallSection({
  installed,
  offer,
  consume,
}: ReturnType<typeof useInstallation>) {
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const instructions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (help) instructions.current?.scrollIntoView?.({ block: 'nearest' });
  }, [help]);

  async function install() {
    if (!offer) {
      setHelp(!help);
      return;
    }
    consume();
    setBusy(true);
    setHelp(false);
    setNotice('');
    try {
      await offer.prompt();
      const { outcome } = await offer.userChoice;
      setNotice(outcome === 'accepted' ? 'Installation requested.' : 'Installation canceled.');
    } catch {
      setHelp(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="install" aria-label="App installation">
      <div>
        <h2>{installed ? 'PWA Samples is installed' : 'Install PWA Samples'}</h2>
        <p>
          {installed
            ? 'Open it from your device’s app list or home screen.'
            : 'Add a shortcut and launch the samples in their own window.'}
        </p>
      </div>
      {!installed && (
        <>
          <button
            onClick={install}
            disabled={busy}
            aria-expanded={offer ? undefined : help}
            aria-controls={offer ? undefined : 'install-help'}
          >
            <Download /> Install
          </button>
          {notice && <p role="status">{notice}</p>}
          <div ref={instructions} hidden={!help} id="install-help">
            <p>Your browser hasn’t offered an install prompt. Try its menu instead.</p>
            <ul>
              <li>
                <strong>iPhone or iPad</strong> — In Safari, tap Share, then Add to Home Screen. Turn on
                Open as Web App if available and tap Add.
              </li>
              <li>
                <strong>Android</strong> — In Chrome, open the menu and choose Add to Home screen, then
                Install.
              </li>
              <li>
                <strong>Desktop</strong> — Look for the install icon in the address bar or the install
                option in your browser menu.
              </li>
            </ul>
            <p>
              If these options are missing, the app may already be installed or your browser may not
              support installation. You can still try the samples here.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
