import { lazy, ComponentType } from 'react';
import {
  AudioLines,
  Camera,
  Database,
  MapPin,
  Mic,
  Sun,
  Vibrate,
  Volume2,
  LucideIcon,
} from 'lucide-react';

export const repository = 'https://github.com/lutticoelho/pwa-sample';
const sources = import.meta.glob<string>('./examples/*.js', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const demos = import.meta.glob<{ default: ComponentType }>('./components/*/*.component.tsx');

function feature(
  path: string,
  title: string,
  icon: LucideIcon,
  description: string,
  component: string,
  example: string,
  usage: string,
  api: string
) {
  const file = './components/' + component + '.component.tsx';
  const source = sources['./examples/' + example + '.js'];
  return {
    path,
    title,
    icon,
    description,
    Demo: lazy(demos[file]),
    code: source.replace(/^export /gm, '').trim() + '\n\n' + usage,
    github: repository + '/blob/master/src/pwa-sample-app/src/' + file.slice(2),
    docs: 'https://developer.mozilla.org/en-US/docs/Web/API/' + api,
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
        `const voices = speechSynthesis.getVoices();
const english = voices.find(v => v.lang === 'en-US');
readAloud('Hello from the web!', english);`,
        'SpeechSynthesis'
      ),
      feature(
        '/microphone',
        'Microphone',
        Mic,
        'Record a short clip and play it back.',
        'Microphone/microphone',
        'microphone',
        `openMicrophone().then(stream => {
  const recorder = new MediaRecorder(stream);
  recorder.ondataavailable = ({ data }) => {
    const audio = new Audio(URL.createObjectURL(data));
    audio.controls = true;
    document.body.append(audio);
  };
  recorder.start();
  setTimeout(() => {
    recorder.stop();
    stream.getTracks().forEach(t => t.stop());
  }, 3000);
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
        `openCamera().then(stream => {
  const video = document.createElement('video');
  video.playsInline = true;
  video.muted = true;
  video.srcObject = stream;
  document.body.append(video);
  video.play();
  setTimeout(() => {
    stream.getTracks().forEach(t => t.stop());
    video.remove();
  }, 5000);
}).catch(console.error);`,
        'MediaDevices/getUserMedia'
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
        'AmbientLightSensor'
      ),
    ],
  },
  {
    title: 'Storage',
    items: [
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
];
export const features = groups.flatMap((group) => group.items);
export type Feature = (typeof features)[number];
