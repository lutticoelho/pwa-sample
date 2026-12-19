export async function updateBadge(count) {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError('Use a non-negative whole number.');
  }
  if (count === 0) await navigator.clearAppBadge();
  else await navigator.setAppBadge(count);
}
