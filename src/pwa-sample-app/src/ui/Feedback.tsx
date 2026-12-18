import React from 'react';
import { Info } from 'lucide-react';

export function problem(error: unknown) {
  const reason = typeof error === 'string' ? error : (error as { name?: string })?.name;
  switch (reason) {
    case 'SecurityError':
    case 'NotAllowedError':
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Access was blocked. Check site permissions in your browser, then try again.';
    case 'NotFoundError':
    case 'OverconstrainedError':
    case 'audio-capture':
      return 'No matching device was found. Check your device and try again.';
    case 'NotReadableError':
      return 'The device may be in use. Close other apps using it and try again.';
    case 'network':
      return 'Speech recognition could not connect. Check your connection and try again.';
    case 'no-speech':
      return 'No speech detected. Try again and speak clearly.';
    case 'QuotaExceededError':
      return 'Storage is full. Free some space and try again.';
    default:
      return 'This feature could not start. Check browser support and permissions, then try again.';
  }
}

export function Feedback({ error, children }: { error?: string; children?: React.ReactNode }) {
  return (
    <div className={'feedback' + (error ? ' error' : '')} role={error ? 'alert' : 'status'}>
      <Info />
      <span>{error || children}</span>
    </div>
  );
}

export function Unavailable() {
  return (
    <Feedback>
      This browser doesn’t support this feature here. You can still read and copy the code.
    </Feedback>
  );
}
