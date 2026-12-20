import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FolderOpen, Trash2 } from 'lucide-react';
import { readSample, SampleFileError, watchFiles } from '../../examples/fileHandling';
import { Feedback } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

const sample = 'Hello from PWA Samples!\nThis file opens in the installed web app, even offline.';
const download = 'data:application/x-pwa-sample;charset=utf-8,' + encodeURIComponent(sample);
type Handle = { getFile: () => Promise<File> };

export default function FileHandling() {
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<{
    name: string;
    text: string;
    count: number;
    launched: boolean;
  }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const begin = useCapture();

  const open = useCallback(
    async (source: File | Handle, count = 1) => {
      const job = begin();
      setResult(undefined);
      setError('');
      setBusy(true);
      job.own((mounted) => {
        if (mounted) setBusy(false);
      });
      try {
        const launched = 'getFile' in source;
        const file = launched ? await source.getFile() : source;
        if (!job.active()) return;
        const data = await readSample(file);
        if (job.active()) setResult({ ...data, launched, count });
      } catch (reason) {
        if (!job.active()) return;
        setError(
          reason instanceof SampleFileError
            ? reason.message
            : 'Could not read this file. Try the downloaded UTF-8 sample.'
        );
      } finally {
        if (job.active()) begin();
      }
    },
    [begin]
  );

  useEffect(() => {
    try {
      return watchFiles(open);
    } catch {
      setError('File handling is blocked here. You can still choose a file.');
    }
  }, [open]);

  return (
    <>
      <div className="actions">
        <a className="launch-action" href={download} download="hello.pwasample">
          <Download /> Download sample
        </a>
        <button onClick={() => input.current?.click()}>
          <FolderOpen /> Choose file
        </button>
        <input
          hidden
          ref={input}
          type="file"
          accept=".pwasample"
          aria-label="Sample file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) open(file);
          }}
        />
      </div>
      <Feedback error={error}>
        {busy
          ? 'Reading file…'
          : result
            ? (result.launched
                ? 'Received through the launch queue.'
                : 'Opened using the file picker.') +
              (result.count > 1 ? ' Showing the first of ' + result.count + ' files.' : '')
            : 'Choose file previews the same content without installation. Files stay on this device.'}
      </Feedback>
      {result && (
        <section className="launch-result" aria-label="File contents">
          <h3 dir="auto">{result.name}</h3>
          <pre tabIndex={0} dir="auto">
            {result.text || 'Empty file'}
          </pre>
          <button onClick={() => setResult(undefined)}>
            <Trash2 /> Clear
          </button>
        </section>
      )}
      <div className="guide">
        <h3>Open from your desktop</h3>
        <ol>
          <li>Install PWA Samples and download the sample.</li>
          <li>
            Find <strong>hello.pwasample</strong> in Downloads.
          </li>
          <li>
            Choose <strong>Open with</strong> and select PWA Samples. Allow access if prompted.
          </li>
        </ol>
        <p className="hint">
          This demo reads the first .pwasample file as UTF-8 text, up to 1 MiB. It never changes the
          file.
        </p>
      </div>
    </>
  );
}
