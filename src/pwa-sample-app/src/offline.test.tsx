import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App';
import { checkSupport } from './compatibility';
import { downloadCopy, readTextFile } from './examples/files';
import { records } from './examples/indexeddb';
import { checkSite } from './examples/network';

function visit(route: string) {
  vi.stubGlobal('scrollTo', vi.fn());
  render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function fileSupport() {
  vi.stubGlobal(
    'Blob',
    class {
      text() {
        return Promise.resolve('');
      }
    }
  );
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn(() => 'blob:test');
      static revokeObjectURL = vi.fn();
    }
  );
}

test('checking compatibility never opens a picker, a database or the network test', () => {
  fileSupport();
  const access = vi.fn();
  vi.stubGlobal('showOpenFilePicker', access);
  vi.stubGlobal('indexedDB', { open: access });
  vi.stubGlobal('fetch', access);
  visit('/compatibility');
  for (const name of ['File access', 'IndexedDB', 'Network status']) {
    expect(screen.getByRole('link', { name })).toHaveAccessibleDescription('API detected');
  }
  expect(access).not.toHaveBeenCalled();
});

test('canceling the system picker or choosing an oversized file preserves edits', async () => {
  fileSupport();
  const picker = vi
    .fn()
    .mockRejectedValueOnce(new DOMException('Canceled', 'AbortError'))
    .mockResolvedValueOnce([{ getFile: async () => ({ name: 'large.txt', size: 1048577 }) }])
    .mockResolvedValueOnce([
      { getFile: async () => ({ name: 'hello.txt', size: 8, text: async () => 'Olá <p>' }) },
    ]);
  vi.stubGlobal('showOpenFilePicker', picker);
  visit('/file-access');
  const open = await screen.findByText('Open text file');
  expect(picker).not.toHaveBeenCalled();
  const editor = screen.getByLabelText('File contents');
  fireEvent.change(editor, { target: { value: 'Draft' } });
  await act(async () => {
    fireEvent.click(open);
  });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(editor).toHaveValue('Draft');
  fireEvent.click(open);
  expect(await screen.findByRole('alert')).toHaveTextContent('1 MiB');
  expect(editor).toHaveValue('Draft');
  fireEvent.click(open);
  expect(await screen.findByLabelText('hello.txt')).toHaveValue('Olá <p>');
});

test('rejects a non-text file before trying to read it', async () => {
  const text = vi.fn();
  await expect(
    readTextFile({ name: 'sample.png', type: 'image/png', size: 30, text })
  ).rejects.toThrow('plain text');
  expect(text).not.toHaveBeenCalled();
});

test('downloads a copy and releases its temporary URL', () => {
  fileSupport();
  vi.useFakeTimers();
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  downloadCopy('Hello');
  expect(click.mock.contexts[0]).toHaveProperty('download', 'pwa-sample-copy.txt');
  vi.advanceTimersByTime(1000);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
});

test('blocked storage keeps the input and allows another attempt', async () => {
  const open = vi.fn(() => {
    throw new DOMException('Denied', 'SecurityError');
  });
  vi.stubGlobal('indexedDB', { open });
  visit('/indexeddb');
  const key = await screen.findByLabelText('Key');
  expect(open).not.toHaveBeenCalled();
  fireEvent.change(key, { target: { value: 'color' } });
  fireEvent.change(screen.getByLabelText('Value'), { target: { value: 'blue' } });
  fireEvent.click(screen.getByText('Save record'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Allow site data');
  expect(key).toHaveValue('color');
  expect(screen.getByText('Save record')).toBeEnabled();
  vi.stubGlobal('indexedDB', undefined);
  expect(checkSupport('indexeddb').label).toBe('Unavailable');
});

test('a blocked open never applies a delayed write', async () => {
  const db = { transaction: vi.fn(), close: vi.fn() };
  const request = { result: db } as unknown as IDBOpenDBRequest;
  vi.stubGlobal('indexedDB', { open: () => request });
  const save = records('test', { key: 'a', value: 'b' });
  request.onblocked!(new Event('blocked') as IDBVersionChangeEvent);
  await expect(save).rejects.toThrow('Close other tabs');
  request.onsuccess!(new Event('success'));
  expect(db.transaction).not.toHaveBeenCalled();
  expect(db.close).toHaveBeenCalledOnce();
});

test('a failed transaction never reports a saved record', async () => {
  const store = { put: vi.fn(), getAll: () => ({ result: [] }) };
  const error = new DOMException('Full', 'QuotaExceededError');
  const tx = { objectStore: () => store, error } as unknown as IDBTransaction;
  const db = { transaction: vi.fn(() => tx), close: vi.fn() };
  const request = { result: db } as unknown as IDBOpenDBRequest;
  vi.stubGlobal('indexedDB', { open: () => request });
  const save = records('test', { key: 'color', value: 'red' });
  request.onsuccess!(new Event('success'));
  expect(db.transaction).toHaveBeenCalledWith('records', 'readwrite');
  expect(store.put).toHaveBeenCalledWith({ key: 'color', value: 'red', savedAt: expect.any(Date) });
  tx.onabort!(new Event('abort'));
  await expect(save).rejects.toBe(error);
  expect(db.close).toHaveBeenCalledOnce();
});

test('a network change cancels the old probe and resets its result', async () => {
  let finish!: (value: unknown) => void;
  const fetch = vi
    .fn()
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      })
    )
    .mockResolvedValue({ ok: true, text: async () => 'ok\n' });
  vi.stubGlobal('fetch', fetch);
  const status = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  visit('/network-status');
  const testSite = await screen.findByText('Test connection');
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(testSite);
  expect(fetch).toHaveBeenCalledWith(
    '/network-check.txt',
    expect.objectContaining({ cache: 'no-store', redirect: 'error' })
  );
  const signal = fetch.mock.calls[0][1].signal;
  status.mockReturnValue(false);
  fireEvent(window, new Event('offline'));
  expect(signal.aborted).toBe(true);
  await act(async () => {
    finish({ ok: true, text: async () => 'ok' });
  });
  expect(screen.getByText('Offline')).toBeVisible();
  expect(screen.getByText('Not tested')).toBeVisible();
  status.mockReturnValue(true);
  fireEvent(window, new Event('online'));
  fireEvent.click(testSite);
  expect(await screen.findByText('Site reached')).toBeVisible();
});

test('a successful HTTP response with a login page is not a successful check', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, text: async () => '<html>Login</html>' })
  );
  await expect(checkSite('/network-check.txt')).rejects.toThrow('Unexpected response');
});

test('a stalled site check times out and offers a retry', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () =>
            reject(new DOMException('Timed out', 'AbortError'))
          );
        })
    )
  );
  visit('/network-status');
  const testSite = await screen.findByText('Test connection');
  vi.useFakeTimers();
  fireEvent.click(testSite);
  expect(testSite).toBeDisabled();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  expect(screen.getByText('Timed out')).toBeVisible();
  expect(testSite).toBeEnabled();
});
