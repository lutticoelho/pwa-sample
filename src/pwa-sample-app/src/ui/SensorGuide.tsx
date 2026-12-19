import React from 'react';

export default function SensorGuide() {
  return (
    <div className="guide">
      <h3>Sensor setup</h3>
      <p>Some devices require experimental browser features. You also need a compatible light sensor.</p>
      <details>
        <summary>How to enable it in Chrome</summary>
        <ol>
          <li>
            Type <code>chrome://flags</code> in the address bar.
          </li>
          <li>
            Search for <strong>Experimental Web Platform features</strong>. If available, select Enabled
            and relaunch Chrome.
          </li>
          <li>Return to this page and select Start sensor.</li>
        </ol>
        <p>
          This switch affects other experimental features too. Use a test browser and restore Default
          afterward.
        </p>
      </details>
      <a
        className="link"
        href="https://developer.chrome.com/docs/web-platform/chrome-flags"
        target="_blank"
        rel="noreferrer"
      >
        Chrome’s guide to experimental features
      </a>
    </div>
  );
}
