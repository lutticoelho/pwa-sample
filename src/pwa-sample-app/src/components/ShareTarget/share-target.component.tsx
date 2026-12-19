import React, { useEffect, useState } from 'react';
import { Inbox, Trash2 } from 'lucide-react';
import { readShare } from '../../examples/shareTarget';
import { takeShare } from '../../shareLaunch';

const sample = '?title=PWA+Samples&text=Try+the+scanner&url=https%3A%2F%2Fexample.com%2F';

export default function ShareTarget() {
  const [content, setContent] = useState<ReturnType<typeof readShare>>(null);
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    const incoming = takeShare();
    if (incoming) setContent(incoming);
  }, []);

  return (
    <>
      <div aria-live="polite">
        {content && (
          <section className="shared-content" aria-label="Shared content">
            <h3>{preview ? 'Sample data' : 'Received content'}</h3>
            <dl>
              {Object.entries(content).map(
                ([field, value]) =>
                  value && (
                    <React.Fragment key={field}>
                      <dt>{field === 'url' ? 'URL' : field === 'text' ? 'Text' : 'Title'}</dt>
                      <dd dir="auto">{value}</dd>
                    </React.Fragment>
                  )
              )}
            </dl>
          </section>
        )}
      </div>
      {content ? (
        <button onClick={() => setContent(null)}>
          <Trash2 /> Clear
        </button>
      ) : (
        <button
          className="primary"
          onClick={() => {
            setPreview(true);
            setContent(readShare(sample));
          }}
        >
          <Inbox /> Try sample data
        </button>
      )}
      <div className="guide">
        <h3>Share from another app</h3>
        <p>
          Install PWA Samples. In another app, share a short public link or a line of text and
          choose PWA Samples. Look for the received fields here.
        </p>
        <p className="hint">
          Use public data only. The share arrives in a URL that can appear in server logs. This page
          clears the query and displays links as plain text.
        </p>
      </div>
    </>
  );
}
