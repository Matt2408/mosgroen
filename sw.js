// Zorgt dat de app ook zonder internet opent: eerst het net, anders wat bewaard is.
const NAME = 'dagschema-1';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(NAME).then(async (c) => {
      const res = await fetch('./', { cache: 'no-cache' }),
        html = await res.clone().text();
      await c.put('./', res);
      const files = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]);
      await c.addAll(files);
      for (const css of files.filter((f) => f.endsWith('.css'))) {
        const t = await (await c.match(css)).text();
        await c.addAll([...t.matchAll(/url\(["']?(?!data:)([^"')]+)/g)].map((m) => new URL(m[1], new URL(css, self.registration.scope)).href));
      }
    }),
  );
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const copy = r.clone();
          e.waitUntil(caches.open(NAME).then((c) => c.put(e.request, copy)));
        }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))),
  );
});
