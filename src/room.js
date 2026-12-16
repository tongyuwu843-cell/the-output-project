import { api, result, backup, restore, localNames, setDisplayName, portable } from './store.js'
import { names, roles, displayName, escapeHtml } from './model.js'
export const el = (id) => document.getElementById(id)
export function panel(html, locked = false) {
  el('panel').innerHTML = html + (locked ? '' : '<button class="account" id="back">Close</button>')
  el('modal').oncancel = (e) => {
    if (locked) e.preventDefault()
  }
  el('notice').textContent = ''
  if (!locked) el('back').onclick = () => el('modal').close()
  if (!el('modal').open) el('modal').showModal()
}
export function action(id, fn) {
  el(id).onclick = async (e) => {
    e.preventDefault()
    const button = e.currentTarget
    button.disabled = true
    try {
      await fn()
    } catch (err) {
      el('notice').textContent = err.message
    } finally {
      button.disabled = false
    }
  }
}
export async function signOut() {
  try {
    const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription()
    if (sub) {
      await sub.unsubscribe()
      await api.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
    }
  } catch {}
  const { session } = await result(api.auth.getSession())
  if (session) sessionStorage.removeItem(pendingKey(session.user.id))
  await result(api.auth.signOut({ scope: 'local' }))
  location.reload()
}

function nameField(value = '') {
  return (
    '<label for="display-name">Display name</label><input class="field" id="display-name" placeholder="Your name" maxlength="20" autocomplete="nickname" value="' +
    escapeHtml(value) +
    '" required>'
  )
}
const brand = `<div class="login-brand">
   <img src="/mark.svg" alt="The Output Project" width="66" height="66">
   <div><span class="login-mode">${api ? 'Shared dashboard' : portable ? 'Offline edition' : 'Local preview'}</span>
   <h2>${api ? 'Sign in' : 'Choose a profile'}</h2></div>
 </div>`
const restoreControls = `<button id="restore" type="button" class="account">Restore backup</button>
  <input type="file" accept=".json" hidden id="pick-backup">`
function bindRestore() {
  action('restore', () => el('pick-backup').click())
  el('pick-backup').onchange = async (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    try {
      await restore(file)
    } catch (err) {
      el('notice').textContent = err.message
    }
  }
}
function localLogin(selected) {
  const known = localNames()
  let member = roles.includes(selected) ? selected : roles[0]
  panel(
    brand +
      (portable
        ? '<p class="login-hint">Saved in this browser. Back up both profiles before moving or renaming this file.</p>'
        : '<p class="login-hint">Each profile keeps its own history on this browser.</p>') +
      '<form id="login"><div class="profiles">' +
      roles
        .map(
          (role, i) =>
            '<button type="button" class="profile" data-slot="' +
            i +
            '" id="slot-' +
            i +
            '"><span>' +
            (i ? 'Orange' : 'Teal') +
            ' · Profile ' +
            (i + 1) +
            '</span><strong>' +
            escapeHtml(known[role] || 'Set up name') +
            '</strong></button>'
        )
        .join('') +
      '</div>' +
      nameField() +
      `<button type="submit" id="signin" class="primary">${portable ? 'Open profile' : 'Sign in'}</button></form>` +
      (portable ? restoreControls : ''),
    !document.body.classList.contains('ready')
  )
  if (portable) bindRestore()
  function select(role) {
    member = role
    roles.forEach((r, i) => el('slot-' + i).setAttribute('aria-pressed', String(role === r)))
    el('display-name').value = known[role]
    el('display-name').focus()
    el('display-name').select()
    el('notice').textContent = ''
  }
  roles.forEach((r, i) => (el('slot-' + i).onclick = () => select(r)))
  select(member)
  action('signin', async () => {
    if (!el('login').reportValidity()) return
    await setDisplayName({ member }, el('display-name').value)
    sessionStorage.setItem('preview-role', member)
    location.reload()
  })
}
const pendingKey = (uid) => 'pending-name:' + uid
export function onboarding(me) {
  if (!api) return localLogin(sessionStorage.getItem('preview-role'))
  if (!me) {
    panel(
      brand +
        '<form id="login">' +
        nameField() +
        '<label>Email<input id="email" class="field" type="email" autocomplete="email" required></label>' +
        '<label>Password<input id="pass" class="field" type="password" autocomplete="current-password" required minlength="8"></label>' +
        '<button class="primary" id="signin">Sign in</button> <button class="account" id="signup" type="button">Create account</button></form>',
      true
    )
    for (const id of ['signin', 'signup'])
      action(id, async () => {
        if (!el('login').reportValidity()) return
        const value = displayName(el('display-name').value)
        const creds = { email: el('email').value.trim(), password: el('pass').value }
        const data = await result(
          id === 'signin'
            ? api.auth.signInWithPassword(creds)
            : api.auth.signUp({ ...creds, options: { data: { display_name: value } } })
        )
        if (data.session) {
          sessionStorage.setItem(pendingKey(data.session.user.id), value)
          location.reload()
        } else el('notice').textContent = 'Check your email to confirm, then sign in.'
      })
    return
  }
  const pending = sessionStorage.getItem(pendingKey(me.user_id))
  if (me.member) return editName(me, true, pending || me.display_name)
  panel(
    '<h2>Pair your devices</h2><p>Create a room once or join with an invitation.</p>' +
      nameField(pending || me.suggestedName) +
      '<button id="create" class="primary">Create room</button><hr><label>Already invited?<input class="field" placeholder="Room code" id="code"></label>' +
      '<button id="join" class="primary">Join room</button> <button id="exit" class="account">Sign out</button>',
    true
  )
  action('exit', signOut)
  for (const id of ['create', 'join'])
    action(id, async () => {
      const code = el('code').value.trim().toLowerCase()
      const name = displayName(el('display-name').value)
      if (id === 'join' && !/^[0-9a-f]{16}$/.test(code))
        throw Error('Enter the 16-character invitation code.')
      const { error } = await api.rpc('pair_named_room', {
        invitation: id === 'join' ? code : null,
        profile_name: name
      })
      if (error)
        throw Error(error.code === '23505' ? 'Choose a different name from your roommate.' : error.message)
      sessionStorage.removeItem(pendingKey(me.user_id))
      if (id === 'create') sessionStorage.setItem('show-room', 'yes')
      location.reload()
    })
}
export async function applyLoginName(me) {
  if (!api || !me?.member) return true
  const pending = sessionStorage.getItem(pendingKey(me.user_id))
  if (!pending) {
    if (!me.display_name) onboarding(me)
    return Boolean(me.display_name)
  }
  try {
    if (pending !== me.display_name) await setDisplayName(me, pending)
    sessionStorage.removeItem(pendingKey(me.user_id))
    return true
  } catch (error) {
    onboarding(me)
    el('notice').textContent = error.message
    return false
  }
}
function editName(me, locked = false, value = names[me.member]) {
  panel(
    '<h2>Choose your name</h2><p>Your entries and bottle will stay with this profile.</p><form id="rename-form">' +
      nameField(value) +
      '<button id="save-name" class="primary">Save name</button></form>' +
      (locked ? '<button class="account" id="exit">Sign out</button>' : ''),
    locked
  )
  if (locked) action('exit', signOut)
  el('display-name').select()
  action('save-name', async () => {
    await setDisplayName(me, el('display-name').value)
    if (api) sessionStorage.removeItem(pendingKey(me.user_id))
    location.reload()
  })
}
export async function room(me) {
  if (!api) {
    const other = roles.find((r) => r !== me.member)
    panel(`<h2>${escapeHtml(names[me.member])}</h2>
    <button id="rename" class="account">Edit name</button>
    <button id="switch-profile" class="primary">${localNames()[other] ? 'Switch to ' + escapeHtml(names[other]) : 'Set up roommate'}</button>
    <button id="exit" class="account">Sign out</button>
    <p>Local profiles share this browser. Switching profiles keeps both sets of entries.</p><hr>
  <h3 class="font-bold">Back up both profiles</h3>
  <p>Save a copy of both names, entries and personal rates before clearing browser data. Restoring adds missing entries only.</p>
  <button id="backup" class="primary">Save backup</button>
  ${restoreControls}<hr>`)
    action('backup', backup)
    bindRestore()
    action('rename', () => editName(me))
    action('switch-profile', () => {
      if (!localNames()[other]) return localLogin(other)
      sessionStorage.setItem('preview-role', other)
      location.reload()
    })
    action('exit', () => {
      sessionStorage.removeItem('preview-role')
      location.reload()
    })
  } else {
    panel(
      '<h2>' +
        escapeHtml(names[me.member]) +
        ' · Room</h2><p id="invite">Loading invitation…</p><button id="rename" class="account">Edit name</button> <button id="exit" class="account">Sign out on this device</button> '
    )
    action('rename', () => editName(me))
    action('exit', signOut)
    const { room_code } = await result(api.from('rooms').select('room_code').single())
    el('invite').innerHTML = room_code
      ? 'Share this code with your roommate only.<br><strong>' + escapeHtml(room_code) + '</strong>'
      : 'Both profiles are paired. The invitation has expired.'
  }
}
