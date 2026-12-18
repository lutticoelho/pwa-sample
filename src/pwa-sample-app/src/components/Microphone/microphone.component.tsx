import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { openMicrophone } from '../../examples/microphone';
import { Feedback, problem, Unavailable } from '../../ui/Feedback';
import { useMedia } from '../../ui/useMedia';

export default function Microphone() {
  const { stream, pending, devices, start, stop, error, setError } = useMedia(
    'audioinput',
    openMicrophone
  );
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder>();
  const [clips, setClips] = useState<string[]>([]);
  const urls = useRef(new Set<string>());
  useEffect(
    () => () => {
      urls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );
  useEffect(() => {
    setRecording(false);
    return () => {
      const current = recorder.current;
      if (current) {
        current.ondataavailable = current.onstop = current.onerror = null;
        if (current.state !== 'inactive') current.stop();
        recorder.current = undefined;
      }
    };
  }, [stream]);

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return <Unavailable />;

  function record() {
    if (!stream) return;
    try {
      const current = new MediaRecorder(stream);
      recorder.current = current;
      const chunks: Blob[] = [];
      current.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data);
      };
      current.onstop = () => {
        if (chunks.length) {
          const url = URL.createObjectURL(new Blob(chunks, { type: chunks[0].type }));
          urls.current.add(url);
          setClips((previous) => [url, ...previous]);
        } else setError('No audio was captured. Please try again.');
        stop();
      };
      current.onerror = () => {
        stop();
        setError('Recording failed. Check your microphone and try again.');
      };
      current.start();
      setRecording(true);
    } catch (e) {
      stop();
      setError(problem(e));
    }
  }

  return (
    <>
      {stream && !recording && devices.length > 1 && (
        <label>
          Microphone
          <select
            value={stream.getAudioTracks()[0]?.getSettings?.().deviceId || ''}
            onChange={(e) => start(e.target.value)}
          >
            {devices.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || 'Microphone ' + (i + 1)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="actions">
        {!stream && !pending && (
          <button className="primary" onClick={() => start()}>
            <Mic /> Enable microphone
          </button>
        )}
        {stream && !recording && (
          <button className="primary" onClick={record}>
            <Mic /> Record
          </button>
        )}
        {recording ? (
          <button onClick={() => recorder.current?.stop()}>
            <Square /> Stop recording
          </button>
        ) : (
          (pending || stream) && <button onClick={stop}>{pending ? 'Cancel' : 'Turn off'}</button>
        )}
      </div>
      <Feedback error={error}>
        {pending
          ? 'Waiting for microphone access…'
          : recording
            ? 'Recording… Stop to save the clip before switching views.'
            : stream
              ? 'Microphone on. Select Record to begin.'
              : 'Allow microphone access when prompted. Recordings stay in this tab.'}
      </Feedback>
      {clips.map((url, i) => (
        <figure key={url}>
          <audio controls src={url} aria-label={'Recording ' + (clips.length - i)} />
          <button
            className="link"
            onClick={() => {
              setClips((previous) => previous.filter((clip) => clip !== url));
              URL.revokeObjectURL(url);
              urls.current.delete(url);
            }}
          >
            Delete recording
          </button>
        </figure>
      ))}
    </>
  );
}
