import React, { useState } from 'react';
import { Download, FolderOpen } from 'lucide-react';
import { chooseTextFile, downloadCopy, readTextFile } from '../../examples/files';
import { Feedback, problem } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function FileAccess() {
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const begin = useCapture();

  async function open() {
    const session = begin();
    setError('');
    setNotice('');
    try {
      const file = await chooseTextFile();
      if (!file || !session.active()) return;
      setReading(true);
      session.own((mounted) => {
        if (mounted) setReading(false);
      });
      const contents = await readTextFile(file);
      if (!session.active()) return;
      setText(contents);
      setName(file.name);
      setNotice('Opened locally. Edit the text and download a copy.');
    } catch (reason) {
      if (session.active()) {
        setError(
          reason instanceof RangeError || reason instanceof TypeError
            ? reason.message
            : problem(reason)
        );
      }
    } finally {
      if (session.active()) setReading(false);
    }
  }

  function download() {
    setError('');
    try {
      downloadCopy(text);
      setNotice('Download requested. Look for pwa-sample-copy.txt in your downloads.');
    } catch {
      setError('This browser could not download the copy. Try another browser.');
    }
  }

  return (
    <>
      <div className="actions">
        <button onClick={open} disabled={reading}>
          <FolderOpen /> Open text file
        </button>
      </div>
      <p className="hint">
        Choose a UTF-8 .txt file up to 1 MiB, or type below. Opening a file replaces the text in
        this editor.
      </p>
      <label htmlFor="local-file">{name || 'File contents'}</label>
      <textarea
        id="local-file"
        rows={5}
        value={text}
        readOnly={reading}
        spellCheck={false}
        placeholder="Type some text to download"
        onChange={(event) => {
          setText(event.target.value);
          setError('');
          setNotice('');
        }}
      />
      <div className="actions">
        <button className="primary" onClick={download} disabled={reading || (!name && !text)}>
          <Download /> Download copy
        </button>
        <button
          disabled={reading || (!name && !text)}
          onClick={() => {
            begin();
            setText('');
            setName('');
            setError('');
            setNotice('Editor cleared. Your original file is unchanged.');
          }}
        >
          Clear
        </button>
      </div>
      <Feedback error={error}>
        {reading
          ? 'Reading file…'
          : notice ||
            'Your file stays on this device. Download a copy to keep your edits before leaving.'}
      </Feedback>
    </>
  );
}
