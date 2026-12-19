import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Redirect, Route, Switch, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  ArrowUpRight,
  ChevronRight,
  CodeXml,
  Github,
  WifiOff,
} from 'lucide-react';
import { features, groups, repository } from './features';
import Compatibility from './ui/Compatibility';
import { checkSupport, requirementsFor, usageLabel } from './compatibility';
import ThemePicker from './ui/ThemePicker';
import FeatureLayout from './ui/FeatureLayout';
import InstallSection, { useInstallation } from './ui/InstallSection';
import { Updates, useUpdates } from './ui/useUpdates';
import UpdateNotice from './ui/UpdateNotice';
import Diagram from './ui/Diagram';

function checkDevice() {
  return {
    checkedAt: new Date(),
    checks: new Map(features.map(({ example }) => [example, checkSupport(example)])),
  };
}

function Catalog({
  showSupport = false,
  report,
}: {
  showSupport?: boolean;
  report?: ReturnType<typeof checkDevice>;
}) {
  // After a different tab activates a release, the old lazy chunks may be gone.
  // Follow the next catalog link as a full navigation without interrupting this page.
  const reload = useContext(Updates)?.reload;
  return (
    <nav className="catalog" aria-label="Features">
      {groups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          {group.items.map((item) => {
            const { path, icon: Icon, title, example } = item;
            const support =
              report?.checks.get(example) ?? (showSupport ? checkSupport(example) : undefined);
            const info = requirementsFor(example);
            const label = support?.reason
              ? support.label
              : showSupport && (info.installation || info.experimental)
                ? usageLabel(example)
                : undefined;
            const hint = report || label ? 'support-' + example : undefined;
            const content = (
              <>
                <Icon />
                <span className="feature-name">{title}</span>
                {report && support ? (
                  <Compatibility
                    support={support}
                    id={hint}
                    revision={report.checkedAt}
                    experimental={info.experimental}
                  />
                ) : (
                  label && <small id={hint}>{label}</small>
                )}
                <ChevronRight />
              </>
            );
            const props = { 'aria-label': title, 'aria-describedby': hint };
            return reload ? (
              <a key={path} href={path} {...props}>
                {content}
              </a>
            ) : (
              <NavLink exact key={path} to={path} {...props}>
                {content}
              </NavLink>
            );
          })}
        </section>
      ))}
    </nav>
  );
}

function Home({ installation }: { installation: ReturnType<typeof useInstallation> }) {
  return (
    <div className="home">
      <div className="intro">
        <h1>
          What can your
          <br />
          browser do<span>?</span>
        </h1>
        <p>
          Try {features.length} features on this device.
          <br />
          Most work right in your browser.
        </p>
        <Link className="link check-device" to="/compatibility">
          Check device compatibility <ArrowRight aria-hidden="true" />
        </Link>
        <Diagram />
      </div>
      <Catalog showSupport />
      <InstallSection {...installation} />
    </div>
  );
}

function DeviceCompatibility() {
  const [report, setReport] = useState(checkDevice);
  const results = Array.from(report.checks.values()).filter((item) => !item.manual);
  const manual = report.checks.size - results.length;
  const detected = results.filter((item) => !item.reason).length;
  useEffect(() => {
    function refresh() {
      if (document.visibilityState === 'visible') setReport(checkDevice());
    }
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);
  return (
    <div className="device-report">
      <div className="report-intro">
        <Link to="/" className="back">
          <ArrowLeft aria-hidden="true" />
          All features
        </Link>
        <h1>Device compatibility</h1>
        <div className="report-count" role="status" aria-atomic="true">
          <strong>
            {detected} of {results.length}
          </strong>{' '}
          API checks passed
          <div className="report-meter" aria-hidden="true">
            {results.map((item, index) => (
              <span key={index} className={item.reason ? '' : 'detected'} />
            ))}
          </div>
          <span className="sr-only">Checked at {report.checkedAt.toLocaleTimeString()}</span>
        </div>
        <p>
          These checks don’t request permissions. {manual} more features need a manual check after
          installation.
        </p>
        <div className="refresh-report">
          <button onClick={() => setReport(checkDevice())}>
            <RefreshCw aria-hidden="true" /> Check again
          </button>
          <small>Checked at {report.checkedAt.toLocaleTimeString()}</small>
        </div>
      </div>
      <Catalog report={report} />
    </div>
  );
}

export default function App() {
  const installation = useInstallation();
  const updates = useUpdates();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const title = main.current?.querySelector('h1')?.textContent;
    document.title = pathname === '/' ? 'PWA Samples' : title + ' • PWA Samples';
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="top">
        <div className="wrap">
          <Link className="brand" to="/">
            <span>
              <CodeXml />
            </span>
            PWA Samples
          </Link>
          <ThemePicker />
          <a
            className="github"
            aria-label="GitHub repository"
            href={repository}
            target="_blank"
            rel="noreferrer"
          >
            <Github />
            <span>GitHub</span>
            <ArrowUpRight />
          </a>
        </div>
      </header>
      {!updates.online && (
        <div className="offline" role="status">
          <WifiOff /> You are offline
        </div>
      )}
      <Updates.Provider value={updates}>
        <main className="wrap" id="main" tabIndex={-1} ref={main}>
          <Switch>
            <Route exact path="/">
              <Home installation={installation} />
            </Route>
            <Route exact path="/compatibility">
              <DeviceCompatibility />
            </Route>
            {features.map((feature) => (
              <Route key={feature.path} exact path={feature.path}>
                <div className="detail">
                  <Catalog />
                  <FeatureLayout key={feature.path} feature={feature} installation={installation} />
                </div>
              </Route>
            ))}
            <Route path="/404">
              <h1>404 Not found</h1>
              <Link className="link" to="/">
                All features
              </Link>
            </Route>
            <Redirect to="/404" />
          </Switch>
        </main>
      </Updates.Provider>
      {!/^\/updates\/?$/i.test(pathname) && <UpdateNotice state={updates} />}
    </>
  );
}
