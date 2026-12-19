// Request permission only in response to a button click.
export async function allowNotifications() {
  if (Notification.permission === 'default') {
    return Notification.requestPermission();
  }
  return Notification.permission;
}

export async function showLocalNotification(body) {
  if (Notification.permission !== 'granted') {
    throw new Error('Allow notifications first.');
  }
  const registration = await navigator.serviceWorker.getRegistration('/');
  if (!registration?.active) {
    throw new Error('Wait for the service worker to activate.');
  }
  await registration.showNotification('PWA Samples', {
    body,
    icon: '/logo192x192.png',
    tag: 'pwa-samples-local'
  });
}
