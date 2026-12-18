import React, { useEffect, useRef, useState } from 'react';
import { Camera as CameraIcon, Square } from 'lucide-react';
import { openCamera } from '../../examples/camera';
import { Feedback, Unavailable } from '../../ui/Feedback';
import { useMedia } from '../../ui/useMedia';

export default function Camera() {
  const { stream, pending, devices, start, stop, error, setError } = useMedia('videoinput', openCamera);
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [photo, setPhoto] = useState('');
  useEffect(() => {
    setReady(false);
    if (video.current && stream) video.current.srcObject = stream;
  }, [stream]);
  if (!navigator.mediaDevices?.getUserMedia) return <Unavailable />;

  function capture() {
    const source = video.current;
    if (!source || !source.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      setError('Unable to capture a photo. Try again.');
      return;
    }
    context.drawImage(source, 0, 0);
    setPhoto(canvas.toDataURL('image/jpeg'));
  }

  return (
    <>
      {stream && (
        <>
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            aria-label="Camera preview"
            onCanPlay={() => setReady(true)}
          />
          {devices.length > 1 && (
            <label>
              Camera
              <select
                value={stream.getVideoTracks()[0]?.getSettings?.().deviceId || ''}
                onChange={(event) => start(event.target.value)}
              >
                {devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || 'Camera ' + (i + 1)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      <div className="actions">
        {stream ? (
          <button className="primary" onClick={capture} disabled={!ready}>
            <CameraIcon /> Take photo
          </button>
        ) : (
          !pending && (
            <button className="primary" onClick={() => start()}>
              <CameraIcon /> Enable camera
            </button>
          )
        )}
        {(pending || stream) && (
          <button onClick={stop}>
            <Square /> {pending ? 'Cancel' : 'Turn off'}
          </button>
        )}
      </div>
      {photo && (
        <figure>
          <img alt="Captured photo" src={photo} />
          <button className="link" onClick={() => setPhoto('')}>
            Remove photo
          </button>
        </figure>
      )}
      <Feedback error={error}>
        {pending
          ? 'Waiting for camera access…'
          : stream
            ? 'Camera on. The photo stays in this tab.'
            : 'Allow camera access when prompted. Photos stay in this tab.'}
      </Feedback>
    </>
  );
}
