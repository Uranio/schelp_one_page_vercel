/* Service worker di Schelp Studio (scope /studio/).
 * - Pagine: rete prima, poi copia locale (l'app si apre anche offline).
 * - Asset con hash (/studio/assets/*): cache permanente.
 * - Font Google: cache con aggiornamento in background.
 * - API e audio: mai intercettati (l'audio offline sta in IndexedDB). */
const VERSION = 'v3'; // v3: svuota le copie sbagliate di asset salvate dalle versioni precedenti
const SHELL = `shell-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const FONTS = `fonts-${VERSION}`;
const INDEX = '/studio/index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.add(INDEX)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => ![SHELL, ASSETS, FONTS].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(SHELL).then((c) => c.put(INDEX, res.clone()));
          return res;
        })
        .catch(() => caches.match(INDEX).then((r) => r || Response.error())),
    );
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith('/studio/assets/')) {
    event.respondWith(
      caches.open(ASSETS).then((c) =>
        c.match(req).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              // Mai salvare una pagina HTML al posto di un file JS/CSS (asset di una versione vecchia).
              const type = res.headers.get('content-type') || '';
              if (res.ok && !type.includes('text/html')) c.put(req, res.clone());
              return res;
            }),
        ),
      ),
    );
    return;
  }

  if (url.origin === self.location.origin && /^\/studio\/(icon-\d+\.png|logo-schelp\.png|favicon\.png)$/.test(url.pathname)) {
    event.respondWith(caches.open(ASSETS).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => (res.ok && c.put(req, res.clone()), res)))));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS).then((c) =>
        c.match(req).then((hit) => {
          const net = fetch(req)
            .then((res) => {
              if (res.ok || res.type === 'opaque') c.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          return hit || net;
        }),
      ),
    );
  }
});

/* ─── Notifiche push (Web Push dal backend) ─── */
self.addEventListener('push', (event) => {
  let msg = {};
  try {
    msg = event.data ? event.data.json() : {};
  } catch {
    msg = { title: 'Schelp', body: event.data ? event.data.text() : '' };
  }
  const title = msg.title || 'Schelp';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: msg.body || '',
      icon: '/studio/icon-192.png',
      badge: '/studio/icon-192.png',
      tag: msg.tag || 'schelp',
      renotify: true,
      data: { url: msg.url || '/studio', ...(msg.data || {}) },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/studio', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      // Riusa una finestra della webapp già aperta, altrimenti ne apre una nuova.
      for (const w of wins) {
        if (w.url.includes('/studio') && 'focus' in w) {
          w.navigate(url).catch(() => {});
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
