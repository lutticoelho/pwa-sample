export async function sharePage(text, url) {
  const data = { text, url };
  if (navigator.canShare && !navigator.canShare(data)) {
    throw new TypeError('Cannot share this message and link.');
  }
  await navigator.share(data);
}
