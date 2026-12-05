const CACHE_NAME = 'jv-notices-pwa-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('jv-notices-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (
    url.pathname === '/notices' ||
    url.pathname.startsWith('/notices/') ||
    url.pathname.startsWith('/pwa/')
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (request.mode === 'navigate') {
              return caches.match('/notices');
            }
            return Response.error();
          })
        )
    );
  }
});

function broadcastNotice(noticeData) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('jv-notice-alerts');
      channel.postMessage({ type: 'PUSH_RECEIVED', notice: noticeData });
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel unavailability
  }
}

function buildNotificationOptions(data) {
  const noticeId = data && data.id ? String(data.id) : String(Date.now());
  const categoryLabel =
    data && data.category ? `[${String(data.category).toUpperCase()}] ` : '';
  const bodyText =
    data && data.body
      ? `${categoryLabel}${String(data.body)}`
      : 'New official circular published on the Jadavpur Vidyapith Notice Board.';

  return {
    body: bodyText,
    icon: (data && data.icon) || '/pwa/notices-icon-192.png?v=2',
    badge: (data && data.badge) || '/pwa/notices-badge-96.png?v=2',
    tag: `jv-notice-${noticeId}`,
    renotify: true,
    requireInteraction: data && data.category === 'urgent',
    timestamp: data && data.publishedAt ? Date.parse(data.publishedAt) || Date.now() : Date.now(),
    vibrate: [140, 60, 140],
    data: {
      url: (data && data.url) || '/notices',
      id: noticeId,
    },
  };
}

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = {
        title: 'Jadavpur Vidyapith Notice',
        body: event.data.text(),
      };
    }
  }

  const title =
    (payload && payload.title) || 'Jadavpur Vidyapith • New Notice Published';

  broadcastNotice(payload);

  event.waitUntil(
    self.registration.showNotification(title, buildNotificationOptions(payload))
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (msg.type === 'SHOW_LOCAL_NOTICE' && msg.notice) {
    const notice = msg.notice;
    const title = notice.title || 'Jadavpur Vidyapith • New Notice Published';
    event.waitUntil(
      self.registration.showNotification(title, buildNotificationOptions(notice))
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const rawUrl =
    (event.notification.data && event.notification.data.url) || '/notices';
  const targetUrl = new URL(rawUrl, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          try {
            const clientUrl = new URL(client.url);
            if (clientUrl.pathname.startsWith('/notices') && 'focus' in client) {
              if ('navigate' in client && typeof client.navigate === 'function') {
                return client.navigate(targetUrl).then((navClient) =>
                  navClient ? navClient.focus() : client.focus()
                );
              }
              return client.focus();
            }
          } catch {
            // Continue searching clients
          }
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const oldSub = event.oldSubscription;
        if (!oldSub || !oldSub.options || !oldSub.options.applicationServerKey) return;
        const newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: oldSub.options.applicationServerKey,
        });
        const json = newSub.toJSON();
        await fetch('/api/notifications/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpoint: json.endpoint,
            expirationTime: json.expirationTime ?? null,
            keys: json.keys,
            sourcePath: '/notices',
          }),
        });
      } catch {
        // Ignore silent re-subscribe errors
      }
    })()
  );
});
