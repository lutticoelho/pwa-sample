export async function watchMotion(onReading) {
  const Sensor = window.DeviceMotionEvent;
  if (!Sensor) throw new Error('Motion unavailable');
  if (typeof Sensor.requestPermission === 'function') {
    const permission = await Sensor.requestPermission();
    if (permission !== 'granted') {
      throw new DOMException('Motion blocked', 'NotAllowedError');
    }
  }

  function hasValues(vector) {
    return [vector?.x, vector?.y, vector?.z].some(Number.isFinite);
  }

  function read(event) {
    const withGravity = !hasValues(event.acceleration) &&
      hasValues(event.accelerationIncludingGravity);
    const acceleration = withGravity
      ? event.accelerationIncludingGravity
      : event.acceleration;
    const rotation = event.rotationRate;
    const rates = [rotation?.alpha, rotation?.beta, rotation?.gamma];
    if (hasValues(acceleration) || rates.some(Number.isFinite)) {
      onReading({ acceleration, withGravity, rotation });
    }
  }

  window.addEventListener('devicemotion', read);
  return () => window.removeEventListener('devicemotion', read);
}
