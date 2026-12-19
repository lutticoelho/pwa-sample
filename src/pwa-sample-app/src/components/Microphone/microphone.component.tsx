import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { openMicrophone, recordClip } from '../../examples/microphone';
import { Feedback, problem } from '../../ui/Feedback';
import { useMedia } from '../../ui/useMedia';

export default function Microphone() {
  const { stream, pending, devices, start, stop, error, setError } = useMedia(
    'audioinput',
    openMicrophone
  );
  const [recording, setRecording] = useState(false);
  const finish = useRef<ReturnType<typeof recordClip>>();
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
      finish.current?.(true);
      finish.current = undefined;
    };
  }, [stream]);

  function record() {
    if (!stream) return;
    try {
      finish.current = recordClip(
        stream,
        (clip: Blob) => {
          const url = URL.createObjectURL(clip);
          urls.current.add(url);
          setClips((previous) => [url, ...previous]);
          stop();
        },
        () => {
          stop();
          setError('No audio was captured. Check your microphone and try again.');
        }
      );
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
          <button onClick={() => finish.current?.()}>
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
              : clips.length
                ? 'Play your recordings below. They stay in this tab.'
                : 'Enable the microphone, then select Record. Clips stay in this tab.'}
      </Feedback>
      {clips.map((url, i) => (
        <figure key={url}>
          <audio controls src={url} aria-label={'Recording ' + (clips.length - i)} />
          <button
            aria-label={'Delete recording ' + (clips.length - i)}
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
