import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { loadItems, saveItems } from '../../examples/storage';
import { Feedback, problem } from '../../ui/Feedback';

const key = 'todo-tasks';
type Item = { text: string; status: string };
function read(): Item[] | null {
  try {
    const items = loadItems(key);
    if (Array.isArray(items) && items.every((item) => typeof item?.text === 'string')) return items;
  } catch {
    /* Storage may be blocked or the saved data may be invalid. */
  }
  return null;
}

export default function Storage() {
  const [ready, setReady] = useState(false);
  const canCache = import.meta.env.PROD && !!navigator.serviceWorker;
  useEffect(() => {
    let mounted = true;
    if (canCache)
      navigator.serviceWorker.ready.then(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, [canCache]);
  const [items, setItems] = useState(read);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  function update(list: Item[]) {
    try {
      saveItems(key, list);
      setItems(list);
      setNotice(list.length ? 'Saved locally. Items in your list: ' + list.length : 'List cleared.');
      setValue('');
      setError('');
    } catch (e) {
      setNotice('');
      setError(problem(e));
    }
  }
  if (!items)
    return (
      <Feedback error="Saved items could not be read. Check site storage permissions or data and reload." />
    );
  return (
    <>
      <p className="hint">
        Your list stays in this browser on this device. You can read it offline. Clearing site data
        removes it.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) update([...items, { text: value.trim(), status: 'todo' }]);
        }}
      >
        <label htmlFor="item">Text to save</label>
        <input
          id="item"
          value={value}
          placeholder="Type a short message"
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="actions">
          <button className="primary" disabled={!value.trim()}>
            <Plus /> Save locally
          </button>
          <button type="button" disabled={!items.length} onClick={() => update([])}>
            <Trash2 /> Clear list
          </button>
        </div>
      </form>
      <span className="sr-only" role="status">
        {notice}
      </span>
      {items.length > 0 && (
        <ul>
          {items.map((item, index) => (
            <li key={index}>{item.text}</li>
          ))}
        </ul>
      )}
      {error && <Feedback error={error} />}
      <div className="guide">
        <h3>Try it in airplane mode</h3>
        <p role="status">
          {!canCache
            ? 'Offline reopening needs a browser with service workers and the production build.'
            : ready
              ? 'This page is ready for offline use.'
              : 'Wait for the page to finish caching online before disconnecting.'}
        </p>
        <ol>
          <li>
            Save a message and bookmark <a href="/localstorage">this page</a>.
          </li>
          <li>Close the browser, turn on airplane mode and make sure Wi-Fi is off.</li>
          <li>Reopen the link in the same browser and profile. Your message should still be here.</li>
        </ol>
      </div>
    </>
  );
}
