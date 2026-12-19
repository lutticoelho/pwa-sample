import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App';
import { features } from './features';
import { manifest } from './manifest';
import { captureLaunch, takeShare } from './launch';
import { readShare } from './examples/shareTarget';
import { updateBadge } from './examples/badge';

function visit(path: string) {
  vi.stubGlobal('scrollTo', vi.fn());
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

function api(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { configurable: true, value });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const key of ['setAppBadge', 'clearAppBadge', 'clipboard'])
    Reflect.deleteProperty(navigator, key);
  history.replaceState(null, '', '/');
  takeShare();
});

test('the installed menu and the preview lead to the same three demos', async () => {
  visit('/shortcuts');
  const preview = within(await screen.findByRole('region', { name: 'Try it' }));
  await preview.findByText('Preview the shortcuts');
  expect(manifest.shortcuts.map((item) => item.url)).toEqual([
    '/scanner',
    '/camera',
    '/text-to-speech',
  ]);
  for (const { name, url } of manifest.shortcuts) {
    expect(features.some((feature) => feature.path === url)).toBe(true);
    expect(preview.getByRole('link', { name })).toHaveAttribute('href', url);
  }
  expect(preview.getByRole('button', { name: 'Install' })).toBeEnabled();
});

test('installed launches hide the installation prompt and keep manual checks honest', async () => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: query === '(display-mode: standalone)' }))
  );
  visit('/share-target');
  expect(await screen.findByText('Try sample data')).toBeVisible();
  expect(screen.getByText('Check on device')).toBeVisible();
  expect(screen.queryByText('Install')).toBeNull();
});

test.each([
  ['/shortcuts', 'shortcuts'],
  ['/share-target', 'share_target'],
  ['/file-handling', 'file_handlers'],
  ['/protocol-handling', 'protocol_handlers'],
] as const)('copies actual manifest JSON for %s', async (path, key) => {
  const writeText = vi.fn();
  api('clipboard', { writeText });
  visit(path);
  fireEvent.click(screen.getByRole('button', { name: 'View code' }));
  fireEvent.click(await screen.findByText('Copy JSON'));
  expect(await screen.findByText('Copied', { selector: 'button' })).toBeVisible();
  expect(JSON.parse(writeText.mock.calls[0][0])).toEqual({ [key]: manifest[key] });
});

test('incoming text is removed from the URL, displayed once and never turned into markup', async () => {
  const { action, method, params } = manifest.share_target;
  expect(method).toBe('GET');
  const search = new URLSearchParams({
    [params.title]: 'Olá & PWA',
    [params.text]: '<img src=x>',
    [params.url]: 'javascript:alert(1)',
  });
  history.replaceState(null, '', action + '?' + search);
  captureLaunch();
  expect(location.search).toBe('');
  expect(location.pathname).toBe('/share-target');
  visit(action);
  const panel = within(await screen.findByRole('region', { name: 'Shared content' }));
  for (const value of search.values()) expect(panel.getByText(value)).toBeVisible();
  expect(panel.queryByRole('link')).toBeNull();
  expect(panel.queryByRole('img')).toBeNull();
  expect(takeShare()).toBeNull();
  fireEvent.click(screen.getByText('Clear'));
  expect(screen.queryByText('Olá & PWA')).toBeNull();
  fireEvent.click(screen.getByText('Try sample data'));
  expect(screen.getByText('Sample data')).toBeVisible();
});

test('unknown fields are ignored and other routes retain their queries', () => {
  expect(readShare('?utm_source=pwa')).toBeNull();
  expect(readShare('?text=a%2Bb')).toEqual({ title: '', text: 'a+b', url: '' });
  history.replaceState(null, '', '/share?text=keep');
  captureLaunch();
  expect(location.search).toBe('?text=keep');
  expect(takeShare()).toBeNull();
});

test('badge changes need explicit actions and a positive whole count', async () => {
  const set = vi.fn();
  const clear = vi.fn();
  api('setAppBadge', set);
  api('clearAppBadge', clear);
  visit('/app-badge');
  const input = await screen.findByRole('spinbutton');
  const apply = screen.getByText('Set badge');
  expect(set).not.toHaveBeenCalled();
  expect(clear).not.toHaveBeenCalled();
  for (const value of ['', '0', '1.5', '100']) {
    fireEvent.change(input, { target: { value } });
    expect(apply).toBeDisabled();
  }
  fireEvent.change(input, { target: { value: '42' } });
  fireEvent.click(apply);
  expect(await screen.findByText(/Request accepted/)).toBeVisible();
  expect(set).toHaveBeenCalledWith(42);
  fireEvent.click(screen.getByText('Clear badge'));
  expect(await screen.findByText(/Clear request accepted/)).toBeVisible();
  expect(clear).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('42')).toBeNull();
  await expect(updateBadge(-1)).rejects.toThrow(RangeError);
});

test('badge preview works without badge APIs', async () => {
  visit('/app-badge');
  const input = await screen.findByRole('spinbutton');
  fireEvent.change(input, { target: { value: '7' } });
  expect(screen.getByText('7')).toBeVisible();
  expect(screen.getByText(/Preview only/)).toBeVisible();
  expect(screen.queryByText('Set badge')).toBeNull();
});

test('a refused badge request leaves the controls usable', async () => {
  api('setAppBadge', vi.fn().mockRejectedValue(new Error('denied')));
  api('clearAppBadge', vi.fn());
  visit('/app-badge');
  fireEvent.click(await screen.findByText('Set badge'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Badge request failed');
  expect(screen.getByText('Set badge')).toBeEnabled();
});
