import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { shortcutLinks } from '../../examples/shortcuts';
import { manifest } from '../../manifest';

export default function AppShortcuts() {
  return (
    <>
      <h3>Preview the shortcuts</h3>
      <div className="shortcut-list">
        {shortcutLinks(manifest).map(({ name, url, icon }) => (
          <Link key={url} to={url}>
            <img src={icon} alt="" width="34" height="34" />
            {name}
            <ArrowRight aria-hidden="true" />
          </Link>
        ))}
      </div>
      <div className="guide">
        <h3>Try the app icon</h3>
        <p>
          Install PWA Samples. Press and hold the app icon on your phone or right-click it on your
          desktop. Choose a shortcut to jump straight to that demo.
        </p>
        <p className="hint">
          Your system decides which shortcuts appear. The links above work even when the menu is
          unavailable.
        </p>
      </div>
    </>
  );
}
