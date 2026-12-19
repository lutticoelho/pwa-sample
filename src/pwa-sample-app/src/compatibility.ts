// Check only the API surface. Opening a route must never activate a device.
interface Capability {
  api: string;
  requirements: string;
  note: string;
  experimental?: boolean;
  installation?: 'required' | 'recommended';
  preview?: boolean;
  available: (() => boolean) | 'manual';
  secure?: boolean;
  permission?: 'camera' | 'microphone' | 'geolocation' | 'notifications';
  missing: string;
}

const mediaAvailable = () => typeof navigator.mediaDevices?.getUserMedia === 'function';
const capabilities = {
  camera: {
    api: 'MediaDevices.getUserMedia',
    requirements:
      'A camera and permission to use it. Your browser may ask for access when you select Enable camera.',
    note: 'The preview and photos stay in this tab. Turn off the camera to release it.',
    available: mediaAvailable,
    secure: true,
    permission: 'camera',
    missing: 'This browser cannot request camera access. Try a browser with media capture support.',
  },
  scanner: {
    api: 'BarcodeDetector + ZXing WebAssembly',
    requirements:
      'Scan an image or a sample without camera access. Live scanning needs HTTPS or localhost, a camera and your permission.',
    note: 'The native detector is tried first. A local WebAssembly reader covers missing formats and browsers without native detection. After the app is cached, both images and camera frames can be processed offline.',
    available: () =>
      typeof window.HTMLCanvasElement === 'function' &&
      (typeof Reflect.get(window, 'BarcodeDetector') === 'function' ||
        typeof window.WebAssembly?.instantiate === 'function'),
    missing: 'Scanning needs canvas and either BarcodeDetector or WebAssembly. Try another browser.',
  },
  microphone: {
    api: 'MediaDevices.getUserMedia + MediaRecorder',
    requirements: 'A microphone, permission to use it and support for recording audio.',
    note: 'Enabling the microphone lets you select the input. Recording starts only when you select Record.',
    available: () => mediaAvailable() && typeof window.MediaRecorder === 'function',
    secure: true,
    permission: 'microphone',
    missing: 'Recording needs both microphone access and MediaRecorder. Try another browser.',
  },
  location: {
    api: 'Geolocation.watchPosition',
    requirements:
      'Location services must be on. Your browser may ask for permission when you select Get location.',
    note: 'The coordinates stay on this page until you choose to open the map, which shares them with OpenStreetMap.',
    available: () =>
      typeof navigator.geolocation?.watchPosition === 'function' &&
      typeof navigator.geolocation.clearWatch === 'function',
    secure: true,
    permission: 'geolocation',
    missing:
      'Location services are unavailable here. Check your device settings or try another browser.',
  },
  orientation: {
    api: 'DeviceOrientationEvent',
    requirements: 'Use a phone or tablet with orientation sensors. Select Start to allow access if asked.',
    note: 'The angles use the device’s own axes. Alpha can be relative to a starting position, so it may not indicate north.',
    available: () => typeof window.DeviceOrientationEvent === 'function',
    secure: true,
    missing: 'Orientation events are unavailable here. Try a phone or tablet with motion sensors.',
  },
  motion: {
    api: 'DeviceMotionEvent',
    requirements: 'Use a phone or tablet with an accelerometer or gyroscope. Select Start to allow access if asked.',
    note: 'Some devices only report acceleration including gravity, even when resting. Others may omit rotation speed.',
    available: () => typeof window.DeviceMotionEvent === 'function',
    secure: true,
    missing: 'Motion events are unavailable here. Try a phone or tablet with motion sensors.',
  },
  light: {
    api: 'AmbientLightSensor',
    requirements:
      'A light sensor that the browser can access. Some browsers also require experimental features.',
    note: 'Open Try it for setup instructions. Even when the API is present, the device may have no accessible sensor.',
    experimental: true,
    available: () => typeof Reflect.get(window, 'AmbientLightSensor') === 'function',
    secure: true,
    missing: 'This browser isn’t exposing the ambient light sensor. Check the setup instructions below.',
  },
  speech: {
    api: 'SpeechRecognition',
    requirements:
      'A microphone and permission to recognize speech. Some browsers also require a connection.',
    note: 'This sample listens for English. Your browser may send audio to a speech service for transcription.',
    available: () =>
      ['SpeechRecognition', 'webkitSpeechRecognition'].some(
        (name) => typeof Reflect.get(window, name) === 'function'
      ),
    secure: true,
    missing: 'Speech recognition is unavailable here. Try a browser with speech recognition support.',
  },
  speak: {
    api: 'SpeechSynthesis',
    requirements:
      'A voice for the selected language and an audio output. Available voices depend on your device.',
    note: 'Some voices need a connection. If playback fails offline, try a voice installed on your device.',
    available: () =>
      typeof window.speechSynthesis?.speak === 'function' &&
      typeof window.speechSynthesis.cancel === 'function' &&
      typeof window.SpeechSynthesisUtterance === 'function',
    missing: 'This browser cannot read text aloud. Try another browser with speech synthesis.',
  },
  vibrate: {
    api: 'Navigator.vibrate',
    requirements: 'A vibration motor and device settings that allow vibration.',
    note: 'A successful request means the browser accepted the pattern. Only you can confirm whether the device vibrated.',
    available: () => typeof navigator.vibrate === 'function',
    missing: 'This browser cannot request vibrations. Try a compatible mobile browser and device.',
  },
  notifications: {
    api: 'Notifications API + ServiceWorkerRegistration.showNotification',
    requirements: 'Allow notifications and wait for this app’s service worker to activate.',
    note: 'On iPhone or iPad, try opening the app from the Home Screen. This local test does not require a push subscription or a server.',
    available: () =>
      typeof window.Notification?.requestPermission === 'function' &&
      typeof navigator.serviceWorker?.getRegistration === 'function' &&
      typeof window.ServiceWorkerRegistration?.prototype.showNotification === 'function',
    permission: 'notifications',
    secure: true,
    missing: 'Local notifications need a compatible browser and service worker. On iPhone or iPad, install the app on the Home Screen and launch it there.',
  },
  mediaSession: {
    api: 'Media Session API',
    requirements: 'Start audio playback and check the system media controls.',
    note: 'Lock screen controls depend on your device and browser. Background playback may pause under power-saving rules.',
    available: () =>
      typeof navigator.mediaSession?.setActionHandler === 'function' &&
      typeof window.MediaMetadata === 'function',
    preview: true,
    missing: 'System media controls are unavailable here. You can still play the sample track.',
  },
  pictureInPicture: {
    api: 'Picture-in-Picture API',
    requirements: 'Allow picture-in-picture for video in your browser and device settings.',
    note: 'Your browser controls the size, placement and available buttons. An embedded page may need permission from its parent.',
    available: () =>
      (document.pictureInPictureEnabled &&
        typeof HTMLVideoElement.prototype.requestPictureInPicture === 'function' &&
        typeof document.exitPictureInPicture === 'function') ||
      typeof Reflect.get(HTMLVideoElement.prototype, 'webkitSetPresentationMode') === 'function',
    preview: true,
    missing: 'Floating video is unavailable here. Try the video player’s own menu or watch the sample inline.',
  },
  shortcuts: {
    api: 'Web app manifest · shortcuts',
    requirements: 'Install the app on a system that offers an app icon menu.',
    note: 'The browser cannot check this menu. The OS may show only some shortcuts.',
    installation: 'required',
    secure: true,
    preview: true,
    available: 'manual',
    missing: 'Check the installed app icon menu.',
  },
  shareTarget: {
    api: 'Web app manifest · share_target',
    requirements: 'Install the app and select it from another app’s share menu.',
    note: 'Sharing out and receiving shares are separate features. The system controls which destinations are available. This sample receives text and URLs only.',
    installation: 'required',
    secure: true,
    preview: true,
    available: 'manual',
    missing: 'Check your system share menu after installation.',
  },
  fileHandling: {
    api: 'Web app manifest · file_handlers + LaunchQueue',
    requirements: 'Install the app on a desktop that supports file associations for web apps.',
    note: 'The file picker only previews the contents. To verify registration, open the downloaded file from the operating system.',
    installation: 'required',
    secure: true,
    preview: true,
    available: 'manual',
    missing: 'Check the Open with menu on your computer.',
  },
  protocolHandling: {
    api: 'Web app manifest · protocol_handlers',
    requirements: 'Install the app and allow it to handle web+pwasamples links if prompted.',
    note: 'Your system may ask which app to use or ignore the link. A local preview cannot confirm registration.',
    installation: 'required',
    secure: true,
    preview: true,
    available: 'manual',
    missing: 'Try opening the test link on a device with the app installed.',
  },
  badge: {
    api: 'Navigator.setAppBadge / clearAppBadge',
    requirements: 'An installed app and a system that supports badge indicators.',
    note: 'Your device may show a dot, a number or nothing. Notification settings can affect visibility. This demo never requests notification permission.',
    installation: 'required',
    secure: true,
    preview: true,
    available: () =>
      typeof navigator.setAppBadge === 'function' && typeof navigator.clearAppBadge === 'function',
    missing: 'Preview only. This browser does not expose both badge controls.',
  },
  updates: {
    api: 'ServiceWorkerRegistration.update',
    requirements:
      'A production build with an active service worker. Connect to the internet to check for published releases.',
    note: 'The simulation also works offline. The live lab uses a separate service worker and requires a connection.',
    available: () => typeof navigator.serviceWorker?.register === 'function',
    secure: true,
    missing: 'This browser needs service worker support to install updates.',
  },
  share: {
    api: 'Navigator.share',
    requirements: 'Select Share to open the system menu. The available apps depend on your device.',
    note: 'You choose the destination. Returning from the menu does not confirm delivery.',
    available: () => typeof navigator.share === 'function',
    secure: true,
    missing: 'This browser has no native share menu. Try a compatible browser on your phone.',
  },
  clipboard: {
    api: 'Clipboard.writeText / readText',
    requirements: 'Copy needs clipboard write access. Pasting may require a separate permission.',
    note: 'The check covers copying text. If automatic paste is unavailable, use the device’s Paste command.',
    available: () => typeof navigator.clipboard?.writeText === 'function',
    secure: true,
    missing: 'This browser cannot copy text through the Clipboard API.',
  },
  fullscreen: {
    api: 'Element.requestFullscreen',
    requirements: 'Your browser must allow a page element to enter fullscreen after a click.',
    note: 'Use Exit fullscreen or the system back gesture to return. On a keyboard, press Escape.',
    available: () =>
      document.fullscreenEnabled &&
      typeof document.documentElement.requestFullscreen === 'function' &&
      typeof document.exitFullscreen === 'function',
    missing: 'Fullscreen for page elements is unavailable or disabled here. Try a standalone browser tab.',
  },
  wakeLock: {
    api: 'WakeLock.request',
    requirements: 'Keep this demo visible. Battery saver may prevent or end a wake lock.',
    note: 'Keeping the screen on uses more power. The demo releases the lock when you leave.',
    available: () => typeof navigator.wakeLock?.request === 'function',
    secure: true,
    missing: 'This browser cannot keep the screen awake. Try a browser with Screen Wake Lock support.',
  },
  files: {
    api: 'File API + Blob',
    requirements: 'Choose a UTF-8 text file up to 1 MiB. You can also type your own text.',
    note: 'The demo uses the system picker when available or a file input. It reads only the selected file and downloads a separate copy.',
    available: () =>
      typeof window.File === 'function' &&
      typeof window.Blob?.prototype?.text === 'function' &&
      typeof URL.createObjectURL === 'function' &&
      typeof URL.revokeObjectURL === 'function',
    missing: 'This browser needs local file reading and Blob URL support.',
  },
  indexeddb: {
    installation: 'recommended',
    api: 'IndexedDB',
    requirements: 'Allow site data and leave enough storage space for your records.',
    note: 'Records belong to this browser profile and site. Clearing site data removes them. Private browsing may limit storage or discard it when the session ends.',
    available: () => typeof window.indexedDB?.open === 'function',
    missing: 'IndexedDB is unavailable here. Check site data permissions or try a regular browsing window.',
  },
  network: {
    api: 'Navigator.onLine + fetch',
    requirements: 'This page tracks online and offline events. Select Test connection to request a small file from this site.',
    note: 'A device can be connected to Wi-Fi without reaching this site. A successful check only confirms that this site responded at that moment.',
    available: () =>
      typeof navigator.onLine === 'boolean' && typeof window.fetch === 'function' &&
      typeof window.AbortController === 'function',
    missing: 'This browser needs network status events, fetch and AbortController to run the test.',
  },
  storage: {
    installation: 'recommended',
    api: 'Window.localStorage',
    requirements: 'Site data must be allowed and there must be space for the new value.',
    note: 'This check leaves your data untouched. To reopen the page offline, wait for the service worker to finish caching it.',
    available: () =>
      typeof window.localStorage?.getItem === 'function' &&
      typeof window.localStorage.setItem === 'function',
    missing: 'Local storage is unavailable. Allow site data in your browser settings and reload.',
  },
} satisfies Record<string, Capability>;

export type Example = keyof typeof capabilities;

export function requirementsFor(example: Example): Capability {
  return capabilities[example];
}

export function checkSupport(example: Example) {
  const capability = requirementsFor(example);
  if (capability.available === 'manual') {
    return {
      label: window.isSecureContext === false ? 'HTTPS required' : 'Check on device',
      manual: true,
    };
  }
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

export function usageLabel(example: Example) {
  const info = requirementsFor(example);
  if (info.installation === 'required') return 'Installation required';
  if (info.installation === 'recommended') return 'Installation recommended';
  if (info.experimental) return 'Experimental';
  return 'Works in browser';
}
