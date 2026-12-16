const cacheName = 'output-shell-v1'
self.addEventListener('install', (e) => e.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
// Cache only static, same-origin production assets. No Supabase data, auth links or user records.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (
    u.origin !== location.origin ||
    u.search ||
    e.request.method !== 'GET' ||
    !/^\/(assets\/|stag-workshop\.png|icon-|mark\.svg|manifest\.json)/.test(u.pathname)
  )
    return
  e.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      try {
        const response = await fetch(e.request)
        if (response.ok) await cache.put(e.request, response.clone())
        return response
      } catch {
        return (await cache.match(e.request)) || Response.error()
      }
    })()
  )
})
self.addEventListener('push', (e) => {
  const data = e.data?.json() || {}
  e.waitUntil(
    self.registration.showNotification('The Output Project', {
      body: 'Time for your daily check-in.',
      tag: 'checkin-' + data.day,
      icon: '/icon-192.png'
    })
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    (async () => {
      const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true })
      const active = windows.find((w) => new URL(w.url).origin === location.origin)
      return active ? active.focus() : clients.openWindow('/')
    })()
  )
})
