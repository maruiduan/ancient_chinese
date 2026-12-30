import { depths } from '../flight-core.js'
import { T, tau, mesh, group, base, ball, box, rod, cyl, slab, glass, paint, propeller, water,
  ring, tube, batch, dial, sheet, texture } from '../model.js'

function reef(parent, y) {
  const root = group(parent, -3.29, 0, -.56)
  for (let i = 0; i < 7; i++) {
    const t = i / 7
    const rock = ball(root, i % 2 ? '#728f7f' : '#93ad90', .14 * Math.sin(i * 4), t * y * .86, 0,
      .87 - t * .39, .42 + t * .12, .81 - t * .32)
    rock.rotation.z = Math.sin(i * 4) * .18
  }
  for (let i = 0; i < 5; i++) {
    const color = ['#ec7040', '#d9413a', '#f8b02b', '#ea4c31', '#e97b57'][i]
    const branch = group(root, (i - 2) * .28, y * .66 + .13 * Math.cos(i), (i % 2) * .53)
    branch.rotation.z = (2 - i) * .25
    const h = .7 + (i % 3) * .26
    rod(branch, color, [0, 0, 0], [0, h, 0], .082)
    ball(branch, color, 0, h, 0, .082)
    for (const sign of [-1, 1]) {
      const start = h * (.51 + sign * .12)
      tube(branch, color, [[0, start, 0], [.20 * sign, start + .06, 0], [.21 * sign, start + .34, .04]], .064, 10)
      ball(branch, color, .21 * sign, start + .34, .04, .064)
    }
  }
  batch(root)
}

function wreck(parent, y) {
  const ship = group(parent, 3.27, y - .83, -.26)
  const mound = mesh(parent, new T.SphereGeometry(1, 32, 12, 0, tau, 0, Math.PI / 2),
    '#b79c68', 3.27, .18, -.26)
  mound.scale.set(1.16, y - .86, .77)
  ship.rotation.z = -.22
  ball(ship, 'rose', 0, -.035, 0, .96, .38, .47)
  for (let i = 0; i < 3; i++) {
    box(ship, i === 1 ? 'walnut' : 'oak', 0, .08 + .12 * i, 0, 1.69 + i * .1, .106, .85)
    box(ship, 'rose', -.62 + .38 * i, .36, .37, .072, .33 + .07 * i, .085).rotation.z = .11 * i
  }
  for (let i = 0; i < 4; i++) ball(ship, 'iron', -.61 + i * .41, .20, .443, .065)
  rod(ship, 'walnut', [-.07, .3, 0], [.13, 1.46, 0], .06)
  rod(ship, 'oak', [-.55, 1.22, 0], [.61, 1.05, 0], .042)
  rod(ship, 'cream', [-.86, .36, 0], [.09, 1.21, 0], .012)
  rod(ship, 'cream', [.85, .35, 0], [.09, 1.21, 0], .012)
  box(ship, 'red', .34, 1.42, 0, .43, .18, .045)
  batch(ship)
}

function ruler(root, top, span) {
  const ctx = sheet(128, 1024)
  ctx.fillStyle = '#ffe1a0'
  ctx.fillRect(0, 0, 128, 1024)
  ctx.fillStyle = '#523218'
  ctx.textAlign = 'right'
  ctx.font = 'bold 48px Arial'
  for (let i = 0; i <= 20; i++) {
    const y = 32 + 48 * i
    ctx.fillRect(i % 5 ? 105 : 79, y - 2, 54, i % 5 ? 4 : 7)
    if (!(i % 5)) ctx.fillText(i, 68, y + 16)
  }
  const height = span * 1024 / 960
  box(root, 'brass', -4.43, top - span / 2, 1.48, .64, height + .13, .11)
  mesh(root, new T.PlaneGeometry(.55, height), new T.MeshBasicMaterial({ map:texture(ctx) }),
    -4.43, top - span / 2, 1.545)
  const marker = group(root, -4.05, top, 1.57)
  cyl(marker, 'red', 0, 0, 0, .12, .36, 0, 4).rotation.z = Math.PI / 2
  return marker
}

function vessel(parent) {
  const sub = group(parent)
  const body = group(sub)
  // The clear shell shares its axis with the end caps, shaft and bands.
  cyl(body, glass('#d4ffff', .10), 0, 0, 0, .67, 2.82).rotation.z = Math.PI / 2
  for (const sign of [-1, 1]) {
    const cap = mesh(body, new T.SphereGeometry(1, 36, 24, 0, tau, 0, Math.PI / 2),
      'brass', sign * 1.36, 0, 0)
    cap.scale.set(.67, .93, .67)
    cap.rotation.z = -sign * Math.PI / 2
  }
  for (const x of [-1.36, 0, 1.36]) {
    ring(body, 'gold', x, 0, 0, .657, .067).rotation.y = Math.PI / 2
    for (let i = -2; i <= 2; i++) {
      ball(body, 'bronze', x, .718 * Math.sin(i * .52), .718 * Math.cos(i * .52), .032)
    }
  }
  for (const y of [-.54, .54]) {
    rod(body, 'gold', [-1.42, y, .4], [1.42, y, .4], .058)
    rod(body, 'iron', [-1.42, y, -.4], [1.42, y, -.4], .049)
  }
  const tank = glass('#f8ffff', .07)
  const levels = [-.68, .68].map(x => {
    box(body, 'cream', x, 0, -.28, 1.22, .91, .07)
    box(body, tank, x, 0, .08, 1.16, .92, .77)
    const fluid = box(sub, '#009fc7', x, -.22, .09, 1.12, .44, .63)
    const edge = box(sub, paint('#9dfaff'), x, 0, .42, 1.14, .04, .03)
    for (let i = -3; i <= 3; i++) {
      box(body, 'iron', x + .43, .108 * i, .49, i ? .11 : .22, .022, .023)
    }
    return { fluid, edge }
  })
  slab(body, 'bronze', -.4, .72, 0, .86, .26, .49)
  slab(body, 'gold', -.4, .86, 0, .87, .077, .51)
  tube(body, 'brass', [[-.39, .86, 0], [-.39, 1.23, 0], [-.32, 1.32, 0], [-.02, 1.32, 0]], .092, 20)
  cyl(body, 'iron', 0, 1.32, 0, .126, .21).rotation.z = Math.PI / 2
  ball(body, 'teal', .11, 1.32, 0, .04, .095, .095)
  ball(body, 'teal', 1.81, .05, .534, .276, .276, .14)
  ring(body, 'bronze', 1.81, .05, .57, .29, .064)
  ring(body, 'gold', 1.81, .05, .59, .29, .032)
  ball(body, 'ivory', 1.73, .16, .663, .053)
  ball(body, 'ivory', 2.22, -.16, .075, .118)
  box(body, 'teal', -2, 0, 0, .31, 1.39, .105).rotation.z = .23
  cyl(body, 'iron', -2.32, 0, 0, .096, .46).rotation.z = Math.PI / 2
  const rotor = propeller(sub, -2.58, 0, 0, .52, 5)
  const planes = [-1.91, 1.78].map(x => {
    const plane = group(sub, x, -.29, 0)
    ball(plane, 'teal', 0, 0, 0, .36, .061, 1.03)
    for (const z of [-1, 1]) ball(plane, 'gold', 0, 0, z, .13, .042, .075)
    return plane
  })
  batch(body)
  const gauge = dial(sub, -1.79, .085, .63, .24, '#a53018', '↓')
  return { sub, update(s, t, dt) {
    rotor.rotation.x += dt * (6 + Math.abs(s.velocity) * 4)
    gauge(s.fill)
    for (const {fluid, edge} of levels) {
      fluid.scale.y = Math.max(.003, .86 * s.fill)
      fluid.position.y = -.43 + .43 * s.fill
      edge.position.y = -.43 + .86 * s.fill
    }
    sub.rotation.z = -.04 * s.velocity + .009 * Math.sin(t * 2)
    planes.forEach(plane => { plane.rotation.z = -.114 * s.velocity })
  } }
}

export function sub(root, portrait) {
  const span = portrait ? 5.44 : 3.73
  const top = span + .97
  const height = top + 1.73
  base(root, 10.4, 3.86)
  const tank = group(root)
  slab(tank, '#f4ce89', 0, .11, 0, 9.89, .24, 3.44)
  box(tank, glass('#40bac1', .086), 0, top / 2 + .15, 0, 9.92, top + .31, 3.44).renderOrder = 3
  box(tank, glass('#c3e6eb', .038), 0, height / 2, 0, 9.97, height, 3.52)
  const backdrop = sheet(32, 256)
  const grad = backdrop.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#a1ece2')
  grad.addColorStop(1, '#317a8b')
  backdrop.fillStyle = grad
  backdrop.fillRect(0, 0, 32, 256)
  mesh(tank, new T.PlaneGeometry(9.94, top + .31),
    new T.MeshBasicMaterial({ map:texture(backdrop) }), 0, (top + .31) / 2, -1.71)
  for (const x of [-4.99, 4.99]) {
    for (const z of [-1.73, 1.73]) {
      cyl(tank, 'brass', x, height / 2, z, .07, height)
      for (const y of [.16, height - .15]) cyl(tank, 'gold', x, y, z, .14, .32)
    }
    box(tank, 'brass', x, height, 0, .132, .13, 3.56)
    box(tank, 'brass', 0, height, Math.sign(x) * 1.75, 9.99, .105, .11)
  }
  for (let i = 0; i < 60; i++) {
    const r = .056 + (i % 7) * .032
    ball(tank, ['#bb9468', '#d79f5c', '#eac681', '#f7e0a7'][i % 4],
      4.58 * Math.cos(i * 2.3), .22, 1.42 * Math.sin(i * 1.31), r, .68 * r, r)
  }
  batch(tank)
  const atDepth = d => top - span * d / 20
  const ripples = water(root, 9.95, 3.5, top + .31, .46)
  const marker = ruler(root, top, span)
  reef(root, atDepth(depths.reef))
  wreck(root, atDepth(depths.wreck))
  const guide = group(root)
  const line = paint('#ffdf3a')
  for (let i = 0; i < 25; i++) box(guide, line, i * .36 - 4.1, 0, .56, .22, .049, .04)
  batch(guide)
  const target = ring(root, paint('#ffe572'), 0, 0, .35, .77, .041)
  const { sub:boat, update } = vessel(root)
  boat.rotation.y = .13
  const bubbleGlass = glass('#eeffff', .44), bubbleEdge = paint('#ebffff', .89)
  const bubbles = Array.from({length:38}, (_, i) => {
    const bubble = group(root)
    ball(bubble, bubbleGlass, 0, 0, 0, .086)
    ring(bubble, bubbleEdge, 0, 0, .011, .081, .009, 16)
    ball(bubble, 'ivory', -.032, .04, .064, .018)
    bubble.scale.setScalar(.48 + .16 * (i % 6))
    return bubble
  })
  return {
    view:{ w:11.68, h:height + 1.23, y:height / 2 - .29, pitch:.107, yaw:-.11 },
    update(s, t, dt, valve) {
      boat.position.set(.31, atDepth(s.depth), .57)
      update(s, t, dt)
      ripples(t)
      marker.position.y = boat.position.y
      guide.position.y = atDepth(depths[s.target])
      target.position.set(s.target === 'reef' ? -3.20 : 3.43, guide.position.y, .65)
      target.scale.setScalar(.94 + .06 * Math.cos(4 * t))
      target.material.color.set(s.done ? '#8dff95' : '#ffe572')
      bubbles.forEach((bubble, i) => {
        const plume = i < 27, direction = valve < 0 ? -1 : 1
        const phase = (t * (plume ? .81 : .13) + i * .311) % 1
        const y = plume ? boat.position.y + direction * (.55 + phase * 2.5) : top * phase
        bubble.visible = (!plume || !!valve) && y < top + .31 && y > .28
        bubble.position.set((plume ? .31 + (i % 2 ? .69 : -.69) : 4.02 - i % 3) +
          Math.cos(3 * i + t * 4) * (.07 + phase * .19), y, plume ? 1.16 : -.67)
      })
    },
  }
}
