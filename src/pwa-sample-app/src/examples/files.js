export async function chooseTextFile() {
  if (typeof window.showOpenFilePicker === 'function') {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: 'Text', accept: { 'text/plain': ['.txt'] } }]
      });
      return await handle.getFile();
    } catch (error) {
      if (error.name === 'AbortError') return null;
      throw error;
    }
  }

  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,text/plain';
    input.onchange = () => resolve(input.files[0] || null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function readTextFile(file) {
  if (file.size > 1024 * 1024) throw new RangeError('Choose a file up to 1 MiB.');
  if (!/\.txt$/i.test(file.name) && file.type !== 'text/plain') {
    throw new TypeError('Choose a plain text file (.txt).');
  }
  return file.text();
}

export function downloadCopy(text) {
  const file = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'pwa-sample-copy.txt';
  try {
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}
