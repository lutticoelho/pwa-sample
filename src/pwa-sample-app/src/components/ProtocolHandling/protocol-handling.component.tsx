import React, { useEffect, useState } from 'react';
import { ExternalLink, Eye, Trash2 } from 'lucide-react';
import { readProtocol } from '../../examples/protocolHandling';
import { takeProtocol } from '../../launch';
import { Feedback } from '../../ui/Feedback';

export default function ProtocolHandling() {
  const [message, setMessage] = useState('Hello from the web!');
  const [received, setReceived] = useState<string>();
  const [preview, setPreview] = useState(false);
  const link = 'web+pwasamples://demo/open?' + new URLSearchParams({ message });
  const data = received === undefined ? null : readProtocol(received);

  useEffect(() => {
    const incoming = takeProtocol();
    if (incoming !== undefined) setReceived(incoming);
  }, []);

  return (
    <>
      {received !== undefined && (
        <section className="launch-result" aria-label="Protocol result">
          {data ? (
            <>
              <h3>{preview ? 'Local preview' : 'Received link'}</h3>
              <dl>
                <dt>Protocol</dt>
                <dd>{data.protocol}</dd>
                <dt>Message</dt>
                <dd dir="auto">{data.message}</dd>
              </dl>
            </>
          ) : (
            <Feedback error="Unrecognized link. Try the example below." />
          )}
          <button onClick={() => setReceived(undefined)}>
            <Trash2 /> Clear
          </button>
        </section>
      )}
      <label htmlFor="link-message">Public test message</label>
      <input
        id="link-message"
        maxLength={120}
        value={message}
        onChange={(event) => {
          setMessage(event.target.value);
          if (preview) setReceived(undefined);
        }}
      />
      <code className="protocol-link">{link}</code>
      <div className="actions">
        <button
          disabled={!message.trim()}
          onClick={() => {
            setPreview(true);
            setReceived(link);
          }}
        >
          <Eye /> Preview
        </button>
        {message.trim() && (
          <a className="launch-action" href={link}>
            <ExternalLink /> Open in app
          </a>
        )}
      </div>
      <div className="guide">
        <h3>Try the system link</h3>
        <p>
          Install PWA Samples, then select <strong>Open in app</strong> from a browser tab. Approve
          the prompt if one appears. Look for your message in the installed app.
        </p>
        <p className="hint">
          Preview works here even if the system has no handler. Use public data only. The initial
          URL may appear in logs.
        </p>
      </div>
    </>
  );
}
