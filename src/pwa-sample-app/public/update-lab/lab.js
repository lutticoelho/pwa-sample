const key = 'pwa-samples.live-lab';
const statusText = document.querySelector('#status');
const message = document.querySelector('#message');
const download = document.querySelector('#download');
const activate = document.querySelector('#activate');
const clear = document.querySelector('#clear');
const scope = new URL('./', location.href).href;
const workers = navigator.serviceWorker;

function failed() {
  statusText.textContent = 'Check your connection and site storage, then reload this lab to retry.';
}

function install(version) {
  return workers.register('./worker.js?release=' + version, { scope, updateViaCache: 'none' });
}

async function start() {
  const saved = localStorage.getItem(key);
  if (saved) {
    message.value = saved;
    statusText.textContent = 'Your saved message was restored from local storage.';
    clear.hidden = false;
  }
  clear.onclick = () => {
    localStorage.removeItem(key);
    message.value = '';
    clear.hidden = true;
    statusText.textContent = 'Message removed.';
  };

  // Never update or send messages to the main app registration.
  const current = await workers.getRegistration(scope);
  const registration = current?.scope === scope ? current : await install('1');
  const labControlsPage = () => workers.controller?.scriptURL.startsWith(scope);
  workers.addEventListener('controllerchange', () => {
    if (labControlsPage()) location.reload();
  });
  if (!labControlsPage()) {
    if (registration.active?.state === 'activated') location.reload();
    return;
  }
  const label = await fetch('./release', { cache: 'no-store' });
  if (!label.ok || label.headers.get('content-type')?.includes('html')) throw new Error();
  document.querySelector('#release').textContent = await label.text();
  const next = new URL(workers.controller.scriptURL).searchParams.get('release') === '1' ? '2' : '1';
  function sync() {
    const waiting = registration.waiting;
    download.disabled = !!registration.installing || !!waiting;
    activate.hidden = !waiting;
    if (waiting) statusText.textContent = 'Release ' + next + ' is ready. Only this lab will reload.';
  }
  function observe() {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant') failed();
      sync();
    });
    sync();
  }
  registration.addEventListener('updatefound', observe);
  observe();
  download.onclick = async () => {
    if (!message.value.trim()) {
      message.focus();
      statusText.textContent = 'Enter a message to save.';
      return;
    }
    try {
      localStorage.setItem(key, message.value.trim());
      clear.hidden = false;
      download.disabled = true;
      statusText.textContent = 'Downloading release ' + next + '…';
      await install(next);
    } catch {
      failed();
      sync();
    }
  };
  activate.onclick = () => {
    if (registration.waiting) {
      activate.disabled = true;
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  };
}
start().catch(failed);
