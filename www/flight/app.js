import { airfoil, windTunnel, sailForces, sailboat, submarine, balloon, buoys, bearing, depths, clamp,
  stepWing, stepBoat, stepSub, stepBalloon, tack, steer, layer, subGuide, balloonGuide, releaseHeight } from './flight-core.js'
import { studio } from './studio.js'
import { panel } from './ui.js'
import { createAudio } from './audio.js'
import { wing } from './stations/wing.js'
import { boat } from './stations/boat.js'
import { sub } from './stations/sub.js'
import { balloon as sky } from './stations/balloon.js'

const $ = selector => document.querySelector(selector)
const audio = createAudio()
const stations = {
  wing: { name:['机翼升力台', 'Lift bench'], initial:windTunnel, build:wing, step:stepWing },
  boat: { name:['逆风航行池', 'Sailing basin'], initial:sailboat, build:boat, step:stepBoat },
  sub: { name:['透明压载舱', 'Ballast tanks'], initial:submarine, build:sub, step:(s, dt, v) => stepSub(s, v, dt) },
  balloon: { name:['灯塔小岛', 'Lighthouse Island'], initial:balloon, build:sky, step:(s, dt, v) => stepBalloon(s, v, dt) },
}
let language = new URL(location.href).searchParams.get('lang'), muted = false
try {
  if (!['zh', 'en'].includes(language)) language = localStorage.getItem('lucca-lang')
  muted = localStorage.getItem('flight-muted') === 'true'
} catch { /* Switches work without storage. */ }
const t = (zh, en) => language === 'en' ? en : zh
const states = new Map()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let id, state, updatePanel, grab
let lifted = false
let held = 0, pulse = 0, remaining = 0, last = 0, time = 0, dirty = true
const stage = studio($('#stage'), gesture, () => { dirty = true })

function stop() {
  held = pulse = remaining = last = 0
  grab = null
  audio.stream('', 0)
  dirty = true
}
function press(sign) {
  if (held === sign) return
  held = pulse = sign
  remaining = id === 'sub' ? .34 : .48
  audio.click()
  dirty = true
}
function release(sign) {
  if (sign === held) held = 0
  dirty = true
}
function change(key, value) {
  if (key === 'tack') {
    state = state.mark === buoys.length ? sailboat() : tack(state)
  } else if (key === 'heading') {
    state = steer(state, value)
  } else if (key === 'target') {
    state = { ...state, target:value, hover:0, done:false }
  } else {
    state = { ...state, [key]:value }
  }
  audio.click()
  dirty = true
}
function gesture({ phase, x, y, dx, dy, distance, water, buoy }) {
  if (phase === 'start') grab = { ...state }
  if (!grab) return
  if (id === 'wing') {
    if (phase === 'cancel') { grab = null; return }
    if (!grab.axis && distance >= 8) grab.axis = Math.abs(dx) > Math.abs(dy) ? 'speed' : 'angle'
    if (grab.axis) {
      if (grab.axis === 'speed') state.speed = clamp(Math.round(grab.speed + dx * 42), 0, 30)
      else state.angle = clamp(Math.round(grab.angle - dy * 70), -8, 26)
    } else if (phase === 'end') {
      if (x < .28) change('speed', state.speed >= 30 ? 0 : Math.min(30, state.speed + 5))
      else change('camber', (state.camber + 1) % 3)
    }
  } else if (id === 'boat' && phase === 'end' && state.mark < buoys.length) {
    const mark = buoys[state.mark]
    const hit = buoy === undefined ? Math.hypot(mark[0] - water[0], mark[1] - water[1]) < 1.06 : buoy === state.mark
    const aim = hit ? mark : water
    change('heading', bearing(state, ...aim))
  } else if (id === 'sub' || id === 'balloon') {
    if (phase === 'start' || phase === 'move') {
      const startUp = id === 'balloon' ? !grab.altitude || y < .5 : grab.depth > 0 && y < .5
      const up = Math.abs(dy) > .04 ? dy < 0 : startUp
      press(up === (id === 'balloon') ? 1 : -1)
    } else release(held)
  }
  if (phase === 'end' || phase === 'cancel') grab = null
  dirty = true
}

function feedback() {
  const s = state
  if (id === 'wing') {
    const f = airfoil(s)
    if (f.stalled) return [t('失速', 'Stall'), 'warn', t('把翼头往下拉一点。', 'Drag the nose down a little.')]
    if (f.airborne) return [t('起飞', 'Lift-off'), 'good', t('向上拖机翼，看看烟线怎么变。', 'Tilt up and watch the smoke.')]
    if (s.speed >= 20) return [t('待起飞', 'Ready'), '', t('向上拖机翼，抬起翼头。', 'Drag up to raise the nose.')]
    return [t('待起飞', 'Ready'), '', t('把风速推到 20，吹起机翼！', 'Slide the wind to 20 m/s!')]
  }
  if (id === 'boat') {
    const f = sailForces(s)
    if (s.mark === buoys.length) return [t('到达终点', 'Finish!'), 'win', t('你走出了「之」字！', 'You sailed a zigzag!')]
    const count = s.mark + ' / ' + buoys.length
    if (s.blocked) return [count, 'warn', t('碰到池边啦，点水面转弯。', 'Tap the water to turn away from the edge.')]
    if (f.noGo) return [t('顶风', 'Headwind'), 'warn', t('点换舷，让船头偏一点。', 'Tack away from the wind.')]
    if (!f.drive) return [count, 'warn', t('把帆角调到 24° 试试。', 'Try a sail trim of 24°.')]
    return [count, s.mark ? 'good' : '', t('点发光的浮标，向它航行！', 'Tap the glowing buoy to sail to it!')]
  }
  if (id === 'sub') {
    const d = s.depth.toFixed(1) + ' m'
    const action = subGuide(s)
    if (action === 'done') return [d, 'win', t('悬停成功！换个目标吧。', 'You hovered! Try the other target.')]
    if (action === 'hover') return [d, 'good', t('正在悬停', 'Hovering'), s.hover.toFixed(1) + ' / 2 s']
    if (action === 'release') return [d, 'good', t('松手，等两秒！', 'Let go and wait 2 seconds!')]
    return [d, '', action === 'dive' ? t('按住注水，绿灯亮就松手。', 'Hold Dive. Let go on green.') :
      t('按住吹气，绿灯亮就松手。', 'Hold Rise. Let go on green.')]
  }
  const action = balloonGuide(s)
  if (action === 'safe') return [t('着陆成功', 'Landed!'), 'win', t('到达灯塔小岛！', 'You reached the lighthouse!')]
  if (action === 'past') return [t('飞过了', 'Too far'), 'warn', t('点重置，下次早点排气。', 'Reset and vent a little sooner.')]
  if (s.landing) return [t('再试一次', 'Try again'), 'warn', action === 'hard' ?
    t('下次快落地时，松开排气阀。', 'Next time, release Vent sooner.') : t('按重置，再飞一次。', 'Tap reset for another flight.')]
  const level = layer(s.altitude).id
  const side = { low:t('← 东风', '← E'), mid:t('静风', 'Calm'), high:t('西风 →', 'W →') }
  if (action === 'brake') return [side[level], 'warn', t('快松开排气阀！', 'Release Vent now!')]
  if (action === 'release') return [side[level], 'good', t('松手，轻轻落地。', 'Let go for a soft landing.')]
  if (action === 'vent') return [side[level], 'good',
    t(`按住排气，降到 ${releaseHeight} 米松手。`, `Hold Vent. Let go at ${releaseHeight} m.`)]
  return [side[level], '', level === 'high' ? t('继续烧火，等绿灯亮！', 'Keep heating until the light turns green!') :
    t('按住烧火，升到西风层！', 'Hold Heat to reach the west wind!')]
}

function controls() {
  const title = t(...stations[id].name)
  $('#title').textContent = title
  $('#reset').title = id === 'balloon' ? t('重置航程', 'Reset flight') : t('重置', 'Reset')
  $('#stage canvas').setAttribute('aria-label', title)
  updatePanel = panel(id, t, change, press, release)
  display(0)
  dirty = true
}
function mount(next) {
  stop()
  if (id) states.set(id, state)
  id = Object.hasOwn(stations, next) ? next : 'wing'
  state = states.get(id) ?? stations[id].initial()
  lifted = id === 'wing' && airfoil(state).airborne
  $('article').dataset.station = id
  for (const tab of document.querySelectorAll('nav button')) tab.setAttribute('aria-pressed', tab.dataset.station === id)
  for (const guide of document.querySelectorAll('[data-guide]')) guide.hidden = guide.dataset.guide !== id
  // The control panel shares the stage's grid row. Measure it only after
  // replacing the old controls, even when both stations end up the same size.
  controls()
  stage.mount(id, stations[id].build, t(...stations[id].name))
}
function translate(value) {
  language = value === 'en' ? 'en' : 'zh'
  document.documentElement.lang = t('zh-CN', 'en')
  for (const el of document.querySelectorAll('[data-en], [data-label]')) {
    const key = el.hasAttribute('data-label') ? 'ariaLabel' : el.tagName === 'META' ? 'content' : 'textContent'
    el.dataset.zh ??= el[key]
    el[key] = t(el.dataset.zh, el.dataset.en || el.dataset.label)
  }
  for (const button of document.querySelectorAll('[data-lang]')) button.setAttribute('aria-pressed', button.dataset.lang === language)
  $('#home').href = t('/', '/?lang=en')
  try { localStorage.setItem('lucca-lang', language) } catch {}
  if (id) controls()
}
function mute(value) {
  muted = value
  audio.mute(value)
  $('#mute').setAttribute('aria-pressed', value)
  $('#mute use').setAttribute('href', value ? '#quiet' : '#speaker')
  try { localStorage.setItem('flight-muted', String(value)) } catch {}
}
$('#mute').onclick = () => { mute(!muted); audio.unlock(); audio.click() }
$('#reset').onclick = () => {
  audio.click()
  state = stations[id].initial()
  mount(id)
}
for (const tab of document.querySelectorAll('nav button')) tab.onclick = () => {
  audio.click()
  history.replaceState(null, '', '#' + tab.dataset.station)
  mount(tab.dataset.station)
}
for (const button of document.querySelectorAll('[data-lang]')) button.onclick = () => {
  audio.click()
  stop()
  const url = new URL(location.href)
  url.searchParams.set('lang', button.dataset.lang)
  history.replaceState(null, '', url)
  translate(button.dataset.lang)
}
for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, audio.unlock, true)
window.addEventListener('hashchange', () => mount(location.hash.slice(1)))
window.addEventListener('blur', stop)
window.addEventListener('pagehide', stop)
document.addEventListener('visibilitychange', stop)
mute(muted)
translate(language)
mount(location.hash.slice(1))

function display(valve) {
  const [status, tone, hint, timer = ''] = feedback()
  if ($('#status').textContent !== status) $('#status').textContent = status
  if ($('#status').dataset.tone !== tone) $('#status').dataset.tone = tone
  if ($('#hint').textContent !== hint) $('#hint').textContent = hint
  if ($('#timer').textContent !== timer) {
    $('#timer').hidden = !timer
    $('#timer').textContent = timer
  }
  updatePanel(state, valve)
}

function atRest() {
  if (held || remaining) return false
  if (id === 'wing') return Math.abs(state.rise - airfoil(state).height) < .001
  if (id === 'boat') return state.moored || state.blocked || !state.speed && !sailForces(state).drive
  if (id === 'sub') return state.fill === .5 && Math.abs(state.velocity) < .001 &&
    (Math.abs(state.depth - depths[state.target]) > 1 || state.done)
  return state.landing === 'safe' || !state.altitude && state.temperature === 20
}

function frame(now) {
  requestAnimationFrame(frame)
  if (document.hidden) return
  if (!dirty && reduced.matches && atRest()) { last = now; return }
  const dt = last ? clamp((now - last) / 1000, 0, .5) : 0
  if (!dirty && dt < (reduced.matches ? 1 / 20 : 1 / 60 - .001)) return
  last = now
  const before = state
  // Substep slow frames and short taps, especially on software WebGL.
  for (let left = dt; left > 1e-8;) {
    const step = Math.min(left, 1 / 60)
    state = stations[id].step(state, step, held || (remaining > 0 ? pulse : 0))
    remaining = Math.max(0, remaining - step)
    left -= step
  }
  const valve = held || (remaining > 0 ? pulse : 0)
  const win = state.done && !before.done || state.mark === buoys.length && state.mark !== before.mark ||
    state.landing === 'safe' && before.landing !== 'safe'
  if (win) { stage.celebrate(); audio.chime() }
  else if (state.mark > before.mark) audio.chime()
  if (id === 'wing') {
    const next = airfoil(state).airborne
    if (next && !lifted) audio.chime()
    lifted = next
  }
  audio.stream(id, id === 'wing' ? state.speed / 46 : id === 'boat' ? state.speed * .26 :
    id === 'sub' ? Math.abs(valve) * .35 : valve > 0 && !state.landing ? 1 : 0)
  if (dirty || id === 'sub' || id === 'balloon' || before.mark !== state.mark || before.blocked !== state.blocked) display(valve)
  dirty = false
  const motion = reduced.matches ? 0 : dt
  time += motion
  stage.draw(state, time, motion, valve)
}
requestAnimationFrame(frame)
