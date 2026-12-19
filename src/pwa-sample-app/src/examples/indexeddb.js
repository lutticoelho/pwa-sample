/**
 * @param {string} database
 * @param {{key: string, value: string} | {remove: string}} [change]
 * @returns {Promise<Array<{key: string, value: string, savedAt: Date}>>}
 */
export function records(database, change) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(database, 1);
    let blocked = false;
    open.onblocked = () => {
      blocked = true;
      reject(new Error('Close other tabs using this database and try again.'));
    };
    open.onupgradeneeded = () => {
      open.result.createObjectStore('records', { keyPath: 'key' });
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      let tx;
      try {
        if (blocked) return;
        tx = db.transaction('records', change ? 'readwrite' : 'readonly');
        const store = tx.objectStore('records');
        tx.onabort = () => reject(tx.error);
        if (change && 'remove' in change) {
          store.delete(change.remove);
        } else if (change) {
          store.put({ key: change.key, value: change.value, savedAt: new Date() });
        }
        const rows = store.getAll();
        // A successful request can still be followed by a transaction failure.
        tx.oncomplete = () => resolve(rows.result);
      } catch (error) {
        tx?.abort();
        reject(error);
      } finally {
        // The browser finishes pending transactions before closing.
        db.close();
      }
    };
  });
}
