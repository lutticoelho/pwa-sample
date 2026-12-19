// Two releases of the same small worker, scoped exclusively to /update-lab/.
const version = new URL(self.location.href).searchParams.get('release');
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', (event) => {
  if (event.request.url === self.registration.scope + 'release') {
    const label = version === '2' ? '2 · Oak' : '1 · Acorn';
    event.respondWith(new Response(label, { headers: { 'Cache-Control': 'no-store' } }));
  }
});
