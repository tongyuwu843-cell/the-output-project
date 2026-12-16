import '@fontsource-variable/inter/index.css'
import './style.css'
import './original.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './industrial.css'
import {
  dayMs,
  names,
  roles,
  initials,
  platforms,
  fields,
  validate,
  escapeHtml,
  hk,
  dateKey,
  summarize,
  csvText
} from './model.js'
import {
  api,
  portable,
  misconfigured,
  identity,
  snapshot,
  subscribe,
  saveEntry,
  ping,
  localReminder
} from './store.js'
import { applyLoginName, onboarding, room, el, panel, action } from './room.js'
import { dashboard } from './dashboard.js'
import { notifications, testAlert, serviceWorker } from './push.js'

let me,
  edit = null,
  busy = false,
  live = false,
  sequence = 0,
  seen,
  preferencesKey
const state = {
  pkMetric: 'steps',
  regX: 'duration',
  regY: 'nextSteps',
  tableFilter: 'all',
  selectedPlatforms: [],
  platforms: [...platforms]
}
const inputs = ['input-squeeze-count', 'input-squeeze-duration', 'input-gym-time']
const sessionFields = fields.filter((f) => f !== 'steps')
const ui = dashboard(state, { saveState, visibleRows, renderActivities })
const warn = (error) => ui.showToast(error.message || String(error), 'warning')
function saveState() {
  const { workspaceView, stealthMode, bottleMode, tankPeriod, platforms } = state
  localStorage.setItem(
    preferencesKey,
    JSON.stringify({ workspaceView, stealthMode, bottleMode, tankPeriod, platforms })
  )
}
function visibleRows() {
  return state.records.filter(
    (row) => row.entries.length && (state.tableFilter === 'all' || row.member === state.tableFilter)
  )
}
function description(entry) {
  return [
    entry.is_steps && entry.steps.toLocaleString('en') + ' steps · daily total',
    entry.reps && entry.reps + ' × Squeeze',
    entry.minutes && entry.minutes + ' min',
    entry.gym && entry.gym + ' min gym',
    ...entry.tags
  ]
    .filter(Boolean)
    .join(' · ')
}
function renderActivities() {
  const events = state.events
    .filter((e) => ['ping', 'reminder'].includes(e.kind))
    .map((e) => ({
      ...e,
      time: e.created_at,
      text: e.kind === 'ping' ? 'Sent a nudge' : '16:00 check-in reminder'
    }))
  const entries = state.entries.map((e) => ({ ...e, time: e.occurred_at, text: description(e) }))
  el('activity-feed').innerHTML =
    [...events, ...entries]
      .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
      .slice(0, 18)
      .map(
        (e) =>
          '<div class="feed"><strong class="' +
          (e.member === 'jerry' ? 'text-teal-700' : 'text-orange-600') +
          '">' +
          escapeHtml(names[e.member]) +
          '</strong> · ' +
          hk(e.time).replace('T', ' ') +
          '<br>' +
          escapeHtml(e.text) +
          '</div>'
      )
      .join('') || 'Your first check-in will appear here.'
}
function syncLabel() {
  el('sync').textContent = api ? (live ? 'Live' : 'Connecting') : portable ? 'Offline' : 'Local preview'
}
function render() {
  const role = me.member
  roles.forEach((r, i) => {
    names[r] = state.displayNames[r] || 'Roommate'
    document.querySelectorAll('[data-name-slot="' + i + '"]').forEach((n) => (n.textContent = names[r]))
    document.querySelectorAll('[data-initials="' + i + '"]').forEach((n) => (n.textContent = initials(r)))
  })
  el('account').title = names[role] + ' · Profile settings'
  Object.assign(state, summarize(state.entries, role))
  renderSteps()
  state.platforms = Array.from(new Set([...state.platforms, ...state.entries.flatMap((e) => e.tags)]))
  const mine = state.records.find((r) => r.isToday && r.member === role)
  const due = Number(hk().slice(11, 13)) >= 16
  if (!mine.squeezeCount && localReminder(role)) {
    state.events.unshift({ member: role, kind: 'reminder', created_at: new Date().toISOString() })
    if (!portable && localStorage.getItem('local-notice') === 'yes') testAlert(false).catch(() => {})
  }
  const missing = state.records.filter((r) => r.isToday && !r.squeezeCount).map((r) => names[r.member])
  el('ownership-banner-text').textContent =
    names[role] + ' · ' + (api ? (state.paired ? 'Paired' : 'Invite roommate') : 'This browser only')
  el('reminder-1600-status').textContent =
    '16:00 HKT · ' +
    (missing.length ? (due ? 'Check-in due for ' : 'Awaiting ') + missing.join(' & ') : 'Both checked in')
  el('notif-alert-dot').classList.toggle('hidden', !due || !!mine.squeezeCount)
  el('account').textContent = names[role] + ' ▾'
  document.querySelectorAll('.today').forEach(
    (t) =>
      (t.textContent = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Hong_Kong',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }).format(new Date()))
  )
  document.querySelectorAll('.streak').forEach((t) => (t.textContent = state.streak + '-day streak'))
  ui.renderAll()
  syncLabel()
  document.body.classList.add('ready')
}
async function refresh() {
  const seq = ++sequence
  const data = await snapshot()
  if (seq !== sequence) return
  if (seen)
    for (const event of data.events) {
      if (!seen.has(event.id) && event.kind === 'ping' && event.member !== me.member)
        ui.showToast(names[event.member] + ' nudged you!', 'info')
    }
  seen = new Set(data.events.map((e) => e.id))
  Object.assign(state, data)
  render()
}
const retry = () =>
  refresh().catch(() => {
    el('sync').textContent = 'Offline · retrying'
  })
let chosenDay = null,
  stepDirty = false,
  stepRecord,
  stepBusy = false,
  stepDay
function renderSteps() {
  const today = dateKey()
  if (stepDirty && !chosenDay && stepDay !== today) chosenDay = stepDay
  const day = chosenDay || today
  stepDay = day
  const saved = state.entries.find(
    (e) => e.member === me.member && e.is_steps && dateKey(e.occurred_at) === day
  )
  el('step-today').textContent = day === today ? 'Today' : day
  el('next-day').disabled = day >= today
  el('step-status').textContent =
    names[me.member] + ' · ' + (saved ? saved.steps.toLocaleString('en') + ' saved' : 'Not logged')
  el('save-steps').textContent = saved ? 'Update total' : 'Save steps'
  el('remove-steps').hidden = !saved
  if (!stepDirty) {
    stepRecord = saved
    el('input-steps').value = saved?.steps ?? ''
  }
}
function selectDay(day) {
  chosenDay = day === dateKey() ? null : day
  stepDirty = false
  renderSteps()
}
function setupSteps() {
  for (const [id, offset] of [
    ['prev-day', -1],
    ['next-day', 1],
    ['step-today', 0]
  ]) {
    el(id).onclick = () => selectDay(offset ? dateKey(Date.parse(stepDay) + offset * dayMs) : dateKey())
  }
  el('input-steps').oninput = () => {
    stepDirty = true
  }
  document.querySelectorAll('[data-add]').forEach(
    (button) =>
      (button.onclick = () => {
        stepDirty = true
        el('input-steps').value = Number(el('input-steps').value) + Number(button.dataset.add)
      })
  )
  el('steps-form').onsubmit = (e) => {
    e.preventDefault()
    changeSteps(false)
  }
  el('remove-steps').onclick = () => {
    const day = stepDay
    panel(
      '<h2>Clear steps for ' +
        day +
        '?</h2><p>All sessions and gym entries stay in place.</p><button class="primary" id="clear-total">Clear steps</button> '
    )
    action('clear-total', () => {
      el('modal').close()
      return changeSteps(true)
    })
  }
}
async function changeSteps(remove) {
  if (stepBusy || (!stepRecord && remove)) return
  stepBusy = true
  const day = stepDay
  const controls = el('section-steps').querySelectorAll('button,input')
  controls.forEach((c) => (c.disabled = true))
  try {
    const row = remove
      ? null
      : validate({
          steps: el('input-steps').valueAsNumber,
          is_steps: true,
          reps: 0,
          minutes: 0,
          gym: 0,
          tags: [],
          occurred_at:
            day === dateKey() ? new Date().toISOString() : new Date(day + 'T12:00:00+08:00').toISOString()
        })
    await saveEntry(me, row, stepRecord)
    stepDirty = false
    await retry()
    ui.showToast(remove ? 'Steps cleared' : 'Daily steps saved · ' + day, 'success')
  } catch (error) {
    stepDirty = false
    await retry()
    warn(error)
  } finally {
    stepBusy = false
    controls.forEach((c) => (c.disabled = false))
    renderSteps()
  }
}
function editEntry(row) {
  if (row?.is_steps) {
    el('modal').close()
    selectDay(dateKey(row.occurred_at))
    ui.scrollToSection('section-steps')
    el('input-steps').select()
    return
  }
  edit = row
  inputs.forEach((id, i) => {
    el(id).value = row?.[sessionFields[i]] ?? 0
  })
  el('when').value = row ? hk(row.occurred_at).replace('T', ' ') : ''
  state.selectedPlatforms = row ? [...row.tags] : []
  el('edit-actions').hidden = !row
  el('submit-log-btn').lastElementChild.textContent = row ? 'Update entry' : 'Save entry'
  ui.renderPlatformPills()
  if (row) {
    el('modal').close()
    ui.scrollToSection('section-logger')
  }
}
function details(day, member) {
  const row = state.records.find((r) => r.rawDate === day && r.member === member)
  if (!row) return
  const canEdit = member === me.member
  panel(
    '<h2>' +
      escapeHtml(names[member]) +
      ' · ' +
      day +
      '</h2><p>Hong Kong time · ' +
      (canEdit ? 'Your entries' : 'View only') +
      '</p>' +
      row.entries
        .map(
          (e, i) =>
            '<div class="feed"><p>' +
            hk(e.occurred_at).slice(11) +
            ' · ' +
            escapeHtml(description(e)) +
            '</p>' +
            (canEdit
              ? '<button class="account" id="edit-' +
                i +
                '">' +
                (e.is_steps ? 'Edit steps' : 'Edit entry') +
                '</button>'
              : '') +
            '</div>'
        )
        .join('')
  )
  if (canEdit) row.entries.forEach((e, i) => action('edit-' + i, () => editEntry(e)))
}
async function commit(row, old) {
  if (busy) return
  busy = true
  el('submit-log-btn').disabled = true
  try {
    if (row) validate(row)
    await saveEntry(me, row, old)
    editEntry(null)
    await retry()
    ui.showToast(
      !row ? 'Entry deleted' : old ? 'Entry updated' : api ? 'Entry saved' : 'Saved in this browser',
      'success'
    )
  } catch (err) {
    warn(err)
  } finally {
    busy = false
    el('submit-log-btn').disabled = false
  }
}
function submitLog() {
  const row = Object.fromEntries(inputs.map((id, i) => [sessionFields[i], Number(el(id).value)]))
  row.is_steps = false
  row.steps = 0
  const when = el('when').value.trim().replace(' ', 'T')
  if (
    when &&
    (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) ||
      !Number.isFinite(Date.parse(when + ':00+08:00')) ||
      hk(when + ':00+08:00') !== when)
  )
    return warn('Use YYYY-MM-DD HH:mm in Hong Kong time.')
  if (el('when').validity.badInput) return warn('Check the date and time.')
  row.occurred_at = when
    ? edit && when === hk(edit.occurred_at)
      ? edit.occurred_at
      : new Date(when + ':00+08:00').toISOString()
    : new Date().toISOString()
  row.tags = row.reps ? [...state.selectedPlatforms] : []
  return commit(row, edit)
}
function removeEntry() {
  if (!edit) return
  panel(
    '<h2>Delete this entry?</h2><p>' +
      escapeHtml(description(edit)) +
      '</p><button class="primary" id="delete-now">Delete permanently</button> '
  )
  action('delete-now', () => {
    el('modal').close()
    return commit(null, edit)
  })
}
async function handleCardAction(member) {
  if (member === me.member) return ui.scrollToSection('section-logger')
  if (api && !state.paired) return openRoom()
  try {
    await ping(me)
    await retry()
    ui.showToast(api ? 'Nudge sent' : 'Nudge saved locally')
  } catch (err) {
    warn(err)
  }
}
function exportCSV() {
  const rows = visibleRows()
  if (!rows.length) return warn('No rows to export.')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['\uFEFF', csvText(rows, state.rates)], { type: 'text/csv;charset=utf-8' })
  )
  a.download =
    'The-Output-Project-' +
    (state.tableFilter === 'all' ? 'all' : names[state.tableFilter].replace(/[^\p{L}\p{N}-]/gu, '_')) +
    '-' +
    dateKey() +
    '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
const openRoom = () => room(me).catch(warn)
async function boot() {
  if (misconfigured) throw Error('Set both Supabase environment variables, then restart.')
  me = await identity()
  if (!me?.member) return onboarding(me)
  if (!(await applyLoginName(me))) return
  if (portable) {
    el('notif-bell-btn').title = 'Daily reminder'
    el('notif-bell-btn').setAttribute('aria-label', 'Daily reminder')
    document.querySelector('[onclick="simulate1600ReminderCheck()"]').remove()
  }
  preferencesKey = 'top:prefs:' + (me.user_id || me.member)
  Object.assign(state, JSON.parse(localStorage.getItem(preferencesKey) || '{}'), { activeRole: me.member })
  Object.assign(window, {
    submitLog,
    details,
    removeEntry,
    cancelEdit: () => editEntry(null),
    exportCSV,
    handleCardAction,
    openRoom,

    requestNotificationAccess: () =>
      portable
        ? panel(
            '<h2>Daily reminder</h2><p>After 16:00 HKT, this dashboard shows who still needs to check in. Keep the file open to see reminders.</p>'
          )
        : notifications(me),
    simulate1600ReminderCheck: () =>
      testAlert(true)
        .then(() => ui.showToast('Test notification requested.'))
        .catch(warn)
  })
  await refresh()
  setupSteps()
  ui.resumeTimer()
  if (sessionStorage.getItem('show-room')) {
    sessionStorage.removeItem('show-room')
    openRoom()
  }
  if (api)
    api.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (session && session.user.id !== me.user_id)) location.reload()
    })
  subscribe(me, retry, (connected) => {
    live = connected
    syncLabel()
  })
  setInterval(retry, 60000)
  addEventListener('online', retry)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) retry()
  })
}
if (!portable) serviceWorker().catch(() => {})
boot().catch((error) => {
  panel(
    '<h2>Unable to load room</h2><p>' +
      escapeHtml(error.message) +
      '</p><button id="reload" class="primary">Retry</button>',
    true
  )
  action('reload', () => location.reload())
})
