// Бусифікація — service worker: гра відкривається й без інтернету (останню завантажену версію беремо з кешу).
// Мережа — завжди першою (щоб оновлення приходили одразу), кеш — лише запасний варіант. Тільки свій домен і GET.
const C = 'tck-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then((res) => {
    if (res && res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(C).then((c) => c.put(u.search ? new Request(u.origin + u.pathname) : r, cp)); }
    return res;
  }).catch(() => caches.match(u.origin + u.pathname).then((m) => m || caches.match(r)).then((m) => m || (r.mode === 'navigate' ? caches.match(u.origin + u.pathname.replace(/[^/]*$/, 'index.html')) : null)).then((m) => m || Response.error())));
});
