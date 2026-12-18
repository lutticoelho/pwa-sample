export function vibrate() {
  // Durations in ms alternate between buzz and pause.
  return navigator.vibrate([100, 80, 100, 80, 300]);
}
