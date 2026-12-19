import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  FlaskConical,
  CircleCheck,
  CircleMinus,
  Smartphone,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { checkSupport, requirementsFor, Example } from '../compatibility';

const states = {
  checking: { Icon: ShieldQuestion, label: 'Checking permission…' },
  unknown: { Icon: ShieldQuestion, label: 'Permission unknown' },
  granted: { Icon: ShieldCheck, label: 'Permission granted' },
  prompt: { Icon: ShieldQuestion, label: 'Permission required' },
  denied: { Icon: ShieldAlert, label: 'Permission blocked' },
};

export default function Compatibility({
  support,
  id,
  revision,
  experimental,
}: {
  support: ReturnType<typeof checkSupport>;
  id?: string;
  revision?: Date;
  experimental?: boolean;
}) {
  const [permission, setPermission] = useState<keyof typeof states>('checking');
  // Notification.permission is authoritative, even when Permissions reports a grant.
  // The demo handles its live permission changes. The report refreshes on resume.
  const notifications = support.permission === 'notifications';
  const name = notifications ? undefined : support.permission;
  useEffect(() => {
    if (!name) return;
    setPermission('checking');
    let disposed = false;
    let current: PermissionStatus | undefined;
    const sync = () => setPermission(current?.state ?? 'unknown');
    async function observe() {
      try {
        if (!navigator.permissions?.query) {
          setPermission('unknown');
          return;
        }
        const result = await navigator.permissions.query({ name: name as PermissionName });
        if (disposed) return;
        current = result;
        sync();
        result.addEventListener?.('change', sync);
      } catch {
        // Some browsers expose Permissions but reject individual descriptors.
        if (!disposed) setPermission('unknown');
      }
    }
    observe();
    return () => {
      disposed = true;
      current?.removeEventListener?.('change', sync);
    };
  }, [name, revision]);

  const Icon = support.manual ? Smartphone : support.reason ? CircleMinus : CircleCheck;
  const access =
    notifications && id
      ? states[Notification.permission === 'default' ? 'prompt' : Notification.permission]
      : name && states[permission];
  return (
    <span
      className="compatibility"
      id={id}
      role="status"
      aria-label={id ? undefined : 'Compatibility'}
      aria-atomic="true"
    >
      <span className={support.manual ? undefined : support.reason ? 'limited' : 'detected'}>
        <Icon aria-hidden="true" />
        {support.label}
      </span>
      {experimental && (
        <span>
          <FlaskConical aria-hidden="true" />
          Experimental
        </span>
      )}
      {access && (
        <span className={permission === 'denied' ? 'limited' : ''}>
          <access.Icon aria-hidden="true" />
          {access.label}
        </span>
      )}
      {!id && name && permission === 'denied' && (
        <span className="permission-help">
          Allow access in this site’s browser settings, then try again.
        </span>
      )}
    </span>
  );
}

export function CompatibilityDetails({ example }: { example: Example }) {
  const info = requirementsFor(example);
  return (
    <section className="requirements" aria-label="Feature requirements">
      <h2>{info.api}</h2>
      <p>{info.requirements}</p>
      <ul>
        {info.secure && <li>Requires HTTPS or localhost.</li>}
        {info.experimental && <li>Experimental browser feature.</li>}
        {info.installation === 'recommended' && (
          <li>
            This works in a browser tab. Installing adds an icon for reopening the demo offline.
            Save your test data in the same app or browser profile you plan to reopen.
          </li>
        )}
        <li>{info.note}</li>
      </ul>
      <Link className="link" to="/compatibility">
        Check all features <ArrowRight aria-hidden="true" />
      </Link>
    </section>
  );
}
