self.addEventListener('push', event => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { /* show a generic notification */ }
  const url = typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') ? data.url : '/';
  event.waitUntil(self.registration.showNotification(data.title || 'ちいそく', { body: data.body || '新しい情報をチェック', data: { url }, icon: '/icon-192.png', badge: '/icon-192.png' }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
    const existing = windows.find(window => window.url === url);
    return existing ? existing.focus() : clients.openWindow(url);
  }));
});
