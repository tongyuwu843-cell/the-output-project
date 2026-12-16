import { bottleFill, roles, names, initials, escapeHtml, validTag } from './model.js'
import {
  createIcons,
  Footprints,
  Activity,
  Award,
  ChartNoAxesColumn,
  BatteryCharging,
  BellRing,
  Calculator,
  Calendar,
  Clock,
  Clock4,
  Download,
  Dumbbell,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  Milk,
  Pause,
  Play,
  CirclePlus,
  Radio,
  RotateCcw,
  ChartScatter,
  Sigma,
  Table2,
  Timer,
  TrendingUp,
  Trophy,
  Zap
} from 'lucide'
const icons = {
  Footprints,
  Activity,
  Award,
  ChartNoAxesColumn,
  BatteryCharging,
  BellRing,
  Calculator,
  Calendar,
  Clock,
  Clock4,
  Download,
  Dumbbell,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  Milk,
  Pause,
  Play,
  CirclePlus,
  Radio,
  RotateCcw,
  ChartScatter,
  Sigma,
  Table2,
  Timer,
  TrendingUp,
  Trophy,
  Zap
}
function drawIcons() {
  createIcons({ icons })
}
export function dashboard(state, { saveState, renderActivities, visibleRows }) {
  let timerBase
  const togglePlatformByIndex = (i) => togglePlatform(state.platforms[i])
  // ==================== 2. STEALTH PRIVACY MODE & VIEW SWITCHING ====================
  function toggleStealthMode() {
    state.stealthMode = !state.stealthMode
    saveState()
    applyStealthUI()
    showToast(
      state.stealthMode ? 'Stealth Blur enabled (sensitive metrics masked)' : 'Stealth Blur disabled',
      'info'
    )
  }

  function applyStealthUI() {
    const btn = document.getElementById('stealth-toggle-btn')
    const icon = document.getElementById('stealth-icon')
    const label = document.getElementById('stealth-label')

    if (state.stealthMode) {
      document.body.classList.add('stealth-active')
      btn.className =
        'flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-indigo-300 bg-indigo-50 text-indigo-700 text-xs font-bold transition'
      icon.setAttribute('data-lucide', 'eye-off')
      if (label) label.textContent = 'Blurred'
    } else {
      document.body.classList.remove('stealth-active')
      btn.className =
        'flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition'
      icon.setAttribute('data-lucide', 'eye')
      if (label) label.textContent = 'Stealth'
    }
    drawIcons()
  }

  function switchWorkspaceView(view) {
    window.scrollTo(0, 0)
    document.querySelector('nav').dataset.view = view
    state.workspaceView = view
    saveState()
    updateWorkspaceViewUI()
  }

  function updateWorkspaceViewUI() {
    const view = state.workspaceView || 'dashboard'
    document.querySelector('nav').dataset.view = view
    const dashEl = document.getElementById('workspace-view-dashboard')
    const mathEl = document.getElementById('workspace-view-math')

    const topDash = document.getElementById('top-tab-dashboard')
    const topMath = document.getElementById('top-tab-math')
    const mobDash = document.getElementById('mobile-tab-dashboard')
    const mobMath = document.getElementById('mobile-tab-math')

    if (view === 'dashboard') {
      dashEl.classList.remove('hidden')
      mathEl.classList.add('hidden')
      topDash.className =
        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-2xs transition'
      topMath.className =
        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition'
      mobDash.className = 'px-3 py-1 rounded-lg bg-white text-slate-900 shadow-2xs transition'
      mobMath.className = 'px-3 py-1 rounded-lg text-slate-600 transition'
    } else {
      dashEl.classList.add('hidden')
      mathEl.classList.remove('hidden')
      topMath.className =
        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-2xs transition'
      topDash.className =
        'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition'
      mobMath.className = 'px-3 py-1 rounded-lg bg-white text-slate-900 shadow-2xs transition'
      mobDash.className = 'px-3 py-1 rounded-lg text-slate-600 transition'
      renderMathAnalysis()
    }
    drawIcons()
  }

  function setPkMetric(metric) {
    state.pkMetric = metric
    ;['steps', 'squeeze', 'milk', 'gym'].forEach((m) => {
      const btn = document.getElementById(`pk-dim-${m}`)
      if (btn) {
        btn.className =
          m === metric
            ? 'px-2.5 py-1 rounded-lg bg-white text-slate-900 shadow-2xs transition'
            : 'px-2.5 py-1 rounded-lg text-slate-500 hover:text-slate-900 transition'
      }
    })
    renderPkArena()
  }

  function setBottleMode(mode) {
    state.bottleMode = mode
    saveState()
    updateBottleControlUI()
    renderMilkReservoir()
  }

  function setTankPeriod(period) {
    state.tankPeriod = period
    saveState()
    updateBottleControlUI()
    renderMilkReservoir()
  }

  const capacities = { daily: 15, weekly: 75, alltime: 250 }
  const capacityFor = (period) => capacities[period] * (state.bottleMode === 'combined' ? 2 : 1)
  function updateBottleControlUI() {
    const mode = state.bottleMode || 'dual'
    const period = state.tankPeriod || 'daily'

    ;['dual', 'combined'].forEach((m) => {
      const btn = document.getElementById(`bottle-mode-${m}`)
      if (btn) {
        btn.className =
          m === mode
            ? 'px-2.5 py-1 rounded-lg bg-white text-slate-900 shadow-2xs transition'
            : 'px-2.5 py-1 rounded-lg text-slate-500 hover:text-slate-900 transition'
      }
    })

    ;['daily', 'weekly', 'alltime'].forEach((p) => {
      const btn = document.getElementById(`tank-period-${p}`)
      if (btn) {
        btn.textContent =
          { daily: 'Daily', weekly: 'Weekly', alltime: 'All-Time' }[p] + ' (' + capacityFor(p) + ' mL)'
        btn.className =
          p === period
            ? 'px-2 py-1 rounded-lg bg-white text-slate-900 shadow-2xs transition'
            : 'px-2 py-1 rounded-lg text-slate-500 hover:text-slate-900 transition'
      }
    })
  }

  function updateRegressionAxes() {
    state.regX = document.getElementById('reg-x-select').value
    state.regY = document.getElementById('reg-y-select').value
    renderMathAnalysis()
  }

  // ==================== 3. LIVE STOPWATCH TIMER ====================
  let timerInterval = null
  let timerSeconds = 0
  let isTimerRunning = false

  function toggleTimer() {
    const btn = document.getElementById('timer-toggle-btn')
    const statusText = document.getElementById('timer-status-text')

    if (!isTimerRunning) {
      isTimerRunning = true
      statusText.textContent = 'Running...'
      statusText.className = 'text-teal-600 font-semibold animate-pulse'
      btn.innerHTML = `<i data-lucide="pause" class="w-4 h-4"></i><span>Pause</span>`
      btn.className =
        'flex-1 py-2 px-3 rounded-xl font-semibold text-xs sm:text-sm text-white bg-amber-600 hover:bg-amber-700 active:scale-[0.98] transition flex items-center justify-center gap-1.5 shadow-2xs'

      timerBase = Date.now() - timerSeconds * 1000
      timerInterval = setInterval(() => {
        timerSeconds = Math.floor((Date.now() - timerBase) / 1000)
        renderTimerDisplay()
      }, 1000)
    } else {
      isTimerRunning = false
      clearInterval(timerInterval)
      timerSeconds = Math.floor((Date.now() - timerBase) / 1000)
      renderTimerDisplay()
      statusText.textContent = 'Paused'
      statusText.className = 'text-amber-600 font-semibold'
      btn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i><span>Start</span>`
      btn.className =
        'flex-1 py-2 px-3 rounded-xl font-semibold text-xs sm:text-sm text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition flex items-center justify-center gap-1.5 shadow-2xs'
    }
    sessionStorage.setItem(
      'stopwatch:' + state.activeRole,
      JSON.stringify({ timerBase, timerSeconds, isTimerRunning })
    )
    drawIcons()
  }
  function resumeTimer() {
    const saved = JSON.parse(sessionStorage.getItem('stopwatch:' + state.activeRole) || 'null')
    if (!saved) return
    timerSeconds = saved.isTimerRunning
      ? Math.floor((Date.now() - saved.timerBase) / 1000)
      : saved.timerSeconds
    if (saved.isTimerRunning) toggleTimer()
    else document.getElementById('timer-status-text').textContent = 'Paused'
    renderTimerDisplay()
  }
  function resetTimer() {
    sessionStorage.removeItem('stopwatch:' + state.activeRole)
    clearInterval(timerInterval)
    isTimerRunning = false
    timerSeconds = 0
    renderTimerDisplay()
    const statusText = document.getElementById('timer-status-text')
    statusText.textContent = 'Ready'
    statusText.className = 'text-slate-400 font-medium'
    const btn = document.getElementById('timer-toggle-btn')
    btn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i><span>Start</span>`
    btn.className =
      'flex-1 py-2 px-3 rounded-xl font-semibold text-xs sm:text-sm text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition flex items-center justify-center gap-1.5 shadow-2xs'
    drawIcons()
  }

  function renderTimerDisplay() {
    const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0')
    const secs = String(timerSeconds % 60).padStart(2, '0')
    document.getElementById('timer-display').textContent = `${mins}:${secs}`
  }

  function useTimerDuration() {
    if (isTimerRunning) timerSeconds = Math.floor((Date.now() - timerBase) / 1000)
    if (!timerSeconds) return showToast('Start the stopwatch before applying time.', 'warning')
    const reps = document.getElementById('input-squeeze-count')
    if (!Number(reps.value)) reps.value = 1
    const mins = Math.max(1, Math.round(timerSeconds / 60))
    const formattedTime = `${String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:${String(timerSeconds % 60).padStart(2, '0')}`
    document.getElementById('input-squeeze-duration').value = mins
    resetTimer()
    const statusText = document.getElementById('timer-status-text')
    statusText.textContent = `Applied (${formattedTime})`
    statusText.className = 'text-teal-600 font-semibold'
    showToast(`Populated ${mins} min(s) from Session Stopwatch`, 'success')
  }

  function updateRoleUI() {
    const isFirst = state.activeRole === 'jerry'

    const loggerDot = document.getElementById('logger-role-dot')
    const loggerBadge = document.getElementById('logger-role-badge')
    const submitBtn = document.getElementById('submit-log-btn')

    const jerryCardBtn = document.getElementById('card-jerry-action-btn')
    const jonusCardBtn = document.getElementById('card-jonus-action-btn')

    if (isFirst) {
      loggerDot.className = 'w-2.5 h-2.5 rounded-full bg-teal-500'
      loggerBadge.className = 'text-xs font-semibold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700'
      loggerBadge.textContent = names.jerry
      submitBtn.className =
        'w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-teal-600 hover:bg-teal-700 active:scale-[0.99] transition shadow-xs flex items-center justify-center gap-2'

      jerryCardBtn.innerHTML = '<span>+ Quick Log</span>'
      jerryCardBtn.className =
        'mt-3.5 w-full py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold transition flex items-center justify-center gap-1'

      jonusCardBtn.innerHTML = '<span>Ping / Nudge 🔔</span>'
      jonusCardBtn.className =
        'mt-3.5 w-full py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-600 text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-[0.98]'
    } else {
      loggerDot.className = 'w-2.5 h-2.5 rounded-full bg-orange-500'
      loggerBadge.className = 'text-xs font-semibold px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700'
      loggerBadge.textContent = names.jonus
      submitBtn.className =
        'w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-orange-500 hover:bg-orange-600 active:scale-[0.99] transition shadow-xs flex items-center justify-center gap-2'

      jonusCardBtn.innerHTML = '<span>+ Quick Log</span>'
      jonusCardBtn.className =
        'mt-3.5 w-full py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold transition flex items-center justify-center gap-1'

      jerryCardBtn.innerHTML = '<span>Ping / Nudge 🔔</span>'
      jerryCardBtn.className =
        'mt-3.5 w-full py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-[0.98]'
    }
    renderPlatformPills()
  }

  function incrementInput(id, delta) {
    const el = document.getElementById(id)
    const val = parseInt(el.value || '0', 10)
    el.value = Math.max(0, val + delta)
  }

  function setInput(id, val) {
    document.getElementById(id).value = val
  }

  function togglePlatform(plat) {
    const idx = state.selectedPlatforms.indexOf(plat)
    if (idx > -1) {
      state.selectedPlatforms.splice(idx, 1)
    } else {
      state.selectedPlatforms.push(plat)
    }
    renderPlatformPills()
  }

  function toggleCustomPlatformBox() {
    document.getElementById('custom-platform-box').classList.toggle('hidden')
  }

  function addCustomPlatform() {
    const input = document.getElementById('custom-platform-input')
    const val = input.value.trim()
    if (!validTag(val)) return showToast('Use 1–32 characters without commas.', 'warning')

    if (!state.platforms.includes(val)) {
      state.platforms.push(val)
    }
    if (!state.selectedPlatforms.includes(val)) {
      state.selectedPlatforms.push(val)
    }
    input.value = ''
    document.getElementById('custom-platform-box').classList.add('hidden')
    saveState()
    renderPlatformPills()
  }

  function setTableFilter(filterKey) {
    state.tableFilter = filterKey
    ;['all', 'jerry', 'jonus'].forEach((k) => {
      const btn = document.getElementById(`filter-tab-${k}`)
      btn.className =
        k === filterKey
          ? 'px-2.5 py-1 rounded-lg bg-white text-slate-800 shadow-2xs transition'
          : 'px-2.5 py-1 rounded-lg text-slate-500 hover:text-slate-800 transition'
    })
    renderTable()
  }

  // ==================== 5. MATHEMATICAL ENGINE ====================
  function calcMean(arr) {
    if (!arr.length) return 0
    return arr.reduce((sum, v) => sum + v, 0) / arr.length
  }

  function calcStdDev(arr) {
    if (!arr.length) return 0
    const mu = calcMean(arr)
    const variance = arr.reduce((acc, v) => acc + Math.pow(v - mu, 2), 0) / arr.length
    return Math.sqrt(variance)
  }

  function calcConsistencyScore(arr) {
    const mu = calcMean(arr)
    if (mu <= 0) return 0
    const sigma = calcStdDev(arr)
    return Math.max(0, (1 - sigma / mu) * 100)
  }

  function calcOutputIndex(steps, reps, gym) {
    return 0.45 * (steps / 100) + 0.35 * gym + 0.2 * (reps * 10)
  }

  function calcOLSRegression(xs, ys) {
    const n = Math.min(xs.length, ys.length)
    if (n < 2) return { m: 0, b: 0, r: 0, r2: 0 }
    const meanX = calcMean(xs)
    const meanY = calcMean(ys)

    let num = 0
    let denX = 0
    let denY = 0

    for (let i = 0; i < n; i++) {
      const dx = xs[i] - meanX
      const dy = ys[i] - meanY
      num += dx * dy
      denX += dx * dx
      denY += dy * dy
    }

    const m = denX === 0 ? 0 : num / denX
    const b = meanY - m * meanX
    const r = denX === 0 || denY === 0 ? 0 : num / Math.sqrt(denX * denY)
    const r2 = r * r
    return { m, b, r, r2 }
  }

  function getMemberOutputSeries(role) {
    const h = state.weeklyHistory[role]
    return h.steps.map((s, i) => Number(calcOutputIndex(s, h.squeeze[i], h.gym[i]).toFixed(1)))
  }

  // ==================== 6. RENDERING FUNCTIONS ====================
  function renderAll() {
    applyStealthUI()
    updateRoleUI()
    updateWorkspaceViewUI()
    updateBottleControlUI()
    renderMilkReservoir()
    renderPkArena()
    renderStatusCards()
    renderActivities()
    renderMiniSparkline()
    renderAchievements()
    renderTable()
    if (state.workspaceView !== 'math') renderMathAnalysis()
    drawIcons()
  }

  function buildMilkBottleSVG({ idPrefix, pct, accentColor, secondaryWaveColor, isPouring }) {
    // Bottle interior spans y = 46 (top shoulder) down to y = 186 (bottom base), total 140px height
    const innerTop = 46
    const innerBottom = 186
    const innerHeight = innerBottom - innerTop
    const clampedPct = Math.max(0, Math.min(100, pct))
    const liquidHeight = (clampedPct / 100) * innerHeight
    const translateY = innerHeight - liquidHeight

    return `
        <svg viewBox="0 0 120 200" class="w-28 h-44 sm:w-32 sm:h-48 flex-shrink-0 select-none drop-shadow-xs">
          <defs>
            <clipPath id="${idPrefix}-clip">
              <path d="M44,18 L76,18 L76,34 C86,42 94,54 94,70 L94,174 C94,182 88,188 80,188 L40,188 C32,188 26,182 26,174 L26,70 C26,54 34,42 44,34 Z" />
            </clipPath>
            <linearGradient id="${idPrefix}-milk-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFFFFF" />
              <stop offset="55%" stop-color="#F8FAFC" />
              <stop offset="100%" stop-color="#E2E8F0" />
            </linearGradient>
            <linearGradient id="${idPrefix}-glass-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55" />
              <stop offset="25%" stop-color="#FFFFFF" stop-opacity="0.1" />
              <stop offset="85%" stop-color="#CBD5E1" stop-opacity="0.15" />
              <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.4" />
            </linearGradient>
          </defs>

          <!-- Subtle Ambient Glow Behind Bottle -->
          <ellipse cx="60" cy="192" rx="34" ry="5" fill="#CBD5E1" opacity="0.45" />

          <!-- Bottle Interior Background -->
          <path d="M44,18 L76,18 L76,34 C86,42 94,54 94,70 L94,174 C94,182 88,188 80,188 L40,188 C32,188 26,182 26,174 L26,70 C26,54 34,42 44,34 Z"
                fill="#F1F5F9" />

          <!-- Clipped Liquid & Waves Group -->
          <g clip-path="url(#${idPrefix}-clip)">
            <!-- Pouring Stream Animation when logged -->
            ${
              isPouring
                ? `
              <rect x="57" y="16" width="6" height="172" rx="3" fill="#FFFFFF" class="pour-stream-active" />
            `
                : ''
            }

            <!-- Vertically Translated Milk Reservoir -->
            <g data-level="${translateY}" class="milk-liquid-group" opacity="${pct ? 1 : 0}" style="transform: translateY(${translateY.toFixed(1)}px);">
              <!-- Back Sloshing Wave -->
              <path class="milk-wave-back"
                    d="M 0,46 Q 15,40 30,46 T 60,46 T 90,46 T 120,46 T 150,46 T 180,46 T 210,46 T 240,46 L 240,210 L 0,210 Z"
                    fill="${secondaryWaveColor}" opacity="0.55" />

              <!-- Front Creamy Milk Body & Meniscus Wave -->
              <path class="milk-wave-front"
                    d="M 0,48 Q 15,54 30,48 T 60,48 T 90,48 T 120,48 T 150,48 T 180,48 T 210,48 T 240,48 L 240,210 L 0,210 Z"
                    fill="url(#${idPrefix}-milk-grad)" />

              <!-- Meniscus Highlight Line -->
              <path class="milk-wave-front"
                    d="M 0,48 Q 15,54 30,48 T 60,48 T 90,48 T 120,48 T 150,48 T 180,48 T 210,48 T 240,48"
                    fill="none" stroke="${accentColor}" stroke-width="2" opacity="0.7" />

              <!-- Rising Creamy Bubbles -->
              <circle cx="44" cy="145" r="2.6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="0.6" class="milk-bubble-1" />
              <circle cx="66" cy="160" r="3.4" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="0.6" class="milk-bubble-2" />
              <circle cx="55" cy="130" r="2.0" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="0.6" class="milk-bubble-3" />
            </g>

            <!-- Glass Specular Highlight Reflection -->
            <path d="M33,66 C33,54 39,45 47,38 L47,178 L33,178 Z" fill="url(#${idPrefix}-glass-sheen)" />
          </g>

          <!-- Graduation Tick Marks on Right Glass Wall (100%, 75%, 50%, 25%) -->
          <g stroke="#64748B" stroke-width="1.2" opacity="0.65">
            <line x1="78" y1="54" x2="90" y2="54" />
            <line x1="82" y1="87" x2="90" y2="87" />
            <line x1="78" y1="120" x2="90" y2="120" />
            <line x1="82" y1="153" x2="90" y2="153" />
          </g>
          <g fill="#64748B" font-size="6.5" font-family="monospace" font-weight="700" text-anchor="end">
            <text x="75" y="56">100%</text>
            <text x="75" y="122">50%</text>
          </g>

          <!-- Sleek Glass Bottle Outline -->
          <path d="M44,18 L76,18 L76,34 C86,42 94,54 94,70 L94,174 C94,182 88,188 80,188 L40,188 C32,188 26,182 26,174 L26,70 C26,54 34,42 44,34 Z"
                fill="none" stroke="#94A3B8" stroke-width="2" />

          <!-- Bottle Cap / Rim -->
          <rect x="41" y="10" width="38" height="8" rx="3" fill="${accentColor}" />
          <rect x="43" y="11" width="34" height="2" rx="1" fill="#FFFFFF" opacity="0.45" />
        </svg>
      `
  }

  function fullBottles(full, capacity) {
    if (!full) return ''
    // Keep the rack scrollable without drawing thousands of SVGs for bulk imports.
    const shown = Math.min(full, 32)
    return `<div class="rack" aria-label="${full} full bottles, ${capacity} mL each">
      ${Array.from(
        { length: shown },
        (_, i) => `<svg class="full-bottle" viewBox="0 0 30 56" role="img">
        <title>Bottle ${i + 1} · ${capacity} mL · Full</title>
        <path d="M10 6h10v6c0 4 7 5 7 13v23q0 5-5 5H8q-5 0-5-5V25c0-8 7-9 7-13Z" fill="#fff" stroke="currentColor" stroke-width="1.4"/>
        <path d="M5 23Q9 21 15 23T25 23V48Q25 51 22 51H8Q5 51 5 48Z" fill="currentColor" opacity=".26"/>
        <rect x="8" y="2" width="14" height="5" rx="2" fill="currentColor"/>
        <path d="M8 27v19" stroke="white" opacity=".85" stroke-width="2" stroke-linecap="round"/>
        <path d="m10 36 3.5 4 7-8" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
      ).join('')}
      ${shown < full ? '<strong>+' + (full - shown) + '</strong>' : ''}
    </div>`
  }

  function renderMilkReservoir() {
    const container = document.getElementById('milk-bottles-container')
    const dual = state.bottleMode !== 'combined'
    const period = state.tankPeriod || 'daily'
    const capacity = capacityFor(period)
    const palette = {
      jerry: ['#42d6c4', '#99F6E4'],
      jonus: ['#ff913f', '#FED7AA'],
      combined: ['#9baeff', '#C7D2FE']
    }
    const metrics = roles.map((role) => {
      const reps =
        period === 'daily'
          ? state.records.find((r) => r.isToday && r.member === role).squeezeCount
          : period === 'weekly'
            ? state.weeklyHistory[role].squeeze.reduce((a, b) => a + b, 0)
            : state.allTimeBaseReps[role]
      return { role, reps, total: reps * state.rates[role] }
    })
    const cards = dual
      ? metrics
      : [
          {
            role: 'combined',
            reps: metrics[0].reps + metrics[1].reps,
            total: metrics[0].total + metrics[1].total
          }
        ]
    const key = JSON.stringify([dual, period, metrics, state.rates, names])
    if (container.dataset.state === key) return
    container.dataset.state = key
    const before = new Map(
      [...container.querySelectorAll('.bottle-card')].map((node) => [node.dataset.key, node.dataset])
    )
    container.className = 'grid grid-cols-1 gap-4 sensitive-val' + (dual ? ' md:grid-cols-2' : '')
    container.innerHTML = cards
      .map(({ role, total, reps }) => {
        const { current, pct, full } = bottleFill(total, capacity)
        const [accentColor, secondaryWaveColor] = palette[role]
        const id = role + '-' + period
        const old = before.get(id)
        const isPouring = old && total > Number(old.total)
        const label = dual ? escapeHtml(names[role]) : 'Combined Tank'
        const breakdown = dual
          ? reps + ' × ' + state.rates[role].toFixed(1) + ' mL'
          : metrics.map((m) => escapeHtml(names[m.role]) + ' ' + m.total.toFixed(1) + ' mL').join(' · ')
        return `<article class="bottle-card" data-key="${id}" data-total="${total}" data-full="${full}" data-current="${current}" data-level="${pct}" style="--accent:${accentColor};--tint:${secondaryWaveColor}">
        <div class="active-bottle" aria-label="Bottle ${full + 1}: ${current.toFixed(1)} of ${capacity} mL">
        ${buildMilkBottleSVG({ idPrefix: 'bottle-' + role, pct, accentColor, secondaryWaveColor, isPouring })}
        </div>
        <div class="bottle-stats">
          <div class="flex items-center justify-between gap-1"><h3>${label}</h3><span class="bottle-index">Bottle ${full + 1}</span></div>
          <div class="current-fill"><b>${current.toFixed(1)} mL</b> / ${capacity} mL</div>
          <p class="bottle-total">${total.toFixed(1)} mL total · ${full} full</p>
          <p class="bottle-note">${breakdown}</p>
          ${fullBottles(full, capacity)}
        </div>
      </article>`
      })
      .join('')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (const card of container.querySelectorAll('.bottle-card')) {
      const old = before.get(card.dataset.key)
      if (!old || Number(old.total) >= Number(card.dataset.total)) continue
      const pouring = card.querySelector('.milk-liquid-group')
      const rolled = old.full !== card.dataset.full
      if (rolled)
        card.querySelector('.rack').animate(
          [
            { opacity: 0.3, transform: 'translateX(-10px)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 600 }
        )
      pouring.animate(
        [
          { transform: 'translateY(' + (rolled ? 140 : (100 - Number(old.level)) * 1.4) + 'px)' },
          { transform: 'translateY(' + pouring.dataset.level + 'px)' }
        ],
        { duration: 850, easing: 'ease-out' }
      )
    }
  }
  function renderPlatformPills() {
    const container = document.getElementById('platform-pills')
    const isFirst = state.activeRole === 'jerry'
    const activeStyle = isFirst
      ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
      : 'bg-orange-500 text-white border-orange-500 shadow-2xs'

    container.innerHTML = state.platforms
      .map((plat, i) => {
        const selected = state.selectedPlatforms.includes(plat)
        return `
          <button type="button" onclick="togglePlatformByIndex(${i})"
            class="px-2.5 py-1 rounded-lg text-xs font-medium border transition ${selected ? activeStyle : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
            ${escapeHtml(plat)}
          </button>
        `
      })
      .join('')
  }

  function renderPkArena() {
    const jerryRec = state.records.find((r) => r.isToday && r.member === 'jerry')
    const jonusRec = state.records.find((r) => r.isToday && r.member === 'jonus')
    const dim = state.pkMetric || 'steps'

    let jVal = jerryRec.steps
    let lVal = jonusRec.steps
    let unit = 'steps'

    if (dim === 'squeeze') {
      jVal = jerryRec.squeezeCount
      lVal = jonusRec.squeezeCount
      unit = 'reps'
    } else if (dim === 'milk') {
      jVal = Number((jerryRec.squeezeCount * state.rates.jerry).toFixed(1))
      lVal = Number((jonusRec.squeezeCount * state.rates.jonus).toFixed(1))
      unit = 'mL'
    } else if (dim === 'gym') {
      jVal = jerryRec.gymMinutes
      lVal = jonusRec.gymMinutes
      unit = 'mins in gym'
    }

    document.getElementById('pk-jerry-primary').textContent = `${jVal.toLocaleString()} ${unit}`
    document.getElementById('pk-jerry-secondary').textContent =
      `${jerryRec.squeezeCount} reps · ${(jerryRec.squeezeCount * state.rates.jerry).toFixed(1)} mL · ${jerryRec.gymMinutes}m gym`

    document.getElementById('pk-jonus-primary').textContent = `${lVal.toLocaleString()} ${unit}`
    document.getElementById('pk-jonus-secondary').textContent =
      `${jonusRec.squeezeCount} reps · ${(jonusRec.squeezeCount * state.rates.jonus).toFixed(1)} mL · ${jonusRec.gymMinutes}m gym`

    const total = Math.max(0.1, jVal + lVal)
    const jerryPct = jVal === lVal ? 50 : (jVal / total) * 100
    document.getElementById('pk-bar-jerry').style.width = `${jerryPct}%`

    const rawDiff = Math.abs(jVal - lVal)
    const diff = dim === 'milk' ? rawDiff.toFixed(1) : rawDiff.toLocaleString()
    let badgeText = ''
    let badgeClass = ''

    if (jVal > lVal) {
      badgeText = `${names.jerry} leads by ${diff} ${unit} 🔥`
      badgeClass =
        'inline-block px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-700 border border-teal-200/70 sensitive-val'
    } else if (lVal > jVal) {
      badgeText = `${names.jonus} leads by ${diff} ${unit} 🏃`
      badgeClass =
        'inline-block px-3 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200/70 sensitive-val'
    } else {
      badgeText = `Tied at ${jVal.toLocaleString()} ${unit} ⚡`
      badgeClass =
        'inline-block px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-600 border border-indigo-200/70 sensitive-val'
    }

    const desktopBadge = document.getElementById('pk-lead-badge')
    const mobileBadge = document.getElementById('pk-lead-badge-mobile')
    desktopBadge.textContent = badgeText
    desktopBadge.className = badgeClass
    mobileBadge.textContent = badgeText
    mobileBadge.className = badgeClass.replace('text-xs', 'text-[11px]')
  }

  function renderStatusCards() {
    const jerryRec = state.records.find((r) => r.isToday && r.member === 'jerry')
    const jonusRec = state.records.find((r) => r.isToday && r.member === 'jonus')
    const circumference = 2 * Math.PI * 34

    // Member card
    document.getElementById('card-jerry-cooldown').textContent = `Cooldown: ${state.cooldowns.jerry}`
    document.getElementById('card-jerry-steps').textContent = jerryRec.steps.toLocaleString()
    document.getElementById('card-jerry-squeeze').textContent = jerryRec.squeezeCount
    document.getElementById('card-jerry-squeeze').nextElementSibling.textContent =
      jerryRec.squeezeCount === 1 ? 'rep' : 'reps'
    document.getElementById('card-jerry-milk-pill').textContent =
      `${(jerryRec.squeezeCount * state.rates.jerry).toFixed(1)} mL`
    document.getElementById('card-jerry-duration').textContent = `${jerryRec.durationMin} mins total`
    document.getElementById('card-jerry-gym').textContent = `${jerryRec.gymMinutes} / 60 mins`
    document.getElementById('bar-jerry-gym').style.width =
      `${Math.min(100, Math.round((jerryRec.gymMinutes / 60) * 100))}%`
    const jerryRatio = Math.min(1, jerryRec.steps / 10000)
    document.getElementById('ring-jerry').style.strokeDashoffset = circumference * (1 - jerryRatio)
    document.getElementById('jerry-goal-badge').classList.toggle('hidden', jerryRec.steps < 10000)
    document.getElementById('card-jerry-platforms').innerHTML = jerryRec.platformSessions
      .map(
        (ps) =>
          `<span class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-semibold border border-teal-200/60">${escapeHtml(ps.platform)} (${ps.mins}m)</span>`
      )
      .join('')

    // Member card
    document.getElementById('card-jonus-cooldown').textContent = `Cooldown: ${state.cooldowns.jonus}`
    document.getElementById('card-jonus-steps').textContent = jonusRec.steps.toLocaleString()
    document.getElementById('card-jonus-squeeze').textContent = jonusRec.squeezeCount
    document.getElementById('card-jonus-squeeze').nextElementSibling.textContent =
      jonusRec.squeezeCount === 1 ? 'rep' : 'reps'
    document.getElementById('card-jonus-milk-pill').textContent =
      `${(jonusRec.squeezeCount * state.rates.jonus).toFixed(1)} mL`
    document.getElementById('card-jonus-duration').textContent = `${jonusRec.durationMin} mins total`
    document.getElementById('card-jonus-gym').textContent = `${jonusRec.gymMinutes} / 60 mins`
    document.getElementById('bar-jonus-gym').style.width =
      `${Math.min(100, Math.round((jonusRec.gymMinutes / 60) * 100))}%`
    const jonusRatio = Math.min(1, jonusRec.steps / 10000)
    document.getElementById('ring-jonus').style.strokeDashoffset = circumference * (1 - jonusRatio)
    document.getElementById('jonus-goal-badge').classList.toggle('hidden', jonusRec.steps < 10000)
    document.getElementById('card-jonus-platforms').innerHTML = jonusRec.platformSessions
      .map(
        (ps) =>
          `<span class="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[10px] font-semibold border border-orange-200/60">${escapeHtml(ps.platform)} (${ps.mins}m)</span>`
      )
      .join('')
  }

  function renderMiniSparkline() {
    const jSeries = getMemberOutputSeries('jerry')
    const lSeries = getMemberOutputSeries('jonus')
    const days = state.weeklyHistory.days
    const w = 280,
      h = 76,
      padX = 14,
      padY = 12
    const allVals = [...jSeries, ...lSeries]
    const minV = Math.min(...allVals) * 0.9
    const maxV = Math.max(...allVals) * 1.05

    const mapPts = (arr) =>
      arr
        .map((v, i) => {
          const x = padX + (i / (arr.length - 1)) * (w - padX * 2)
          const y = h - padY - ((v - minV) / Math.max(1, maxV - minV)) * (h - padY * 2)
          return `${x.toFixed(1)},${y.toFixed(1)}`
        })
        .join(' ')

    document.getElementById('mini-sparkline-box').innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" class="w-full h-full overflow-visible">
          <polyline fill="none" stroke="#F97316" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${mapPts(lSeries)}" />
          <polyline fill="none" stroke="#0D9488" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${mapPts(jSeries)}" />
          ${days
            .map((d, i) => {
              const x = (padX + (i / (days.length - 1)) * (w - padX * 2)).toFixed(1)
              return `<text x="${x}" y="${h - 1}" text-anchor="middle" fill="#94A3B8" font-size="8" font-weight="600">${d}</text>`
            })
            .join('')}
        </svg>
      `
  }

  function renderTable() {
    const tbody = document.getElementById('shared-table-body')

    const filtered = visibleRows()
    if (!filtered.length) {
      tbody.innerHTML =
        '<tr><td colspan="9" class="p-6 text-center">No records yet. Save an entry to get started.</td></tr>'
      return
    }

    tbody.innerHTML = filtered
      .map((row) => {
        const isFirst = row.member === 'jerry'
        const isOwner = row.member === state.activeRole
        const milkVol = (row.squeezeCount * state.rates[row.member]).toFixed(1)
        const memberHtml = isFirst
          ? `<span class="inline-flex items-center gap-1.5 font-semibold text-teal-700"><span class="w-2 h-2 rounded-full bg-teal-500"></span>${escapeHtml(names.jerry)}</span>`
          : `<span class="inline-flex items-center gap-1.5 font-semibold text-orange-600"><span class="w-2 h-2 rounded-full bg-orange-500"></span>${escapeHtml(names.jonus)}</span>`

        const platTags = row.platformSessions
          .map(
            (ps) =>
              `<span class="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium mr-1 mb-0.5">${escapeHtml(ps.platform)}</span>`
          )
          .join('')

        const permissionTag = isOwner
          ? `<span class="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70">Editable</span>`
          : `<span class="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200/70">Read-Only</span>`

        const statusBadge =
          row.status.includes('Just Now') || row.status.includes('Live')
            ? `<span class="text-teal-700 font-semibold bg-teal-50 border border-teal-200/60 px-2 py-0.5 rounded-full text-[11px]">${row.status}</span>`
            : `<span class="text-slate-400 text-[11px] font-medium">${row.status}</span>`

        return `
          <tr class="hover:bg-slate-50/90 transition-colors">
            <td class="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">${row.dateLabel}</td>
            <td class="py-3 px-4 whitespace-nowrap">${memberHtml}</td>
            <td class="py-3 px-4 font-bold text-slate-800 whitespace-nowrap">${row.stepsRecorded ? row.steps.toLocaleString() : '—'}</td>
            <td class="py-3 px-4 font-bold ${isFirst ? 'text-teal-600' : 'text-orange-500'} whitespace-nowrap sensitive-val">${row.squeezeCount}</td>
            <td class="py-3 px-4 font-mono font-bold text-sky-700 whitespace-nowrap sensitive-val">${milkVol} mL</td>
            <td class="py-3 px-4 text-slate-600 font-medium whitespace-nowrap sensitive-val">${row.durationMin} mins</td>
            <td class="py-3 px-4 font-bold text-indigo-600 whitespace-nowrap">${row.gymMinutes} mins</td>
            <td class="py-3 px-4 sensitive-val">${platTags}</td>
            <td class="py-3 px-4 text-right whitespace-nowrap">${statusBadge}${permissionTag} <button class="account" onclick="details('${row.rawDate}','${row.member}')">${isOwner ? 'Edit' : 'View'}</button></td>
          </tr>
        `
      })
      .join('')
  }

  function renderAchievements() {
    const jToday = state.records.find((r) => r.isToday && r.member === 'jerry')
    const lToday = state.records.find((r) => r.isToday && r.member === 'jonus')

    // Determine dynamic daily title for a member
    const getDynamicTitle = (rec) => {
      if (!rec?.entries.length)
        return { label: 'Warming Up', icon: '⚡', style: 'bg-slate-100 text-slate-700 border-slate-200' }
      if (rec.steps >= 10000 && rec.gymMinutes >= 60) {
        return {
          label: 'Iron Will Spartan',
          icon: '🛡️',
          style: 'bg-indigo-50 text-indigo-700 border-indigo-200'
        }
      }
      if (rec.durationMin >= 30) {
        return {
          label: 'Marathon Edge Master',
          icon: '⏱️',
          style: 'bg-violet-50 text-violet-700 border-violet-200'
        }
      }
      if (rec.steps >= 8000 && rec.squeezeCount >= 2) {
        return { label: 'Balanced Athlete', icon: '⚖️', style: 'bg-teal-50 text-teal-700 border-teal-200' }
      }
      return { label: 'Steady Grinder', icon: '🔥', style: 'bg-amber-50 text-amber-700 border-amber-200' }
    }

    const jTitle = getDynamicTitle(jToday)
    const lTitle = getDynamicTitle(lToday)

    const titlesBar = document.getElementById('live-titles-bar')
    if (titlesBar) {
      titlesBar.innerHTML = `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-bold text-[11px] ${jTitle.style}">
            <span>${escapeHtml(names.jerry)}:</span>
            <span>${jTitle.icon} ${jTitle.label}</span>
          </span>
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border font-bold text-[11px] ${lTitle.style}">
            <span>${escapeHtml(names.jonus)}:</span>
            <span>${lTitle.icon} ${lTitle.label}</span>
          </span>
        `
    }

    // Compute milestone achievements across combined or individual telemetry
    const totalAllTimeMl = roles.reduce((sum, r) => sum + state.allTimeBaseReps[r] * state.rates[r], 0)

    const totals = new Map()
    for (const row of state.records) totals.set(row.rawDate, (totals.get(row.rawDate) || 0) + row.steps)
    const combinedTodaySteps = Math.max(...totals.values())
    const combinedTodayGym = (jToday ? jToday.gymMinutes : 0) + (lToday ? lToday.gymMinutes : 0)
    const maxSingleDayDur = Math.max(...state.records.map((r) => r.durationMin))
    const jUniquePlats = Math.max(
      ...state.records.filter((r) => r.member === 'jerry').map((r) => r.platformSessions.length)
    )
    const lUniquePlats = Math.max(
      ...state.records.filter((r) => r.member === 'jonus').map((r) => r.platformSessions.length)
    )

    const badges = [
      {
        id: 'spartan-duo',
        icon: '🏋️',
        title: 'Iron Will Spartans',
        desc: 'Combined roommate gym time hits 100+ mins today',
        progressText: `${combinedTodayGym} / 100 mins`,
        unlocked: combinedTodayGym >= 100,
        accent: 'indigo'
      },
      {
        id: 'edge-master',
        icon: '⏳',
        title: 'Marathon Edge Master',
        desc: 'Log 30+ cumulative Squeeze minutes in a single day',
        progressText: `${maxSingleDayDur} / 30 mins`,
        unlocked: maxSingleDayDur >= 30,
        accent: 'violet'
      },
      {
        id: 'dairy-titan',
        icon: '🥛',
        title: '250 mL Dairy Titan',
        desc: 'Reach 250+ mL combined All-Time reservoir volume',
        progressText: `${totalAllTimeMl.toFixed(1)} / 250 mL`,
        unlocked: totalAllTimeMl >= 250,
        accent: 'sky'
      },
      {
        id: '20k-step-club',
        icon: '👟',
        title: '20K Dormitory Stride',
        desc: 'Combined roommate step count exceeds 20,000 steps',
        progressText: `${combinedTodaySteps.toLocaleString()} / 20,000`,
        unlocked: combinedTodaySteps >= 20000,
        accent: 'teal'
      },
      {
        id: 'multi-platform',
        icon: '🌐',
        title: 'Omni-Channel Explorer',
        desc: 'Log sessions across 3+ distinct platforms in one day',
        progressText: `${Math.max(jUniquePlats, lUniquePlats)} / 3 sources`,
        unlocked: Math.max(jUniquePlats, lUniquePlats) >= 3,
        accent: 'amber'
      },
      {
        id: 'half-liter',
        icon: '🏆',
        title: '500 mL Half-Liter Legend',
        desc: 'Accumulate 500 mL combined roommate reservoir output',
        progressText: `${totalAllTimeMl.toFixed(1)} / 500 mL`,
        unlocked: totalAllTimeMl >= 500,
        accent: 'orange'
      }
    ]

    const unlockedCount = badges.filter((b) => b.unlocked).length
    const countPill = document.getElementById('achievement-count-pill')
    if (countPill) {
      countPill.textContent = `${unlockedCount} / ${badges.length} UNLOCKED`
    }

    const grid = document.getElementById('achievement-badges-grid')
    if (grid) {
      grid.innerHTML = badges
        .map((b) => {
          if (b.unlocked) {
            return `
              <div class="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50/70 via-white to-slate-50 border border-amber-300/70 flex items-start gap-3 shadow-2xs">
                <div class="w-10 h-10 rounded-xl bg-amber-100/90 border border-amber-200 flex items-center justify-center text-lg flex-shrink-0">
                  ${b.icon}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-center justify-between gap-1">
                    <h4 class="font-extrabold text-xs text-slate-900">${b.title}</h4>
                    <span class="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase tracking-wide flex-shrink-0">Unlocked</span>
                  </div>
                  <p class="text-[11px] text-slate-500 leading-snug mt-0.5">${b.desc}</p>
                  <div class="text-[10px] font-mono font-bold text-amber-700 mt-1.5">${b.progressText} ✓</div>
                </div>
              </div>
            `
          }
          return `
            <div class="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-start gap-3 opacity-75">
              <div class="w-10 h-10 rounded-xl bg-slate-200/70 border border-slate-300/60 flex items-center justify-center text-lg grayscale flex-shrink-0">
                ${b.icon}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-1">
                  <h4 class="font-bold text-xs text-slate-600">${b.title}</h4>
                  <span class="px-1.5 py-0.5 rounded-md bg-slate-200 text-slate-600 text-[9px] font-bold uppercase tracking-wide flex-shrink-0">Locked</span>
                </div>
                <p class="text-[11px] text-slate-400 leading-snug mt-0.5">${b.desc}</p>
                <div class="text-[10px] font-mono font-semibold text-slate-500 mt-1.5">Progress: ${b.progressText}</div>
              </div>
            </div>
          `
        })
        .join('')
    }
  }

  function renderRechargeAndHeatmap() {
    const rechargeChartEl = document.getElementById('math-recharge-chart')
    const rechargeCardsEl = document.getElementById('math-recharge-cards')
    const heatmapEl = document.getElementById('math-circadian-heatmap')
    const heatmapFooterEl = document.getElementById('math-circadian-footer')
    const overlapBadgeEl = document.getElementById('circadian-overlap-badge')

    if (!rechargeChartEl || !heatmapEl) return

    // 1. Exponential Recharge Model: V(t) = Vmax * (1 - exp(-k * t)), tau = 4.2h => k = 1/4.2
    const tau = 4.2
    const k = 1 / tau

    const jHours = state.cooldownHours.jerry ?? 0,
      lHours = state.cooldownHours.jonus ?? 0

    const jPct = Math.min(99.9, (1 - Math.exp(-k * jHours)) * 100)
    const lPct = Math.min(99.9, (1 - Math.exp(-k * lHours)) * 100)

    const cw = 320,
      ch = 148,
      padL = 32,
      padR = 14,
      padT = 14,
      padB = 24
    const maxT = 12 // 0 to 12 hours window
    const mapCurveX = (t) => padL + (t / maxT) * (cw - padL - padR)
    const mapCurveY = (pct) => ch - padB - (pct / 100) * (ch - padT - padB)

    const curvePoints = []
    for (let t = 0; t <= maxT; t += 0.4) {
      const pct = (1 - Math.exp(-k * t)) * 100
      curvePoints.push(`${mapCurveX(t).toFixed(1)},${mapCurveY(pct).toFixed(1)}`)
    }

    const jCx = mapCurveX(Math.min(maxT, jHours)).toFixed(1)
    const jCy = mapCurveY(jPct).toFixed(1)
    const lCx = mapCurveX(Math.min(maxT, lHours)).toFixed(1)
    const lCy = mapCurveY(lPct).toFixed(1)

    rechargeChartEl.innerHTML = `
        <svg viewBox="0 0 ${cw} ${ch}" class="w-full h-full overflow-visible">
          <!-- Horizontal percentage guides -->
          ${[0, 50, 100]
            .map((p) => {
              const y = mapCurveY(p).toFixed(1)
              return `
              <line x1="${padL}" y1="${y}" x2="${cw - padR}" y2="${y}" stroke="#E2E8F0" stroke-dasharray="3 3" stroke-width="1" />
              <text x="${padL - 5}" y="${Number(y) + 3}" text-anchor="end" fill="#94A3B8" font-size="8.5" font-family="monospace">${p}%</text>
            `
            })
            .join('')}

          <!-- X-axis hour ticks -->
          ${[0, 3, 6, 9, 12]
            .map((hr) => {
              const x = mapCurveX(hr).toFixed(1)
              return `<text x="${x}" y="${ch - 6}" text-anchor="middle" fill="#94A3B8" font-size="8.5" font-family="monospace">${hr}h</text>`
            })
            .join('')}

          <!-- Exponential Recharge Curve -->
          <polyline fill="none" stroke="#10B981" stroke-width="2.4" stroke-linecap="round" points="${curvePoints.join(' ')}" />

          <g opacity="${state.cooldownHours.jerry == null ? 0 : 1}">
          <line x1="${jCx}" y1="${jCy}" x2="${jCx}" y2="${ch - padB}" stroke="#0D9488" stroke-dasharray="2 2" stroke-width="1.2" />
          <circle cx="${jCx}" cy="${jCy}" r="5" fill="#0D9488" stroke="#FFFFFF" stroke-width="1.5" />
          <text x="${jCx}" y="${Math.max(11, Number(jCy) - 8)}" text-anchor="middle" fill="#0F766E" font-size="8.5" font-weight="800">${escapeHtml(initials('jerry'))} (${jPct.toFixed(0)}%)</text>

          </g><g opacity="${state.cooldownHours.jonus == null ? 0 : 1}">
          <line x1="${lCx}" y1="${lCy}" x2="${lCx}" y2="${ch - padB}" stroke="#F97316" stroke-dasharray="2 2" stroke-width="1.2" />
          <circle cx="${lCx}" cy="${lCy}" r="5" fill="#F97316" stroke="#FFFFFF" stroke-width="1.5" />
          <text x="${lCx}" y="${Math.max(11, Number(lCy) - 8)}" text-anchor="middle" fill="#C2410C" font-size="8.5" font-weight="800">${escapeHtml(initials('jonus'))} (${lPct.toFixed(0)}%)</text>
        </g></svg>
      `

    rechargeCardsEl.innerHTML = `
        <div class="p-2.5 rounded-xl bg-teal-50/70 border border-teal-200/70">
          <div class="flex items-center justify-between text-[10px] font-bold text-teal-800">
            <span>${escapeHtml(names.jerry)} Reserve</span>
            <span>${jHours.toFixed(1)}h elapsed</span>
          </div>
          <div class="mt-1 flex items-baseline justify-between font-mono">
            <span class="text-base font-extrabold text-teal-700">${jPct.toFixed(0)}%</span>
            <span class="text-[11px] font-semibold text-teal-600">~${((jPct / 100) * state.rates.jerry).toFixed(2)} mL</span>
          </div>
        </div>
        <div class="p-2.5 rounded-xl bg-orange-50/70 border border-orange-200/70">
          <div class="flex items-center justify-between text-[10px] font-bold text-orange-800">
            <span>${escapeHtml(names.jonus)} Reserve</span>
            <span>${lHours.toFixed(1)}h elapsed</span>
          </div>
          <div class="mt-1 flex items-baseline justify-between font-mono">
            <span class="text-base font-extrabold text-orange-600">${lPct.toFixed(0)}%</span>
            <span class="text-[11px] font-semibold text-orange-600">~${((lPct / 100) * state.rates.jonus).toFixed(2)} mL</span>
          </div>
        </div>
      `

    roles.forEach((role, i) => {
      if (state.cooldownHours[role] == null)
        rechargeCardsEl.children[i].textContent = names[role] + ' · No session yet'
    })
    const jHoursArr = state.circadianHours.jerry,
      lHoursArr = state.circadianHours.jonus

    const maxCell = Math.max(1, ...jHoursArr, ...lHoursArr)

    const buildHeatRow = (label, badgeClass, arr, palette) => {
      const cells = arr
        .map((count, hr) => {
          const intensity = count / maxCell
          let bgStyle = 'bg-slate-100 text-slate-400'
          if (count > 0) {
            if (palette === 'teal') {
              bgStyle =
                intensity >= 0.75
                  ? 'bg-teal-600 text-white font-extrabold'
                  : intensity >= 0.4
                    ? 'bg-teal-400 text-white font-bold'
                    : 'bg-teal-200 text-teal-900 font-semibold'
            } else {
              bgStyle =
                intensity >= 0.75
                  ? 'bg-orange-500 text-white font-extrabold'
                  : intensity >= 0.4
                    ? 'bg-orange-400 text-white font-bold'
                    : 'bg-orange-200 text-orange-900 font-semibold'
            }
          }
          const hrLabel = String(hr).padStart(2, '0')
          return `
            <div title="${label} @ ${hrLabel}:00 — ${count} session(s)"
                 class="h-7 rounded-md flex flex-col items-center justify-center text-[9px] font-mono transition-transform hover:scale-110 cursor-default ${bgStyle}">
              <span>${count > 0 ? count : '·'}</span>
            </div>
          `
        })
        .join('')

      return `
          <div class="space-y-1">
            <div class="flex items-center justify-between text-[11px]">
              <span class="font-bold ${badgeClass}">${label}</span>
              <span class="text-[10px] text-slate-400 font-mono">Total: ${arr.reduce((a, b) => a + b, 0)} sessions</span>
            </div>
            <div class="grid gap-0.5" style="grid-template-columns: repeat(24, minmax(0, 1fr));">
              ${cells}
            </div>
          </div>
        `
    }

    const hourAxisLabels = Array.from({ length: 24 }, (_, hr) => {
      const show = hr % 3 === 0
      return `<div class="text-center text-[8.5px] font-mono text-slate-400">${show ? String(hr).padStart(2, '0') : ''}</div>`
    }).join('')

    heatmapEl.innerHTML = `
        ${buildHeatRow(escapeHtml(names.jerry), 'text-teal-700', jHoursArr, 'teal')}
        ${buildHeatRow(escapeHtml(names.jonus), 'text-orange-600', lHoursArr, 'orange')}
        <div class="grid gap-0.5 pt-0.5" style="grid-template-columns: repeat(24, minmax(0, 1fr));">
          ${hourAxisLabels}
        </div>
      `

    // Calculate Cosine Similarity for Circadian Overlap & Peak Hours
    let dot = 0,
      magJ = 0,
      magL = 0
    let jPeakHr = 0,
      lPeakHr = 0
    for (let i = 0; i < 24; i++) {
      dot += jHoursArr[i] * lHoursArr[i]
      magJ += jHoursArr[i] * jHoursArr[i]
      magL += lHoursArr[i] * lHoursArr[i]
      if (jHoursArr[i] > jHoursArr[jPeakHr]) jPeakHr = i
      if (lHoursArr[i] > lHoursArr[lPeakHr]) lPeakHr = i
    }
    const overlapPct =
      magJ === 0 || magL === 0 ? 0 : Math.round((dot / (Math.sqrt(magJ) * Math.sqrt(magL))) * 100)
    if (overlapBadgeEl) {
      overlapBadgeEl.textContent = `Schedule Overlap: ${overlapPct}%`
    }
    if (!magJ || !magL) {
      overlapBadgeEl.textContent = 'Overlap pending'
      heatmapFooterEl.textContent = 'Log a session for each member to compare schedules.'
    } else if (heatmapFooterEl) {
      heatmapFooterEl.innerHTML = `
          <span>${escapeHtml(names.jerry)} Peak Window: <strong class="text-teal-700 font-mono">${String(jPeakHr).padStart(2, '0')}:00–${String((jPeakHr + 1) % 24).padStart(2, '0')}:00</strong></span>
          <span>${escapeHtml(names.jonus)} Peak Window: <strong class="text-orange-600 font-mono">${String(lPeakHr).padStart(2, '0')}:00–${String((lPeakHr + 1) % 24).padStart(2, '0')}:00</strong></span>
        `
    }
  }

  function renderMathAnalysis() {
    const jHist = state.weeklyHistory.jerry
    const lHist = state.weeklyHistory.jonus
    const jOut = getMemberOutputSeries('jerry')
    const lOut = getMemberOutputSeries('jonus')
    renderRechargeAndHeatmap()

    // 1. Render 4 KPI Formula Cards
    const jAvgOutput = jOut.at(-1)
    const lAvgOutput = lOut.at(-1)

    const jTotalReps = jHist.squeeze.reduce((a, b) => a + b, 0)
    const lTotalReps = lHist.squeeze.reduce((a, b) => a + b, 0)
    const jTotalDur = jHist.duration.reduce((a, b) => a + b, 0)
    const lTotalDur = lHist.duration.reduce((a, b) => a + b, 0)

    const jAvgDurPerRep = jTotalReps > 0 ? jTotalDur / jTotalReps : 0
    const lAvgDurPerRep = lTotalReps > 0 ? lTotalDur / lTotalReps : 0

    const jGymMean = calcMean(jHist.gym)
    const lGymMean = calcMean(lHist.gym)

    const jConsist = calcConsistencyScore(jOut)
    const lConsist = calcConsistencyScore(lOut)

    const kpiContainer = document.getElementById('math-kpi-cards')
    if (kpiContainer) {
      kpiContainer.innerHTML = `
          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Today’s Output Index</span>
              <span class="font-mono text-indigo-600">S = Σwᵢxᵢ</span>
            </div>
            <div class="flex items-baseline justify-between font-mono pt-0.5">
              <div>
                <div class="text-xs font-bold text-teal-600">${escapeHtml(names.jerry)}</div>
                <div class="text-lg font-extrabold text-slate-900">${jAvgOutput.toFixed(1)}</div>
              </div>
              <div class="text-right">
                <div class="text-xs font-bold text-orange-500">${escapeHtml(names.jonus)}</div>
                <div class="text-lg font-extrabold text-slate-900">${lAvgOutput.toFixed(1)}</div>
              </div>
            </div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Avg Session Length</span>
              <span class="font-mono text-indigo-600">μ = Σt / N</span>
            </div>
            <div class="flex items-baseline justify-between font-mono pt-0.5">
              <div>
                <div class="text-xs font-bold text-teal-600">${escapeHtml(names.jerry)}</div>
                <div class="text-lg font-extrabold text-slate-900">${jAvgDurPerRep.toFixed(1)}m</div>
              </div>
              <div class="text-right">
                <div class="text-xs font-bold text-orange-500">${escapeHtml(names.jonus)}</div>
                <div class="text-lg font-extrabold text-slate-900">${lAvgDurPerRep.toFixed(1)}m</div>
              </div>
            </div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Daily Gym Mean</span>
              <span class="font-mono text-indigo-600">μ_gym (7d)</span>
            </div>
            <div class="flex items-baseline justify-between font-mono pt-0.5">
              <div>
                <div class="text-xs font-bold text-teal-600">${escapeHtml(names.jerry)}</div>
                <div class="text-lg font-extrabold text-slate-900">${jGymMean.toFixed(0)}m</div>
              </div>
              <div class="text-right">
                <div class="text-xs font-bold text-orange-500">${escapeHtml(names.jonus)}</div>
                <div class="text-lg font-extrabold text-slate-900">${lGymMean.toFixed(0)}m</div>
              </div>
            </div>
          </div>

          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>7-Day Consistency</span>
              <span class="font-mono text-indigo-600">1 − σ/μ</span>
            </div>
            <div class="flex items-baseline justify-between font-mono pt-0.5">
              <div>
                <div class="text-xs font-bold text-teal-600">${escapeHtml(names.jerry)}</div>
                <div class="text-lg font-extrabold text-slate-900">${jConsist.toFixed(1)}%</div>
              </div>
              <div class="text-right">
                <div class="text-xs font-bold text-orange-500">${escapeHtml(names.jonus)}</div>
                <div class="text-lg font-extrabold text-slate-900">${lConsist.toFixed(1)}%</div>
              </div>
            </div>
          </div>
        `
    }

    // 2. Interactive OLS Linear Regression & Scatter Plot
    const regXKey = state.regX || 'duration'
    const regYKey = state.regY || 'nextSteps'

    const validPair = (p) => p[regYKey] !== null
    const jp = state.pairs.jerry.filter(validPair),
      lp = state.pairs.jonus.filter(validPair)
    const jX = jp.map((p) => p[regXKey]),
      lX = lp.map((p) => p[regXKey]),
      jY = jp.map((p) => p[regYKey]),
      lY = lp.map((p) => p[regYKey])

    const allX = [...jX, ...lX]
    const allY = [...jY, ...lY]
    document.getElementById('sample-size').textContent = allX.length + ' matched day pairs'
    const reg = calcOLSRegression(allX, allY)

    const scatterEl = document.getElementById('math-scatter-chart')
    const ready = new Set(allX).size > 1 && new Set(allY).size > 1
    if (ready) {
      const sw = 440,
        sh = 210,
        padL = 46,
        padR = 20,
        padT = 18,
        padB = 30
      const minX = Math.max(0, Math.min(...allX) * 0.85)
      const maxX = Math.max(...allX) * 1.1 + 1
      const minY = Math.max(0, Math.min(...allY) * 0.85)
      const maxY = Math.max(...allY) * 1.1 + 1

      const mapSX = (v) => padL + ((v - minX) / Math.max(1, maxX - minX)) * (sw - padL - padR)
      const mapSY = (v) => sh - padB - ((v - minY) / Math.max(1, maxY - minY)) * (sh - padT - padB)

      const lineX1 = minX
      const lineY1 = Math.max(minY, Math.min(maxY, reg.m * lineX1 + reg.b))
      const lineX2 = maxX
      const lineY2 = Math.max(minY, Math.min(maxY, reg.m * lineX2 + reg.b))

      const yMid = (minY + maxY) / 2
      const xMid = (minX + maxX) / 2

      scatterEl.innerHTML = `
          <svg viewBox="0 0 ${sw} ${sh}" class="w-full h-full overflow-visible">
            <!-- Gridlines -->
            <line x1="${padL}" y1="${padT}" x2="${sw - padR}" y2="${padT}" stroke="#E2E8F0" stroke-dasharray="3 3" />
            <line x1="${padL}" y1="${mapSY(yMid).toFixed(1)}" x2="${sw - padR}" y2="${mapSY(yMid).toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="3 3" />
            <line x1="${padL}" y1="${sh - padB}" x2="${sw - padR}" y2="${sh - padB}" stroke="#CBD5E1" stroke-width="1.2" />
            <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${sh - padB}" stroke="#CBD5E1" stroke-width="1.2" />

            <!-- Y Axis Labels -->
            <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" fill="#94A3B8" font-size="9" font-family="monospace">${Math.round(maxY).toLocaleString()}</text>
            <text x="${padL - 6}" y="${mapSY(yMid).toFixed(1)}" text-anchor="end" fill="#94A3B8" font-size="9" font-family="monospace">${Math.round(yMid).toLocaleString()}</text>
            <text x="${padL - 6}" y="${sh - padB}" text-anchor="end" fill="#94A3B8" font-size="9" font-family="monospace">${Math.round(minY).toLocaleString()}</text>

            <!-- X Axis Labels -->
            <text x="${padL}" y="${sh - 10}" text-anchor="middle" fill="#94A3B8" font-size="9" font-family="monospace">${minX.toFixed(0)}</text>
            <text x="${mapSX(xMid).toFixed(1)}" y="${sh - 10}" text-anchor="middle" fill="#94A3B8" font-size="9" font-family="monospace">${xMid.toFixed(0)}</text>
            <text x="${sw - padR}" y="${sh - 10}" text-anchor="end" fill="#94A3B8" font-size="9" font-family="monospace">${maxX.toFixed(0)}</text>

            <!-- OLS Best-Fit Trendline -->
            <line x1="${mapSX(lineX1).toFixed(1)}" y1="${mapSY(lineY1).toFixed(1)}"
                  x2="${mapSX(lineX2).toFixed(1)}" y2="${mapSY(lineY2).toFixed(1)}"
                  stroke="#6366F1" stroke-width="2" stroke-dasharray="5 4" />

            <!-- Member data -->
            ${jX
              .map(
                (xv, idx) => `
              <circle cx="${mapSX(xv).toFixed(1)}" cy="${mapSY(jY[idx]).toFixed(1)}" r="5" fill="#0D9488" stroke="#FFFFFF" stroke-width="1.5" opacity="0.9">
                <title>${escapeHtml(names.jerry)} (${jp[idx].day}): X=${xv}, Y=${jY[idx]}</title>
              </circle>
            `
              )
              .join('')}

            <!-- Member data -->
            ${lX
              .map(
                (xv, idx) => `
              <circle cx="${mapSX(xv).toFixed(1)}" cy="${mapSY(lY[idx]).toFixed(1)}" r="5" fill="#F97316" stroke="#FFFFFF" stroke-width="1.5" opacity="0.9">
                <title>${escapeHtml(names.jonus)} (${lp[idx].day}): X=${xv}, Y=${lY[idx]}</title>
              </circle>
            `
              )
              .join('')}
          </svg>
        `
    }

    const regStatsEl = document.getElementById('math-regression-stats')
    if (regStatsEl) {
      const sign = reg.b >= 0 ? '+' : '−'
      regStatsEl.innerHTML = `
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">OLS Regression Line</div>
            <div class="text-xs font-mono font-extrabold text-slate-900">
              ŷ = ${reg.m.toFixed(2)}x ${sign} ${Math.abs(reg.b).toFixed(1)}
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-400">Pearson r</div>
              <div class="text-sm font-mono font-extrabold text-indigo-600">${reg.r.toFixed(3)}</div>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div class="text-[10px] font-bold text-slate-400">Det. R²</div>
              <div class="text-sm font-mono font-extrabold text-violet-600">${(reg.r2 * 100).toFixed(1)}%</div>
            </div>
          </div>
        `
    }

    const insightEl = document.getElementById('math-quant-insight')
    if (insightEl) {
      if (!ready) {
        scatterEl.textContent = 'Waiting for consecutive days with varying values.'
        regStatsEl.textContent = ''
      }
      insightEl.textContent =
        allX.length +
        ' matched day pairs · ' +
        (ready ? 'Correlation does not establish causation.' : 'More data needed.')
    }

    // 3. Platform Breakdown & Avg Duration Comparison
    const platChartEl = document.getElementById('math-platform-chart')
    if (platChartEl) {
      const allPlatformKeys = Array.from(
        new Set([
          ...Object.keys(state.platformStats.jerry || {}),
          ...Object.keys(state.platformStats.jonus || {})
        ])
      )

      const rows = allPlatformKeys.map((plat) => {
        const jStat = (state.platformStats.jerry && state.platformStats.jerry[plat]) || {
          totalMins: 0,
          reps: 0
        }
        const lStat = (state.platformStats.jonus && state.platformStats.jonus[plat]) || {
          totalMins: 0,
          reps: 0
        }
        const jAvg = jStat.reps > 0 ? jStat.totalMins / jStat.reps : 0
        const lAvg = lStat.reps > 0 ? lStat.totalMins / lStat.reps : 0
        return { plat, jAvg, lAvg, jReps: jStat.reps, lReps: lStat.reps }
      })

      const maxAvg = Math.max(25, ...rows.map((r) => Math.max(r.jAvg, r.lAvg)))

      platChartEl.innerHTML = !rows.length
        ? 'Add a source to a session to see the breakdown.'
        : rows
            .map((r) => {
              const jPct = Math.min(100, (r.jAvg / maxAvg) * 100)
              const lPct = Math.min(100, (r.lAvg / maxAvg) * 100)
              return `
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-700">${escapeHtml(r.plat)}</span>
                <span class="text-[11px] font-mono text-slate-500">
                  ${escapeHtml(names.jerry)}: ${r.jAvg.toFixed(1)}m (${r.jReps}x) · ${escapeHtml(names.jonus)}: ${r.lAvg.toFixed(1)}m (${r.lReps}x)
                </span>
              </div>
              <div class="space-y-1">
                <div class="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div class="h-full bg-teal-500 rounded-full" style="width: ${jPct.toFixed(1)}%"></div>
                </div>
                <div class="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div class="h-full bg-orange-500 rounded-full" style="width: ${lPct.toFixed(1)}%"></div>
                </div>
              </div>
            </div>
          `
            })
            .join('')
    }

    // 4. 30-Day Linear Pace Projection Table
    const projTbody = document.getElementById('math-projection-tbody')
    if (projTbody) {
      const jSteps30 = Math.round(calcMean(jHist.steps) * 30)
      const lSteps30 = Math.round(calcMean(lHist.steps) * 30)

      const jReps30 = Math.round(calcMean(jHist.squeeze) * 30)
      const lReps30 = Math.round(calcMean(lHist.squeeze) * 30)

      const jMilk30 = (jReps30 * state.rates.jerry).toFixed(1)
      const lMilk30 = (lReps30 * state.rates.jonus).toFixed(1)

      const jDur30 = Math.round(calcMean(jHist.duration) * 30)
      const lDur30 = Math.round(calcMean(lHist.duration) * 30)

      const jGym30 = Math.round(calcMean(jHist.gym) * 30)
      const lGym30 = Math.round(calcMean(lHist.gym) * 30)

      const projRows = [
        { label: 'Total Steps', j: jSteps30.toLocaleString(), l: lSteps30.toLocaleString() },
        { label: 'Squeeze Reps', j: `${jReps30} reps`, l: `${lReps30} reps` },
        { label: 'Milk Reservoir', j: `${jMilk30} mL`, l: `${lMilk30} mL` },
        { label: 'Session Time', j: `${jDur30} mins`, l: `${lDur30} mins` },
        { label: 'Gym Volume', j: `${(jGym30 / 60).toFixed(1)} hrs`, l: `${(lGym30 / 60).toFixed(1)} hrs` }
      ]

      projTbody.innerHTML = projRows
        .map(
          (pr) => `
          <tr class="hover:bg-slate-50">
            <td class="py-2.5 px-4 font-sans font-semibold text-slate-700">${pr.label}</td>
            <td class="py-2.5 px-3 font-bold text-teal-700">${pr.j}</td>
            <td class="py-2.5 px-3 font-bold text-orange-600">${pr.l}</td>
          </tr>
        `
        )
        .join('')
    }
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container')
    if (!container) return

    const styles = {
      success: 'bg-slate-900 text-white border-teal-500/50',
      warning: 'bg-amber-950 text-amber-50 border-amber-500/50',
      info: 'bg-slate-800 text-white border-slate-700'
    }

    const toast = document.createElement('div')
    toast.className = `pointer-events-auto px-3.5 py-2.5 rounded-xl border shadow-lg text-xs font-semibold flex items-center justify-between gap-2 animate-slide-in ${styles[type] || styles.info}`
    toast.textContent = message
    container.replaceChildren(toast)

    setTimeout(() => {
      toast.style.opacity = '0'
      toast.style.transform = 'translateY(-6px)'
      toast.style.transition = 'all 0.25s ease'
      setTimeout(() => toast.remove(), 260)
    }, 2800)
  }

  function scrollToSection(id) {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  Object.assign(window, {
    switchWorkspaceView,
    toggleStealthMode,
    toggleTimer,
    resetTimer,
    useTimerDuration,
    incrementInput,
    setInput,
    toggleCustomPlatformBox,
    addCustomPlatform,
    togglePlatformByIndex,
    setBottleMode,
    setTankPeriod,
    setPkMetric,
    setTableFilter,
    updateRegressionAxes,
    scrollToSection
  })
  return {
    resumeTimer,
    renderAll,
    showToast,

    renderPlatformPills,
    scrollToSection,
    updateBottleControlUI
  }
}
