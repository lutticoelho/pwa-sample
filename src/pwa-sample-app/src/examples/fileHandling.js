// An installed app receives handles through the browser's launch queue.
export function watchFiles(onFile) {
  if (typeof window.launchQueue?.setConsumer !== 'function') return;
  let receive = onFile;
  window.launchQueue.setConsumer(({ files }) => {
    if (files?.length) receive?.(files[0], files.length);
  });
  return () => { receive = null; };
}

export class SampleFileError extends Error {}

export async function readSample(file) {
  if (!/\.pwasample$/i.test(file.name)) throw new SampleFileError('Choose a .pwasample file.');
  if (file.size > 1024 * 1024) throw new SampleFileError('Choose a file up to 1 MiB.');
  const bytes = await file.arrayBuffer();
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  if (text.includes('\0')) throw new SampleFileError('Choose a UTF-8 text sample.');
  return { name: file.name, text };
}
