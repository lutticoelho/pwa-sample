import React, { useEffect, useState } from 'react';
import { CircleCheck, CircleMinus, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { checkSupport } from '../compatibility';

const states = {
  granted: { Icon: ShieldCheck, label: 'Permission granted' },
  prompt: { Icon: ShieldQuestion, label: 'Permission required' },
  denied: { Icon: ShieldAlert, label: 'Permission blocked' },
};

export default function Compatibility({ support }: { support: ReturnType<typeof checkSupport> }) {
  const [permission, setPermission] = useState<PermissionState>();
  const name = support.permission;
  useEffect(() => {
    if (!name || !navigator.permissions?.query) return;
    let disposed = false;
    let current: PermissionStatus | undefined;
    const sync = () => setPermission(current?.state);
    async function observe() {
      try {
        const result = await navigator.permissions.query({ name: name as PermissionName });
        if (disposed) return;
        current = result;
        sync();
        result.addEventListener('change', sync);
      } catch {
        // Some browsers expose Permissions but reject individual descriptors.
      }
    }
    observe();
    return () => {
      disposed = true;
      current?.removeEventListener?.('change', sync);
    };
  }, [name]);

  const Icon = support.reason ? CircleMinus : CircleCheck;
  const access = permission && states[permission];
  return (
    <div className="compatibility" role="status" aria-label="Compatibility" aria-atomic="true">
      <span>
        <Icon aria-hidden="true" />
        {support.label}
      </span>
      {access && (
        <span>
          <access.Icon aria-hidden="true" />
          {access.label}
        </span>
      )}
      {permission === 'denied' && <p>Allow access in this site’s browser settings, then try again.</p>}
    </div>
  );
}
