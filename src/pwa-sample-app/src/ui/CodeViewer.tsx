import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import type { Feature } from '../features';

hljs.registerLanguage('javascript', javascript);

export default function CodeViewer({ feature }: { feature: Feature }) {
  const [message, setMessage] = useState('');
  const timer = useRef<number>();
  const block = useRef<HTMLElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(feature.code);
      setMessage('Copied');
      timer.current = window.setTimeout(() => setMessage(''), 2400);
    } catch {
      if (block.current) window.getSelection()?.selectAllChildren(block.current);
      setMessage('Code selected. Use your device’s Copy command.');
    }
  }

  return (
    <>
      <div className="line">
        <strong>JavaScript</strong>
        <button className="link" onClick={copy}>
          {message === 'Copied' ? <Check /> : <Copy />} {message === 'Copied' ? message : 'Copy code'}
        </button>
      </div>
      <div role="status" className={message === 'Copied' ? 'sr-only' : 'hint'}>
        {message}
      </div>
      {feature.example === 'scanner' && (
        <p className="hint">
          This example needs BarcodeDetector. The demo also uses a local ZXing reader
          when the browser cannot read a code.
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
      <p className="hint">Run this JavaScript from a button click on an HTTPS page or localhost.</p>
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
        <a href={feature.docs} target="_blank" rel="noreferrer">
          API reference on MDN <ArrowUpRight />
        </a>
      </div>
    </>
  );
}
