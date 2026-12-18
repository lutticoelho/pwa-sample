export function measureLight(onReading, onError) {
  const sensor = new AmbientLightSensor();
  sensor.onreading = () => onReading(sensor.illuminance);
  sensor.onerror = event => onError(event.error);
  sensor.start();
  return () => sensor.stop();
}
