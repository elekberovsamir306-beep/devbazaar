// Devbazaar service worker: tətbiq faylları internet olmadan da açılsın.
// Supabase sorğuları (başqa domen) keşlənmir, həmişə canlı gedir.
const V = 'devbazaar-v4';
const ASSETS = ['./', 'index.html', 'styles.css', 'fonts.css', 'app.js', 'config.js', 'push.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => { const c = r.clone(); caches.open(V).then((x) => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});

// Telefon bildirişləri: yeni mesaj gələndə (tətbiq açıq deyilsə) səsli bildiriş göstər
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.some((w) => w.visibilityState === 'visible')) return; // tətbiq ekrandadır: mesaj onsuz da görünür
    await self.registration.showNotification(d.title || 'Devbazaar', {
      body: d.body || 'Yeni mesajın var',
      icon: 'icon-192.png',
      badge: 'favicon.png',
      tag: d.tag || 'devbazaar',
      renotify: true,          // eyni yazışmadan gələn hər yeni mesaj yenidən səs çıxarsın
      silent: false,
      vibrate: [120, 60, 120],
      data: { url: d.url || './' },
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) { if (w.url.startsWith(self.registration.scope) && 'focus' in w) return w.focus(); }
    return self.clients.openWindow(url);
  })());
});
