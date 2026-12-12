const CACHE_NAME = 'sigap-v20';
const APP_SHELL = [
  '/',
  '/tentang',
  '/overview',
  '/perbandingan',
  '/fitur',
  '/cara-kerja',
  '/beranda',
  '/zona-aksi',
  '/peringatan',
  '/profil',
  '/login',
  '/register',
  '/peta',
  '/rencana',
  '/pengaturan',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/images/sigap-emblem.png',
  '/images/sigap-logo.png',
  '/images/hero-semeru.jpg',
  '/images/evacuation-ready.jpg',
  '/images/partners/esdm.svg',
  '/images/partners/pvmbg.svg',
  '/images/partners/bmkg.png',
  '/images/partners/bnpb.png',
  '/images/partners/basarnas.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache OpenStreetMap tiles with bounded cache for offline maps
  if (url.hostname.includes('tile.openstreetmap.org')) {
    event.respondWith(
      caches.open('tangguh-bumi-tiles-v1').then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  // Stale-while-revalidate for API GET calls
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // Navigation & static assets: network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return caches.match('/');
        }
        return new Response('Offline', { status: 503 });
      })
  );
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'SIGAP',
    body: 'Pembaruan status bencana geologi tersedia.',
    url: '/',
  };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch {
    if (event.data) payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(self.clients.openWindow(targetUrl));
});
