import { createClient } from 'npm:@supabase/supabase-js@2.120.1'
import webpush from 'npm:web-push@3.6.7'

Deno.serve(async (request) => {
  const token = Deno.env.get('OUTPUT_CRON_TOKEN')
  if (request.method !== 'POST' || !token || request.headers.get('x-output-token') !== token)
    return new Response('Forbidden', { status: 403 })
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false }
  })
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY')
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY')
  const subject = Deno.env.get('VAPID_SUBJECT')
  if (!publicKey || !privateKey || !subject)
    return new Response('Push configuration missing', { status: 503 })
  const { data, error } = await db.rpc('claim_reminders')
  if (error) return new Response('Queue read failed', { status: 503 })
  let accepted = 0
  await Promise.all(
    data.map(async (job) => {
      try {
        const url = new URL(job.endpoint)
        if (
          url.protocol !== 'https:' ||
          url.port ||
          url.username ||
          url.password ||
          ![
            'fcm.googleapis.com',
            'updates.push.services.mozilla.com',
            'push.services.mozilla.com',
            'web.push.apple.com'
          ].includes(url.hostname)
        )
          return
        const details = webpush.generateRequestDetails(
          { endpoint: job.endpoint, keys: job.keys },
          JSON.stringify({ day: job.day }),
          { TTL: 600, vapidDetails: { subject, publicKey, privateKey } }
        )
        const res = await fetch(details.endpoint, {
          method: 'POST',
          headers: details.headers,
          body: details.body,
          redirect: 'error',
          signal: AbortSignal.timeout(10000)
        })
        await res.body?.cancel()
        if (res.ok) {
          accepted++
          await db.from('push_queue').delete().eq('id', job.job_id)
        } else if ([404, 410].includes(res.status)) {
          await db.from('push_subscriptions').delete().eq('endpoint', job.endpoint)
        }
      } catch {
        console.warn('Delivery unavailable. A later queue pass can retry.')
      }
    })
  )
  return Response.json({ claimed: data.length, accepted })
})
