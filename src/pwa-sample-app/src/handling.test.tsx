import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { readSample } from './examples/fileHandling';
import { readProtocol } from './examples/protocolHandling';
import { captureLaunch, takeProtocol } from './launch';
import { manifest } from './manifest';
import FileHandling from './components/FileHandling/file-handling.component';
import ProtocolHandling from './components/ProtocolHandling/protocol-handling.component';

function sample(text: string, name = 'sample.pwasample') {
  const bytes = new TextEncoder().encode(text);
  return { name, size: bytes.length, arrayBuffer: vi.fn(async () => bytes.buffer) };
}

function queue() {
  const setConsumer = vi.fn();
  vi.stubGlobal('launchQueue', { setConsumer });
  render(<FileHandling />);
  return setConsumer.mock.calls[0][0];
}

afterEach(() => {
  cleanup();
  takeProtocol();
  history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
});

test('the sample download matches the installed file association', () => {
  render(<FileHandling />);
  const file = screen.getByRole('link', { name: 'Download sample' });
  expect(file).toHaveAttribute('download', 'hello.pwasample');
  expect(file.getAttribute('href')).toMatch(/^data:application\/x-pwa-sample/);
  expect(manifest.file_handlers).toEqual([
    {
      action: '/file-handling',
      accept: { 'application/x-pwa-sample': ['.pwasample'] },
    },
  ]);
});

test('opening a local file is a preview and treats markup as text', async () => {
  render(<FileHandling />);
  fireEvent.change(screen.getByLabelText('Sample file'), {
    target: { files: [sample('<img src=x>')] },
  });
  expect(await screen.findByText('<img src=x>')).toBeVisible();
  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByText(/using the file picker/)).toBeVisible();
  fireEvent.click(screen.getByText('Clear'));
  expect(screen.queryByRole('region')).toBeNull();
});

test('a newer launch wins over a slow read and only the first file is opened', async () => {
  const consume = queue();
  let finish!: (value: unknown) => void;
  const ignored = { getFile: vi.fn() };
  act(() => consume({ files: [] }));
  act(() =>
    consume({
      files: [
        {
          getFile: () =>
            new Promise((resolve) => {
              finish = resolve;
            }),
        },
      ],
    })
  );
  act(() => consume({ files: [{ getFile: async () => sample('new') }, ignored] }));
  expect(await screen.findByText('new')).toBeVisible();
  expect(screen.getByText(/first of 2/)).toBeVisible();
  const stale = sample('stale');
  await act(async () => finish(stale));
  expect(ignored.getFile).not.toHaveBeenCalled();
  expect(stale.arrayBuffer).not.toHaveBeenCalled();
  expect(screen.getByText('new')).toBeVisible();
  cleanup();
  consume({ files: [ignored] });
  expect(ignored.getFile).not.toHaveBeenCalled();
});

test('file errors allow another launch', async () => {
  const consume = queue();
  act(() => consume({ files: [{ getFile: vi.fn().mockRejectedValue(new Error('blocked')) }] }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/Could not read/);
  act(() => consume({ files: [{ getFile: async () => sample('recovered') }] }));
  expect(await screen.findByText('recovered')).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('file validation enforces the type, byte limit and UTF-8 text', async () => {
  const large = { ...sample('ok'), size: 1024 * 1024 + 1 };
  await expect(readSample(large)).rejects.toThrow(/1 MiB/);
  expect(large.arrayBuffer).not.toHaveBeenCalled();
  await expect(readSample(sample('ok', 'wrong.txt'))).rejects.toThrow(/pwasample/);
  await expect(readSample(sample('bad\0text'))).rejects.toThrow(/UTF-8/);
  await expect(
    readSample({ ...sample(''), arrayBuffer: async () => new Uint8Array([255]).buffer })
  ).rejects.toThrow();
  await expect(readSample(sample('Olá', 'OK.PWASAMPLE'))).resolves.toMatchObject({ text: 'Olá' });
});

test('a protocol launch strips its query, decodes once and does not follow a message', async () => {
  const message = 'Olá + 100% & <a> %2B';
  const link = 'web+pwasamples://demo/open?' + new URLSearchParams({ message });
  const handler = manifest.protocol_handlers[0];
  expect(handler.protocol).toBe('web+pwasamples');
  history.replaceState(null, '', handler.url.replace('%s', encodeURIComponent(link)));
  captureLaunch();
  expect(location.pathname).toBe('/protocol-handling');
  expect(location.search).toBe('');
  render(<ProtocolHandling />);
  expect(await screen.findByText(message)).toBeVisible();
  expect(screen.getByText('Received link')).toBeVisible();
  expect(screen.getByRole('region').querySelector('a')).toBeNull();
  expect(takeProtocol()).toBeUndefined();
  fireEvent.click(screen.getByText('Clear'));
  expect(screen.queryByText(message)).toBeNull();
});

test('preview and system action use the same custom link without automatic navigation', () => {
  render(<ProtocolHandling />);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'A+B & C' } });
  const href = screen.getByRole('link', { name: 'Open in app' }).getAttribute('href');
  expect(readProtocol(href)?.message).toBe('A+B & C');
  fireEvent.click(screen.getByText('Preview'));
  expect(screen.getByText('Local preview')).toBeVisible();
  expect(screen.getByText('A+B & C')).toBeVisible();
  expect(location.pathname).toBe('/');
});

test.each([
  'javascript:alert(1)',
  'https://demo/open?message=a',
  'web+pwasamples://other/open?message=a',
  'web+pwasamples://user@demo/open?message=a',
  'web+pwasamples://demo/open?message=a&message=b',
  'web+pwasamples://demo/open?message=',
  'web+pwasamples://demo/open?message=' + 'x'.repeat(121),
])('ignores invalid protocol payload %s', (value) => {
  expect(readProtocol(value)).toBeNull();
});
