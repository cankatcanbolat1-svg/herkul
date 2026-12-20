// Herkül service worker v3: sayfa ve veri dosyaları her zaman önce sunucudan (önbelleği atlayarak) alınır,
// internet yoksa son kopya açılır. Görseller önbellekten gelir. Google Apps Script verisi asla önbelleğe alınmaz.
const V = 'herkul-v3', IMG = 'herkul-img';
const CORE = ['./', 'index.html', 'beslenme.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    const isPage = e.request.mode === 'navigate' || /\.(html|json|webmanifest|js)$/.test(u.pathname) || u.pathname.endsWith('/');
    if (isPage) {
      e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; })
        .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
    } else {
      e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(r2 => { if (r2.ok) { const c = r2.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r2; })));
    }
  } else if (/(^|\.)wikimedia\.org$/.test(u.hostname)) {
    // yemek fotoğrafları: bir kez indirilir, sonra cihazdan açılır
    e.respondWith(caches.open(IMG).then(c => c.match(e.request).then(r => r || fetch(e.request).then(r2 => { if (r2.ok) c.put(e.request, r2.clone()); return r2; }))));
  } else if (u.hostname.endsWith('fonts.googleapis.com') || u.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(r2 => { const c = r2.clone(); caches.open(V).then(x => x.put(e.request, c)); return r2; })));
  }
});
