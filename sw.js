// Бусифікація — service worker: гра відкривається й без інтернету (останню завантажену версію беремо з кешу).
// Сторінка — спершу з мережі (щоб оновлення приходили одразу), але якщо мережа мовчить 4 с — одразу з кешу, щоб не висіти на іконці.
// game.<хеш>.js не змінюється ніколи — беремо з кешу, якщо він там уже є. Тільки свій домен і GET.
const C = 'tck-v1', WAIT = 4000, GAME = /\/game\.[0-9a-f]{10}\.js$/;
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
const save = async (r, u, cp) => {
  try {
    const c = await caches.open(C); await c.put(u.search ? new Request(u.origin + u.pathname) : r, cp);
    if (GAME.test(u.pathname)) for (const k of await c.keys()) { const p = new URL(k.url).pathname; if (GAME.test(p) && p !== u.pathname) await c.delete(k); }
  } catch (x) { /* нема місця — граємо без кешу */ }
};
const cached = async (r, u) => (await caches.match(u.origin + u.pathname)) || (await caches.match(r)) || (r.mode === 'navigate' ? await caches.match(u.origin + u.pathname.replace(/[^/]*$/, 'index.html')) : null) || null;
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const net = () => { const p = fetch(r).then((res) => { if (res && res.ok && res.type === 'basic') e.waitUntil(save(r, u, res.clone())); return res; }); e.waitUntil(p.catch(() => {})); return p; };
  e.respondWith((async () => {
    if (GAME.test(u.pathname)) { const m = await cached(r, u).catch(() => null); if (m) return m; }
    const p = net();
    if (r.mode === 'navigate') {
      const first = await Promise.race([p.catch(() => null), new Promise((ok) => setTimeout(ok, WAIT, 0))]);
      if (first) return first;
      const m = await cached(r, u).catch(() => null); if (m) return m;
    }
    return p.catch(async () => (await cached(r, u).catch(() => null)) || Response.error());
  })());
});
