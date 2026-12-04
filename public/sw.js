self.addEventListener('push', event => {
  const data = event.data.json();
  event.waitUntil(self.registration.showNotification(data.title || 'New Kidzy bill', {
    body:data.body, tag:data.id, icon:'/kidzy-k.png'
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const app = windows.find(window => new URL(window.url).pathname === '/');
    if (app) { await app.focus(); }
    else { await self.clients.openWindow('/'); }
  })());
});
