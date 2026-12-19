// Workbox must be configured with skipWaiting: false.
export function watchUpdates(registration, report) {
  let worker;
  function sync() {
    const failed = worker?.state === 'redundant';
    const next = registration.installing || registration.waiting;
    if (worker !== next) {
      worker?.removeEventListener('statechange', sync);
      worker = next;
      worker?.addEventListener('statechange', sync);
    }
    // The first install has no previous version to replace.
    report(registration.active ? registration.waiting : null, failed && !next);
  }
  registration.addEventListener('updatefound', sync);
  sync();
  return () => {
    registration.removeEventListener('updatefound', sync);
    worker?.removeEventListener('statechange', sync);
  };
}

export function applyUpdate(worker) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(false), 15000);
    function finish(ok) {
      clearTimeout(timeout);
      worker.removeEventListener('statechange', changed);
      if (ok) resolve();
      else reject(new Error('Update could not be activated.'));
    }
    function changed() {
      if (worker.state === 'activated') finish(true);
      if (worker.state === 'redundant') finish(false);
    }
    worker.addEventListener('statechange', changed);
    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
      changed();
    } catch {
      finish(false);
    }
  });
}
