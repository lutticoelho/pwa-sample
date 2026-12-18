import React, { useState } from 'react';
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
  const [items, setItems] = useState(read);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  function update(list: Item[]) {
    try {
      saveItems(key, list);
      setItems(list);
      setValue('');
      setError('');
    } catch (e) {
      setError(problem(e));
    }
  }
  if (!items)
    return (
      <Feedback error="Saved items could not be read. Check site storage permissions or data and reload." />
    );
  return (
    <>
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
      {items.length > 0 && (
        <ul>
          {items.map((item, index) => (
            <li key={index}>{item.text}</li>
          ))}
        </ul>
      )}
      <Feedback error={error}>
        {items.length
          ? 'Saved in this browser. Reload the page to check.'
          : 'Only this demo’s list is cleared. Your theme preference is kept separately.'}
      </Feedback>
    </>
  );
}
