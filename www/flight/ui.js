import { clamp, airfoil, sailForces, ballast, depths, hotAir, layer, profile } from './flight-core.js'

const svgNS = 'http://www.w3.org/2000/svg'
function svg(parent, tag, attrs) {
  const node = document.createElementNS(svgNS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  parent.append(node)
  return node
}
function el(parent, tag, cls = '', label = '') {
  const item = document.createElement(tag)
  item.className = cls
  item.textContent = label
  parent.append(item)
  return item
}
function icon(parent, name) {
  const symbol = svg(parent, 'svg', { 'aria-hidden':true })
  svg(symbol, 'use', { href:'#' + name })
  parent.prepend(symbol)
}
function write(node, text) {
  if (node.textContent !== text) node.textContent = text
}
function number(parent, tag, unit, id) {
  const output = el(parent, tag)
  if (id) output.id = id
  const n = el(output, 'span')
  el(output, 'small', '', unit)
  return value => write(n, String(value))
}

function arc(parent) {
  const g = svg(parent, 'svg', { viewBox:'0 0 124 76', class:'dial', 'aria-hidden':true })
  svg(g, 'path', {d:'M6 66a56 56 0 0 1 112 0', stroke:'#ddcfb3', 'stroke-width':10 })
  const bar = svg(g, 'path', {d:'M6 66a56 56 0 0 1 112 0', pathLength:1, 'stroke-width':10 })
  for (let i = 0; i <= 20; i++) {
    svg(g, 'path', {d:'M62 19v' + (i % 5 ? 3 : 8), stroke:'#816947',
      transform:'rotate(' + (i * 9 - 90) + ' 62 66)' })
  }
  const needle = svg(g, 'path', { d:'M62 23l-3 44h6Z', fill:'#51382a', stroke:'#51382a' })
  svg(g, 'circle', {cx:62, cy:66, r:6, stroke:'#90582b', fill:'#f3c86c'})
  return value => {
    const t = clamp(value)
    bar.setAttribute('stroke-dasharray', t + ' 1')
    needle.setAttribute('transform', 'rotate(' + (t * 180 - 90) + ' 62 66)')
  }
}

function compass(parent, change) {
  const face = svg(parent, 'svg', { class:'compass', viewBox:'0 0 60 60', 'aria-hidden':true })
  svg(face, 'circle', {cx:30, cy:30, r:28, fill:'#fbeac5', stroke:'#9f682d', 'stroke-width':3})
  const arrow = svg(face, 'g', {})
  svg(arrow, 'path', {d:'M30 6l-6 24h12Z', stroke:'#ae4227', fill:'#c8532c'})
  svg(arrow, 'path', {d:'M30 54l-6-24h12Z', fill:'#214849'})
  svg(face, 'circle', {cx:30, cy:30, r:4, fill:'#f3c773'})
  for (let i = 0; i < 16; i++) svg(face, 'path', { d:'M30 4v' + (i % 4 ? 3 : 5), transform:'rotate(' + i * 22.5 + ' 30 30)' })
  function turn(e) {
    const box = face.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2
    if (Math.hypot(x, y) > 3) change('wind', Math.round(Math.atan2(x, -y) * 180 / Math.PI))
  }
  face.onpointerdown = e => { face.setPointerCapture(e.pointerId); turn(e) }
  face.onpointermove = e => { if (face.hasPointerCapture(e.pointerId)) turn(e) }
  return wind => arrow.setAttribute('transform', 'rotate(' + wind + ' 30 30)')
}

export function panel(id, t, change, press, release) {
  const meters = document.querySelector('#instruments')
  const tools = document.querySelector('#actions')
  meters.replaceChildren()
  tools.replaceChildren()
  const sync = []
  function reading(key, title, unit, color, arrow) {
    const readout = el(meters, 'div', 'reading ' + color)
    const name = el(readout, 'span', 'name', title)
    const direction = arrow && el(name, 'span', '', arrow)
    const dial = id === 'wing' ? arc(readout) : null
    const set = number(readout, 'b', unit, key)
    return (value, fraction, vector) => {
      set(value)
      dial?.(fraction)
      if (vector) {
        const [east, north] = vector
        const octant = Math.round(Math.atan2(east, north) * 4 / Math.PI)
        write(direction, Math.hypot(east, north) < .05 ? '·' : '↑↗→↘↓↙←↖'[(octant + 8) % 8])
      }
    }
  }
  function slider(key, name, title, unit, min, max, symbol) {
    const row = el(tools, 'div', 'slider')
    const turn = key === 'wind' && compass(row, change)
    const label = el(row, 'label', 'label')
    label.htmlFor = key
    const caption = el(label, 'span', 'name', name)
    if (symbol) icon(caption, symbol)
    const set = number(label, 'output', unit)
    const input = el(el(row, 'div', 'track'), 'input')
    input.type = 'range'
    input.id = key
    input.min = min
    input.max = max
    input.setAttribute('aria-label', title)
    input.oninput = () => change(key, +input.value)
    const ends = el(row, 'div', 'ends')
    for (const end of [min, max]) el(ends, 'span', '', end + unit)
    let previous
    sync.push(s => {
      const value = s[key]
      if (value === previous) return
      previous = value
      if (turn) turn(value)
      set(value)
      input.value = value
      input.style.setProperty('--progress', (value - min) / (max - min) * 100 + '%')
    })
  }
  function options(key, title, items) {
    const block = el(tools, 'div', 'options')
    el(block, 'div', 'label', title)
    const row = el(block, 'div', 'row')
    row.setAttribute('role', 'group')
    row.setAttribute('aria-label', title)
    for (const [value, name] of items) {
      const b = el(row, 'button')
      b.dataset[key] = value
      if (key === 'camber') {
        const shape = svg(b, 'svg', {viewBox:'0 0 68 24', 'aria-hidden':true})
        const points = []
        for (let i = 0; i <= 50; i++) {
          const x = (1 - Math.cos(i * Math.PI / 25)) / 2
          points.push([4 + 60 * x, 14 - 66 * profile(x, value, i < 25 ? 1 : -1)])
        }
        svg(shape, 'polygon', {points:points.join(' ')})
      }
      el(b, 'span', '', name)
      b.onclick = () => change(key, value)
    }
    sync.push(s => {
      for (const b of row.children) b.setAttribute('aria-pressed', b.dataset[key] === String(s[key]))
    })
  }
  function valves(items) {
    const row = el(tools, 'div', 'row')
    for (const [key, sign, label, symbol, hot] of items) {
      const button = el(row, 'button', 'valve' + (hot ? ' hot' : ''))
      button.id = key
      icon(button, symbol)
      el(button, 'span', '', label)
      button.oncontextmenu = e => e.preventDefault()
      button.onpointerdown = e => {
        if (e.button || !e.isPrimary) return
        button.setPointerCapture(e.pointerId)
        press(sign)
      }
      button.onpointerup = () => release(sign)
      button.onpointercancel = button.onlostpointercapture = () => release(sign)
      button.onkeydown = e => {
        if (![' ', 'Enter'].includes(e.key)) return
        e.preventDefault()
        if (!e.repeat) press(sign)
      }
      button.onkeyup = e => {
        if ([' ', 'Enter'].includes(e.key)) release(sign)
      }
      button.onblur = () => release(sign)
      button.onclick = e => {
        if (!e.detail) { press(sign); release(sign) }
      }
      sync.push((s, valve) => button.classList.toggle('held', valve === sign))
    }
  }

  if (id === 'wing') {
    const lift = reading('lift', t('升力', 'Lift'), 'N', '', '↑')
    const drag = reading('drag', t('阻力', 'Drag'), 'N', 'amber', '→')
    slider('speed', t('风速', 'Wind'), t('风速拨杆', 'Wind speed'), 'm/s', 0, 30, 'icon-wind')
    slider('angle', t('迎角', 'Angle'), t('迎角', 'Angle of attack'), '°', -8, 26, 'icon-angle')
    options('camber', t('翼型弯度', 'Wing camber'), [
      [0, t('对称平翼', 'Symmetric')], [1, t('经典弧翼', 'Classic')], [2, t('高升力弯翼', 'High lift')],
    ])
    sync.push(s => {
      const f = airfoil(s)
      lift(f.lift.toFixed(1), f.liftDial, [0, f.lift])
      drag(f.drag.toFixed(1), f.dragDial, [f.drag, 0])
    })
  } else if (id === 'boat') {
    const force = reading('force', t('风力', 'Wind'), 'N', 'amber', '↗')
    const keel = reading('keel', t('龙骨阻力', 'Keel'), 'N', 'blue', '↖')
    const drive = reading('drive', t('前进推力', 'Drive'), 'N', '', '↑')
    slider('wind', t('风向', 'Wind'), t('风向罗盘', 'Wind from'), '°', -180, 180)
    slider('trim', t('帆角', 'Trim'), t('帆角', 'Sail trim'), '°', 0, 90, 'sail')
    slider('heading', t('船舵', 'Heading'), t('船舵航向', 'Heading'), '°', -180, 180, 'helm')
    const tack = el(tools, 'button', 'primary')
    tack.id = 'tack'
    tack.onclick = () => change('tack')
    sync.push(s => {
      const f = sailForces(s)
      force(f.force.toFixed(1), null, f.sail)
      keel(Math.abs(f.side).toFixed(1), null, f.keel)
      drive(f.drive.toFixed(1), null, f.thrust)
      write(tack, s.mark === 3 ? t('再航行一次', 'Sail again') :
        s.moored && !s.mark ? t('扬帆出发', 'Set sail') : t('换舷转向', 'Tack'))
    })
  } else if (id === 'sub') {
    const weight = reading('weight', t('重力', 'Weight'), 'N', 'amber', '↓')
    const buoyancy = reading('buoyancy', t('浮力', 'Buoyancy'), 'N', '', '↑')
    const block = el(tools, 'div', 'fill')
    const label = el(block, 'div', 'label', t('压载水舱', 'Ballast'))
    const fill = number(label, 'output', '%', 'fill')
    const bar = el(el(block, 'div', 'meter'), 'i')
    options('target', t('目标深度', 'Target depth'), [
      ['reef', t('珊瑚礁', 'Reef') + ' ' + depths.reef + ' m'], ['wreck', t('沉船', 'Wreck') + ' ' + depths.wreck + ' m'],
    ])
    valves([['flood', 1, t('注水下潜', 'Flood · Dive'), 'down'], ['blow', -1, t('吹气上浮', 'Blow · Rise'), 'up']])
    sync.push(s => {
      const f = ballast(s.fill)
      weight(Math.round(f.weight))
      buoyancy(Math.round(f.buoyancy))
      fill(Math.round(100 * s.fill))
      bar.style.width = 100 * s.fill + '%'
    })
  } else {
    const temp = reading('temperature', t('球内温度', 'Heat'), '°C', 'amber')
    const density = reading('density', t('空气密度', 'Density'), 'kg/m³', 'blue')
    const altitude = reading('altitude', t('高度', 'Altitude'), 'm', '')
    const bands = el(tools, 'div', 'layers')
    for (const [key, name, symbol] of [
      ['high', t('高空西风', 'High · W'), '→ →'], ['mid', t('中空静风', 'Calm'), '· · ·'], ['low', t('低空东风', 'Low · E'), '← ←'],
    ]) {
      const band = el(bands, 'div', '', name)
      band.dataset.layer = key
      el(band, 'b', '', symbol)
    }
    valves([['burner', 1, t('按住烧火', 'Hold to heat'), 'flame', true], ['vent', -1, t('排气阀', 'Vent'), 'down']])
    sync.push(s => {
      temp(Math.round(s.temperature))
      density(hotAir(s.temperature).density.toFixed(2))
      altitude(Math.round(s.altitude))
      for (const band of bands.children) band.classList.toggle('active', layer(s.altitude).id === band.dataset.layer)
    })
  }
  return (s, valve) => sync.forEach(fn => fn(s, valve))
}
