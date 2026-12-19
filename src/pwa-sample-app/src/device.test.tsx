import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App';
import pkg from '../package.json';
import { checkSupport } from './compatibility';

function visit(route: string) {
  vi.stubGlobal('scrollTo', vi.fn());
  render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

function device(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { configurable: true, value });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const name of ['share', 'canShare', 'clipboard', 'wakeLock']) {
    Reflect.deleteProperty(navigator, name);
  }
  for (const name of ['fullscreenElement', 'fullscreenEnabled', 'exitFullscreen']) {
    Reflect.deleteProperty(document, name);
  }
  Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen');
});

test('the running release uses the package version', () => {
  expect(__RELEASE__.version).toBe(pkg.version);
});

test('compatibility checks detect APIs without activating any of them', () => {
  const call = vi.fn();
  device('share', call);
  device('clipboard', { readText: call, writeText: call });
  device('wakeLock', { request: call });
  visit('/compatibility');
  for (const name of ['Native share', 'Clipboard', 'Screen wake lock']) {
    expect(screen.getByRole('link', { name })).toHaveAccessibleDescription('API detected');
  }
  expect(call).not.toHaveBeenCalled();
  vi.stubGlobal('isSecureContext', false);
  for (const id of ['share', 'clipboard', 'wakeLock'] as const) {
    expect(checkSupport(id).label).toBe('HTTPS required');
  }
});

test('share uses the displayed link and treats cancellation as a normal outcome', async () => {
  const share = vi
    .fn()
    .mockRejectedValueOnce(new DOMException('Cancel', 'AbortError'))
    .mockResolvedValue(undefined);
  device('share', share);
  visit('/share');
  const button = await screen.findByText('Share');
  expect(share).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: ' Test ' } });
  fireEvent.click(button);
  expect(share).toHaveBeenCalledWith({ text: 'Test', url: location.origin + '/' });
  expect(await screen.findByText(/Sharing canceled/)).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.click(button);
  expect(await screen.findByText(/Share menu closed/)).toBeVisible();
});

test('unsupported share data never opens the menu', async () => {
  const share = vi.fn();
  device('canShare', () => false);
  device('share', share);
  visit('/share');
  fireEvent.click(await screen.findByText('Share'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not share');
  expect(share).not.toHaveBeenCalled();
});

test('the clipboard is read only on Paste and a rejection leaves manual paste available', async () => {
  const readText = vi.fn().mockRejectedValueOnce(new DOMException()).mockResolvedValue('Olá');
  const writeText = vi.fn().mockResolvedValue(undefined);
  device('clipboard', { readText, writeText });
  visit('/clipboard');
  const copy = await screen.findByText('Copy text');
  expect(writeText).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Text to copy'), { target: { value: 'Olá' } });
  fireEvent.click(copy);
  expect(await screen.findByText(/Copied\./)).toBeVisible();
  expect(writeText).toHaveBeenCalledWith('Olá');
  expect(readText).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Paste text'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Paste blocked');
  expect(screen.getByLabelText('Pasted text')).not.toHaveAttribute('readonly');
  fireEvent.click(screen.getByText('Paste text'));
  expect(await screen.findByText(/Pasted from the clipboard/)).toBeVisible();
  expect(screen.getByLabelText('Pasted text')).toHaveValue('Olá');
});

test('write-only clipboard support still offers a manual paste field', async () => {
  device('clipboard', { writeText: vi.fn() });
  visit('/clipboard');
  expect(await screen.findByText('Copy text')).toBeEnabled();
  expect(screen.queryByText('Paste text')).toBeNull();
  expect(screen.getByLabelText('Pasted text')).toBeEnabled();
});

test('fullscreen follows browser exits as well as the preview button', async () => {
  const exit = vi.fn();
  const enter = vi.fn();
  Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
    configurable: true,
    value: enter,
  });
  Object.defineProperties(document, {
    fullscreenEnabled: { configurable: true, value: true },
    exitFullscreen: { configurable: true, value: exit },
    fullscreenElement: { configurable: true, writable: true, value: null },
  });
  visit('/fullscreen');
  const button = await screen.findByText('Enter fullscreen');
  expect(enter).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(enter.mock.contexts[0]).toBe(button.parentElement);
  Reflect.set(document, 'fullscreenElement', button.parentElement);
  fireEvent(document, new Event('fullscreenchange'));
  fireEvent.click(screen.getByText('Exit fullscreen'));
  expect(exit).toHaveBeenCalledOnce();
  Reflect.set(document, 'fullscreenElement', null);
  fireEvent(document, new Event('fullscreenchange'));
  expect(screen.getByText('Enter fullscreen')).toBeEnabled();
});

function sentinel() {
  return Object.assign(new EventTarget(), {
    released: false,
    release: vi.fn().mockResolvedValue(undefined),
  });
}

test('a wake lock can be released by the system or the user, with no automatic retry', async () => {
  const first = sentinel();
  const next = sentinel();
  const request = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(next);
  device('wakeLock', { request });
  visit('/wake-lock');
  const start = await screen.findByText('Keep screen awake');
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(start);
  expect(await screen.findByText('Screen kept awake')).toBeVisible();
  expect(request).toHaveBeenCalledWith('screen');
  first.released = true;
  act(() => {
    first.dispatchEvent(new Event('release'));
  });
  expect(screen.getByText(/Wake lock released/)).toBeVisible();
  expect(request).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByText('Keep screen awake'));
  fireEvent.click(await screen.findByText('Release wake lock'));
  expect(next.release).toHaveBeenCalledOnce();
  expect(first.release).not.toHaveBeenCalled();
});

test('a lock granted after leaving the demo is immediately released', async () => {
  const lock = sentinel();
  let grant!: (value: unknown) => void;
  device('wakeLock', {
    request: () =>
      new Promise((resolve) => {
        grant = resolve;
      }),
  });
  visit('/wake-lock');
  fireEvent.click(await screen.findByText('Keep screen awake'));
  fireEvent.click(screen.getByRole('button', { name: 'View code' }));
  await act(async () => {
    grant(lock);
  });
  expect(lock.release).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: 'Try it' }));
  expect(screen.getByText('Keep screen awake')).toBeEnabled();
});

test('a denied lock can be retried and is released on backgrounding', async () => {
  const lock = sentinel();
  const request = vi.fn().mockRejectedValueOnce(new DOMException()).mockResolvedValue(lock);
  device('wakeLock', { request });
  visit('/wake-lock');
  fireEvent.click(await screen.findByText('Keep screen awake'));
  expect(await screen.findByRole('alert')).toHaveTextContent('battery saver');
  fireEvent.click(screen.getByText('Keep screen awake'));
  await screen.findByText('Screen kept awake');
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect(lock.release).toHaveBeenCalledOnce();
  expect(screen.getByText('Keep screen awake')).toBeEnabled();
});
