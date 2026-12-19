import React, { useState } from 'react';
import { Bell, CodeXml, Eraser } from 'lucide-react';
import { checkSupport } from '../../compatibility';
import { updateBadge } from '../../examples/badge';
import { Feedback } from '../../ui/Feedback';

export default function AppBadge() {
  const [value, setValue] = useState('3');
  const [cleared, setCleared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const unavailable = checkSupport('badge').reason;
  const count = Number(value);
  const valid = Number.isInteger(count) && count > 0 && count <= 99;

  async function apply(amount: number) {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await updateBadge(amount);
      setCleared(amount === 0);
      setMessage(
        amount
          ? 'Request accepted. Check the installed app icon for a number or a dot.'
          : 'Clear request accepted. Check the installed app icon.'
      );
    } catch {
      setError(
        'Badge request failed. Open the installed app and check notification settings on your device.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="badge-demo">
        <div className="badge-preview" aria-hidden="true">
          <CodeXml />
          {valid && !cleared && <strong>{count}</strong>}
        </div>
        <label>
          Preview count (1–99)
          <input
            type="number"
            min="1"
            max="99"
            step="1"
            inputMode="numeric"
            value={value}
            disabled={busy}
            onChange={(event) => {
              setValue(event.target.value);
              setCleared(false);
              setMessage('');
              setError('');
            }}
          />
        </label>
      </div>
      {!unavailable && (
        <div className="actions">
          <button className="primary" disabled={busy || !valid} onClick={() => apply(count)}>
            <Bell /> Set badge
          </button>
          <button disabled={busy} onClick={() => apply(0)}>
            <Eraser /> Clear badge
          </button>
        </div>
      )}
      <Feedback error={error}>
        {unavailable ||
          message ||
          (valid
            ? 'The preview is local. Select Set badge to request a change to the installed app icon.'
            : 'Enter a whole number from 1 to 99.')}
      </Feedback>
      <div className="guide">
        <h3>Check the app icon</h3>
        <p>
          Open the installed app, set a badge and return to your home screen or taskbar. Come back
          and clear it when you’re done.
        </p>
      </div>
    </>
  );
}
