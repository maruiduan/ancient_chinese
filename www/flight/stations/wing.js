import { airfoil, clamp, profile } from '../flight-core.js'
import { T, tau, base, group, box, cyl, ball, ring, glass, carve, rod, mesh, propeller,
  sheet, texture, paint, tube, dial, slab, batch, material } from '../model.js'

const chord = 3.62, center = .43

function foil(parent, bend) {
  const wing = group(parent)
  const path = new T.Shape()
  // Cosine spacing resolves the leading edge on all three profiles.
  for (let i = 0; i <= 100; i++) {
    const u = (1 - Math.cos(i * tau / 100)) / 2
    const x = chord * (u - .5), y = chord * profile(u, bend, i <= 50 ? 1 : -1)
    if (i) path.lineTo(x, y)
    else path.moveTo(x, y)
  }
  const ys = path.getPoints().map(p => p.y)
  const mid = (Math.max(...ys) + Math.min(...ys)) / 2
  function layer(key, depth, z) {
    const part = carve(wing, key, path, depth, .008)
    part.position.set(0, mid, z)
  }
  layer('oak', 1.52, 0)
  for (const s of [-1, 1]) {
    layer('red', .12, s * .825)
    layer('brass', .075, s * .925)
    layer('maple', .04, s * .99)
    const line = Array.from({ length:24 }, (_, i) => {
      const u = .04 + .9 * i / 23
      return [chord * (u - .5), chord * profile(u, bend, 0), s * 1.02]
    })
    tube(wing, 'walnut', line, .015)
    for (const u of [.09, .48, .78]) {
      ball(wing, 'bronze', chord * (u - .5), chord * profile(u, bend, 0), 1.034, .042)
    }
  }
  for (const u of [.065, .73]) {
    const y = chord * profile(u, bend, 1)
    rod(wing, 'gold', [chord * (u - .5), y, -.76], [chord * (u - .5), y, .76], .023)
  }
  batch(wing)
  return wing
}

function intake(parent, y, radius) {
  const fan = group(parent, -3.88, y, 0)
  for (const x of [-.24, .24]) {
    ring(fan, 'bronze', x, 0, 0, radius + .04, .12).rotation.y = Math.PI / 2
    ring(fan, 'gold', x - .09, 0, 0, radius + .04, .061).rotation.y = Math.PI / 2
  }
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12
    const yy = Math.cos(a) * (radius + .05), z = Math.sin(a) * (radius + .05)
    rod(fan, 'brass', [-.24, yy, z], [.24, yy, z], .045)
    ball(fan, 'iron', -.385, yy, z, .038)
  }
  for (const z of [-.74, .74]) {
    rod(fan, 'brass', [0, -y, z], [0, -radius * .75, z], .094)
  }
  // Brass honeycomb behind the rotor straightens the outgoing stream.
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const z = i * .232, yy = (j + i % 2 / 2) * .268
    if (Math.hypot(z, yy) > radius - .04) continue
    ring(fan, 'bronze', .43, yy, z, .155, .014, 6).rotation.y = Math.PI / 2
  }
  ring(fan, 'brass', .43, 0, 0, radius, .055).rotation.y = Math.PI / 2
  batch(fan)
  return propeller(fan, 0, 0, 0, radius, 8)
}

// A ribbon's texture coordinate is travel time along the smoke line.
// Spreading out the highlights over the fast side makes them speed up there.
function smoke(root, band, lane) {
  const ctx = sheet(256, 32)
  const color = band > 0 ? '#217b81' : '#b35a21'
  const flow = ctx.createLinearGradient(0, 0, 0, 32)
  flow.addColorStop(0, color + '00')
  flow.addColorStop(.5, color)
  flow.addColorStop(1, color + '00')
  ctx.fillStyle = flow
  ctx.fillRect(0, 0, 256, 32)
  const streak = ctx.createLinearGradient(6, 0, 123, 0)
  streak.addColorStop(0, '#ffffff00')
  streak.addColorStop(1, '#fffef8')
  ctx.fillStyle = streak
  ctx.fillRect(0, 13, 120, 6)
  ctx.beginPath()
  ctx.arc(128, 16, 8, 0, tau)
  ctx.fill()
  const map = texture(ctx)
  map.wrapS = T.RepeatWrapping
  map.offset.x = lane * .26
  const count = 90
  const geo = new T.PlaneGeometry(1, 1, count, 1)
  const mat = new T.MeshBasicMaterial({ map, side:T.DoubleSide, transparent:true, depthWrite:false, toneMapped:false })
  const ribbon = mesh(root, geo, mat)
  ribbon.frustumCulled = false
  ribbon.renderOrder = 4
  const { position, uv } = geo.attributes
  return (s, f, angle, y, time, dt) => {
    ribbon.visible = s.speed > 0
    if (!ribbon.visible) return
    mat.opacity = Math.min(1, s.speed / 4) * (1 - lane * .095)
    map.offset.x -= dt * s.speed * .105
    // Keep the low-pressure dye on the fast side during negative lift.
    const side = f.lift < 0 ? -band : band
    const localSpeed = side > 0 ? f.upper : f.lower
    let distance = 0
    for (let i = 0; i <= count; i++) {
      const x = -3.26 + 7.46 * i / count
      const u = (x - center) / chord + .5
      const near = clamp(1 - Math.max(-u, u - 1, 0) * 1.85)
      const fade = near * near * (3 - 2 * near)
      // Follow a smoothed contour just outside the foil. The flow turns
      // before it reaches the leading edge, including on the outer lines.
      const along = clamp((u + .22) / 1.44)
      const arc = Math.sin(Math.PI * along)
      const bend = chord * (profile(along, s.camber, side) * Math.sqrt(arc) -
        Math.sin(angle) * Math.sin((along - .5) * Math.PI) * .58)
      const spread = .145 + lane * .28
      const wrap = fade * (bend * (1 - .14 * lane) + side * .07) + side * .10 * (1 - fade)
      const shed = side > 0 && u > .48 ? f.separation * clamp((u - .48) * 2.8) : 0
      const height = y + side * spread + wrap + .48 * shed +
        (.014 + .15 * shed) * Math.sin(x * (2 + 3 * shed) - time * 5 + lane * .39)
      const thickness = (.061 - .004 * lane) * (1 + shed)
      distance += 7.46 / count / (1 + fade * (localSpeed / s.speed - 1)) / 1.37
      for (const j of [0, 1]) {
        const index = i + (count + 1) * j
        position.setXYZ(index, x, height + (j ? -thickness : thickness), 1.08 - lane * .17)
        uv.setX(index, distance)
      }
    }
    position.needsUpdate = uv.needsUpdate = true
  }
}

export function wing(root, portrait) {
  const middle = portrait ? 2.66 : 2.15
  const ceiling = middle * 2 + .13
  base(root, 9.46, 4)
  const frame = group(root)
  const pane = glass('#b0e4e5', .072)
  box(frame, pane, 0, middle, 0, 8.94, ceiling - .2, 3.45).renderOrder = 3
  for (const side of [-1, 1]) {
    const z = side * 1.74
    for (const x of [-4.48, 4.48]) {
      cyl(frame, 'brass', x, ceiling / 2, z, .055, ceiling)
      for (const y of [.17, ceiling - .15]) {
        cyl(frame, 'bronze', x, y, z, .135, .29)
        cyl(frame, 'gold', x, y, z, .144, .11)
      }
      ball(frame, 'gold', x, ceiling, z, .13, .095, .13)
    }
    for (const y of [.12, ceiling]) {
      box(frame, y < 1 ? 'oak' : 'brass', 0, y, z, 8.97, y < 1 ? .22 : .065, .11)
      box(frame, 'brass', side * 4.48, y, 0, .09, .10, 3.46)
    }
    box(frame, paint('#ffffff', .74), 0, ceiling - .09, z, 8.86, .018, .024)
  }
  for (const x of [-2.3, 2.3]) {
    for (const z of [-1.08, 1.08]) box(frame, 'bronze', x, .05, z, .075, .05, 1.08)
  }
  batch(frame)
  const rotor = intake(root, middle, portrait ? 1.57 : 1.43)
  const pivot = -.27
  const guide = group(root, pivot, 0, 1.18)
  cyl(guide, 'bronze', 0, .10, 0, .41, .18, .35)
  cyl(guide, 'gold', 0, .25, 0, .3, .15, .23)
  cyl(guide, 'iron', 0, .78, 0, .10, 1.17)
  const shaft = cyl(guide, 'gold', 0, 0, 0, .067, 1)
  const coils = Array.from({length:160}, (_, i) => {
    const v = i / 159
    return [.176 * Math.cos(tau * 9 * v), v, .176 * Math.sin(tau * 9 * v)]
  })
  const spring = group(guide, 0, .34)
  tube(spring, 'brass', coils, .025, 190)
  const liftArm = group(guide)
  cyl(liftArm, 'bronze', 0, -.40, 0, .23, .11)
  cyl(liftArm, 'gold', 0, -.27, 0, .13, .25)
  cyl(liftArm, 'brass', 0, 0, 0, .162, .4).rotation.x = Math.PI / 2
  const axle = group(liftArm)
  cyl(axle, 'iron', 0, 0, .215, .112, .058).rotation.x = Math.PI / 2
  box(axle, 'gold', 0, 0, .246, .133, .026, .018)
  const foils = [0, 1, 2].map(bend => {
    const part = foil(axle, bend)
    part.position.set(center - pivot, 0, -1.18)
    return part
  })
  const dials = group(root, .05, .26, 2.02)
  dials.rotation.x = -.29
  slab(dials, 'rose', 0, -.22, -.10, 3.72, .42, .39)
  const lift = dial(dials, -1.07, .13, .16, .57, '#006e7e', '↑')
  const drag = dial(dials, 1.07, .13, .16, .57, '#b8471a', '→')
  cyl(dials, 'brass', 0, -.014, .18, .2, .20).rotation.x = Math.PI / 2
  const lamp = material('teal').clone()
  ball(dials, lamp, 0, -.014, .28, .15)
  const streams = []
  for (let i = 0; i < 5; i++) for (const side of [1, -1]) streams.push(smoke(root, side, i))
  const vortices = Array.from({length:3}, (_, i) => {
    const path = Array.from({length:48}, (_, j) => {
      const a = j * .22, r = j * .006
      return [r * Math.cos(a), r * Math.sin(a), .003 * j]
    })
    return tube(root, paint('#007788', .87), path, .029)
  })
  return {
    // Keep the flow horizontal so the angle of attack reads against the frame.
    view:{ w:10.88, h:ceiling + 1.72, y:middle - .30, pitch:.04, yaw:-.24 },
    update(s, time, dt) {
      const f = airfoil(s)
      const shudder = f.stalled ? Math.sqrt(f.separation) : 0
      const y = middle + s.rise * .66 + .055 * shudder * Math.sin(time * 39)
      const angle = s.angle * Math.PI / 180 + .032 * shudder * Math.sin(time * 47)
      rotor.rotation.x -= s.speed * dt * .87
      foils.forEach((part, i) => { part.visible = i === s.camber })
      shaft.position.y = y / 2
      shaft.scale.y = y
      liftArm.position.y = y
      spring.scale.y = y - .78
      axle.rotation.z = -angle
      lift(f.liftDial)
      drag(f.dragDial)
      lamp.color.set(f.stalled ? '#ed3b13' : f.airborne ? '#10cf79' : '#ef9b1e')
      lamp.emissive.copy(lamp.color).multiplyScalar(.6)
      streams.forEach(flow => flow(s, f, angle, y - Math.sin(angle) * (center - pivot), time, dt))
      vortices.forEach((swirl, i) => {
        swirl.visible = f.stalled
        swirl.position.set(1.58 + .86 * i, y + .51 + .18 * Math.sin(i + time * 4), 1.1)
        swirl.rotation.z = i + time * 4
        swirl.scale.setScalar(.7 + shudder * .6)
      })
    },
  }
}
