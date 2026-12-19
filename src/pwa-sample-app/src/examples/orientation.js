export async function watchOrientation(onReading) {
  const Sensor = window.DeviceOrientationEvent;
  if (!Sensor) throw new Error('Orientation unavailable');
  if (typeof Sensor.requestPermission === 'function') {
    const permission = await Sensor.requestPermission();
    if (permission !== 'granted') {
      throw new DOMException('Orientation blocked', 'NotAllowedError');
    }
  }

  function read({ alpha, beta, gamma }) {
    if ([alpha, beta, gamma].some(Number.isFinite)) {
      onReading({ alpha, beta, gamma });
    }
  }

  window.addEventListener('deviceorientation', read);
  return () => window.removeEventListener('deviceorientation', read);
}
