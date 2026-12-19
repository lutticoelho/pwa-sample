export function keepScreenAwake() {
  return navigator.wakeLock.request('screen');
}
