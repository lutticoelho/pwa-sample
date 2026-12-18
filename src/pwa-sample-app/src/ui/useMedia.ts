import { useState } from 'react';
import { useCapture } from './useCapture';
import { problem } from './Feedback';

export function useMedia(kind: MediaDeviceKind, request: (id: string) => Promise<MediaStream>) {
  const [stream, setStream] = useState<MediaStream>();
  const [pending, setPending] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [error, setError] = useState('');
  const reset = useCapture();

  async function start(id = '') {
    const session = reset();
    setPending(true);
    setError('');
    session.own((mounted) => {
      if (mounted) setPending(false);
    });
    try {
      const media = await request(id);
      session.own((mounted) => {
        media.getTracks().forEach((track) => {
          track.onended = null;
          track.stop();
        });
        if (!mounted) return;
        setStream((previous) => (previous === media ? undefined : previous));
      });
      if (!session.active()) return;
      setStream(media);
      media.getTracks().forEach((track) => {
        track.onended = () => {
          if (!session.active()) return;
          reset();
          setError('The device disconnected. Check the connection and try again.');
        };
      });
      setPending(false);
      // Device labels may only be available after access is granted.
      const list = await navigator.mediaDevices.enumerateDevices?.().catch(() => []);
      if (session.active()) setDevices(list?.filter((d) => d.kind === kind && d.deviceId) || []);
    } catch (e) {
      if (!session.active()) return;
      reset();
      setError(problem(e));
    }
  }

  return { stream, pending, devices, start, stop: () => reset(), error, setError };
}
