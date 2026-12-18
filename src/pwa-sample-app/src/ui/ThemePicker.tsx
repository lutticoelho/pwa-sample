import React, { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

const choices = [
  ['system', Monitor, 'Use device theme'],
  ['light', Sun, 'Light mode'],
  ['dark', Moon, 'Dark mode'],
] as const;

export default function ThemePicker() {
  const root = document.documentElement;
  const [theme, setTheme] = useState(root.dataset.theme || 'system');

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    function sync() {
      const dark = theme === 'dark' || (theme === 'system' && query?.matches);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#171918' : '#fffefa');
    }
    sync();
    query?.addEventListener?.('change', sync);
    return () => query?.removeEventListener?.('change', sync);
  }, [theme]);

  function change(value: string) {
    if (value === 'system') delete root.dataset.theme;
    else root.dataset.theme = value;
    setTheme(value);
    try {
      if (value === 'system') localStorage.removeItem('pwa-samples.theme');
      else localStorage.setItem('pwa-samples.theme', value);
    } catch {
      /* The selection still applies for this visit. */
    }
  }

  return (
    <div className="themes" role="group" aria-label="Appearance">
      {choices.map(([value, Icon, label]) => (
        <button
          key={value}
          title={label}
          aria-label={label}
          aria-pressed={theme === value}
          onClick={() => change(value)}
        >
          <Icon size={18} />
        </button>
      ))}
    </div>
  );
}
