// An illustrated side elevation (plan view for the basin) when WebGL is
// unavailable. Controls, target coordinates and physics stay live.
import { airfoil, buoys, depths, layer, pad, profile, sailForces } from './flight-core.js'

const tau = Math.PI * 2
const cream = '#fff6e1', brass = '#ad7d45', red = '#a7462d', green = '#1b6457'

export function windArrow(wind, i, t) {
  const a = wind * tau / 360
  const dx = -Math.sin(a), dy = Math.cos(a)
  const travel = (t % 2) / 2 - .5
  return [(i % 4) * 2 - 3 + dx * travel, (i < 4 ? -1.5 : 1.5) + dy * travel, .6 * dx, .6 * dy]
}

export function drawDiagram(c, width, height, id, s, t, valve) {
  c.clearRect(0, 0, width, height)
  c.save()
  c.translate(width / 2, height / 2 + 6)
  const zoom = Math.min(width / 10.8, (height - 96) / (id === 'boat' ? 8.2 : 6.65))
  c.scale(zoom, zoom)
  c.lineWidth = .055
  c.lineCap = c.lineJoin = 'round'
  function rect(x, y, w, h, color, radius = .05) {
    c.beginPath()
    c.roundRect(x, y, w, h, radius)
    c.fillStyle = color
    c.fill()
  }
  function dot(x, y, r, color) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  function path(points, color, fill = false) {
    c.beginPath()
    points.forEach(([x, y]) => c.lineTo(x, y))
    if (fill) { c.fillStyle = color; c.fill() }
    else { c.strokeStyle = color; c.stroke() }
  }
  function arrow(x, y, dx, dy, color) {
    const a = Math.atan2(dy, dx)
    if (Math.hypot(dx, dy) < .1) return
    path([[x, y], [x + dx, y + dy]], color)
    for (const b of [a - .6, a + .6]) {
      path([[x + dx, y + dy], [x + dx - .21 * Math.cos(b), y + dy - .21 * Math.sin(b)]], color)
    }
  }
  const half = id === 'boat' ? 4 : 3.16
  rect(-5, half - .52, 10, .52, '#50311f', .14)
  rect(-5, half - .48, 10, .28, '#795035', .12)
  rect(-4.96, half - .24, 9.92, .048, '#ddb774')
  if (id === 'wing') {
    const f = airfoil(s), y = -.14 - s.rise * .68
    rect(-4.74, -2.86, 9.48, 5.56, '#a4cfd344')
    for (const x of [-4.82, 4.66]) rect(x, -2.88, .15, 5.57, brass)
    rect(-4.85, -2.88, 9.65, .13, brass)
    dot(-4.1, 0, 1.04, '#774125')
    dot(-4.1, 0, .94, '#364949')
    c.save()
    c.translate(-4.1, 0)
    c.rotate(t * s.speed * .94)
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8)
      rect(-.09, 0, .21, .9, brass)
    }
    dot(0, 0, .24, '#ecbd58')
    c.restore()
    const a = s.angle * tau / 360
    for (const side of [-1, 1]) {
      const color = (f.lift < 0 ? -side : side) < 0 ? '#b35a21' : '#217b81'
      c.setLineDash([.54, .12])
      c.lineDashOffset = -t * (side > 0 ? f.upper : f.lower) * .11
      if (s.speed) for (let k = 0; k < 4; k++) {
        const pts = Array.from({length:72}, (_, i) => {
          const x = i / 9.35 - 3, u = (x + 1.5) / 4
          const d = Math.max(0, 1 - Math.max(-u, u - 1) * 2.45)
          const separation = u > .55 && side > 0 ? f.separation * .25 * Math.cos(t * 6 - i * .47) : 0
          return [x, y - (k * .33 + .2) * side - d * (4 * profile(u, s.camber, side) - a * (x - .5)) + separation]
        })
        path(pts, color)
      }
      c.setLineDash([])
    }
    rect(.23, y, .2, 2.65 - y, brass)
    c.save()
    c.translate(.5, y)
    c.rotate(a + f.separation * .034 * Math.cos(t * 35))
    const shape = Array.from({length:101}, (_, i) => {
      const u = (1 - Math.cos(tau * i / 100)) / 2
      return [4 * u - 2, -4 * profile(u, s.camber, i < 50 ? 1 : -1)]
    })
    path(shape, '#e7c59a', true)
    path(shape, '#743815')
    dot(-.15, 0, .13, '#865025')
    c.restore()
  } else if (id === 'boat') {
    rect(-4.73, -4, 9.46, 7.94, '#795035', .23)
    rect(-4.5, -3.78, 9, 7.48, '#9dc6bc', .22)
    for (let i = 0; i < 8; i++) arrow(...windArrow(s.wind, i, t), cream)
    c.setLineDash([.04, .17])
    path([[-1, 2.7], ...buoys.map(([x, y]) => [x, -y])], cream)
    c.setLineDash([])
    c.font = 'bold .47px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    buoys.forEach(([x, y], i) => {
      if (s.mark === i) {
        c.beginPath()
        c.arc(x, -y, .59, 0, tau)
        c.strokeStyle = '#ffcc24'
        c.lineWidth = .11
        c.stroke()
        c.lineWidth = .055
      }
      dot(x, -y, .375, cream)
      dot(x, -y, .335, s.mark > i ? green : red)
      c.fillStyle = cream
      c.fillText(String(i + 1), x, -y)
    })
    const f = sailForces(s), k = 1.9 / Math.max(7, f.force)
    c.translate(s.x, -s.y)
    c.save()
    c.rotate(s.heading * tau / 360)
    path([[0, -1], [.42, -.22], [.28, .77], [-.28, .77], [-.42, -.22]], '#8e4c2b', true)
    rect(-.21, -.29, .42, .97, '#f7ca80')
    c.rotate(-f.sheet * tau / 360)
    path([[0, -.24], [.35, .64], [0, .96]], cream, true)
    path([[0, -.24], [0, .96]], red)
    c.restore()
    arrow(0, 0, k * f.sail[0], -k * f.sail[1], red)
    arrow(k * f.sail[0], -k * f.sail[1], k * f.keel[0], -k * f.keel[1], '#1d60ab')
    arrow(0, 0, k * f.thrust[0], -k * f.thrust[1], green)
  } else if (id === 'sub') {
    rect(-4.87, -3.14, 9.74, 5.84, '#99bcb8')
    rect(-4.87, 2.18, 9.74, .46, '#ebcc8e')
    const y = d => d * .198 - 2.09
    for (let i = 0; i <= 20; i++) rect(-4.79, y(i), i % 5 ? .19 : .44, .05, '#724720')
    rect(-4.35, y(depths[s.target]), 8.81, .055, '#ffea6f')
    for (let i = -1; i <= 1; i++) rect(-3.55 + i * .34, y(7) + .13 * i, .23, 2.99, red)
    rect(2.55, 1.14, 1.77, .75, '#864927', .32)
    rect(3.51, -.04, .11, 1.3, '#67331e')
    c.translate(0, y(s.depth))
    rect(-2.49, -.65, 4.95, 1.32, brass, .65)
    rect(-.37, -1, .57, .39, brass)
    for (const x of [-1.44, -.08]) {
      rect(x, -.45, 1.23, .89, cream)
      if (s.fill) rect(x, .44 - .89 * s.fill, 1.23, .89 * s.fill, '#1587b7')
    }
    dot(1.82, 0, .31, '#316673')
    rect(-2.77, -.44, .24, .93, '#a0682b')
    if (valve) for (let i = 0; i < 12; i++) dot(Math.sin(7 * i), -valve * (.66 + (i * .26 + t * 2) % 1.76), .065, cream)
  } else {
    rect(-4.8, 2.03, 9.6, .63, '#659599')
    const x = v => v * .08 - 4
    const y = v => 1.95 - v * .032
    for (const a of [12, 48, 87]) {
      const wind = layer(a).wind
      for (let i = 0; i < 5; i++) {
        const left = -4.3 + ((i * 1.8 + t * wind * .16) % 9 + 9) % 9
        if (wind) arrow(left, y(a) - .33, Math.sign(wind) * .74, 0, green)
        else dot(left, y(a) - .33, .061, brass)
      }
    }
    rect(x(pad.x) - .82, 1.88, 1.64, .23, red)
    rect(3.36, .59, .57, 1.53, cream)
    for (const h of [.55, 1.11, 1.67]) rect(3.36, h, .57, .23, red)
    dot(3.65, .42, .18, '#ffc229')
    c.translate(x(s.x), y(s.altitude))
    rect(-.22, -.34, .44, .36, '#89441c')
    rect(-.16, -.9, .32, .56, valve > 0 ? '#f89523' : brass)
    dot(0, -1.33, .79, red)
    for (const side of [-1, 1]) rect(.28 * side - .1, -2.03, .21, 1.4, cream, .11)
  }
  c.restore()
}
