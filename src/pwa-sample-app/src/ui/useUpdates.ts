import { createContext, useEffect, useRef, useState } from 'react';
import { applyUpdate, watchUpdates } from '../examples/updates';

const HOUR = 60 * 60 * 1000;
const MIN_GAP = 60 * 1000;

async function publishedRelease(): Promise<typeof __RELEASE__> {
  const response = await fetch('/version.json', {
    cache: 'no-store',
    signal: AbortSignal.timeout?.(10000),
  });
  if (!response.ok) throw new Error('Release unavailable');
  const data = await response.json();
  if (
    typeof data?.version !== 'string' ||
    typeof data.buildDate !== 'string' ||
    !Number.isFinite(Date.parse(data.buildDate)) ||
    !(data.commit === null || typeof data.commit === 'string')
  )
    throw new Error('Invalid release');
  return data;
}

export function useUpdates(enabled = import.meta.env.PROD) {
  const [latest, setLatest] = useState<typeof __RELEASE__>();
  const [lastCheck, setLastCheck] = useState<Date>();
  const [checking, setChecking] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [reload, setReload] = useState(false);
  const [activationError, setActivationError] = useState('');
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const manual = useRef<() => void>();
  const requested = useRef(false);
  const supported = enabled && typeof navigator.serviceWorker?.register === 'function';

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('offline', sync);
    window.addEventListener('online', sync);
    return () => {
      window.removeEventListener('offline', sync);
      window.removeEventListener('online', sync);
    };
  }, []);

  useEffect(() => {
    if (!supported) return;
    const container = navigator.serviceWorker;
    let disposed = false;
    let inFlight = false;
    let previous = 0;
    let registration: ServiceWorkerRegistration | undefined;
    let unsubscribe: (() => void) | undefined;
    let offered: ServiceWorker | null = null;
    let controller = container.controller;

    function observe(reg: ServiceWorkerRegistration) {
      if (disposed || registration === reg) return;
      registration = reg;
      unsubscribe?.();
      unsubscribe = watchUpdates(reg, (worker: ServiceWorker | null, failed: boolean) => {
        if (failed) setError('The download failed. Check again to retry.');
        if (worker && worker !== offered) setDismissed(false);
        offered = worker;
        setWaiting(worker);
      });
    }

    async function check(force = false) {
      if (disposed || inFlight || (!force && previous && Date.now() - previous < MIN_GAP)) return;
      inFlight = true;
      previous = Date.now();
      setChecking(true);
      setError('');
      setActivationError('');
      try {
        // Recover an existing registration and its pending update even when offline.
        const existing = await container.getRegistration('/');
        if (disposed) return;
        if (existing) observe(existing);
        if (!navigator.onLine) return;
        const reg =
          existing || (await container.register('/service-worker.js', { updateViaCache: 'none' }));
        if (disposed) return;
        observe(reg);
        // Metadata is informational. Only Workbox can report a completed installation.
        const [update, release] = await Promise.allSettled([
          existing && !reg.installing ? reg.update() : Promise.resolve(),
          publishedRelease(),
        ]);
        if (disposed) return;
        if (release.status === 'fulfilled') setLatest(release.value);
        else setLatest(undefined);
        if (update.status === 'rejected' || release.status === 'rejected') {
          setError('Could not complete the check. Try again when connected.');
        } else {
          setLastCheck(new Date());
        }
      } catch {
        if (!disposed) setError('Could not reach the update service. Try again later.');
      } finally {
        inFlight = false;
        if (!disposed) setChecking(false);
      }
    }

    // A second tab may activate the update. Never interrupt work in this one.
    function changed() {
      const changedVersion = controller && container.controller !== controller;
      controller = container.controller;
      if (changedVersion && !requested.current) {
        setReload(true);
        setDismissed(false);
      }
    }
    function visible() {
      if (document.visibilityState === 'visible' && navigator.onLine) void check();
    }
    function reconnect() {
      void check(true);
    }

    manual.current = () => {
      setDismissed(false);
      void check(true);
    };
    container.ready.then(() => {
      if (!disposed) setOfflineReady(true);
    });
    container.addEventListener('controllerchange', changed);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('online', reconnect);
    const interval = window.setInterval(visible, HOUR);
    void check();
    return () => {
      disposed = true;
      manual.current = undefined;
      unsubscribe?.();
      window.clearInterval(interval);
      container.removeEventListener('controllerchange', changed);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('online', reconnect);
    };
  }, [supported]);

  async function apply() {
    if (requested.current || (!waiting && !reload)) return;
    setActivationError('');
    requested.current = true;
    setApplying(true);
    try {
      if (!reload) await applyUpdate(waiting);
      window.location.reload();
    } catch {
      requested.current = false;
      setApplying(false);
      setActivationError('Could not activate the update. Check again to retry.');
    }
  }

  return {
    supported,
    online,
    offlineReady,
    latest,
    lastCheck,
    checking,
    error,
    activationError,
    applying,
    reload,
    ready: !!waiting || reload,
    dismissed,
    later: () => setDismissed(true),
    check: () => manual.current?.(),
    apply,
  };
}

export const Updates = createContext<ReturnType<typeof useUpdates> | null>(null);
