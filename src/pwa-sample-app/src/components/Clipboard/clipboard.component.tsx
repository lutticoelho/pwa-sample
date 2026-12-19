import React, { useState } from 'react';
import { ClipboardPaste, Copy } from 'lucide-react';
import { copyText, pasteText } from '../../examples/clipboard';
import { Feedback } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function Clipboard() {
  const [text, setText] = useState('Hello from the web!');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const begin = useCapture();
  const canRead = typeof navigator.clipboard.readText === 'function';

  async function run(action: 'copy' | 'paste') {
    const request = begin();
    request.own((mounted) => {
      if (mounted) setBusy(false);
    });
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (action === 'copy') {
        await copyText(text);
        if (request.active()) setMessage('Copied. Paste below to check the result.');
      } else {
        const value = await pasteText();
        if (!request.active()) return;
        setResult(value);
        setMessage(value ? 'Pasted from the clipboard.' : 'No text found on the clipboard.');
      }
    } catch {
      if (request.active()) {
        setError(
          action === 'copy'
            ? 'Copy blocked. Select the text and use your device’s Copy command.'
            : 'Paste blocked. Use your device’s Paste command in the Pasted text field.'
        );
      }
    } finally {
      if (request.active()) setBusy(false);
    }
  }

  return (
    <>
      <label htmlFor="copy-source">Text to copy</label>
      <textarea
        id="copy-source"
        rows={2}
        value={text}
        disabled={busy}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="actions">
        <button className="primary" disabled={busy || !text} onClick={() => run('copy')}>
          <Copy /> Copy text
        </button>
        {canRead && (
          <button disabled={busy} onClick={() => run('paste')}>
            <ClipboardPaste /> Paste text
          </button>
        )}
      </div>
      <p className="hint">
        {canRead
          ? 'Paste shows your current clipboard here.'
          : 'Use your device’s Paste command below.'}{' '}
        Avoid pasting sensitive text.
      </p>
      <label htmlFor="paste-result">Pasted text</label>
      <textarea
        id="paste-result"
        rows={3}
        value={result}
        readOnly={busy}
        onChange={(event) => {
          setResult(event.target.value);
          setError('');
          setMessage('');
        }}
      />
      <Feedback error={error}>
        {message || 'Pasted text stays in this demo until you leave.'}
      </Feedback>
    </>
  );
}
