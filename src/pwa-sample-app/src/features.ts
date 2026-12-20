import { lazy, ComponentType } from 'react';
import {
  FileInput,
  Link2,
  Headphones,
  PictureInPicture2,
  BellRing,
  ListTree,
  Inbox,
  Bell,
  ScanBarcode,
  Activity,
  AudioLines,
  FileText,
  Rows3,
  Wifi,
  Rotate3D,
  Clipboard,
  Maximize,
  Share2,
  SunMedium,
  RefreshCw,
  Camera,
  Database,
  MapPin,
  Mic,
  Sun,
  Vibrate,
  Volume2,
  LucideIcon,
} from 'lucide-react';

import type { Example } from './compatibility';
import { manifest } from './manifest';
import SensorGuide from './ui/SensorGuide';

export const repository = 'https://github.com/lutticoelho/pwa-sample';
const sources = import.meta.glob<string>('./examples/*.js', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const demos = import.meta.glob<{ default: ComponentType }>('./components/*/*.component.tsx');

const manifestExamples: Partial<Record<Example, object>> = {
  shortcuts: { shortcuts: manifest.shortcuts },
  shareTarget: { share_target: manifest.share_target },
  fileHandling: { file_handlers: manifest.file_handlers },
  protocolHandling: { protocol_handlers: manifest.protocol_handlers },
};

function feature(
  path: string,
  title: string,
  icon: LucideIcon,
  description: string,
  component: string,
  example: Example,
  usage: string,
  api: string,
  Guide?: ComponentType
) {
  const file = './components/' + component + '.component.tsx';
  const source = sources['./examples/' + example + '.js'];
  return {
    path,
    title,
    icon,
    description,
    example,
    Guide,
    Demo: lazy(demos[file]),
    code: source.replace(/^export /gm, '').trim() + '\n\n' + usage,
    manifest: manifestExamples[example],
    javascript: repository + '/blob/master/src/pwa-sample-app/src/examples/' + example + '.js',
    github: repository + '/blob/master/src/pwa-sample-app/src/' + file.slice(2),
    docs: 'https://developer.mozilla.org/en-US/docs/Web/' +
      (api.startsWith('Progressive_web_apps/') ? api : 'API/' + api),
  };
}

export const groups = [
  {
    title: 'Sound & speech',
    items: [
      feature(
        '/text-to-speech',
        'Text to speech',
        Volume2,
        'Hear your browser read a sentence aloud.',
        'TextToSpeech/text-to-speech',
        'speak',
        `// Read using an available voice. Use the device default if needed.
const stopWatching = watchVoices(voices => {
  console.log(voices.map(voice => voice.lang));
});
const voices = speechSynthesis.getVoices?.() || [];
readAloud('Hello from the web!', voices.find(v => v.lang === 'en-US'));
setTimeout(stopWatching, 5000);`,
        'SpeechSynthesis'
      ),
      feature(
        '/media-session',
        'Media session',
        Headphones,
        'Control audio from your lock screen or desktop media panel.',
        'MediaSession/media-session',
        'mediaSession',
        `// Add an <audio controls src="/track.mp3"> to your page.
const audio = document.querySelector('audio');
if (audio && navigator.mediaSession && window.MediaMetadata) {
  const release = connectMediaSession(audio, {
    title: 'Orbit', artist: 'PWA Samples'
  }, console.error);
  audio.addEventListener('ended', release, { once: true });
  audio.play().catch(error => {
    release();
    console.error(error);
  });
}`,
        'Media_Session_API'
      ),
      feature(
        '/microphone',
        'Microphone',
        Mic,
        'Record a short clip and play it back.',
        'Microphone/microphone',
        'microphone',
        `openMicrophone().then(stream => {
  const close = () => stream.getTracks().forEach(track => track.stop());
  try {
    const stop = recordClip(stream, clip => {
      close();
      const audio = new Audio(URL.createObjectURL(clip));
      audio.controls = true;
      document.body.append(audio);
    }, close);
    setTimeout(stop, 3000);
  } catch (error) {
    close();
    throw error;
  }
}).catch(console.error);`,
        'MediaRecorder'
      ),
      feature(
        '/speech-recognition',
        'Speech recognition',
        AudioLines,
        'Turn a spoken sentence into text.',
        'SpeechRecognition/speech-recognition',
        'speech',
        'listen(console.log, console.error, () => {});',
        'SpeechRecognition'
      ),
    ],
  },
  {
    title: 'Device & sensors',
    items: [
      feature(
        '/camera',
        'Camera',
        Camera,
        'Preview your camera and take a photo.',
        'Camera/camera',
        'camera',
        `openCamera().then(async stream => {
  const video = document.createElement('video');
  video.muted = video.playsInline = true;
  video.srcObject = stream;
  document.body.append(video);
  try {
    await video.play();
    const photo = new Image();
    photo.src = takePhoto(video);
    photo.alt = 'Captured photo';
    document.body.append(photo);
  } finally {
    stream.getTracks().forEach(track => track.stop());
    video.remove();
  }
}).catch(console.error);`,
        'MediaDevices/getUserMedia'
      ),
      feature(
        '/scanner',
        'QR & barcode scanner',
        ScanBarcode,
        'Read a QR code or barcode with your camera or from an image.',
        'Scanner/scanner',
        'scanner',
        `// Native example. The full demo also passes a local ZXing reader.
const input = document.createElement('input');
input.type = 'file';
input.accept = 'image/png,image/jpeg,image/webp';
input.onchange = async () => {
  const file = input.files[0];
  if (!file) return;
  try {
    const scan = await createScanner();
    console.log(await scan(file));
  } catch (error) {
    console.error(error);
  }
};
input.click();`,
        'Barcode_Detection_API'
      ),
      feature(
        '/geolocation',
        'Location',
        MapPin,
        'See your coordinates and their estimated accuracy.',
        'Geolocation/geolocation',
        'location',
        'const stop = trackLocation(console.log, console.warn);\nsetTimeout(stop, 20000);',
        'Geolocation'
      ),
      feature(
        '/device-orientation',
        'Device orientation',
        Rotate3D,
        'Tilt and turn your phone to see its angles in degrees.',
        'DeviceOrientation/device-orientation',
        'orientation',
        `watchOrientation(({ alpha, beta, gamma }) => {
  console.log(alpha, beta, gamma);
}).then(stop => setTimeout(stop, 15000)).catch(console.error);`,
        'DeviceOrientationEvent'
      ),
      feature(
        '/device-motion',
        'Device motion',
        Activity,
        'Move your phone gently to measure acceleration and rotation speed.',
        'DeviceMotion/device-motion',
        'motion',
        `watchMotion(({ acceleration, withGravity, rotation }) => {
  console.log(acceleration, withGravity, rotation);
}).then(stop => setTimeout(stop, 15000)).catch(console.error);`,
        'DeviceMotionEvent'
      ),
      feature(
        '/vibrate',
        'Vibration',
        Vibrate,
        'Feel two short pulses followed by a longer one.',
        'Vibrate/vibrate',
        'vibrate',
        'vibrate();',
        'Navigator/vibrate'
      ),
      feature(
        '/lights',
        'Ambient light',
        Sun,
        'Measure the light around your device in lux.',
        'AmbientLightSensorComponent/ambient-light-sensor',
        'light',
        'const stop = measureLight(console.log, console.warn);\nsetTimeout(stop, 10000);',
        'AmbientLightSensor',
        SensorGuide
      ),
    ],
  },
  {
    title: 'Sharing & clipboard',
    items: [
      feature(
        '/share',
        'Native share',
        Share2,
        'Send a message and a link using your device’s share menu.',
        'Share/share',
        'share',
        `sharePage('Try these browser features!', location.origin + '/')
  .catch(error => {
    if (error.name !== 'AbortError') console.error(error);
  });`,
        'Navigator/share'
      ),
      feature(
        '/clipboard',
        'Clipboard',
        Clipboard,
        'Copy a message, then paste it back to see what the clipboard holds.',
        'Clipboard/clipboard',
        'clipboard',
        `// Run each action from its own button click.
copyText('Hello from the web!').catch(console.error);
// In the Paste button handler:
// pasteText().then(text => console.log(text.length)).catch(console.error);`,
        'Clipboard'
      ),
    ],
  },
  {
    title: 'Screen',
    items: [
      feature(
        '/fullscreen',
        'Fullscreen',
        Maximize,
        'Expand a preview to fill your screen and return to the page.',
        'Fullscreen/fullscreen',
        'fullscreen',
        `const preview = document.querySelector('.fullscreen-preview');
if (preview) toggleFullscreen(preview).catch(console.error);`,
        'Fullscreen_API'
      ),
      feature(
        '/picture-in-picture',
        'Picture-in-picture',
        PictureInPicture2,
        'Keep a video in view while using another app.',
        'PictureInPicture/picture-in-picture',
        'pictureInPicture',
        `const video = document.querySelector('video');
if (video && video.readyState >= 1) {
  toggleWindow(video).catch(console.error);
}`,
        'Picture-in-Picture_API'
      ),
      feature(
        '/wake-lock',
        'Screen wake lock',
        SunMedium,
        'Keep your screen awake while this demo is visible.',
        'WakeLock/wake-lock',
        'wakeLock',
        `keepScreenAwake().then(lock => {
  lock.addEventListener('release', () => console.log('Released'));
  setTimeout(() => lock.release(), 15000);
}).catch(console.error);`,
        'Screen_Wake_Lock_API'
      ),
    ],
  },
  {
    title: 'Files & storage',
    items: [
      feature(
        '/file-access',
        'File access',
        FileText,
        'Open a local text file, edit it and download a copy.',
        'FileAccess/file-access',
        'files',
        `chooseTextFile().then(async file => {
  if (!file) return;
  const text = await readTextFile(file);
  console.log(file.name, text.length);
  // From a separate button, call downloadCopy(text).
}).catch(console.error);`,
        'File_API/Using_files_from_web_applications'
      ),
      feature(
        '/indexeddb',
        'IndexedDB',
        Rows3,
        'Store structured records in your browser and read them offline.',
        'IndexedDB/indexeddb',
        'indexeddb',
        `// Use a separate database for this example.
records('example-db', { key: 'greeting', value: 'Hello!' })
  .then(rows => console.table(rows))
  .catch(console.error);
// Read with records('example-db').
// Delete with records('example-db', { remove: 'greeting' }).`,
        'IndexedDB_API'
      ),
      feature(
        '/localstorage',
        'Local storage',
        Database,
        'Save an item, then reload this page to find it again.',
        'ToDoTask/todo-list',
        'storage',
        "saveItems('sample', ['Hello']);\nconsole.log(loadItems('sample'));",
        'Window/localStorage'
      ),
    ],
  },
  {
    title: 'Connectivity',
    items: [
      feature(
        '/network-status',
        'Network status',
        Wifi,
        'Compare your browser’s network status with a live request to this site.',
        'NetworkStatus/network-status',
        'network',
        `const stop = watchNetwork(online => console.log({ online }));
setTimeout(stop, 30000);

// Host a plain text file containing "ok" outside your offline cache.
checkSite('/network-check.txt').then(console.log).catch(console.error);`,
        'Navigator/onLine'
      ),
    ],
  },
  {
    title: 'Installed app',
    items: [
      feature(
        '/shortcuts',
        'App shortcuts',
        ListTree,
        'Jump straight to a feature from the app icon.',
        'AppShortcuts/app-shortcuts',
        'shortcuts',
        `fetch('/manifest.json')
  .then(response => response.json())
  .then(manifest => console.table(shortcutLinks(manifest)))
  .catch(console.error);`,
        'Progressive_web_apps/Manifest/Reference/shortcuts'
      ),
      feature(
        '/share-target',
        'Share target',
        Inbox,
        'Receive a link or text shared from another app.',
        'ShareTarget/share-target',
        'shareTarget',
        `// Run on the action page before analytics. Use public test data.
const content = readShare(location.search);
if (content) {
  history.replaceState(history.state, '', location.pathname);
  const output = document.createElement('pre');
  output.textContent = JSON.stringify(content, null, 2);
  document.body.append(output);
}`,
        'Progressive_web_apps/Manifest/Reference/share_target'
      ),
      feature(
        '/file-handling',
        'File handling',
        FileInput,
        'Open a file from your computer directly in the installed app.',
        'FileHandling/file-handling',
        'fileHandling',
        `// Run on the file handler action page.
watchFiles(async handle => {
  try {
    const file = await readSample(await handle.getFile());
    const output = document.createElement('pre');
    output.textContent = file.text;
    document.body.append(output);
  } catch (error) {
    console.error(error);
  }
});`,
        'Progressive_web_apps/Manifest/Reference/file_handlers'
      ),
      feature(
        '/protocol-handling',
        'Protocol handling',
        Link2,
        'Open the installed app with a custom web+pwasamples link.',
        'ProtocolHandling/protocol-handling',
        'protocolHandling',
        `// Run before analytics on the registered handler page.
const values = new URLSearchParams(location.search).getAll('url');
history.replaceState(history.state, '', location.pathname);
const data = values.length === 1 && readProtocol(values[0]);
if (data) {
  const output = document.createElement('p');
  output.textContent = data.message;
  document.body.append(output);
}`,
        'Progressive_web_apps/Manifest/Reference/protocol_handlers'
      ),
      feature(
        '/app-badge',
        'App badge',
        Bell,
        'Set a counter on the installed app icon and clear it again.',
        'AppBadge/app-badge',
        'badge',
        `if (navigator.setAppBadge && navigator.clearAppBadge) {
  updateBadge(3).catch(console.error);
  // Call updateBadge(0) to clear it.
}`,
        'Badging_API'
      ),
    ],
  },
  {
    title: 'App lifecycle',
    items: [
      feature(
        '/notifications',
        'Local notifications',
        BellRing,
        'Show a message on this device, even without a connection.',
        'Notifications/notifications',
        'notifications',
        `// Requires an active service worker. Use a separate click for each step.
if (!window.Notification || !navigator.serviceWorker) {
  console.log('Notifications unavailable');
} else if (Notification.permission === 'granted') {
  showLocalNotification('Hello from your device!').catch(console.error);
} else {
  allowNotifications().then(console.log).catch(console.error);
}`,
        'ServiceWorkerRegistration/showNotification'
      ),
      feature(
        '/updates',
        'App updates',
        RefreshCw,
        'Check for a release and see how updates preserve saved data.',
        'AppUpdates/app-updates',
        'updates',
        `navigator.serviceWorker.ready.then(registration => {
  watchUpdates(registration, worker => {
    if (worker && confirm('Update now?')) {
      applyUpdate(worker).then(() => location.reload()).catch(console.error);
    }
  });
  registration.update().catch(console.error);
});`,
        'ServiceWorkerRegistration/update'
      ),
    ],
  },
];
export const features = groups.flatMap((group) => group.items);
export type Feature = (typeof features)[number];
