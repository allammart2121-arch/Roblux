const CACHE_NAME = 'robux-shop-pwa-v10';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/admin-manifest.json',
  '/logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((cache) => {
            if (cache !== CACHE_NAME) {
              return caches.delete(cache);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Never intercept or cache API calls, Service Worker, or manifests
  if (
    event.request.url.includes('/api/') ||
    event.request.url.endsWith('/sw.js') ||
    event.request.url.endsWith('/manifest.json') ||
    event.request.url.endsWith('/admin-manifest.json')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});

// Background Web Push handler (runs even when the browser tab/app is closed)
self.addEventListener('push', (event) => {
  let data = {
    title: '🔔 Nueva compra en ROBUX SHOP',
    body: 'Tienes un nuevo Pago Móvil pendiente por verificar y enviar PIN.',
    url: '/admin',
    tag: `robuxshop-order-${Date.now()}`
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch {
      try {
        const text = event.data.text();
        if (text) data.body = text;
      } catch {
        // Keep defaults
      }
    }
  }

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title, {
        body: data.body,
        icon: '/logo.png',
        badge: '/logo.png',
        vibrate: [250, 100, 250, 100, 250],
        requireInteraction: true,
        tag: data.tag || `robuxshop-order-${Date.now()}`,
        renotify: true,
        data: { url: data.url || '/admin', orderId: data.orderId || null }
      }),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        clientList.forEach((client) => {
          if (client.url.includes('/admin')) {
            client.postMessage({ type: 'NEW_ORDER_PUSH', payload: data });
          }
        });
      })
    ])
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/admin';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/admin') && 'focus' in client) {
          client.postMessage({ type: 'OPEN_ORDERS_TAB' });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
