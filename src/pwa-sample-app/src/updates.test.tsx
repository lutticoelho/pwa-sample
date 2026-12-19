import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { applyUpdate, watchUpdates } from './examples/updates';
import { Updates, useUpdates } from './ui/useUpdates';
import AppUpdates from './components/AppUpdates/app-updates.component';

function Page() {
  const state = useUpdates(true);
  return (
    <Updates.Provider value={state}>
      <AppUpdates />
    </Updates.Provider>
  );
}

function setup() {
  const worker = Object.assign(new EventTarget(), { state: 'installed', postMessage: vi.fn() });
  const registration = Object.assign(new EventTarget(), {
    active: {},
    installing: null,
    waiting: null as typeof worker | null,
    update: vi.fn().mockResolvedValue(undefined),
  });
  const container = Object.assign(new EventTarget(), {
    getRegistration: vi.fn().mockResolvedValue(registration),
    register: vi.fn().mockResolvedValue(registration),
    ready: Promise.resolve(registration),
    controller: registration.active,
  });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: container });
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => __RELEASE__ });
  vi.stubGlobal('fetch', fetch);
  return { worker, registration, container, fetch };
}

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(navigator, 'serviceWorker');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.clear();
});

test('first installation and metadata differences alone cannot trigger an update prompt', async () => {
  const { container, fetch } = setup();
  container.getRegistration.mockResolvedValue(undefined);
  fetch.mockResolvedValue({
    ok: true,
    json: async () => ({ ...__RELEASE__, buildDate: '2026-05-12T11:20:10Z' }),
  });
  render(<Page />);
  expect(await screen.findByText(/different build/)).toBeVisible();
  expect(container.register).toHaveBeenCalledWith('/service-worker.js', { updateViaCache: 'none' });
  expect(fetch).toHaveBeenCalledWith('/version.json', expect.objectContaining({ cache: 'no-store' }));
  expect(screen.queryByText('Update now')).toBeNull();
});

test('a pending update can be postponed and reopened without a reload or storage edits', async () => {
  const { registration, worker } = setup();
  registration.waiting = worker;
  localStorage.setItem('todo-tasks', '["old"]');
  render(<Page />);
  fireEvent.click(await screen.findByText('Later'));
  expect(screen.queryByRole('complementary')).toBeNull();
  expect(screen.getByText('Update now')).toBeEnabled();
  await waitFor(() => expect(screen.getByText('Check for updates')).toBeEnabled());
  fireEvent.click(screen.getByText('Check for updates'));
  expect(await screen.findByText('Later')).toBeVisible();
  expect(worker.postMessage).not.toHaveBeenCalled();
  expect(localStorage.getItem('todo-tasks')).toBe('["old"]');
});

test('failed downloads leave the old version in place and allow a manual retry', async () => {
  const { registration } = setup();
  registration.update.mockRejectedValueOnce(new Error('offline'));
  render(<Page />);
  expect(await screen.findByText(/could not complete/i)).toBeVisible();
  fireEvent.click(screen.getByText('Check for updates'));
  expect(await screen.findByText(/up to date/)).toBeVisible();
  expect(registration.update).toHaveBeenCalledTimes(2);
});

test('offline startup skips network calls and reconnect checks even inside the minimum gap', async () => {
  const { registration, fetch } = setup();
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  render(<Page />);
  expect(await screen.findByText(/reconnect/)).toBeVisible();
  expect(screen.getByText('Check for updates')).toBeDisabled();
  expect(fetch).not.toHaveBeenCalled();
  online.mockReturnValue(true);
  fireEvent(window, new Event('online'));
  expect(await screen.findByText(/up to date/)).toBeVisible();
  fireEvent(document, new Event('visibilitychange'));
  expect(registration.update).toHaveBeenCalledOnce();
});

test('return to foreground and hourly checks stop after unmount', async () => {
  const { registration } = setup();
  vi.useFakeTimers();
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  const page = render(<Page />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(61000);
  });
  fireEvent(document, new Event('visibilitychange'));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3600000);
  });
  expect(registration.update).toHaveBeenCalledTimes(3);
  page.unmount();
  await vi.advanceTimersByTimeAsync(3600000);
  fireEvent(window, new Event('online'));
  expect(registration.update).toHaveBeenCalledTimes(3);
});

test('another tab changing the controller offers a reload without forcing it', async () => {
  const { container } = setup();
  render(<Page />);
  await screen.findByText(/up to date/);
  container.controller = {};
  act(() => {
    container.dispatchEvent(new Event('controllerchange'));
  });
  expect(screen.getByText('Reload now')).toBeVisible();
});

test('a worker is offered only when installed over an active worker', () => {
  const { worker } = setup();
  const reg = Object.assign(new EventTarget(), {
    active: null as object | null,
    installing: worker,
    waiting: null as typeof worker | null,
  });
  const report = vi.fn();
  const dispose = watchUpdates(reg, report);
  expect(report).toHaveBeenLastCalledWith(null, false);
  reg.active = {};
  reg.waiting = worker;
  worker.dispatchEvent(new Event('statechange'));
  expect(report).toHaveBeenLastCalledWith(worker, false);
  dispose();
  worker.dispatchEvent(new Event('statechange'));
  expect(report).toHaveBeenCalledTimes(2);
});

test('activation waits for the new worker and fails safely on a redundant worker', async () => {
  const { worker } = setup();
  const result = applyUpdate(worker);
  expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  worker.state = 'activated';
  worker.dispatchEvent(new Event('statechange'));
  await expect(result).resolves.toBeUndefined();
  worker.state = 'redundant';
  await expect(applyUpdate(worker)).rejects.toThrow(/activated/);
});

test('the exercise reads persisted data and clears only its own key', async () => {
  const { worker } = setup();
  localStorage.setItem('pwa-samples.theme', 'dark');
  render(<Page />);
  await screen.findByText(/up to date/);
  fireEvent.change(screen.getByLabelText('Test message'), { target: { value: 'Persist me' } });
  fireEvent.click(screen.getByText('Save in version 1'));
  fireEvent.click(screen.getByText('Simulate release'));
  fireEvent.click(screen.getByText('Apply simulated update'));
  expect(screen.getByText('Persist me')).toBeVisible();
  fireEvent.click(screen.getByText('Clear test message'));
  expect(localStorage.length).toBe(1);
  expect(localStorage.getItem('pwa-samples.theme')).toBe('dark');
  expect(worker.postMessage).not.toHaveBeenCalled();
});
