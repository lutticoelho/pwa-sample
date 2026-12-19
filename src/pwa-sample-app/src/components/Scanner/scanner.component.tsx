import React, { useEffect, useRef, useState } from 'react';
import { Camera, Copy, ImagePlus, Square } from 'lucide-react';
import { checkSupport } from '../../compatibility';
import { Feedback, problem } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';
import { makeReader, scanImage, Scan } from './reader';
import { samples } from './samples';

function Result({ code, clear }: { code: Scan; clear: () => void }) {
  const text = useRef<HTMLParagraphElement>(null);
  const [message, setMessage] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus();
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code.text);
      setMessage('Copied');
    } catch {
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
      setMessage('Use your device’s Copy command on the result.');
    }
  }

  return (
    <div className="scan-result" tabIndex={-1} ref={panel} role="region" aria-label="Scan result">
      <strong>{code.format}</strong>
      <small>Read by {code.engine}</small>
      <p ref={text} dir="auto">
        {code.text}
      </p>
      <div className="actions">
        <button className="primary" onClick={copy}>
          <Copy /> Copy result
        </button>
        <button onClick={clear}>Clear</button>
      </div>
      <span role="status">{message}</span>
    </div>
  );
}

export default function Scanner() {
  const [mode, setMode] = useState<'idle' | 'requesting' | 'camera' | 'image'>('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Scan | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const begin = useCapture();
  const camera = checkSupport('camera');
  const filming = mode === 'camera' || mode === 'requesting';

  useEffect(() => {
    if (!filming) return;
    function hide() {
      if (document.hidden) begin();
    }
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', begin);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', begin);
    };
  }, [filming, begin]);

  function start(mode: 'image' | 'requesting') {
    const job = begin();
    setResult(null);
    setError('');
    setMode(mode);
    job.own((mounted) => {
      if (mounted) setMode('idle');
    });
    return job;
  }

  async function readImage(source: File | string) {
    const job = start('image');
    try {
      if (
        typeof source !== 'string' &&
        (source.size > 16 * 1024 * 1024 || !/^image\/(png|jpeg|webp)$/i.test(source.type))
      ) {
        setError('Choose a JPEG, PNG or WebP image up to 16 MiB.');
        return;
      }
      const code = await scanImage(source);
      if (!job.active()) return;
      if (code) setResult(code);
      else setError('No code found. Try a clearer image with the whole code in view.');
    } catch {
      if (job.active()) setError('Could not read this image. Try a sample or a different photo.');
    } finally {
      if (job.active()) begin();
    }
  }

  async function startCamera() {
    const job = start('requesting');
    const player = video.current!;
    let timer: number | undefined;
    function fail(message: string) {
      if (!job.active()) return;
      begin();
      setError(message);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      job.own((mounted) => {
        window.clearTimeout(timer);
        stream.getTracks().forEach((track) => {
          track.onended = null;
          track.stop();
        });
        if (player.srcObject === stream) player.srcObject = null;
        if (mounted) setMode('idle');
      });
      if (!job.active()) return;
      stream.getTracks().forEach((track) => {
        track.onended = () => fail('Camera disconnected. Try again or choose an image.');
      });
      player.srcObject = stream;
      setMode('camera');
      await player.play();
      if (!job.active()) return;
      const read = await makeReader();
      async function frame() {
        if (!job.active()) return;
        try {
          const code = await read(player);
          if (!job.active()) return;
          if (code) {
            begin();
            setResult(code);
          } else {
            // Wait for decoding to finish before scheduling another frame.
            timer = window.setTimeout(frame, 300);
          }
        } catch {
          fail('Could not scan the camera preview. Choose an image or try again.');
        }
      }
      frame();
    } catch (reason) {
      fail(problem(reason) + ' You can also choose an image.');
    }
  }

  function sampleButtons(from: number, to: number) {
    return (
      <div className="scan-samples">
        {samples.slice(from, to).map(([label, src]) => (
          <button key={label} onClick={() => readImage(src)}>
            <img src={src} alt="" />
            {label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="scanner">
      <video
        ref={video}
        hidden={mode !== 'camera'}
        muted
        playsInline
        aria-label="Scanner preview"
      />
      <input
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        ref={input}
        aria-label="Code image"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) readImage(file);
        }}
      />
      {mode === 'idle' ? (
        <div className="actions">
          {!camera.reason && (
            <button className="primary" onClick={startCamera}>
              <Camera /> Start camera
            </button>
          )}
          <button className={camera.reason ? 'primary' : ''} onClick={() => input.current?.click()}>
            <ImagePlus /> Choose image
          </button>
        </div>
      ) : (
        <button onClick={() => begin()}>
          <Square /> {mode === 'camera' ? 'Stop camera' : 'Cancel'}
        </button>
      )}
      {result && <Result code={result} clear={() => setResult(null)} />}
      <Feedback error={error}>
        {mode === 'requesting'
          ? 'Waiting for camera access…'
          : mode === 'camera'
            ? 'Hold one code in view. The camera stops after the first match.'
            : mode === 'image'
              ? 'Reading image…'
              : camera.reason
                ? camera.reason + ' You can still scan images.'
                : 'Images stay on this device. Links in results never open automatically.'}
      </Feedback>
      {mode === 'idle' && (
        <div className="guide">
          <h3>Try a sample</h3>
          <p>Choose a code to scan it without a camera.</p>
          {sampleButtons(0, 2)}
          <details>
            <summary>More formats</summary>
            {sampleButtons(2, samples.length)}
          </details>
        </div>
      )}
    </div>
  );
}
