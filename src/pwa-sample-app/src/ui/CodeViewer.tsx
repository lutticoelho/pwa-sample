import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import type { Feature } from '../features';

hljs.registerLanguage('javascript', javascript);

export default function CodeViewer({ feature }: { feature: Feature }) {
  const manifest = feature.manifest && JSON.stringify(feature.manifest, null, 2);
  const [copied, setCopied] = useState('');
  const [message, setMessage] = useState('');
  const timer = useRef<number>();
  const config = useRef<HTMLElement>(null);
  const block = useRef<HTMLElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy(text: string, kind: string) {
    window.clearTimeout(timer.current);
    setCopied(kind);
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied');
      timer.current = window.setTimeout(() => setMessage(''), 2400);
    } catch {
      const target = kind === 'manifest' ? config.current : block.current;
      if (target) window.getSelection()?.selectAllChildren(target);
      setMessage('Code selected. Use your device’s Copy command.');
    }
  }

  return (
    <>
      {manifest && (
        <>
          <div className="line">
            <strong>manifest.json</strong>
            <button className="link" onClick={() => copy(manifest, 'manifest')}>
              {copied === 'manifest' && message === 'Copied' ? (
                <>
                  <Check /> Copied
                </>
              ) : (
                <>
                  <Copy /> Copy JSON
                </>
              )}
            </button>
          </div>
          <p className="hint">
            Merge this field into your web app manifest and install the app over HTTPS. The OS
            controls registration.
          </p>
          <pre tabIndex={0} aria-label="Manifest example">
            <code ref={config}>{manifest}</code>
          </pre>
        </>
      )}
      <div className="line">
        <strong>JavaScript</strong>
        <button className="link" onClick={() => copy(feature.code, 'js')}>
          {copied === 'js' && message === 'Copied' ? (
            <>
              <Check /> Copied
            </>
          ) : (
            <>
              <Copy /> Copy code
            </>
          )}
        </button>
      </div>
      <div role="status" className={message === 'Copied' ? 'sr-only' : 'hint'}>
        {message}
      </div>
      {feature.example === 'scanner' && (
        <p className="hint">
          This example needs BarcodeDetector. The demo also uses a local ZXing reader when the
          browser cannot read a code.
        </p>
      )}
      <pre tabIndex={0} aria-label="JavaScript example">
        <code
          ref={block}
          dangerouslySetInnerHTML={{
            __html: hljs.highlight(feature.code, { language: 'javascript' }).value,
          }}
        />
      </pre>
      <p className="hint">
        {feature.example === 'shareTarget' || feature.example === 'protocolHandling'
          ? 'Read the fields as the action page loads. The initial URL may appear in logs.'
          : feature.example === 'fileHandling'
            ? 'Register the launch consumer on the action page. Open a .pwasample file from the desktop to test it.'
            : feature.example === 'shortcuts'
              ? 'This JavaScript lists the destinations for inspection. Only the manifest is needed to register shortcuts.'
              : 'Run this JavaScript from a button click on an HTTPS page or localhost.'}
      </p>
      <div className="links">
        <a href={feature.javascript} target="_blank" rel="noreferrer">
          JavaScript source on GitHub <ArrowUpRight />
        </a>
        <a href={feature.github} target="_blank" rel="noreferrer">
          Full React component on GitHub <ArrowUpRight />
        </a>
        {feature.example === 'scanner' && (
          <a href={new URL('zxing.ts', feature.github).href} target="_blank" rel="noreferrer">
            ZXing reader on GitHub <ArrowUpRight />
          </a>
        )}
        {feature.example === 'notifications' && (
          <a
            href={new URL('../../../public/notification-click.js', feature.github).href}
            target="_blank"
            rel="noreferrer"
          >
            Notification click handler on GitHub <ArrowUpRight />
          </a>
        )}
        <a href={feature.docs} target="_blank" rel="noreferrer">
          API reference on MDN <ArrowUpRight />
        </a>
      </div>
    </>
  );
}
