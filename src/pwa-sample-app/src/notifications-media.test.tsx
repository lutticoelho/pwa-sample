import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import Notifications from './components/Notifications/notifications.component';
import MediaSessionDemo from './components/MediaSession/media-session.component';
import PictureInPicture from './components/PictureInPicture/picture-in-picture.component';
import { showLocalNotification } from './examples/notifications';
import { toggleWindow } from './examples/pictureInPicture';
import { checkSupport } from './compatibility';
import Compatibility from './ui/Compatibility';
import { DemoVisible } from './ui/useCapture';

function api(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { configurable: true, value });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const name of ['serviceWorker', 'permissions', 'mediaSession'])
    Reflect.deleteProperty(navigator, name);
  for (const name of ['pictureInPictureElement', 'pictureInPictureEnabled', 'exitPictureInPicture'])
    Reflect.deleteProperty(document, name);
  Reflect.deleteProperty(HTMLVideoElement.prototype, 'requestPictureInPicture');
});

function notifications(initial = 'default') {
  const showNotification = vi.fn();
  const requestPermission = vi.fn(async () => {
    permission.permission = 'granted';
    return 'granted';
  });
  const permission = { permission: initial, requestPermission };
  const getRegistration = vi.fn().mockResolvedValue({ active: {}, showNotification });
  vi.stubGlobal('Notification', permission);
  vi.stubGlobal(
    'ServiceWorkerRegistration',
    class {
      showNotification() {}
    }
  );
  api('serviceWorker', { getRegistration });
  return { requestPermission, showNotification, getRegistration, permission };
}

test('permission and delivery require separate clicks, including after preview edits', async () => {
  const { requestPermission, showNotification, getRegistration } = notifications();
  render(<Notifications />);
  const field = screen.getByRole('textbox');
  fireEvent.change(field, { target: { value: '  ' } });
  expect(screen.getByText('Allow notifications')).toBeDisabled();
  fireEvent.change(field, { target: { value: '  offline test  ' } });
  expect(requestPermission).not.toHaveBeenCalled();
  expect(getRegistration).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Allow notifications'));
  const send = await screen.findByRole('button', { name: 'Show notification' });
  expect(requestPermission).toHaveBeenCalledTimes(1);
  expect(showNotification).not.toHaveBeenCalled();
  fireEvent.click(send);
  expect(await screen.findByText(/Request accepted/)).toBeVisible();
  expect(showNotification).toHaveBeenCalledWith(
    'PWA Samples',
    expect.objectContaining({ body: 'offline test', tag: 'pwa-samples-local' })
  );
});

test('report and demo respect a denied notification permission even if a generic query would grant it', () => {
  const { requestPermission, permission } = notifications('denied');
  api('permissions', { query: vi.fn().mockResolvedValue({ state: 'granted' }) });
  render(
    <>
      <Compatibility support={checkSupport('notifications')} id="test" />
      <Notifications />
    </>
  );
  expect(screen.getByText('Permission blocked')).toBeVisible();
  expect(screen.getByRole('alert')).toHaveTextContent(/blocked/);
  expect(requestPermission).not.toHaveBeenCalled();
  expect(navigator.permissions.query).not.toHaveBeenCalled();
  permission.permission = 'granted';
  fireEvent(window, new Event('focus'));
  expect(screen.getByText('Show notification')).toBeEnabled();
});

test('a dismissed prompt does not post a notification', async () => {
  const { requestPermission, showNotification } = notifications();
  requestPermission.mockResolvedValueOnce('default');
  render(<Notifications />);
  fireEvent.click(screen.getByText('Allow notifications'));
  expect(await screen.findByText(/No choice/)).toBeVisible();
  expect(showNotification).not.toHaveBeenCalled();
});

test('missing active worker and revoked access fail without sending', async () => {
  const { getRegistration, permission, showNotification } = notifications('granted');
  getRegistration.mockResolvedValueOnce({ active: null });
  await expect(showLocalNotification('x')).rejects.toThrow(/service worker/);
  permission.permission = 'denied';
  await expect(showLocalNotification('x')).rejects.toThrow(/Allow/);
  expect(showNotification).not.toHaveBeenCalled();
});

test('local notification click focuses the demo or opens the fixed route and ignores other tags', async () => {
  const addEventListener = vi.fn();
  const focus = vi.fn();
  const url = 'https://example.org/notifications';
  const clients = {
    matchAll: vi.fn().mockResolvedValueOnce([{ url, focus }]).mockResolvedValue([]),
    openWindow: vi.fn(),
  };
  runInNewContext(readFileSync('public/notification-click.js', 'utf8'), {
    self: { clients, addEventListener, location: { origin: 'https://example.org' } },
    URL,
  });
  const [name, handle] = addEventListener.mock.calls[0];
  expect(name).toBe('notificationclick');
  const event = {
    notification: { tag: 'other', close: vi.fn(), body: 'https://invalid.example/' },
    waitUntil: vi.fn(),
  };
  handle(event);
  expect(event.waitUntil).not.toHaveBeenCalled();
  event.notification.tag = 'pwa-samples-local';
  handle(event);
  await event.waitUntil.mock.calls[0][0];
  expect(focus).toHaveBeenCalledOnce();
  expect(clients.openWindow).not.toHaveBeenCalled();
  handle(event);
  await event.waitUntil.mock.calls[1][0];
  expect(clients.openWindow).toHaveBeenCalledWith(url);
  expect(event.notification.close).toHaveBeenCalledTimes(2);
});

test('media controls attach on play, seek within the track and release on leaving', () => {
  const handlers = new Map<string, Function | null>();
  const session = {
    metadata: null,
    playbackState: 'none',
    setActionHandler: (name: string, fn: Function | null) => handlers.set(name, fn),
  };
  api('mediaSession', session);
  vi.stubGlobal(
    'MediaMetadata',
    class {
      constructor(data: object) {
        Object.assign(this, data);
      }
    }
  );
  const view = (visible: boolean) => (
    <DemoVisible.Provider value={visible}>
      <MediaSessionDemo />
    </DemoVisible.Provider>
  );
  const { rerender } = render(view(true));
  const audio = screen.getByLabelText('Orbit by PWA Samples') as HTMLAudioElement;
  const play = vi.spyOn(audio, 'play').mockResolvedValue();
  const pause = vi.spyOn(audio, 'pause').mockImplementation(() => {});
  Object.defineProperties(audio, { duration: { value: 32 }, paused: { value: false } });
  expect(play).not.toHaveBeenCalled();
  expect(session.metadata).toBeNull();
  fireEvent.play(audio);
  expect(session.metadata).toMatchObject({ title: 'Orbit' });
  expect(session.playbackState).toBe('playing');
  handlers.get('pause')!();
  handlers.get('play')!();
  expect(play).toHaveBeenCalledOnce();
  expect(pause).toHaveBeenCalledOnce();
  handlers.get('seekforward')!({ seekOffset: 50 });
  expect(audio.currentTime).toBe(32);
  handlers.get('seekbackward')!({});
  expect(audio.currentTime).toBe(27);
  handlers.get('seekbackward')!({ seekOffset: 50 });
  expect(audio.currentTime).toBe(0);
  rerender(view(false));
  expect(session.metadata).toBeNull();
  expect(session.playbackState).toBe('none');
  expect([...handlers.values()]).toEqual([null, null, null, null]);
});

function pip() {
  const exit = vi.fn().mockResolvedValue(undefined);
  const enter = vi.fn().mockResolvedValue({});
  Object.defineProperties(document, {
    pictureInPictureEnabled: { value: true, configurable: true },
    pictureInPictureElement: { value: null, configurable: true, writable: true },
    exitPictureInPicture: { value: exit, configurable: true },
  });
  Object.defineProperty(HTMLVideoElement.prototype, 'requestPictureInPicture', {
    value: enter,
    configurable: true,
  });
  return { enter, exit };
}

test('floating video waits for metadata, tracks external closure and releases on exit', () => {
  const { exit } = pip();
  const { container, unmount } = render(<PictureInPicture />);
  const video = container.querySelector('video')!;
  expect(screen.getByText('Open floating window')).toBeDisabled();
  fireEvent.loadedMetadata(video);
  expect(screen.getByText('Open floating window')).toBeEnabled();
  Reflect.set(document, 'pictureInPictureElement', video);
  fireEvent(video, new Event('enterpictureinpicture'));
  expect(screen.getByText('Return to page')).toBeEnabled();
  Reflect.set(document, 'pictureInPictureElement', null);
  fireEvent(video, new Event('leavepictureinpicture'));
  expect(screen.getByText('Open floating window')).toBeEnabled();
  Reflect.set(document, 'pictureInPictureElement', video);
  unmount();
  expect(exit).toHaveBeenCalledOnce();
});

test('late floating window is closed when the user has left the page', async () => {
  const { enter, exit } = pip();
  let finish!: () => void;
  enter.mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
  );
  const { container, unmount } = render(<PictureInPicture />);
  const video = container.querySelector('video')!;
  fireEvent.loadedMetadata(video);
  fireEvent.click(screen.getByText('Open floating window'));
  unmount();
  Reflect.set(document, 'pictureInPictureElement', video);
  await act(async () => finish());
  await waitFor(() => expect(exit).toHaveBeenCalledOnce());
});

test('a blocked floating window allows another attempt', async () => {
  const { enter } = pip();
  enter.mockRejectedValueOnce(new Error());
  const { container } = render(<PictureInPicture />);
  fireEvent.loadedMetadata(container.querySelector('video')!);
  fireEvent.click(screen.getByText('Open floating window'));
  expect(await screen.findByRole('alert')).toHaveTextContent(/blocked/);
  expect(screen.getByText('Open floating window')).toBeEnabled();
});

test('presentation mode fallback supports both directions', async () => {
  const video = { webkitPresentationMode: 'inline', webkitSetPresentationMode: vi.fn() };
  await toggleWindow(video);
  expect(video.webkitSetPresentationMode).toHaveBeenCalledWith('picture-in-picture');
  video.webkitPresentationMode = 'picture-in-picture';
  await toggleWindow(video);
  expect(video.webkitSetPresentationMode).toHaveBeenCalledWith('inline');
});
