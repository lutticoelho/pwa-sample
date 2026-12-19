import { readShare } from './examples/shareTarget';

// Keep the payload only until the lazy receiver mounts. Clean the URL before
// the router, analytics and error reporting see the initial location.
let pending: ReturnType<typeof readShare> = null;

export function captureShare() {
  const { pathname, search } = window.location;
  if (!/^\/share-target\/?$/i.test(pathname) || !search) return;
  pending = readShare(search);
  window.history.replaceState(window.history.state, '', pathname);
}

export function takeShare() {
  const value = pending;
  pending = null;
  return value;
}
