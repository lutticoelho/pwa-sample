import { DemoVisible } from './useCapture';
import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft, CodeXml, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { checkSupport } from '../compatibility';
import Compatibility, { CompatibilityDetails } from './Compatibility';
import { Feedback } from './Feedback';
import type { Feature } from '../features';

const CodeViewer = lazy(() => import('./CodeViewer'));

export default function FeatureLayout({ feature }: { feature: Feature }) {
  const [view, setView] = useState<'demo' | 'code' | 'compatibility'>('demo');
  const details = view === 'compatibility';
  const [wide, setWide] = useState(() => !!window.matchMedia?.('(min-width: 1100px)').matches);
  const { title, description, Demo, Guide } = feature;
  const support = checkSupport(feature.example);

  useEffect(() => {
    const query = window.matchMedia?.('(min-width: 1100px)');
    const reset = () => {
      setWide(query.matches);
      setView('demo');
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
        <button aria-pressed={view === 'demo'} aria-controls="demo" onClick={() => setView('demo')}>
          <Play /> Try it
        </button>
        <button aria-pressed={view === 'code'} aria-controls="source" onClick={() => setView('code')}>
          <CodeXml /> View code
        </button>
        <button
          aria-pressed={details}
          aria-controls="requirements"
          onClick={() => setView('compatibility')}
        >
          Compatibility
        </button>
      </div>
      <button
        className="link requirements-toggle"
        aria-expanded={details}
        aria-controls="requirements"
        onClick={() => setView(details ? 'demo' : 'compatibility')}
      >
        {details ? 'Hide compatibility' : 'Show compatibility'}
      </button>
      <div hidden={!details} id="requirements">
        <CompatibilityDetails example={feature.example} />
      </div>
      <div className="panels">
        <section id="demo" aria-label="Try it" className={view !== 'demo' ? 'inactive' : ''}>
          <h2>
            <Play /> Try it
          </h2>
          <Suspense fallback={<p role="status">Loading demo…</p>}>
            <DemoVisible.Provider value={wide || view === 'demo'}>
              {support.reason ? (
                <Feedback>{support.reason} You can still view and copy the code.</Feedback>
              ) : (
                <Demo />
              )}
            </DemoVisible.Provider>
          </Suspense>
          {Guide && <Guide />}
        </section>
        <section id="source" aria-label="View code" className={view === 'code' ? '' : 'inactive'}>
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
