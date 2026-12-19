export function openCamera(deviceId) {
  const video = deviceId
    ? { deviceId: { exact: deviceId } }
    : true;
  return navigator.mediaDevices.getUserMedia({ video });
}

export function takePhoto(video) {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext('2d');
  if (!context || !canvas.width || !canvas.height) {
    throw new Error('Camera preview is not ready.');
  }
  context.drawImage(video, 0, 0);
  return canvas.toDataURL('image/jpeg');
}
