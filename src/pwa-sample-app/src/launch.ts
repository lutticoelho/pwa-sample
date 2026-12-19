import { readShare } from './examples/shareTarget';

// Keep the payload only until the lazy receiver mounts. Clean the URL before
// the router, analytics and error reporting see the initial location.
let pendingShare: ReturnType<typeof readShare> = null;
let pendingProtocol: string | undefined;

export function captureLaunch() {
  const { pathname, search } = window.location;
  if (!search) return;
  if (/^\/share-target\/?$/i.test(pathname)) {
    pendingShare = readShare(search);
  } else if (/^\/protocol-handling\/?$/i.test(pathname)) {
    const urls = new URLSearchParams(search).getAll('url');
    pendingProtocol = urls.length === 1 && urls[0].length <= 2048 ? urls[0] : '';
  } else return;
  window.history.replaceState(window.history.state, '', pathname);
}

export function takeShare() {
  const value = pendingShare;
  pendingShare = null;
  return value;
}

export function takeProtocol() {
  const value = pendingProtocol;
  pendingProtocol = undefined;
  return value;
}
