export function openCamera(deviceId) {
  const video = deviceId
    ? { deviceId: { exact: deviceId } }
    : true;
  return navigator.mediaDevices.getUserMedia({ video });
}
