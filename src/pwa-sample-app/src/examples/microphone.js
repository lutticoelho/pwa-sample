export function openMicrophone(deviceId) {
  const audio = deviceId
    ? { deviceId: { exact: deviceId } }
    : true;
  return navigator.mediaDevices.getUserMedia({ audio });
}

export function recordClip(stream, onClip, onError) {
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  recorder.ondataavailable = ({ data }) => {
    if (data.size) chunks.push(data);
  };
  recorder.onerror = () => {
    recorder.onstop = null;
    onError();
  };
  recorder.onstop = () => {
    if (!chunks.length) return onError();
    onClip(new Blob(chunks, { type: chunks[0].type }));
  };
  recorder.start();
  return (discard = false) => {
    if (discard) {
      recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
    }
    if (recorder.state !== 'inactive') recorder.stop();
  };
}
