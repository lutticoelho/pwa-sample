import React, { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { toggleFullscreen } from '../../examples/fullscreen';
import Diagram from '../../ui/Diagram';
import { Feedback } from '../../ui/Feedback';

export default function Fullscreen() {
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    function sync() {
      setExpanded(document.fullscreenElement === panel.current);
    }
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  async function toggle() {
    const target = panel.current;
    if (!target) return;
    setError('');
    try {
      await toggleFullscreen(target);
    } catch {
      if (panel.current) setError('Fullscreen was blocked. Try again in a separate browser tab.');
    }
  }

  return (
    <div className="fullscreen-preview" ref={panel}>
      <Diagram />
      <button className="primary" onClick={toggle}>
        {expanded ? (
          <>
            <Minimize /> Exit fullscreen
          </>
        ) : (
          <>
            <Maximize /> Enter fullscreen
          </>
        )}
      </button>
      <Feedback error={error}>
        {expanded ? 'Use the button or press Escape to return.' : 'Only this preview will expand.'}
      </Feedback>
    </div>
  );
}
