// WHITE-LABEL: change school name here only
const SCHOOL_SHORT_NAME = 'JY School';

/* Service Worker for Web Push Notifications (Screen Off / Lock Screen Mobile Alerts) */

self.addEventListener('push', (event) => {
  let data = {
    title: `${SCHOOL_SHORT_NAME} Notification`,
    body: 'You have a new update.',
    icon: '/logo192.png',
    badge: '/logo192.png',
    data: { url: '/dashboard' }
  };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body || data.message || 'You have a new update.',
    icon: data.icon || '/logo192.png',
    badge: data.badge || '/logo192.png',
    vibrate: [300, 100, 300, 100, 300],
    requireInteraction: true,
    data: data.data || { url: '/dashboard' },
    actions: [
      { action: 'open', title: 'Open App' },
      { action: 'close', title: 'Dismiss' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || `${SCHOOL_SHORT_NAME} Alert`, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'close') return;

  const targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : '/dashboard';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
