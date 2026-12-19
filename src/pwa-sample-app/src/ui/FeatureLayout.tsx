import { DemoVisible } from './useCapture';
import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, CodeXml, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { checkSupport } from '../compatibility';
import Compatibility from './Compatibility';
import { Feedback } from './Feedback';
import type { Feature } from '../features';

const CodeViewer = lazy(() => import('./CodeViewer'));

export default function FeatureLayout({ feature }: { feature: Feature }) {
  const [showCode, setShowCode] = useState(false);
  const { title, description, Demo, Guide } = feature;
  const support = checkSupport(feature.example);

  useEffect(() => {
    const query = window.matchMedia?.('(min-width: 1100px)');
    const reset = () => {
      if (query.matches) setShowCode(false);
    };
    query?.addEventListener?.('change', reset);
    return () => query?.removeEventListener?.('change', reset);
  }, []);

  return (
    <article>
      <Link to="/" className="back">
        <ArrowLeft /> All features
      </Link>
      <h1>{title}</h1>
      <p>{description}</p>
      <Compatibility support={support} />
      <div className="views" role="group" aria-label="Example view">
        <button aria-pressed={!showCode} aria-controls="demo" onClick={() => setShowCode(false)}>
          <Play /> Try it
        </button>
        <button aria-pressed={showCode} aria-controls="source" onClick={() => setShowCode(true)}>
          <CodeXml /> View code
        </button>
      </div>
      <div className="panels">
        <section id="demo" aria-label="Try it" className={showCode ? 'inactive' : ''}>
          <h2>
            <Play /> Try it
          </h2>
          <Suspense fallback={<p role="status">Loading demo…</p>}>
            <DemoVisible.Provider value={!showCode}>
              {support.reason ? (
                <Feedback>{support.reason} You can still view and copy the code.</Feedback>
              ) : (
                <Demo />
              )}
            </DemoVisible.Provider>
          </Suspense>
          {Guide && <Guide />}
        </section>
        <section id="source" aria-label="View code" className={showCode ? '' : 'inactive'}>
          <h2>
            <CodeXml /> View code
          </h2>
          <Suspense fallback={<p role="status">Loading code…</p>}>
            <CodeViewer feature={feature} />
          </Suspense>
        </section>
      </div>
    </article>
  );
}
