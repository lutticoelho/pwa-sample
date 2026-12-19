export function watchNetwork(onChange) {
  const update = () => onChange(navigator.onLine);
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
  return () => {
    window.removeEventListener('online', update);
    window.removeEventListener('offline', update);
  };
}

export async function checkSite(url, controller = new AbortController()) {
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal
    });
    if (!response.ok || (await response.text()).trim() !== 'ok') {
      throw new Error('Unexpected response');
    }
    return 'Site reached';
  } finally {
    clearTimeout(timeout);
  }
}
