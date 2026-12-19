import React, { useContext, useEffect, useRef } from 'react';
import { Link, NavLink, Redirect, Route, Switch, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, CodeXml, Github, WifiOff } from 'lucide-react';
import { features, groups, repository } from './features';
import { checkSupport } from './compatibility';
import ThemePicker from './ui/ThemePicker';
import FeatureLayout from './ui/FeatureLayout';
import InstallSection, { useInstallation } from './ui/InstallSection';
import { Updates, useUpdates } from './ui/useUpdates';
import UpdateNotice from './ui/UpdateNotice';
import Diagram from './ui/Diagram';

function Catalog({ showSupport = false }: { showSupport?: boolean }) {
  // After a different tab activates a release, the old lazy chunks may be gone.
  // Follow the next catalog link as a full navigation without interrupting this page.
  const reload = useContext(Updates)?.reload;
  return (
    <nav className="catalog" aria-label="Features">
      {groups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          {group.items.map(({ path, icon: Icon, title, example }) => {
            const support = showSupport && checkSupport(example);
            const hint = support && support.reason ? 'support-' + example : undefined;
            const content = (
              <>
                <Icon />
                <span className="feature-name">{title}</span>
                {support && hint && <small id={hint}>{support.label}</small>}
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
          Try nine features on this device.
          <br />
          No installation needed.
        </p>
        <Diagram />
      </div>
      <Catalog showSupport />
      <InstallSection {...installation} />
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
            {features.map((feature) => (
              <Route key={feature.path} exact path={feature.path}>
                <div className="detail">
                  <Catalog />
                  <FeatureLayout key={feature.path} feature={feature} />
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
