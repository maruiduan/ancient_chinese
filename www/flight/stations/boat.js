import { buoys, sailForces } from '../flight-core.js'
import { T, tau, vec, batch, base, group, mesh, material, box, ball, cyl, rod, ring, slab, water, glass,
  sheet, texture, paint } from '../model.js'

function compass(root) {
  const rose = group(root, -3.21, .05, -2.5)
  cyl(rose, 'brass', 0, 0, 0, .77, .14)
  const ctx = sheet(384)
  ctx.translate(192, 192)
  ctx.fillStyle = '#fff1d0'
  ctx.fillRect(-192, -192, 384, 384)
  for (let i = 0; i < 32; i++) {
    ctx.rotate(tau / 32)
    ctx.fillStyle = '#905925'
    ctx.fillRect(-2, -181, 4, i % 4 === 3 ? 18 : 9)
  }
  for (let i = 0; i < 8; i++) {
    ctx.beginPath()
    ctx.moveTo(0, i % 2 ? -92 : -137)
    ctx.lineTo(24, -18)
    ctx.lineTo(0, 0)
    ctx.lineTo(-24, -18)
    ctx.fillStyle = i ? '#ca9a5b' : '#bb422a'
    ctx.fill()
    ctx.rotate(tau / 8)
  }
  ctx.fillStyle = '#513821'
  ctx.textAlign = 'center'
  ctx.font = 'bold 43px Georgia'
  for (const [i, name] of [...'NESW'].entries()) {
    ctx.fillText(name, 151 * Math.sin(i * tau / 4), 14 - 151 * Math.cos(i * tau / 4))
  }
  const surface = mesh(rose, new T.CircleGeometry(.71, 64), new T.MeshBasicMaterial({ map:texture(ctx) }), 0, .078, 0)
  surface.rotation.x = -Math.PI / 2
  const needle = group(rose, 0, .14)
  cyl(needle, 'red', 0, 0, -.28, .094, .55, 0, 4).rotation.x = -Math.PI / 2
  cyl(needle, 'iron', 0, 0, .28, .094, .55, 0, 4).rotation.x = Math.PI / 2
  ball(needle, 'gold', 0, 0, 0, .10)
  return needle
}

function hull(root) {
  const shell = group(root)
  // A sequence of elliptical stations makes a pointed bow and a broad transom.
  for (const [height, width, length, key] of [
    [-.16, .36, .93, 'walnut'], [-.005, .43, 1.08, 'teal'],
    [.076, .455, 1.10, 'cream'], [.17, .47, 1.12, 'walnut'], [.23, .426, 1.035, 'maple'],
  ]) {
    const geo = new T.SphereGeometry(1, 40, 22)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i)
      pos.setX(i, pos.getX(i) * (.9 + .31 * z))
    }
    geo.computeVertexNormals()
    const m = mesh(shell, geo, key, 0, height, 0)
    m.scale.set(width, height < 0 ? .25 : height === .23 ? .07 : .12, length)
  }
  box(shell, 'iron', 0, -.49, .07, .095, .75, .76).rotation.x = -.16
  ball(shell, 'brass', 0, -.82, .11, .16, .11, .49)
  const rudder = group(root, 0, .1, .86)
  box(rudder, 'oak', 0, -.18, .10, .081, .56, .32).rotation.x = -.24
  cyl(rudder, 'brass', 0, 0, 0, .054, .73)
  rod(rudder, 'walnut', [0, .32, 0], [0, .38, -.41], .043)
  cyl(shell, 'walnut', 0, 1.38, -.23, .054, 2.54, .035)
  ball(shell, 'gold', 0, 2.68, -.23, .079)
  for (const x of [-.34, .34]) {
    rod(shell, 'cream', [0, 2.41, -.23], [x, .26, .13], .012)
    ball(shell, 'gold', x, .29, .13, .061)
  }
  rod(shell, 'cream', [0, 2.53, -.23], [0, .22, -1.04], .014)
  const jib = new T.Shape()
  jib.moveTo(-1.04, .34)
  jib.lineTo(-.31, 2.28)
  jib.lineTo(-.38, .53)
  const canvas = material('honey').clone()
  canvas.side = T.DoubleSide
  mesh(shell, new T.ShapeGeometry(jib), canvas).rotation.y = -Math.PI / 2
  const flag = group(root, 0, 2.53, -.23)
  cyl(flag, 'red', 0, 0, .27, .145, .56, 0, 3).rotation.x = Math.PI / 2
  batch(shell)
  const sail = group(root, 0, .54, -.23)
  rod(sail, 'brass', [0, 0, -.06], [0, 0, 1.37], .038)
  const fabric = []
  for (const [bottom, top, key] of [[.03, .23, 'teal'], [.23, 1.19, 'ivory'], [1.19, 1.44, 'red'], [1.44, 1.94, 'cream']]) {
    const geometry = new T.PlaneGeometry(1, 1, 16, 8)
    const mat = material(key).clone()
    mat.side = T.DoubleSide
    const patch = mesh(sail, geometry, mat)
    patch.frustumCulled = false
    fabric.push({geometry, bottom, top})
  }
  return (s, f, t) => {
    rudder.rotation.y = Math.sin(s.heading * Math.PI / 180) * .22
    flag.rotation.y = (s.heading - s.wind) * Math.PI / 180
    sail.rotation.y = f.sheet * Math.PI / 180
    for (const {geometry, bottom, top} of fabric) {
      const { uv, position } = geometry.attributes
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i), y = bottom + (top - bottom) * uv.getY(i)
        const breadth = 1.54 * (1 - y / 1.97)
        const bow = .032 * Math.sin(t * 6 - u * 4) + Math.sign(f.sheet) * f.force * .018
        position.setXYZ(i, Math.sin(u * Math.PI) * bow * breadth, y, .02 + u * breadth)
      }
      position.needsUpdate = true
      geometry.computeVertexNormals()
    }
  }
}

function vector(root, color) {
  const arrow = group(root), mat = paint(color)
  const shaft = cyl(arrow, mat, 0, .5, 0, .053, 1)
  const tip = cyl(arrow, mat, 0, 1, 0, .14, .28, 0)
  return (x, z, dx, dz) => {
    const length = Math.hypot(dx, dz)
    arrow.visible = length > .05
    if (!arrow.visible) return
    const head = Math.min(length * .4, .3)
    shaft.scale.y = length - head
    shaft.position.y = shaft.scale.y / 2
    tip.scale.set(head / 2, head, head / 2)
    tip.position.y = length - head / 2
    arrow.position.set(x, .75, z)
    arrow.quaternion.setFromUnitVectors(vec(0, 1, 0), vec(dx, 0, dz).normalize())
  }
}

function buoy(root, x, y, i) {
  const mark = group(root, x, 0, -y)
  ball(mark, 'red', 0, 0, 0, .27, .24, .27)
  ring(mark, 'ivory', 0, .06, 0, .24, .05).rotation.x = Math.PI / 2
  cyl(mark, 'brass', 0, .34, 0, .033, .7)
  const ctx = sheet(128)
  ctx.fillStyle = '#b2391f'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#fffbee'
  ctx.font = 'bold 104px Georgia'
  ctx.textAlign = 'center'
  ctx.fillText(i + 1, 64, 98)
  const face = mesh(mark, new T.CircleGeometry(.34, 32), new T.MeshBasicMaterial({ map:texture(ctx) }), 0, .69, 0)
  face.rotation.x = -1.27
  ring(mark, 'gold', 0, .69, 0, .34, .035).rotation.x = -1.27
  const light = ring(mark, paint('#ffcf36'), 0, .09, 0, .65, .062)
  light.rotation.x = Math.PI / 2
  function update(s, t) {
    mark.position.y = .042 * Math.sin(2.3 * t + i * 2)
    light.visible = s.mark === i
    light.scale.setScalar(1 + .15 * Math.sin(4 * t))
    mark.scale.setScalar(s.mark > i ? .38 : 1)
    face.material.color.set(s.mark > i ? '#b0d2a9' : '#ffffff')
  }
  return { mark, face, update }
}

export function boat(root) {
  const basin = group(root, 0, -1.12, 0)
  base(basin, 9.84, 8.45)
  const frame = group(root, 0, -.73, 0)
  slab(frame, '#699d9c', 0, -.32, 0, 9.3, .09, 8.04)
  for (const sign of [-1, 1]) {
    // Lower the near lip and leave a transparent inspection window for the keel.
    if (sign < 0) slab(frame, 'walnut', 0, .23, -4.03, 9.6, 1.26, .28)
    else {
      box(frame, glass('#47b9be', .32), 0, .20, 4, 9.6, 1.2, .09)
      box(frame, 'brass', 0, -.34, 4, 9.6, .11, .20)
    }
    slab(frame, 'oak', 0, .87, sign * 4.03, 9.6, .10, .31)
    slab(frame, 'walnut', sign * 4.66, .23, 0, .28, 1.26, 8.24)
    slab(frame, 'oak', sign * 4.66, .87, 0, .31, .10, 8.24)
    for (const z of [-4, 4]) {
      cyl(frame, 'brass', sign * 4.66, .94, z, .18, .08)
      ball(frame, 'gold', sign * 4.66, .985, z, .074, .036, .074)
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = 4.2 * Math.cos(i * 2.19), z = 3.56 * Math.sin(i * 1.63)
    ball(frame, '#c6eee1', x, -.22, z, .16 + .12 * Math.cos(i), .008, .021)
  }
  batch(frame)
  const ripples = water(root, 9.13, 7.95, 0, .45)
  const needle = compass(root)
  const marks = buoys.map(([x, y], i) => buoy(root, x, y, i))
  const route = group(root)
  for (const [i, end] of buoys.entries()) {
    const start = buoys[i - 1] || [-1, -2.7]
    for (let j = 2; j < 10; j++) {
      const f = j / 11
      ball(route, 'ivory', start[0] * (1 - f) + end[0] * f, .045, -start[1] * (1 - f) - end[1] * f, .045)
    }
  }
  batch(route)
  const wind = group(root)
  const streams = Array.from({ length:7 }, () => {
    const arrow = group(wind)
    const mat = paint('#f6fff7', .79)
    rod(arrow, mat, [0, 0, -.33], [0, 0, .18], .027)
    for (const s of [-1, 1]) rod(arrow, mat, [.13 * s, 0, .04], [0, 0, .18], .028)
    return arrow
  })
  const body = group(root)
  body.scale.setScalar(1.19)
  const rig = hull(body)
  const sail = vector(root, '#af4925'), keel = vector(root, '#235d88'), drive = vector(root, '#116050')
  const wakes = Array.from({ length:7 }, () => {
    const wake = ring(root, paint('#fffef1', .75), 0, .04, 0, 1, .026)
    wake.rotation.x = Math.PI / 2
    wake.visible = false
    return wake
  })
  let next = 0, elapsed = 0
  return {
    body, marks,
    // North is up. A steep overhead view keeps the sail visible without
    // hiding the route behind the mast or skewing the heading controls.
    view:{ w:12.28, h:11.15, y:.1, pitch:1.27, yaw:0 },
    update(s, t, dt) {
      ripples(t)
      const f = sailForces(s)
      body.position.set(s.x, .04 * Math.sin(t * 3), -s.y)
      body.rotation.set(0, -s.heading * Math.PI / 180, -f.heel + .027 * Math.cos(t * 2), 'YXZ')
      rig(s, f, t)
      needle.rotation.y = wind.rotation.y = -s.wind * Math.PI / 180
      streams.forEach((arrow, i) => {
        const z = (t * .92 + i * 1.85) % 6 - 3
        arrow.position.set((i - 3) * .9, .18, z)
        arrow.visible = Math.hypot(arrow.position.x, z) < 3.55
      })
      marks.forEach(mark => mark.update(s, t))
      // Head to tail, in a horizontal plane. The green resultant starts at
      // the same place as the sail force. All three arrows use the same scale.
      const yaw = s.heading * Math.PI / 180
      const x = s.x + .74 * Math.sin(yaw) + .22 * Math.cos(yaw)
      const z = -s.y - .74 * Math.cos(yaw) + .22 * Math.sin(yaw)
      let scale = 2.21 / Math.max(7, f.force)
      for (const [east, north] of [f.sail, f.thrust]) {
        // Shrink the entire triangle together next to a rim.
        if (east) scale = Math.min(scale, (4.98 - Math.sign(east) * x) / Math.abs(east))
        if (north) scale = Math.min(scale, (4.33 + Math.sign(north) * z) / Math.abs(north))
      }
      sail(x, z, f.sail[0] * scale, -f.sail[1] * scale)
      keel(x + f.sail[0] * scale, z - f.sail[1] * scale, f.keel[0] * scale, -f.keel[1] * scale)
      drive(x, z, f.thrust[0] * scale, -f.thrust[1] * scale)
      elapsed += dt
      if (s.speed > .1 && elapsed > .21) {
        const wake = wakes[next++ % wakes.length]
        wake.position.set(s.x, .061, -s.y)
        wake.userData.born = t
        elapsed = 0
      }
      for (const wake of wakes) {
        const age = t - wake.userData.born
        wake.visible = age < 1.4
        if (!wake.visible) continue
        wake.scale.setScalar(.17 + age * .42)
        wake.material.opacity = .72 * (1 - age / 1.4)
      }
    },
  }
}
