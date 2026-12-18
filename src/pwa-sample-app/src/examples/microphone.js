export function openMicrophone(deviceId) {
  const audio = deviceId
    ? { deviceId: { exact: deviceId } }
    : true;
  return navigator.mediaDevices.getUserMedia({ audio });
}
