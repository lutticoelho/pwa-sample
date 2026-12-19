// Check only the API surface. Opening a route must never activate a device.
interface Capability {
  available: () => boolean;
  secure?: boolean;
  permission?: 'camera' | 'microphone' | 'geolocation';
  missing: string;
}

const mediaAvailable = () => typeof navigator.mediaDevices?.getUserMedia === 'function';
const capabilities = {
  camera: {
    available: mediaAvailable,
    secure: true,
    permission: 'camera',
    missing: 'This browser cannot request camera access. Try a browser with media capture support.',
  },
  microphone: {
    available: () => mediaAvailable() && typeof window.MediaRecorder === 'function',
    secure: true,
    permission: 'microphone',
    missing: 'Recording needs both microphone access and MediaRecorder. Try another browser.',
  },
  location: {
    available: () =>
      typeof navigator.geolocation?.watchPosition === 'function' &&
      typeof navigator.geolocation.clearWatch === 'function',
    secure: true,
    permission: 'geolocation',
    missing:
      'Location services are unavailable here. Check your device settings or try another browser.',
  },
  light: {
    available: () => typeof Reflect.get(window, 'AmbientLightSensor') === 'function',
    secure: true,
    missing: 'This browser isn’t exposing the ambient light sensor. Check the setup instructions below.',
  },
  speech: {
    available: () =>
      ['SpeechRecognition', 'webkitSpeechRecognition'].some(
        (name) => typeof Reflect.get(window, name) === 'function'
      ),
    missing: 'Speech recognition is unavailable here. Try a browser with speech recognition support.',
  },
  speak: {
    available: () =>
      typeof window.speechSynthesis?.speak === 'function' &&
      typeof window.speechSynthesis.cancel === 'function' &&
      typeof window.SpeechSynthesisUtterance === 'function',
    missing: 'This browser cannot read text aloud. Try another browser with speech synthesis.',
  },
  vibrate: {
    available: () => typeof navigator.vibrate === 'function',
    missing: 'This browser cannot request vibrations. Try a compatible mobile browser and device.',
  },
  updates: {
    available: () => typeof navigator.serviceWorker?.register === 'function',
    secure: true,
    missing: 'This browser needs service worker support to install updates.',
  },
  storage: {
    available: () =>
      typeof window.localStorage?.getItem === 'function' &&
      typeof window.localStorage.setItem === 'function',
    missing: 'Local storage is unavailable. Allow site data in your browser settings and reload.',
  },
} satisfies Record<string, Capability>;

export type Example = keyof typeof capabilities;

export function checkSupport(example: Example) {
  const capability: Capability = capabilities[example];
  if (capability.secure && window.isSecureContext === false) {
    return {
      label: 'HTTPS required',
      reason: 'Open this page over HTTPS or on localhost to try this feature.',
    };
  }
  try {
    if (capability.available()) return { label: 'API detected', permission: capability.permission };
  } catch {
    // Reading window.localStorage itself can throw when site data is blocked.
  }
  return { label: 'Unavailable', reason: capability.missing };
}
