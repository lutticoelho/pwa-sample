import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App';
import { checkSupport } from './compatibility';

function visit(route: string) {
  vi.stubGlobal('scrollTo', vi.fn());
  render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

function emit(name: string, values: object) {
  fireEvent(window, Object.assign(new Event(name), values));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const sensors = [
  ['orientation', 'DeviceOrientationEvent', 'deviceorientation'],
  ['motion', 'DeviceMotionEvent', 'devicemotion'],
] as const;

test.each(sensors)(
  '%s distinguishes insecure contexts, missing APIs and passive detection',
  (id, name) => {
    vi.stubGlobal('isSecureContext', false);
    expect(checkSupport(id).label).toBe('HTTPS required');
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal(name, undefined);
    expect(checkSupport(id).label).toBe('Unavailable');
    const requestPermission = vi.fn();
    vi.stubGlobal(name, Object.assign(class {}, { requestPermission }));
    const add = vi.spyOn(window, 'addEventListener');
    visit('/compatibility');
    expect(screen.getByRole('link', { name: 'Device ' + id })).toHaveAccessibleDescription(
      'API detected'
    );
    expect(requestPermission).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalledWith('device' + id, expect.any(Function));
  }
);

test.each(sensors)(
  '%s requests permission on click and supports retry after denial',
  async (id, name, event) => {
    const requestPermission = vi
      .fn()
      .mockResolvedValueOnce('denied')
      .mockResolvedValueOnce('granted');
    vi.stubGlobal(name, Object.assign(class {}, { requestPermission }));
    const add = vi.spyOn(window, 'addEventListener');
    visit('/device-' + id);
    const button = await screen.findByRole('button', { name: 'Start' });
    expect(requestPermission).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(await screen.findByRole('alert')).toHaveTextContent('site permissions');
    expect(add).not.toHaveBeenCalledWith(event, expect.any(Function));
    fireEvent.click(screen.getByText('Start'));
    expect(await screen.findByText('Waiting for data…')).toBeVisible();
    expect(add).toHaveBeenCalledWith(event, expect.any(Function));
  }
);

test.each(sensors)(
  '%s cleans up a late permission grant after switching views',
  async (id, name, event) => {
    let grant!: (value: string) => void;
    const requestPermission = () =>
      new Promise<string>((resolve) => {
        grant = resolve;
      });
    vi.stubGlobal(name, Object.assign(class {}, { requestPermission }));
    const remove = vi.spyOn(window, 'removeEventListener');
    visit('/device-' + id);
    fireEvent.click(await screen.findByText('Start'));
    fireEvent.click(screen.getByRole('button', { name: 'View code' }));
    await act(async () => {
      grant('granted');
    });
    expect(remove).toHaveBeenCalledWith(event, expect.any(Function));
    fireEvent.click(screen.getByRole('button', { name: 'Try it' }));
    expect(screen.getByText('Start')).toBeEnabled();
  }
);

test.each(sensors)(
  '%s reports a lack of usable readings and stops listening',
  async (id, name, event) => {
    vi.stubGlobal(name, class {});
    const remove = vi.spyOn(window, 'removeEventListener');
    visit('/device-' + id);
    const start = await screen.findByText('Start');
    vi.useFakeTimers();
    await act(async () => {
      fireEvent.click(start);
    });
    emit(event, {
      alpha: null,
      beta: NaN,
      gamma: null,
      acceleration: { x: null, y: null, z: null },
      rotationRate: null,
    });
    expect(screen.getByText('Waiting for data…')).toBeVisible();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('No readings');
    expect(remove).toHaveBeenCalledWith(event, expect.any(Function));
    expect(screen.getByText('Start')).toBeEnabled();
  }
);

test('orientation distinguishes zero from missing angles and preserves the last reading on stop', async () => {
  vi.stubGlobal('DeviceOrientationEvent', class {});
  const remove = vi.spyOn(window, 'removeEventListener');
  visit('/device-orientation');
  fireEvent.click(await screen.findByText('Start'));
  await screen.findByText('Waiting for data…');
  emit('deviceorientation', { alpha: 0, beta: -13.56, gamma: null });
  expect(screen.getByText('Live')).toBeVisible();
  expect(screen.getByText('0.0°')).toBeVisible();
  expect(screen.getByText('-13.6°')).toBeVisible();
  expect(screen.getByText('—')).toBeVisible();
  fireEvent.click(screen.getByText('Stop'));
  expect(remove).toHaveBeenCalledWith('deviceorientation', expect.any(Function));
  expect(screen.getByText('Last reading')).toBeVisible();
  expect(screen.getByText('-13.6°')).toBeVisible();
});

test('motion prefers linear acceleration, handles partial rates and stops in the background', async () => {
  vi.stubGlobal('DeviceMotionEvent', class {});
  const remove = vi.spyOn(window, 'removeEventListener');
  visit('/device-motion');
  fireEvent.click(await screen.findByText('Start'));
  await screen.findByText('Waiting for data…');
  emit('devicemotion', {
    acceleration: { x: 0, y: 2.5 },
    accelerationIncludingGravity: { z: 9.81 },
    rotationRate: { beta: -75.9 },
  });
  expect(screen.getByText('0.0')).toBeVisible();
  expect(screen.getByText('2.5')).toBeVisible();
  expect(screen.getByText('-75.9')).toBeVisible();
  expect(screen.queryByText('Includes gravity')).toBeNull();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect(remove).toHaveBeenCalledWith('devicemotion', expect.any(Function));
  expect(screen.getByText('Start')).toBeEnabled();
});

test('motion labels gravity and accepts devices with only rotation readings', async () => {
  vi.stubGlobal('DeviceMotionEvent', class {});
  visit('/device-motion');
  fireEvent.click(await screen.findByText('Start'));
  await screen.findByText('Waiting for data…');
  emit('devicemotion', {
    acceleration: { x: null, y: null, z: null },
    accelerationIncludingGravity: { z: 9.81 },
  });
  expect(screen.getByText('9.8')).toBeVisible();
  expect(screen.getByText('Includes gravity')).toBeVisible();
  fireEvent.click(screen.getByText('Stop'));
  fireEvent.click(screen.getByText('Start'));
  await screen.findByText('Waiting for data…');
  emit('devicemotion', { rotationRate: { gamma: 14 } });
  expect(screen.getByText('14.0')).toBeVisible();
  expect(screen.queryByText('Includes gravity')).toBeNull();
});

test('fast orientation events keep the final angle and cancel queued renders on Stop', async () => {
  vi.stubGlobal('DeviceOrientationEvent', class {});
  visit('/device-orientation');
  fireEvent.click(await screen.findByText('Start'));
  await screen.findByText('Waiting for data…');
  vi.useFakeTimers();
  emit('deviceorientation', { alpha: 10 });
  emit('deviceorientation', { alpha: 20 });
  emit('deviceorientation', { alpha: 30 });
  expect(screen.getByText('10.0°')).toBeVisible();
  act(() => {
    vi.advanceTimersByTime(110);
  });
  expect(screen.getByText('30.0°')).toBeVisible();
  emit('deviceorientation', { alpha: 40 });
  fireEvent.click(screen.getByText('Stop'));
  act(() => {
    vi.advanceTimersByTime(110);
  });
  expect(screen.getByText('30.0°')).toBeVisible();
});
