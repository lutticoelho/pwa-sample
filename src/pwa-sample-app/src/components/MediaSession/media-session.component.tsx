import React, { useContext, useEffect, useRef, useState } from 'react';
import { connectMediaSession } from '../../examples/mediaSession';
import { Feedback } from '../../ui/Feedback';
import { DemoVisible } from '../../ui/useCapture';
import { checkSupport } from '../../compatibility';
import track from './orbit.mp3?inline';

const details = {
  title: 'Orbit',
  artist: 'PWA Samples',
  artwork: [{ src: '/orbit-cover.png', sizes: '256x256', type: 'image/png' }],
};

export default function MediaSessionDemo() {
  const audio = useRef<HTMLAudioElement>(null);
  const visible = useContext(DemoVisible);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(false);
  const unavailable = checkSupport('mediaSession').reason;

  useEffect(() => {
    const player = audio.current!;
    if (!visible) {
      setPlaying(false);
      return;
    }
    let disconnect: (() => void) | undefined;
    function failed() {
      if (audio.current === player) setError('Playback was blocked. Try the audio controls here.');
    }
    function start() {
      setPlaying(true);
      setError('');
      if (unavailable || disconnect) return;
      try {
        disconnect = connectMediaSession(player, details, failed);
      } catch {
        setError('Could not connect to system controls. You can still use the player.');
      }
    }
    function pause() {
      setPlaying(false);
    }
    function stop() {
      pause();
      disconnect?.();
      disconnect = undefined;
    }
    player.addEventListener('play', start);
    player.addEventListener('pause', pause);
    player.addEventListener('ended', stop);
    return () => {
      player.removeEventListener('play', start);
      player.removeEventListener('pause', pause);
      player.removeEventListener('ended', stop);
      if (!player.paused) player.pause();
      disconnect?.();
    };
  }, [visible, unavailable]);

  return (
    <>
      <div className="track-info">
        <img src={details.artwork[0].src} alt="" />
        <div>
          <strong>{details.title}</strong>
          <p>{details.artist} · Instrumental</p>
        </div>
      </div>
      <audio
        controls
        ref={audio}
        aria-label="Orbit by PWA Samples"
        src={track}
        preload="metadata"
        onError={() => setError('This device could not play the sample audio.')}
      />
      <Feedback error={error}>
        {unavailable ||
          (playing
            ? 'Playing Orbit. Try pausing and resuming from the system media controls.'
            : 'Press Play to share the track title and artwork with your device.')}
      </Feedback>
      <div className="guide">
        <h3>Try the lock screen</h3>
        <p>
          While the track plays, lock your phone or open the media panel on your desktop. Look for
          Orbit. Your device chooses which controls appear.
        </p>
      </div>
    </>
  );
}
