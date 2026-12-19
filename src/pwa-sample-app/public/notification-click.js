// Only handle the local demonstration. Never navigate to user-provided content.
self.addEventListener('notificationclick', (event) => {
  if (event.notification.tag !== 'pwa-samples-local') return;
  event.notification.close();
  const target = new URL('/notifications', self.location.origin);
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const openDemo = windows.find((client) => client.url === target.href);
      return openDemo ? openDemo.focus() : self.clients.openWindow(target.href);
    })
  );
});
