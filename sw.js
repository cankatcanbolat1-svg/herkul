// Herkül service worker: uygulama dosyalarını önbelleğe alır, internet yokken de açılır.
// Veriler (Google Apps Script) asla önbelleğe alınmaz.
const V = 'herkul-v1';
const CORE = ['./', 'index.html', 'beslenme.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    const isPage = e.request.mode === 'navigate' || u.pathname.endsWith('.html') || u.pathname.endsWith('.json') || u.pathname.endsWith('/');
    if (isPage) {
      // önce ağ (güncel sürüm), olmazsa önbellek
      e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; })
        .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
    } else {
      // görseller: önce önbellek
      e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(r2 => { const c = r2.clone(); caches.open(V).then(x => x.put(e.request, c)); return r2; })));
    }
  } else if (u.hostname.endsWith('fonts.googleapis.com') || u.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(r2 => { const c = r2.clone(); caches.open(V).then(x => x.put(e.request, c)); return r2; })));
  }
});
