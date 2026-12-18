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
});

test('the catalog exposes all eight original URLs', () => {
  visit();
  expect(features.map((f) => f.path).sort()).toEqual([
    '/camera',
    '/geolocation',
    '/lights',
    '/localstorage',
    '/microphone',
    '/speech-recognition',
    '/text-to-speech',
    '/vibrate',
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
  select('Use device theme');
  expect(document.documentElement.dataset.theme).toBeUndefined();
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
