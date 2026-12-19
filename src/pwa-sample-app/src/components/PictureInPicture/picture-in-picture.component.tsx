import React, { useContext, useEffect, useRef, useState } from 'react';
import { PictureInPicture2, Minimize } from 'lucide-react';
import { floating, toggleWindow } from '../../examples/pictureInPicture';
import { checkSupport } from '../../compatibility';
import { Feedback } from '../../ui/Feedback';
import { DemoVisible, useCapture } from '../../ui/useCapture';
import mp4 from './orbit.mp4?inline';
import webm from './orbit.webm?inline';

const events = ['enterpictureinpicture', 'leavepictureinpicture', 'webkitpresentationmodechanged'];

export default function PictureInPicture() {
  const video = useRef<HTMLVideoElement>(null);
  const begin = useCapture();
  const visible = useContext(DemoVisible);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const unavailable = checkSupport('pictureInPicture').reason;

  useEffect(() => {
    const player = video.current!;
    if (!visible) return;
    const sync = () => setActive(floating(player));
    sync();
    for (const event of events) player.addEventListener(event, sync);
    return () => {
      for (const event of events) player.removeEventListener(event, sync);
      if (!player.paused) player.pause();
      if (floating(player)) void toggleWindow(player).catch(() => {});
    };
  }, [visible]);

  async function toggle() {
    const player = video.current!;
    const job = begin();
    job.own((mounted) => {
      if (mounted) setBusy(false);
    });
    setBusy(true);
    setError('');
    try {
      await toggleWindow(player);
      if (!job.active()) {
        if (floating(player)) await toggleWindow(player);
        return;
      }
      setActive(floating(player));
    } catch {
      if (job.active())
        setError('The floating window was blocked. Press Play and try again in a separate tab.');
    } finally {
      if (job.active()) begin();
    }
  }

  return (
    <>
      <video
        ref={video}
        controls
        playsInline
        muted
        loop
        preload="auto"
        aria-label="Silent animation of two moons orbiting a ringed planet"
        onLoadedMetadata={() => setReady(true)}
        onError={() => setError('This browser could not play the sample video.')}
      >
        <source src={mp4} type="video/mp4" />
        <source src={webm} type="video/webm" />
      </video>
      {!unavailable && (
        <button className="primary" disabled={!ready || busy} onClick={toggle}>
          {active ? (
            <>
              <Minimize /> Return to page
            </>
          ) : (
            <>
              <PictureInPicture2 /> Open floating window
            </>
          )}
        </button>
      )}
      <Feedback error={error}>
        {unavailable ||
          (active
            ? 'The floating window is open. Switch to another app, then come back to close it.'
            : 'Press Play, then open the floating window. The animation is silent.')}
      </Feedback>
    </>
  );
}
