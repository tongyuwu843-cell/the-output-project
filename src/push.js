import { api, result } from './store.js'
import { action, panel, el } from './room.js'
const key = import.meta.env.VITE_VAPID_PUBLIC_KEY
export async function serviceWorker() {
  if (!navigator.serviceWorker) throw Error('Use HTTPS or localhost in a supported browser.')
  return navigator.serviceWorker.register('/sw.js')
}
async function permit() {
  if (!('Notification' in window) || (await Notification.requestPermission()) !== 'granted')
    throw Error('Allow notifications for this site to receive alerts.')
  await serviceWorker()
  return navigator.serviceWorker.ready
}
export async function testAlert(test) {
  const worker = await permit()
  await worker.showNotification('The Output Project', {
    body: test ? 'Test notification · Your device can display alerts.' : 'Time for your daily check-in.',
    icon: '/icon-192.png',
    tag: test ? 'test' : 'checkin'
  })
}
export function notifications(me) {
  panel(
    '<h2>Daily check-in</h2><p>16:00 Hong Kong time · only if you have no session today.</p><p>' +
      (api
        ? key
          ? 'Enable push on each device.'
          : 'Cloud push needs a VAPID public key.'
        : 'In local preview, checks run only while the page is open.') +
      '</p><button class="primary" id="allow">Enable alerts</button> <button class="account" id="disable">Disable</button> '
  )
  action('allow', async () => {
    if (api && !key) throw Error('Configure push first.')
    const worker = await permit()
    if (!api) localStorage.setItem('local-notice', 'yes')
    else {
      const sub = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
      await result(
        api
          .from('push_subscriptions')
          .upsert({ user_id: me.user_id, endpoint: sub.endpoint, keys: sub.toJSON().keys })
      )
    }
    el('notice').textContent = 'Alerts enabled on this device.'
  })
  action('disable', async () => {
    if (api) {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
      if (sub) {
        await result(api.from('push_subscriptions').delete().eq('endpoint', sub.endpoint))
        await sub.unsubscribe()
      }
    } else localStorage.removeItem('local-notice')
    el('notice').textContent = 'Alerts disabled on this device.'
  })
}
