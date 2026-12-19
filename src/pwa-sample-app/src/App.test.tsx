import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from './App';
import { features } from './features';

function visit(route = '/') {
  render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  Reflect.deleteProperty(navigator, 'mediaDevices');
  Reflect.deleteProperty(navigator, 'clipboard');
  for (const key of ['permissions', 'geolocation', 'vibrate']) Reflect.deleteProperty(navigator, key);
});

test('the catalog exposes every sample and shows the current total', () => {
  visit();
  expect(screen.getByText(/Try 27 features on this device/)).toBeVisible();
  expect(features.map((f) => f.path).sort()).toEqual([
    '/app-badge',
    '/camera',
    '/clipboard',
    '/device-motion',
    '/device-orientation',
    '/file-access',
    '/file-handling',
    '/fullscreen',
    '/geolocation',
    '/indexeddb',
    '/lights',
    '/localstorage',
    '/media-session',
    '/microphone',
    '/network-status',
    '/notifications',
    '/picture-in-picture',
    '/protocol-handling',
    '/scanner',
    '/share',
    '/share-target',
    '/shortcuts',
    '/speech-recognition',
    '/text-to-speech',
    '/updates',
    '/vibrate',
    '/wake-lock',
  ]);
  for (const { path, title } of features) {
    expect(screen.getByRole('link', { name: title })).toHaveAttribute('href', path);
  }
});

test('theme choice is independent of demo data and can follow the device again', () => {
  localStorage.setItem('todo-tasks', '[]');
  visit();
  const select = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  select('Dark mode');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(localStorage.getItem('pwa-samples.theme')).toBe('dark');
  select('Light mode');
  expect(document.documentElement.dataset.theme).toBe('light');
  select('System theme');
  expect(document.documentElement.dataset.theme).toBe('system');
  expect(localStorage.getItem('pwa-samples.theme')).toBeNull();
  expect(localStorage.getItem('todo-tasks')).toBe('[]');
});

test('blocked storage still permits an in-memory theme change', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException();
  });
  visit();
  fireEvent.click(screen.getByRole('button', { name: 'Dark mode' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
});

test.each(features)(
  '$path provides a copyable JavaScript example and component link',
  async (feature) => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    visit(feature.path);
    fireEvent.click(screen.getByRole('button', { name: 'View code' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith(feature.code);
    expect(feature.code).not.toContain('export ');
    expect(feature.code).not.toMatch(/^import /m);
    expect(screen.getByRole('link', { name: /JavaScript source/ })).toHaveAttribute(
      'href',
      feature.javascript
    );
    expect(await screen.findByText('Copied', { selector: 'button' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Full React/ })).toHaveAttribute('href', feature.github);
  }
);

test('camera requests are explicit and a late grant after cancellation closes all tracks', async () => {
  const stop = vi.fn();
  let grant!: (media: unknown) => void;
  const getUserMedia = vi.fn(
    () =>
      new Promise((resolve) => {
        grant = resolve;
      })
  );
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  visit('/camera');
  const enable = await screen.findByRole('button', { name: 'Enable camera' });
  expect(getUserMedia).not.toHaveBeenCalled();
  fireEvent.click(enable);
  expect(getUserMedia).toHaveBeenCalledWith({ video: true });
  fireEvent.click(screen.getByRole('button', { name: 'View code' }));
  await act(async () => {
    grant({ getTracks: () => [{ stop }] });
  });
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText('Camera preview')).toBeNull();
});

test('microphone denial explains how to recover and leaves retry available', async () => {
  vi.stubGlobal('MediaRecorder', class {});
  const getUserMedia = vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  visit('/microphone');
  const enable = await screen.findByRole('button', { name: 'Enable microphone' });
  expect(getUserMedia).not.toHaveBeenCalled();
  fireEvent.click(enable);
  expect(await screen.findByRole('alert')).toHaveTextContent('site permissions');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Enable microphone' })).toBeEnabled());
});

test('saved tasks survive the upgrade and clearing the list preserves the theme', async () => {
  localStorage.setItem('todo-tasks', '[{"text":"old task","status":"todo"}]');
  localStorage.setItem('pwa-samples.theme', 'dark');
  visit('/localstorage');
  expect(await screen.findByText('old task')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Clear list' }));
  expect(localStorage.getItem('todo-tasks')).toBe('[]');
  expect(localStorage.getItem('pwa-samples.theme')).toBe('dark');
});

test('a first visit selects System without persisting an override', () => {
  visit();
  expect(screen.getByRole('button', { name: 'System theme' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Light mode' })).toHaveAttribute('aria-pressed', 'false');
  expect(localStorage.getItem('pwa-samples.theme')).toBeNull();
});

test('the install prompt is only used after a click, once, even across navigation', async () => {
  visit('/camera');
  const prompt = vi.fn().mockResolvedValue(undefined);
  const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome: 'dismissed' }),
  });
  act(() => {
    window.dispatchEvent(offer);
  });
  expect(offer.defaultPrevented).toBe(true);
  expect(prompt).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('All features'));
  const install = screen.getByRole('button', { name: 'Install' });
  fireEvent.click(install);
  expect(await screen.findByText('Installation canceled.')).toBeInTheDocument();
  fireEvent.click(install);
  expect(prompt).toHaveBeenCalledTimes(1);
  expect(screen.getByText('iPhone or iPad')).toBeVisible();
  act(() => {
    window.dispatchEvent(new Event('appinstalled'));
  });
  expect(screen.queryByRole('button', { name: 'Install' })).toBeNull();
});

test('standalone launches do not offer installation', () => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('standalone') }));
  visit();
  expect(screen.queryByRole('button', { name: 'Install' })).toBeNull();
  expect(screen.getByText('PWA Samples is installed')).toBeVisible();
});

test('the sensor guide remains accessible even without sensor support', async () => {
  visit('/lights');
  expect(await screen.findByText(/isn’t exposing the ambient light/)).toBeVisible();
  fireEvent.click(screen.getByText('How to enable it in Chrome'));
  expect(screen.getByText('Experimental Web Platform features')).toBeVisible();
  expect(screen.getByRole('link', { name: /Chrome’s guide/ })).toHaveAttribute(
    'href',
    'https://developer.chrome.com/docs/web-platform/chrome-flags'
  );
});

test('the offline exercise links to the saved list', async () => {
  visit('/localstorage');
  expect(await screen.findByText(/airplane mode/i, { selector: 'h3' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'this page' })).toHaveAttribute('href', '/localstorage');
  expect(screen.getByText(/same browser and profile/)).toBeVisible();
});

test('speech languages load asynchronously and the selected regional voice is used', async () => {
  const voices = [
    { lang: 'en-US', name: 'English' },
    { lang: 'pt-BR', name: 'Brazil' },
    { lang: 'pt_BR', name: 'Another Brazilian voice' },
    { lang: 'pt-PT', name: 'Portugal' },
  ];
  const getVoices = vi.fn().mockReturnValue([]);
  const speak = vi.fn();
  const synth = Object.assign(new EventTarget(), { getVoices, speak, cancel: vi.fn() });
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(public text: string) {}
    }
  );
  visit('/text-to-speech');
  const select = await screen.findByRole('combobox', { name: 'Language' });
  expect(select).toBeDisabled();
  getVoices.mockReturnValue(voices);
  act(() => {
    synth.dispatchEvent(new Event('voiceschanged'));
  });
  expect(screen.getAllByRole('option')).toHaveLength(3);
  fireEvent.change(select, { target: { value: 'pt-br' } });
  act(() => {
    synth.dispatchEvent(new Event('voiceschanged'));
  });
  fireEvent.change(screen.getByLabelText('Text to read'), { target: { value: 'Olá' } });
  fireEvent.click(screen.getByRole('button', { name: 'Read aloud' }));
  expect(speak).toHaveBeenCalledWith(
    expect.objectContaining({ text: 'Olá', lang: 'pt-BR', voice: voices[1] })
  );
});

test('mobile recognition highlights the result and keeps the transcript inline', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width') }));
  vi.stubGlobal(
    'SpeechRecognition',
    class {
      onresult!: (e: unknown) => void;
      onend!: () => void;
      start() {}
      stop() {
        this.onresult({ results: [[{ transcript: 'Testing the microphone' }]] });
        this.onend();
      }
      abort() {}
    }
  );
  const show = vi.fn();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { value: show, configurable: true });
  try {
    visit('/speech-recognition');
    fireEvent.click(await screen.findByRole('button', { name: 'Start listening' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop listening' }));
    expect(show).toHaveBeenCalledOnce();
    expect(screen.getByRole('status', { name: 'Transcript' })).toHaveTextContent(
      'Testing the microphone'
    );
  } finally {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }
});

function setNavigator(name: string, value: unknown) {
  Object.defineProperty(navigator, name, { configurable: true, value });
}

test('the catalog labels unavailable APIs without activating devices or hiding links', () => {
  const getUserMedia = vi.fn();
  const query = vi.fn();
  setNavigator('mediaDevices', { getUserMedia });
  setNavigator('permissions', { query });
  vi.stubGlobal('MediaRecorder', undefined);
  visit();
  expect(screen.getByRole('link', { name: 'Camera' })).not.toHaveAccessibleDescription();
  expect(screen.getByRole('link', { name: 'Microphone' })).toHaveAccessibleDescription('Unavailable');
  expect(query).not.toHaveBeenCalled();
  expect(getUserMedia).not.toHaveBeenCalled();
});

test('an insecure context explains how to turn on camera support and still shows code', async () => {
  vi.stubGlobal('isSecureContext', false);
  const getUserMedia = vi.fn();
  setNavigator('mediaDevices', { getUserMedia });
  visit('/camera');
  expect(screen.getByText('HTTPS required')).toBeVisible();
  expect(screen.getByText(/over HTTPS or on localhost/)).toBeVisible();
  expect(screen.queryByText('Enable camera')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'View code' }));
  expect(await screen.findByText('Copy code')).toBeEnabled();
  expect(getUserMedia).not.toHaveBeenCalled();
});

test('camera access follows permission changes and unsubscribes on navigation', async () => {
  const permission = Object.assign(new EventTarget(), { state: 'prompt' });
  const remove = vi.spyOn(permission, 'removeEventListener');
  const query = vi.fn().mockResolvedValue(permission);
  const getUserMedia = vi.fn();
  setNavigator('permissions', { query });
  setNavigator('mediaDevices', { getUserMedia });
  visit('/camera');
  expect(await screen.findByText('Permission required')).toBeVisible();
  expect(query).toHaveBeenCalledWith({ name: 'camera' });
  act(() => {
    permission.state = 'denied';
    permission.dispatchEvent(new Event('change'));
  });
  expect(screen.getByText('Permission blocked')).toBeVisible();
  expect(screen.getByText(/browser settings/)).toBeVisible();
  act(() => {
    permission.state = 'granted';
    permission.dispatchEvent(new Event('change'));
  });
  expect(screen.getByText('Permission granted')).toBeVisible();
  expect(getUserMedia).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('All features'));
  expect(remove).toHaveBeenCalledWith('change', expect.any(Function));
});

test('a rejected permission descriptor still allows a location request and cleanup', async () => {
  const query = vi.fn().mockRejectedValue(new TypeError('Unsupported descriptor'));
  const watchPosition = vi.fn().mockReturnValue(11);
  const clearWatch = vi.fn();
  setNavigator('permissions', { query });
  setNavigator('geolocation', { watchPosition, clearWatch });
  visit('/geolocation');
  const start = await screen.findByText('Get location');
  expect(query).toHaveBeenCalledWith({ name: 'geolocation' });
  expect(screen.getByText('API detected')).toBeVisible();
  expect(watchPosition).not.toHaveBeenCalled();
  fireEvent.click(start);
  expect(watchPosition).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: 'View code' }));
  expect(clearWatch).toHaveBeenCalledWith(11);
});

test('a blocked storage getter never takes down the catalog or the example', async () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  visit();
  const link = screen.getByRole('link', { name: 'Local storage' });
  expect(link).toHaveAccessibleDescription('Unavailable');
  fireEvent.click(link);
  expect(screen.getByText(/Allow site data/)).toBeVisible();
  expect(await screen.findByText('Copy code')).toBeEnabled();
});

test('a prefixed speech API is available without opening the microphone', async () => {
  const recognition = vi.fn();
  vi.stubGlobal('webkitSpeechRecognition', recognition);
  visit('/speech-recognition');
  expect(await screen.findByText('Start listening')).toBeEnabled();
  expect(recognition).not.toHaveBeenCalled();
});

test('vibration fires only on explicit activation and reports a declined request', async () => {
  const vibrate = vi.fn().mockReturnValue(false);
  setNavigator('vibrate', vibrate);
  visit('/vibrate');
  const start = await screen.findByText('Vibrate device');
  expect(vibrate).not.toHaveBeenCalled();
  fireEvent.click(start);
  expect(vibrate).toHaveBeenCalledWith([100, 80, 100, 80, 300]);
  expect(screen.getByText(/declined the vibration/)).toBeVisible();
});

test('light readings stop when leaving the sample', async () => {
  const start = vi.fn();
  const stop = vi.fn();
  vi.stubGlobal(
    'AmbientLightSensor',
    class {
      start = start;
      stop = stop;
    }
  );
  visit('/lights');
  const button = await screen.findByText('Start sensor');
  expect(start).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(start).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByText('All features'));
  expect(stop).toHaveBeenCalledOnce();
});

test('the compatibility report checks all samples without activating devices or writing data', async () => {
  const capture = vi.fn();
  setNavigator('mediaDevices', { getUserMedia: capture });
  setNavigator('geolocation', { watchPosition: capture, clearWatch: vi.fn() });
  setNavigator('vibrate', capture);
  vi.stubGlobal('MediaRecorder', class {});
  vi.stubGlobal('SpeechRecognition', capture);
  vi.stubGlobal('AmbientLightSensor', capture);
  const query = vi.fn().mockImplementation(async ({ name }) => {
    if (name === 'microphone') throw new TypeError();
    return Object.assign(new EventTarget(), { state: name === 'camera' ? 'denied' : 'prompt' });
  });
  setNavigator('permissions', { query });
  const write = vi.spyOn(Storage.prototype, 'setItem');
  visit();
  fireEvent.click(screen.getByRole('link', { name: 'Check device compatibility' }));
  expect(await screen.findByRole('heading', { name: 'Device compatibility' })).toBeVisible();
  expect(await screen.findByText('Permission blocked')).toBeVisible();
  expect(screen.getByText('Permission unknown')).toBeVisible();
  expect(screen.getByText('Permission required')).toBeVisible();
  const count = screen.getAllByText('API detected').length;
  expect(screen.getAllByText('Check on device')).toHaveLength(4);
  expect(screen.getByText(count + ' of ' + (features.length - 4))).toBeVisible();
  for (const { path, title } of features) {
    const link = screen.getByRole('link', { name: title });
    expect(link).toHaveAttribute('href', path);
    expect(link).toHaveAccessibleDescription();
  }
  expect(screen.getByRole('link', { name: 'Camera' })).toHaveAccessibleDescription(
    /API detected.*Permission blocked/
  );
  expect(query).toHaveBeenCalledTimes(3);
  expect(capture).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

test('rechecking updates the detected total and re-reads API presence on resume', () => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  setNavigator('vibrate', undefined);
  visit('/compatibility');
  const link = screen.getByRole('link', { name: 'Vibration' });
  const baseline = screen.getAllByText('API detected').length;
  expect(link).toHaveAccessibleDescription('Unavailable');
  const vibrate = vi.fn();
  setNavigator('vibrate', vibrate);
  fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
  expect(link).toHaveAccessibleDescription('API detected');
  expect(screen.getByText(baseline + 1 + ' of ' + (features.length - 4))).toBeVisible();
  setNavigator('vibrate', undefined);
  fireEvent(document, new Event('visibilitychange'));
  expect(link).toHaveAccessibleDescription('Unavailable');
  expect(vibrate).not.toHaveBeenCalled();
});

test('rechecking replaces listeners and ignores a late permission query', async () => {
  let resolve!: (p: unknown) => void;
  const old = Object.assign(new EventTarget(), { state: 'denied' });
  const latest = Object.assign(new EventTarget(), { state: 'granted' });
  const remove = vi.spyOn(latest, 'removeEventListener');
  const query = vi
    .fn()
    .mockReturnValueOnce(
      new Promise((r) => {
        resolve = r;
      })
    )
    .mockResolvedValue(latest);
  setNavigator('mediaDevices', { getUserMedia: vi.fn() });
  setNavigator('permissions', { query });
  vi.stubGlobal('MediaRecorder', undefined);
  visit('/compatibility');
  fireEvent.click(screen.getByText('Check again'));
  expect(await screen.findByText('Permission granted')).toBeVisible();
  await act(async () => {
    resolve(old);
  });
  expect(screen.queryByText('Permission blocked')).toBeNull();
  act(() => {
    latest.state = 'prompt';
    latest.dispatchEvent(new Event('change'));
  });
  expect(screen.getByText('Permission required')).toBeVisible();
  fireEvent.click(screen.getByText('All features'));
  expect(remove).toHaveBeenCalledWith('change', expect.any(Function));
});

test('an insecure report distinguishes HTTPS from unsupported APIs without querying permission', () => {
  vi.stubGlobal('isSecureContext', false);
  const query = vi.fn();
  setNavigator('permissions', { query });
  visit('/compatibility');
  expect(screen.getByRole('link', { name: 'Camera' })).toHaveAccessibleDescription('HTTPS required');
  expect(screen.getByRole('link', { name: 'Local storage' })).toHaveAccessibleDescription(
    'API detected'
  );
  expect(query).not.toHaveBeenCalled();
});

test.each(features)('$path exposes its requirements and a link back to the report', async (feature) => {
  visit(feature.path);
  const button = screen.getByRole('button', { name: 'Compatibility' });
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('region', { name: 'Feature requirements' })).toBeVisible();
  fireEvent.click(screen.getByRole('link', { name: 'Check all features' }));
  expect(screen.getByRole('heading', { name: 'Device compatibility' })).toBeVisible();
});

test('opening compatibility stops a running mobile capture', async () => {
  const clearWatch = vi.fn();
  setNavigator('geolocation', { watchPosition: vi.fn(() => 23), clearWatch });
  visit('/geolocation');
  fireEvent.click(await screen.findByText('Get location'));
  fireEvent.click(screen.getByRole('button', { name: 'Compatibility' }));
  expect(clearWatch).toHaveBeenCalledWith(23);
});
