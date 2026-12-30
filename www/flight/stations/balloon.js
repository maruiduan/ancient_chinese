import { pad, layer } from '../flight-core.js'
import { T, tau, mesh, group, base, ball, box, rod, cyl, slab, glass, paint, water, material,
  ring, tube, batch } from '../model.js'

const east = x => 8.34 * (x / 100 - .5)

function island(parent, x, z, size) {
  const place = group(parent, x, -.05, z)
  place.scale.set(size, 1, size)
  ball(place, '#eebe75', 0, 0, 0, 1.64, .32, 1.35)
  ball(place, '#9db965', 0, .055, -.08, 1.45, .32, 1.13)
  for (let i = 0; i < 9; i++) {
    const a = tau * i / 9
    ball(place, i % 2 ? '#ac936b' : '#e7c58f', 1.49 * Math.cos(a), .025, 1.26 * Math.sin(a), .18, .15, .24)
  }
  for (let i = 0; i < 4; i++) {
    const x = -.89 + i * .33, h = .38 * Math.sin(i) + .44
    cyl(place, 'walnut', x, .42, -.67, .068, .44)
    cyl(place, i % 2 ? '#39715b' : '#5f9965', x, h / 2 + .43, -.67, .24, h, .025, 10)
  }
  batch(place)
}
function lighthouse(parent) {
  const tower = group(parent, 3.95, .13, -.73)
  for (let i = 0; i < 5; i++) {
    cyl(tower, i % 2 ? 'red' : 'ivory', 0, .19 + i * .38, 0, .41 - i * .033, .38, .377 - i * .033)
  }
  for (const y of [.36, 1.04, 1.62]) {
    const x = 0
    box(tower, 'iron', x, y, .411 - y * .08, .15, y < 1 ? .41 : .206, .086)
  }
  cyl(tower, 'iron', 0, 1.94, 0, .45, .10)
  ring(tower, 'gold', 0, 2.15, 0, .415, .03).rotation.x = Math.PI / 2
  for (let i = 0; i < 9; i++) {
    cyl(tower, 'iron', .416 * Math.sin(i * tau / 9), 2.06, .416 * Math.cos(i * tau / 9), .019, .2)
  }
  cyl(tower, 'gold', 0, 2.21, 0, .223, .49)
  cyl(tower, 'red', 0, 2.59, 0, .34, .35, .035)
  ball(tower, 'gold', 0, 2.83, 0, .075)
  batch(tower)
  const beam = group(tower, 0, 2.24, 0)
  ball(beam, paint('#fffad1'), 0, 0, .19, .168)
  cyl(beam, paint('#ffea96', .26), 0, 0, .93, .10, 1.49, .40).rotation.x = Math.PI / 2
  return beam
}

function balloonModel(parent) {
  const craft = group(parent)
  const basket = group(craft)
  for (let row = 0; row < 7; row++) {
    const width = .46 + .022 * row
    slab(basket, row % 2 ? 'oak' : 'walnut', 0, row * .059 + .03, 0, width, .056, width, .055)
  }
  for (const sign of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      rod(basket, 'maple', [i * .09, .02, sign * .23], [i * .104, .4, sign * .293], .013)
    }
    for (const z of [-1, 1]) {
      rod(basket, 'walnut', [.261 * sign, .32, .26 * z], [.352 * sign, 1.46, .35 * z], .019)
      ball(basket, 'cream', .31 * sign, .295, .25 * z, .076, .12, .07)
    }
  }
  cyl(basket, 'brass', 0, .59, 0, .17, .14, .21)
  cyl(basket, 'iron', 0, .54, 0, .203, .06)
  batch(basket)
  const flame = group(craft, 0, .64, 0)
  ball(flame, paint('#ff8c20', .87), 0, .30, 0, .135, .36, .135)
  ball(flame, paint('#ffff81'), 0, .21, 0, .078, .26, .078)
  const fire = new T.PointLight(0xff9b26, 0, 2)
  fire.position.y = .87
  craft.add(fire)
  const envelope = group(craft, 0, 1.06, 0)
  const shape = new T.CatmullRomCurve3([
    [.28, 0], [.37, .28], [.72, .77], [.95, 1.27], [.9, 1.69],
    [.63, 2], [.31, 2.14], [0, 2.18],
  ].map(([x, y]) => new T.Vector3(x, y, 0)))
  const colors = ['red', 'cream', 'teal', 'cream', 'red', 'honey', 'cream', 'red']
  const panels = colors.map(key => {
    const m = material(key).clone()
    m.side = T.DoubleSide
    return m
  })
  // Bulged gores sewn along meridians, with scalloped stays around the neck.
  const count = 16
  for (let i = 0; i < count; i++) {
    const geo = new T.PlaneGeometry(1, 1, 7, 26)
    const { position, uv } = geo.attributes
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j), v = uv.getY(j)
      const p = shape.getPoint(v), a = (i + u) * tau / count
      const r = p.x * (1 + .062 * Math.sin(Math.PI * u))
      position.setXYZ(j, r * Math.sin(a), p.y, r * Math.cos(a))
    }
    geo.computeVertexNormals()
    mesh(envelope, geo, panels[i % panels.length])
    if (!(i % 2)) {
      const pts = Array.from({length:11}, (_, j) => {
        const a = (i + .2 * j) * tau / count, v = .542 - .082 * Math.sin(j * Math.PI / 10)
        const p = shape.getPoint(v)
        return [1.073 * p.x * Math.sin(a), p.y, 1.073 * p.x * Math.cos(a)]
      })
      tube(envelope, 'gold', pts, .018, 16)
      ball(envelope, 'gold', ...pts[0], .059)
    }
  }
  for (const [y, radius] of [[0, .292], [.22, .355], [2.136, .33]]) {
    ring(envelope, 'gold', 0, y, 0, radius, .042).rotation.x = Math.PI / 2
  }
  batch(envelope)
  return (s, time, burner) => {
    const power = burner > 0 && s.landing !== 'safe' ? 1 : 0
    flame.visible = !!power
    flame.scale.y = 1 + .18 * Math.cos(time * 29)
    fire.intensity = power * (.81 + .09 * Math.cos(time * 23))
    craft.rotation.z = -.009 * s.drift + (s.altitude ? .023 * Math.cos(time * 2) : 0)
    envelope.scale.y = 1 - (burner < 0 ? .05 : 0)
    for (const mat of panels) mat.emissive.setRGB(.30, .077, .01).multiplyScalar((s.temperature - 20) / 120 + power * .31)
  }
}

function band(parent, bottom, top, wind) {
  const root = group(parent, 0, (bottom + top) / 2, -1.29)
  const s = Math.sign(wind)
  const color = s > 0 ? '#4aa69c' : s < 0 ? '#529ec0' : '#fbcc75'
  const ribbon = mesh(root, new T.PlaneGeometry(9.73, top - bottom - .03), glass(color, .105))
  ribbon.material.specular.set(0)
  const trail = paint(s ? '#448f8d' : '#c78b42', .64)
  const arrows = []
  for (let i = 0; i < 6; i++) {
    const arrow = group(root)
    rod(arrow, trail, [-.36, 0, 0], [.32, 0, 0], .028)
    if (s) {
      for (const d of [-1, 1]) rod(arrow, trail, [s * .14, d * .13, 0], [s * .32, 0, 0], .031)
    } else ball(arrow, trail, 0, 0, 0, .07)
    arrows.push(arrow)
  }
  const dots = Array.from({length:23}, (_, i) => ball(root, paint('#ffffff', .84), 0,
    Math.sin(2.7 * i) * .33 * (top - bottom), .2, s ? .13 : .038, .031, .031))
  return time => {
    for (const items of [arrows, dots]) items.forEach((part, i) => {
      const speed = items === dots ? .29 : .14
      const phase = i / items.length + time * speed * wind / 9.1
      part.position.x = 9.1 * (phase - Math.floor(phase) - .5)
    })
  }
}

export function balloon(root, portrait) {
  base(root, 10.36, 4.13)
  slab(root, '#419fa6', 0, .04, 0, 10, .14, 3.8)
  const sea = water(root, 9.96, 3.81, .165, .72)
  const strip = group(root)
  for (let i = 0; i < 30; i++) {
    ball(strip, '#bfebe2', Math.cos(i * 1.56) * 4.61, .19, Math.sin(i * 2.41) * 1.64, .18, .011, .039)
  }
  batch(strip)
  island(root, -3.65, .2, .86)
  island(root, 3.25, .13, 1.04)
  const light = lighthouse(root)
  for (const x of [east(12), east(pad.x)]) {
    cyl(root, 'walnut', x, .36, .66, .93, .19)
    cyl(root, 'ivory', x, .465, .66, .91, .041)
    for (const r of [.76, .49, .22]) ring(root, x < 0 ? 'teal' : 'red', x, .498, .66, r, .064).rotation.x = Math.PI / 2
  }
  const rise = portrait ? 5.14 : 3.65
  const height = a => .54 + rise * a / 100
  const bands = [[0, 32], [32, 62], [62, 100]].map(([a, b]) =>
    band(root, height(a) + .46, height(b) + .46, layer(a).wind))
  const clouds = Array.from({length:6}, (_, i) => {
    const cloud = group(root, 0, height([9, 38, 70, 99, 126, 145][i]) + .76, -1.53)
    for (let j = -2; j <= 2; j++) {
      const r = .33 - .067 * Math.abs(j)
      ball(cloud, 'ivory', j * .26, .1 * Math.cos(j * 1.22), .06 * j, r * 1.26, r, r)
    }
    batch(cloud)
    return cloud
  })
  const basket = group(root)
  const update = balloonModel(basket)
  return {
    view:{ w:11.46, h:height(100) + 4.53, y:height(100) / 2 + 1.08, pitch:.19, yaw:-.105 },
    update(s, t, dt, burner) {
      basket.position.set(east(s.x), height(s.altitude), .66)
      update(s, t, burner)
      sea(t)
      light.rotation.y = t * 1.84
      bands.forEach(flow => flow(t))
      clouds.forEach((cloud, i) => {
        const phase = (i * .671 + .32) + t * .0028 * layer(i * 30 + 10).wind
        cloud.position.x = (phase - Math.floor(phase) - .5) * 9
      })
    },
  }
}
