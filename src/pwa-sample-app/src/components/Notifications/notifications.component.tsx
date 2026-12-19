import React, { useEffect, useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { allowNotifications, showLocalNotification } from '../../examples/notifications';
import { Feedback } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function Notifications() {
  const [permission, setPermission] = useState(Notification.permission);
  const [body, setBody] = useState('Hello from your device!');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const begin = useCapture();

  useEffect(() => {
    const refresh = () => setPermission(Notification.permission);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  async function run() {
    const job = begin();
    job.own((mounted) => {
      if (mounted) setBusy(false);
    });
    setBusy(true);
    setMessage('');
    setError('');
    try {
      if (permission !== 'granted') {
        const answer = await allowNotifications();
        if (!job.active()) return;
        setPermission(answer);
        if (answer === 'default') setMessage('No choice was made. You can try again.');
        if (answer === 'granted')
          setMessage('Permission granted. Select Show notification to test it.');
      } else {
        await showLocalNotification(body.trim());
        if (job.active()) setMessage('Request accepted. Check your device’s notification center.');
      }
    } catch {
      if (!job.active()) return;
      setPermission(Notification.permission);
      setError(
        permission === 'granted'
          ? 'Could not show a notification. Check site permissions and wait for the service worker to activate in a production build.'
          : 'This browser could not request permission. Check site settings and try again.'
      );
    } finally {
      if (job.active()) begin();
    }
  }

  return (
    <>
      <label htmlFor="notification-body">Message</label>
      <input
        id="notification-body"
        maxLength={120}
        value={body}
        disabled={busy}
        onChange={(event) => {
          setBody(event.target.value);
          setMessage('');
        }}
      />
      <div className="notification-preview">
        <Bell aria-hidden="true" />
        <div>
          <strong>PWA Samples</strong>
          <p>{body.trim() || 'Enter a message above.'}</p>
        </div>
      </div>
      {permission !== 'denied' && (
        <button className="primary" disabled={busy || !body.trim()} onClick={run}>
          {permission === 'granted' ? (
            <>
              <Send /> Show notification
            </>
          ) : (
            <>
              <Bell /> Allow notifications
            </>
          )}
        </button>
      )}
      <Feedback
        error={
          permission === 'denied'
            ? 'Notifications are blocked. Allow them in site settings, then return here.'
            : error
        }
      >
        {message || 'Only this device receives the message. It may appear on the lock screen.'}
      </Feedback>
      <div className="guide">
        <h3>Try it offline</h3>
        <p>
          After the app is ready offline, switch on airplane mode and send a test. Tap the
          notification to return here. Focus settings may silence the alert.
        </p>
        <p className="hint">
          This demo uses the local service worker. It never subscribes you to push messages.
        </p>
      </div>
    </>
  );
}
