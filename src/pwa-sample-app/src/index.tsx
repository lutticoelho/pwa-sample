import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom';
import { BrowserRouter, Switch, Route, Redirect } from 'react-router-dom';
import * as Sentry from '@sentry/browser';

import './index.scss';
import App from './App';
import { Message } from 'components/Message/message.component';
import { NavigationBar } from 'components/NavigationBar/navigation-bar.component';
import OfflineWaring from 'components/OfflineWaning/offline-waring.component';
import AmbientLightSensorComponent from 'components/AmbientLightSensorComponent/ambient-light-sensor.component';
import TodoListComponent from 'components/ToDoTask/todo-list.component';
import VibrateComponent from 'components/Vibrate/vibrate.component';
import TextToSpeechComponent from 'components/TextToSpeech/text-to-speech.component';
import MicrophoneComponent from 'components/Microphone/microphone.component';
import SpeechRecognitionComponent from 'components/SpeechRecognition/speech-recognition.component';

const GeolocationComponent = lazy(() => import('components/Geolocation/geolocation.component'));
const CameraComponent = lazy(() => import('components/Camera/camera.component'));

const { REACT_APP_GA, REACT_APP_SENTRY_DSN, REACT_APP_VERSION } = import.meta.env;

if (REACT_APP_SENTRY_DSN) {
  Sentry.init({ dsn: REACT_APP_SENTRY_DSN, release: REACT_APP_VERSION });
}

if (REACT_APP_GA) {
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(REACT_APP_GA);
  const dataLayer: unknown[] = [];
  Object.assign(window, { dataLayer });
  function gtag(..._args: unknown[]) {
    dataLayer.push(arguments);
  }
  gtag('js', new Date());
  gtag('config', REACT_APP_GA);
  document.head.appendChild(script);
}

ReactDOM.render(
  <React.StrictMode>
    <OfflineWaring />
    <BrowserRouter>
      <Suspense fallback={<Message message="Loading..." />}>
        <Switch>
          <Route exact path="/" component={App} />
          <Route exact path="/geolocation" component={GeolocationComponent} />
          <Route exact path="/camera" component={CameraComponent} />
          <Route exact path="/text-to-speech" component={TextToSpeechComponent} />
          <Route exact path="/microphone" component={MicrophoneComponent} />
          <Route exact path="/speech-recognition" component={SpeechRecognitionComponent} />
          <Route exact path="/vibrate">
            <VibrateComponent />
          </Route>
          <Route exact path="/lights">
            <AmbientLightSensorComponent />
          </Route>
          <Route exact path="/localstorage">
            <TodoListComponent />
          </Route>
          <Route exact path="/404" >
            <Message message="404 Not found" />
          </Route>
          <Route path="*">
            <Redirect to="/404" />
          </Route>
        </Switch>
      </Suspense>
      <NavigationBar />
    </BrowserRouter>
  </React.StrictMode>,
  document.getElementById('root')
);
