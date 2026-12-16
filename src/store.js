import { createClient } from '@supabase/supabase-js'
import { dateKey, hk, roles, validate, stepId, splitLegacy, displayName } from './model.js'
export const portable = import.meta.env.MODE === 'portable'
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const api = url && key ? createClient(url, key) : null
export const misconfigured = Boolean(url) !== Boolean(key)
const prefix = 'top:local:'
export const read = (k, d) => JSON.parse(localStorage.getItem(prefix + k) ?? 'null') ?? d
const write = (k, v) => localStorage.setItem(prefix + k, JSON.stringify(v))
export const localNames = () => Object.fromEntries(roles.map((role) => [role, read('name:' + role, '')]))
export async function setDisplayName(me, input) {
  const value = displayName(input)
  if (!api) {
    const other = localNames()[roles.find((role) => role !== me.member)]
    if (value.toLowerCase() === other.toLowerCase())
      throw Error('Your roommate uses that name. Choose another.')
    write('name:' + me.member, value)
  } else {
    const { error } = await api
      .from('profiles')
      .update({ display_name: value })
      .eq('user_id', me.user_id)
      .select()
      .single()
    if (error)
      throw Error(error.code === '23505' ? 'Your roommate uses that name. Choose another.' : error.message)
  }
  return value
}
const list = (k) =>
  Object.keys(localStorage)
    .filter((s) => s.startsWith(prefix + k))
    .map((s) => JSON.parse(localStorage.getItem(s)))
    .filter(Boolean)
function localEntries() {
  // Keep the original keys as a fallback. The flag is written last so an interrupted copy is safe to repeat.
  if (!read('version2')) {
    for (const row of splitLegacy(list('entry:'))) write('v2:' + row.id, row)
    write('version2', true)
  }
  return list('v2:')
}
export function backup() {
  if (api) throw Error('Backups are for local profiles only.')
  const data = {
    format: 'output-v2',
    displayNames: localNames(),
    entries: localEntries(),
    rates: { jerry: read('jerry', 3.5), jonus: read('jonus', 3.5) }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  link.download = 'Output-' + dateKey() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 3000)
}
export async function restore(file) {
  if (api || !file || file.size > 5 * 1024 * 1024) throw Error('Choose a local JSON backup under 5 MB.')
  const data = JSON.parse(await file.text())
  const legacy = data.format === 'output-v1'
  if ((!legacy && data.format !== 'output-v2') || !Array.isArray(data.entries))
    throw Error('Unrecognized backup.')
  const parsed = data.entries.map(
    ({ member, id, revision, occurred_at, steps, reps, minutes, gym, tags, is_steps }) => {
      if (
        !roles.includes(member) ||
        typeof id !== 'string' ||
        (!legacy && is_steps ? id !== stepId(member, dateKey(occurred_at)) : !/^[a-f\d-]{36}$/i.test(id)) ||
        !Number.isSafeInteger(revision) ||
        typeof occurred_at !== 'string' ||
        !Array.isArray(tags)
      )
        throw Error('Invalid backup record.')
      return validate({
        member,
        id,
        revision,
        occurred_at,
        steps,
        reps,
        minutes,
        gym,
        tags,
        is_steps: legacy ? undefined : !!is_steps
      })
    }
  )
  const rows = legacy ? splitLegacy(parsed) : parsed
  const existing = localEntries()
  const fresh = rows.filter((row) => !read('v2:' + row.id))
  if (!confirm('Restore ' + fresh.length + ' missing entries? Existing entries and rates are kept.')) return
  for (const role of roles)
    if (
      !existing.some((e) => e.member === role) &&
      !read(role) &&
      [2.5, 3.5, 5, 7.5].includes(data.rates?.[role])
    )
      write(role, data.rates[role])
  for (const row of fresh) write('v2:' + row.id, row)
  for (const role of roles) {
    if (!localNames()[role] && data.displayNames?.[role]) {
      try {
        await setDisplayName({ member: role }, data.displayNames[role])
      } catch {
        /* Leave conflicting names for the next login. */
      }
    }
  }
  location.reload()
}
export async function result(query) {
  const { data, error } = await query
  if (error) throw error
  return data
}
export async function identity() {
  if (!api) {
    const member = sessionStorage.getItem('preview-role')
    return roles.includes(member) && localNames()[member] ? { member } : null
  }
  const { session } = await result(api.auth.getSession())
  if (!session) return null
  const user_id = session.user.id
  const profile = await result(api.from('profiles').select('*').eq('user_id', user_id).maybeSingle())
  return { user_id, suggestedName: session.user.user_metadata?.display_name || '', ...profile }
}
async function history() {
  const all = []
  for (let offset = 0; ; offset += 500) {
    const rows = await result(
      api
        .from('daily_logs')
        .select('*')
        .order('id')
        .range(offset, offset + 499)
    )
    all.push(...rows)
    if (rows.length < 500) return all
  }
}
export async function snapshot() {
  const rates = { jerry: 3.5, jonus: 3.5 }
  if (!api)
    return {
      displayNames: localNames(),
      entries: localEntries(),
      events: list('event:'),
      rates: { jerry: read('jerry', 3.5), jonus: read('jonus', 3.5) }
    }
  const [profiles, entries, events] = await Promise.all([
    result(api.from('profiles').select('user_id,member,ml_per_rep,display_name')),
    history(),
    result(api.from('activity_feed').select('*').order('created_at', { ascending: false }).limit(60))
  ])
  const byId = {},
    displayNames = {}
  for (const profile of profiles) {
    displayNames[profile.member] = profile.display_name
    rates[profile.member] = Number(profile.ml_per_rep)
    byId[profile.user_id] = profile.member
  }
  for (const row of [...entries, ...events]) row.member = byId[row.user_id]
  return { entries, events, rates, displayNames, paired: profiles.length === 2 }
}
export async function saveEntry(me, row, old) {
  if (old && me.member !== old.member) throw Error('This entry belongs to your roommate.')
  const id =
    old?.id ?? (!api && row.is_steps ? stepId(me.member, dateKey(row.occurred_at)) : crypto.randomUUID())
  if (!api) {
    const k = 'v2:' + id
    if (!old && row.is_steps && read(k)) throw Error('Steps already recorded. Review the saved total.')
    if (old && read(k)?.revision !== old.revision) throw Error('Entry changed. Reopen the latest version.')
    if (!row) localStorage.removeItem(prefix + k)
    else write(k, { ...row, id, member: me.member, revision: (old?.revision ?? 0) + 1 })
    return
  }
  const logs = api.from('daily_logs')
  if (!old) await result(logs.insert({ ...row, id, user_id: me.user_id, room_id: me.room_id }))
  else {
    const changed = await result(
      (row ? logs.update(row) : logs.delete()).eq('id', id).eq('revision', old.revision).select('id')
    )
    if (!changed.length) throw Error('Entry changed. Reopen the latest version.')
  }
}
export async function ping(me) {
  if (api)
    return result(
      api.from('activity_feed').insert({ kind: 'ping', room_id: me.room_id, user_id: me.user_id })
    )
  const id = crypto.randomUUID()
  write('event:' + id, { member: me.member, id, kind: 'ping', created_at: new Date().toISOString() })
}
export function localReminder(member) {
  const id = 'reminder:' + dateKey() + member
  if (api || hk().slice(11, 13) < 16 || read('event:' + id)) return false
  write('event:' + id, { id, member, kind: 'reminder', created_at: new Date().toISOString() })
  return true
}
export function subscribe(me, refresh, status) {
  if (!api) {
    addEventListener('storage', (e) => {
      if (e.key?.startsWith(prefix)) refresh()
    })
    return
  }
  const channel = api.channel('room:' + me.room_id)
  // The trigger writes an activity on deletion, so only room-filtered events are needed.
  for (const table of ['profiles', 'activity_feed', 'daily_logs']) {
    for (const event of ['INSERT', 'UPDATE'])
      channel.on(
        'postgres_changes',
        { schema: 'public', table, event, filter: 'room_id=eq.' + me.room_id },
        refresh
      )
  }
  channel.subscribe((s) => {
    status(s === 'SUBSCRIBED')
    if (s === 'SUBSCRIBED') refresh()
  })
}
