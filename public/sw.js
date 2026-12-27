// Service Worker: QuizArena startet als App auch bei wackeligem Netz. Spielen selbst braucht immer eine Verbindung.
// Grundsatz: zuerst das Netz (Updates kommen sofort an), sonst die Kopie. Spieldaten, Konto und Uploads werden nie gespeichert.
const CACHE = 'quizarena-7';
const APP_FILES = ['/', '/css/app.css', '/css/puzzles.css', '/fonts/figtree.woff2', '/fonts/unbounded.woff2', '/assets/logo.svg', '/manifest.webmanifest',
  ...['main', 'util', 'theme', 'sound', 'types', 'home', 'hats', 'scan', 'record', 'race', 'travel', 'pages', 'play', 'game', 'puzzles', 'puzzle-edit', 'art', 'land', 'kern/base', 'kern/clean', 'kern/geo', 'kern/puzzles', 'editor', 'admin', 'install', 'tv', 'pokal', 'lichter', 'alt', 'vendor/qrcode'].map(f => `/js/${f}.js`)];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP_FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const page = r.mode === 'navigate' && !/^\/(api|media)\//.test(u.pathname) && u.pathname !== '/healthz', key = page ? '/' : u.pathname;
  if (!page && !APP_FILES.includes(key)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { const res = await fetch(r); if (res.status === 200 && !res.redirected) e.waitUntil(c.put(key, res.clone())); return res; }
    catch (err) { const old = await c.match(key); if (old) return old; throw err; }
  })());
});
