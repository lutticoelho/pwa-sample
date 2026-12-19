import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import Scanner from './components/Scanner/scanner.component';
import { makeReader, scanImage } from './components/Scanner/reader';
import { createScanner } from './examples/scanner';
import { checkSupport } from './compatibility';
import { DemoVisible } from './ui/useCapture';

vi.mock('./components/Scanner/reader', () => ({ makeReader: vi.fn(), scanImage: vi.fn() }));

function camera(getUserMedia: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'mediaDevices');
  Reflect.deleteProperty(navigator, 'clipboard');
});

test('native detection uses supported formats and preserves UPC-A leading zeros', async () => {
  const fallback = vi.fn();
  const options = vi.fn();
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = async () => ['ean_13', 'unknown'];
      constructor(config: unknown) {
        options(config);
      }
      detect = async () => [{ format: 'ean_13', rawValue: '0036000291452' }];
    }
  );
  const scan = await createScanner(fallback);
  expect(options).toHaveBeenCalledWith({ formats: ['ean_13'] });
  expect(await scan({})).toEqual({
    text: '036000291452',
    format: 'UPC-A',
    engine: 'BarcodeDetector',
  });
  expect(fallback).not.toHaveBeenCalled();
});

test('a native miss retries locally and a failed detector is retired', async () => {
  const detect = vi.fn().mockResolvedValueOnce([]).mockRejectedValueOnce(new Error());
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = async () => ['qr_code'];
      detect = detect;
    }
  );
  const code = { format: 'EAN-8', text: '96385074', engine: 'ZXing WebAssembly' };
  const fallback = vi.fn().mockResolvedValue(code);
  const scan = await createScanner(fallback);
  for (let i = 0; i < 3; i++) expect(await scan({})).toEqual(code);
  expect(detect).toHaveBeenCalledTimes(2);
  expect(fallback).toHaveBeenCalledTimes(3);
});

test('the local reader can scan without a camera or a native detector', async () => {
  vi.stubGlobal('BarcodeDetector', undefined);
  expect(checkSupport('scanner').reason).toBeUndefined();
  const scan = await createScanner(async () => null);
  expect(await scan({})).toBeNull();
  vi.stubGlobal('WebAssembly', undefined);
  expect(checkSupport('scanner').reason).toMatch(/WebAssembly/);
});

test('a sample shows inert text and copies only on request', async () => {
  const request = vi.fn();
  camera(request);
  const writeText = vi.fn();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  const text = 'https://example.com/<b>demo</b>';
  vi.mocked(scanImage).mockResolvedValue({ text, format: 'QR Code', engine: 'BarcodeDetector' });
  render(<Scanner />);
  fireEvent.click(screen.getByText('QR Code'));
  expect(await screen.findByText(text)).toBeVisible();
  expect(screen.getByRole('region')).toHaveFocus();
  expect(screen.queryByRole('link')).toBeNull();
  expect(request).not.toHaveBeenCalled();
  expect(writeText).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Copy result'));
  expect(await screen.findByText('Copied')).toBeVisible();
  expect(writeText).toHaveBeenCalledWith(text);
  fireEvent.click(screen.getByText('Clear'));
  expect(screen.queryByText(text)).toBeNull();
});

test('a blocked camera leaves image scanning available and handles an empty result', async () => {
  camera(vi.fn().mockRejectedValue({ name: 'NotAllowedError' }));
  vi.mocked(scanImage).mockResolvedValue(null);
  render(<Scanner />);
  fireEvent.click(screen.getByText('Start camera'));
  expect(await screen.findByRole('alert')).toHaveTextContent(/blocked/);
  const file = new File(['image'], 'image.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('Code image'), { target: { files: [file] } });
  expect(scanImage).toHaveBeenCalledWith(file);
  expect(await screen.findByRole('alert')).toHaveTextContent(/No code/);
});

test('cancel releases a camera granted after cancellation', async () => {
  const stop = vi.fn();
  camera(vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] }));
  render(<Scanner />);
  fireEvent.click(screen.getByText('Start camera'));
  fireEvent.click(screen.getByText('Cancel'));
  await waitFor(() => expect(stop).toHaveBeenCalledTimes(1));
  expect(makeReader).not.toHaveBeenCalled();
});

test('leaving the demo stops capture and ignores a pending match', async () => {
  const stop = vi.fn();
  const request = vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] });
  camera(request);
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  let finish!: () => void;
  const code = { format: 'QR Code', text: 'late result', engine: 'BarcodeDetector' };
  const read = vi.fn(
    () =>
      new Promise<typeof code>((resolve) => {
        finish = () => resolve(code);
      })
  );
  vi.mocked(makeReader).mockResolvedValue(read);
  const view = (visible: boolean) => (
    <DemoVisible.Provider value={visible}>
      <Scanner />
    </DemoVisible.Provider>
  );
  const { rerender } = render(view(true));
  fireEvent.click(screen.getByText('Start camera'));
  await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
  expect(request).toHaveBeenCalledWith({
    video: { facingMode: { ideal: 'environment' } },
    audio: false,
  });
  rerender(view(false));
  expect(stop).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  rerender(view(true));
  expect(screen.getByText('Start camera')).toBeVisible();
  expect(screen.queryByRole('region')).toBeNull();
});
