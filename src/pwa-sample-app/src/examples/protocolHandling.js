// Treat the entire launch URL as untrusted text.
export function readProtocol(value) {
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'web+pwasamples:' || url.host !== 'demo' ||
        url.username || url.password || url.pathname !== '/open' || url.hash) {
      return null;
    }
    const fields = [...url.searchParams];
    if (fields.length !== 1 || fields[0][0] !== 'message') return null;
    const message = fields[0][1];
    if (!message.trim() || message.length > 120) return null;
    return { protocol: url.protocol, message };
  } catch {
    return null;
  }
}
