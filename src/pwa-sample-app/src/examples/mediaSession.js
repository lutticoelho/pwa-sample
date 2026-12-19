// Install controls when playback starts. Call the returned function on exit.
export function connectMediaSession(audio, details, onError) {
  const session = navigator.mediaSession;
  const metadata = new MediaMetadata(details);
  session.metadata = metadata;
  const handlers = [];
  function bind(action, handler) {
    try {
      session.setActionHandler(action, handler);
      handlers.push(action);
    } catch {
      // Individual controls vary by device.
    }
  }
  bind('play', () => audio.play().catch(onError));
  bind('pause', () => audio.pause());
  bind('seekbackward', ({ seekOffset = 5 }) => {
    audio.currentTime = Math.max(0, audio.currentTime - seekOffset);
  });
  bind('seekforward', ({ seekOffset = 5 }) => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = Math.min(audio.duration, audio.currentTime + seekOffset);
    }
  });

  function sync() {
    if ('playbackState' in session) {
      session.playbackState = audio.paused ? 'paused' : 'playing';
    }
  }
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', sync);
  sync();
  return () => {
    audio.removeEventListener('play', sync);
    audio.removeEventListener('pause', sync);
    for (const action of handlers) session.setActionHandler(action, null);
    session.metadata = null;
    if ('playbackState' in session) session.playbackState = 'none';
  };
}
