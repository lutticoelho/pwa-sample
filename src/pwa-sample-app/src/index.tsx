import React from 'react';
import ReactDOM from 'react-dom';
import { BrowserRouter } from 'react-router-dom';
import * as Sentry from '@sentry/browser';
import './index.scss';
import App from './App';
import { captureShare } from './shareLaunch';

captureShare();

const { REACT_APP_GA, REACT_APP_SENTRY_DSN } = import.meta.env;

if (REACT_APP_SENTRY_DSN) {
  Sentry.init({ dsn: REACT_APP_SENTRY_DSN, release: __RELEASE__.version });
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
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
  document.getElementById('root')
);
