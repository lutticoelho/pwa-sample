export function trackLocation(onUpdate, onError) {
  const geo = navigator.geolocation;
  const id = geo.watchPosition(onUpdate, onError, {
    timeout: 15000
  });
  return () => geo.clearWatch(id);
}
