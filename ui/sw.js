// Workwood's service worker on the phone: it shows the notifications the PC sends (encrypted end to end), opens the
// session a tap is about, and keeps one small page for when the PC cannot be reached (phone-asleep.html, which has
// nothing of yours in it). The app itself always comes from the PC.
const AWAY = '/phone-asleep.html', keep = () => caches.open('ww').then(c => c.add(AWAY)).catch(() => {});
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(keep()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate' || new URL(e.request.url).pathname !== '/') return;
  e.respondWith((async () => {
    const page = fetch(e.request);
    try {   // a PC that sleeps does not refuse, it stays silent
      const r = await Promise.race([page, new Promise((_, no) => setTimeout(no, 6000))]);
      e.waitUntil(keep()); return r;
    } catch { return (await caches.match(AWAY)) || page; }
  })());
});

self.addEventListener('push', e => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch { m = { title: 'Workwood', body: e.data?.text() || '' }; }
  const actions = m.kind === 'stopped' && m.auto ? [{ action: 'stay', title: 'Wait' }, { action: 'go', title: `Continue on ${m.auto}` }] : [];
  e.waitUntil(self.registration.showNotification(m.title || 'Workwood', {
    body: m.body || '', tag: m.tag || undefined, renotify: !!m.tag, icon: '/icon-192.png', badge: '/icon-192.png',
    data: { session: m.session || null }, actions,
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const session = e.notification.data?.session || null, act = e.action || null;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = all[0];
    if (win) { win.postMessage({ ww: 'open', session, act }); return win.focus(); }
    const hash = session ? '#s=' + encodeURIComponent(session) + (act ? '&do=' + act : '') : '';
    return self.clients.openWindow('/' + hash);
  })());
});
