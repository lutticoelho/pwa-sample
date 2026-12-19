import React, { useEffect, useRef, useState } from 'react';
import { Database, RefreshCw, Trash2 } from 'lucide-react';
import { records } from '../../examples/indexeddb';
import { Feedback, problem } from '../../ui/Feedback';

const database = 'pwa-samples.indexeddb';
type Entry = { key: string; value: string; savedAt: Date };
type Change = Pick<Entry, 'key' | 'value'> | { remove: string };

export default function IndexedDB() {
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [rows, setRows] = useState<Entry[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );

  async function run(change?: Change) {
    setBusy(true);
    setError('');
    try {
      const result = await records(database, change);
      if (!mounted.current) return;
      if (
        !result.every(
          (row) =>
            typeof row?.key === 'string' &&
            typeof row.value === 'string' &&
            row.savedAt instanceof Date &&
            Number.isFinite(row.savedAt.getTime())
        )
      ) {
        setError(
          'A saved record has an unexpected format. Check the demo database in browser storage.'
        );
        return;
      }
      setRows(result);
      if (!change) {
        setNotice(result.length ? 'Records loaded from this browser.' : 'No records saved yet.');
      } else if ('remove' in change) {
        setNotice('Record deleted.');
      } else {
        setNotice('Saved locally. Reload offline and select Read records to retrieve your data.');
        setKey('');
        setValue('');
      }
    } catch (reason) {
      if (!mounted.current) return;
      setError(
        reason instanceof DOMException && reason.name === 'QuotaExceededError'
          ? problem(reason)
          : 'Could not access IndexedDB. Allow site data, close other tabs using this demo and try again.'
      );
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy && key.trim() && value.trim()) run({ key: key.trim(), value });
        }}
      >
        <label htmlFor="record-key">Key</label>
        <input
          id="record-key"
          value={key}
          disabled={busy}
          maxLength={60}
          placeholder="greeting"
          onChange={(event) => setKey(event.target.value)}
        />
        <label htmlFor="record-value">Value</label>
        <input
          id="record-value"
          value={value}
          disabled={busy}
          maxLength={300}
          placeholder="Hello from the web!"
          onChange={(event) => setValue(event.target.value)}
        />
        <p className="hint">
          Save under the same key to update a record. A different key adds a record.
        </p>
        <div className="actions">
          <button className="primary" disabled={busy || !key.trim() || !value.trim()}>
            <Database /> Save record
          </button>
          <button type="button" disabled={busy} onClick={() => run()}>
            <RefreshCw /> Read records
          </button>
        </div>
      </form>
      <Feedback error={error}>
        {busy
          ? 'Opening database…'
          : notice ||
            'Use Read records to see what this browser saved. Clearing site data removes your records.'}
      </Feedback>
      {!!rows?.length && (
        <ul className="db-records" aria-label="Stored records">
          {rows.map((row) => (
            <li key={row.key}>
              <div>
                <strong>{row.key}</strong>
                <p>{row.value}</p>
                <time dateTime={row.savedAt.toISOString()}>{row.savedAt.toLocaleString()}</time>
              </div>
              <button
                disabled={busy}
                aria-label={'Delete ' + row.key}
                onClick={() => run({ remove: row.key })}
              >
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
