import React, { useState } from 'react';
import { Share2 } from 'lucide-react';
import { sharePage } from '../../examples/share';
import { Feedback } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function Share() {
  const [text, setText] = useState('Try these browser features!');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const begin = useCapture();
  const url = window.location.origin + '/';

  async function share() {
    const request = begin();
    request.own((mounted) => {
      if (mounted) setBusy(false);
    });
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await sharePage(text.trim(), url);
      if (request.active()) setMessage('Share menu closed. Check the chosen app for delivery.');
    } catch (reason) {
      if (!request.active()) return;
      if (reason instanceof DOMException && reason.name === 'AbortError') {
        setMessage('Sharing canceled or no sharing apps available.');
      } else {
        setError('Could not share this message and link. Check browser permissions and try again.');
      }
    } finally {
      if (request.active()) setBusy(false);
    }
  }

  return (
    <>
      <label htmlFor="share-message">Message</label>
      <textarea
        id="share-message"
        rows={3}
        value={text}
        disabled={busy}
        onChange={(event) => {
          setText(event.target.value);
          setMessage('');
          setError('');
        }}
      />
      <p className="hint">
        Link included with your message
        <br />
        <strong>{url}</strong>
      </p>
      <button className="primary" disabled={busy || !text.trim()} onClick={share}>
        <Share2 /> Share
      </button>
      <Feedback error={error}>
        {message || 'Choose where to share in the system menu. You can cancel there.'}
      </Feedback>
    </>
  );
}
