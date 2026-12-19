// Read only the fields declared in the manifest. Render them as plain text.
export function readShare(search) {
  const params = new URLSearchParams(search);
  const title = params.get('title') || '';
  const text = params.get('text') || '';
  const url = params.get('url') || '';
  if (!title && !text && !url) return null;
  return { title, text, url };
}
