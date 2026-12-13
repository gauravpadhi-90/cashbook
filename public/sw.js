// Keeps the app opening when the phone has no signal. Data itself is cached by Firebase.
const CACHE = 'cashbook-shell-v2';

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Network first (so updates arrive), the saved copy when offline. A page (also one inside the web
  // app) is always asked from the website again, never taken from the browser's own short-term
  // copy, so a reload brings the newest version at once.
  const page = req.mode === 'navigate';
  e.respondWith(
    (page ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req))
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./')))
  );
});

// Phone notifications (Beam finished reports), sent by the Google Drive script through Firebase.
// The message carries { title, body, link, tag }.
self.addEventListener('push', (e) => {
  let d = {};
  try {
    const j = e.data ? e.data.json() : {};
    d = j.data || j.notification || j || {};
  } catch (x) {
    d = { body: e.data ? e.data.text() : '' };
  }
  const base = self.registration.scope;
  e.waitUntil(
    self.registration.showNotification(d.title || 'Production', {
      body: d.body || '',
      icon: base + 'production/icon-192.png',
      badge: base + 'production/icon-192.png',
      tag: d.tag || undefined,
      data: { link: d.link || base + 'production/#beams' },
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const link = (e.notification.data && e.notification.data.link) || self.registration.scope + 'production/#beams';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.includes('/production/') && 'focus' in c) {
          if ('navigate' in c) c.navigate(link).catch(() => {});
          return c.focus();
        }
      }
      return self.clients.openWindow(link);
    })
  );
});
