// Stable v1 storage keys. Changing a display name must never move or relabel the stored owner.
export const roles = ['jerry', 'jonus']
export const names = { jerry: 'Profile 1', jonus: 'Profile 2' }
export const initials = (role) => Array.from(names[role]).slice(0, 2).join('').toUpperCase()
export function displayName(input) {
  const value = String(input ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/gu, ' ')
  if (
    !value ||
    !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(value) ||
    value.length > 20 ||
    /[\p{Cc}\p{Bidi_Control}]/u.test(value)
  )
    throw Error('Enter a display name of 1–20 characters.')
  return value
}
export const platforms = ['PHub', 'X / Twitter', 'Reddit', 'OnlyFans', 'Telegram', 'Local / Offline']
export const fields = ['steps', 'reps', 'minutes', 'gym']
export const limits = [1000000, 10000, 1440, 1440]
export const dayMs = 86400000
// All calendar boundaries in this two-person room use Hong Kong time.
export const hk = (time = Date.now()) => new Date(+new Date(time) + 8 * 3600000).toISOString().slice(0, 16)
export const dateKey = (time) => hk(time).slice(0, 10)
export const stepId = (member, day) => 'steps:' + member + ':' + day

// Older logs stored step increments alongside sessions. Split them once, keeping the original sum.
export function splitLegacy(rows) {
  const sessions = [],
    totals = new Map()
  for (const entry of rows) {
    if (entry.reps || entry.gym) sessions.push({ ...entry, steps: 0, is_steps: false })
    if (!entry.steps) continue
    const id = stepId(entry.member, dateKey(entry.occurred_at))
    const total = totals.get(id) ?? {
      id,
      member: entry.member,
      is_steps: true,
      revision: 1,
      steps: 0,
      reps: 0,
      minutes: 0,
      gym: 0,
      tags: [],
      occurred_at: entry.occurred_at
    }
    total.steps += entry.steps
    if (Date.parse(entry.occurred_at) > Date.parse(total.occurred_at)) total.occurred_at = entry.occurred_at
    totals.set(id, total)
  }
  return [...sessions, ...totals.values()]
}
export function bottleFill(volume, capacity) {
  // Integer tenths keep exact multiples on the boundary, including an empty next bottle.
  const units = Math.round(volume * 10),
    size = Math.round(capacity * 10)
  return { full: Math.floor(units / size), current: (units % size) / 10, pct: ((units % size) * 100) / size }
}
export const escapeHtml = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const validTag = (name) =>
  typeof name === 'string' && name.trim() && name.length <= 32 && !/[\x00-\x1f,]/.test(name)
export function validate(row, now = Date.now()) {
  if (fields.some((f, i) => !Number.isInteger(row[f]) || row[f] < 0 || row[f] > limits[i]))
    throw Error('Use whole, non-negative amounts. Time is limited to 1,440 minutes.')
  if (!row.reps && row.minutes) throw Error('Add a session count for this duration.')
  if (row.is_steps) {
    if (row.reps || row.minutes || row.gym || row.tags.length) throw Error('Steps must be saved separately.')
  } else if (row.is_steps === false && row.steps) throw Error('Use Daily Steps to set your total.')
  else if (!fields.some((f) => row[f])) throw Error('Add at least one value.')
  if (!row.occurred_at || !(Date.parse(row.occurred_at) <= now))
    throw Error('Choose a date and time up to now in Hong Kong.')
  if (row.tags.length > 20 || !row.tags.every(validTag))
    throw Error('Use up to 20 tags, each 1–32 characters without commas.')
  return row
}
const blank = (member, rawDate, today) => ({
  member,
  rawDate,
  dateLabel: rawDate === today ? 'Today' : rawDate,
  isToday: rawDate === today,
  steps: 0,
  stepsRecorded: false,
  squeezeCount: 0,
  durationMin: 0,
  gymMinutes: 0,
  platformSessions: [],
  entries: [],
  status: 'Saved'
})
export function summarize(entries, role, now = Date.now()) {
  const days = {},
    today = dateKey(now)
  const dates = Array.from({ length: 7 }, (_, i) => dateKey(now - (6 - i) * dayMs))
  const data = {
    records: [],
    weeklyHistory: { days: dates.map((d, i) => (i === 6 ? 'Today' : d.slice(5))) },
    platformStats: {},
    cooldowns: {},
    cooldownHours: {},
    circadianHours: {},
    allTimeBaseReps: {},
    pairs: {},
    streak: 0
  }
  for (const member of roles) {
    const daily = new Map(),
      stats = Object.create(null),
      hours = Array(24).fill(0)
    let last = 0,
      total = 0
    for (const entry of entries) {
      if (entry.member !== member) continue
      const { steps, reps, minutes, gym, tags, occurred_at } = entry
      const at = Date.parse(occurred_at),
        day = dateKey(at)
      if (day > today) continue
      const row = daily.get(day) ?? blank(member, day, today)
      daily.set(day, row)
      row.entries.push(entry)
      if (entry.is_steps || steps) {
        row.steps = steps
        row.stepsRecorded = true
      }
      row.squeezeCount += reps
      row.durationMin += minutes
      row.gymMinutes += gym
      if (!reps) continue
      last = Math.max(last, at)
      total += reps
      hours[Number(hk(at).slice(11, 13))] += reps
      // Source counts describe participation. Divide minutes exactly, assigning any remainder in selection order.
      ;[...new Set(tags)].forEach((platform, i) => {
        let item = row.platformSessions.find((p) => p.platform === platform)
        if (!item) {
          item = { platform, reps: 0, mins: 0 }
          row.platformSessions.push(item)
        }
        const t = Math.floor(minutes / tags.length) + Number(i < minutes % tags.length)
        item.mins += t
        item.reps += reps
        const s = (stats[platform] ??= { totalMins: 0, reps: 0 })
        s.totalMins += t
        s.reps += reps
      })
    }
    if (member === role) {
      let cursor = daily.has(today) ? now : now - dayMs
      while (daily.has(dateKey(cursor))) {
        data.streak++
        cursor -= dayMs
      }
    }
    data.pairs[member] = []
    for (const [day, row] of daily) {
      const next = daily.get(dateKey(Date.parse(day) + dayMs))
      if (next)
        data.pairs[member].push({
          day,
          duration: row.durationMin,
          count: row.squeezeCount,
          nextSteps: next.stepsRecorded ? next.steps : null,
          gym: next.gymMinutes
        })
    }
    if (!daily.has(today)) daily.set(today, blank(member, today, today))
    data.records.push(...daily.values())
    const series = dates.map((d) => daily.get(d) ?? blank(member, d, today))
    data.weeklyHistory[member] = {
      steps: series.map((r) => r.steps),
      gym: series.map((r) => r.gymMinutes),
      duration: series.map((r) => r.durationMin),
      squeeze: series.map((r) => r.squeezeCount)
    }
    data.platformStats[member] = stats
    data.circadianHours[member] = hours
    data.allTimeBaseReps[member] = total
    const elapsed = last ? Math.max(0, (now - last) / 3600000) : null
    data.cooldownHours[member] = elapsed
    data.cooldowns[member] = last
      ? Math.floor(elapsed) + 'h ' + Math.floor((elapsed * 60) % 60) + 'm ago'
      : 'No sessions'
  }
  data.records.sort((a, b) => b.rawDate.localeCompare(a.rawDate))
  return data
}
export function csvText(rows, rates) {
  const cells = [
    'Date',
    'Member',
    'Daily Steps',
    'Squeeze Count',
    'Milk Volume (mL)',
    'Total Duration (mins)',
    'Time in Gym (mins)',
    'Platforms',
    'Sync Status'
  ]
  const quote = (v) =>
    '"' +
    String(v)
      .replace(/^[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"'
  return [
    cells,
    ...rows.map((r) => [
      r.rawDate,
      names[r.member],
      r.stepsRecorded ? r.steps : '',
      r.squeezeCount,
      (r.squeezeCount * rates[r.member]).toFixed(1),
      r.durationMin,
      r.gymMinutes,
      r.platformSessions.map((t) => t.platform + ' (' + t.reps + 'x, ' + t.mins + 'm)').join(' | '),
      r.status
    ])
  ]
    .map((row) => row.map(quote).join(','))
    .join('\r\n')
}
