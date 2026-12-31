// A small set of reusable turned and bevelled pieces. Keep meshes individually
// addressable for picking, even though the studio batches them for drawing.
import * as T from '/shared/three/three.module.js'

export const tau = Math.PI * 2
export const C = {
  cream: '#f6ecd9', white: '#fffdf6', butter: '#e8c889', gold: '#dbae55', brass: '#ac793b',
  brown: '#895744', oak: '#bc8b5b', dark: '#573e30', navy: '#273e52', ink: '#30252a',
  glass: '#7fa1a9', blue: '#507992', teal: '#49827c', mint: '#96b897', grass: '#a2b887',
  leaf: '#507f5f', pine: '#375e4d', sand: '#d9be8d', red: '#b7372d', coral: '#c8755d',
  orange: '#dc873c', pink: '#ca8580', plum: '#82569c', stone: '#c7beaa', road: '#646f79',
  sea: '#78a8a7', foam: '#dbe7d9', deep: '#477b82',
}
const geometries = new Map(), paints = new Map()
function shape(key, build) {
  if (!geometries.has(key)) geometries.set(key, build())
  return geometries.get(key)
}

export function paint(color, finish = 'clay') {
  const key = color + finish
  if (!paints.has(key)) {
    const metal = finish === 'metal', lit = finish === 'lit', clear = finish === 'glass'
    const material = new T.MeshStandardMaterial({
      color, roughness : metal ? .35 : clear ? .21 : .79, metalness : metal ? .27 : 0,
      emissive : lit ? color : 0, emissiveIntensity : .48,
      transparent : clear, opacity : clear ? .38 : 1, depthWrite : !clear,
    })
    material.name = finish
    paints.set(key, material)
  }
  return paints.get(key)
}
export const gold = paint(C.gold, 'metal'), brass = paint(C.brass, 'metal')
export const glow = paint('#e3b55d', 'lit')

export function group(parent, x = 0, y = 0, z = 0, size = 1) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.scale.setScalar(size)
  parent.add(g)
  return g
}

function piece(parent, geometry, color, x, y, z, w, h, d) {
  const mesh = new T.Mesh(geometry, color.isMaterial ? color : paint(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  parent.add(mesh)
  return mesh
}

function bevel() {
  const geo = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
  const { position, normal } = geo.attributes
  const p = new T.Vector3(), n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    for (const k of ['x', 'y', 'z']) {
      n[k] = Math.abs(p[k]) > .4 ? Math.sign(p[k]) : 0
      p[k] = Math.sign(p[k]) * .385
    }
    n.normalize()
    p.addScaledVector(n, .115)
    position.setXYZ(i, p.x, p.y, p.z)
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return geo
}

export function box(p, color, x, y, z, w, h, d, round = true) {
  const geo = round ? shape('bevel', bevel) : shape('box', () => new T.BoxGeometry())
  return piece(p, geo, color, x, y, z, w, h, d)
}

export function ball(p, color, x, y, z, rx, ry = rx, rz = rx) {
  const geo = Math.min(rx, ry, rz)<.10 ? shape('bead', () => new T.SphereGeometry(1, 8, 5)) :
    shape('ball', () => new T.SphereGeometry(1, 14, 10))
  return piece(p, geo, color, x, y, z, rx, ry, rz)
}

export function cyl(p, color, x, y, z, r, h, top = r, sides = r<.12 ? 10 : r<.33 ? 16 : 24) {
  const ratio = top/r
  const geo = shape('c' + sides + '/' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, sides))
  return piece(p, geo, color, x, y, z, r, h, r)
}

export function ring(p, color, x, y, z, r, thickness) {
  const geo = shape('r' + thickness/r, () => new T.TorusGeometry(1, thickness/r, 6, 40))
  const hoop = piece(p, geo, color, x, y, z, r, r, r)
  hoop.rotation.x = Math.PI/2
  return hoop
}

export function rod(p, color, start, end, r) {
  const a = new T.Vector3(...start), b = new T.Vector3(...end)
  const mid = a.clone().lerp(b, .5)
  const m = cyl(p, color, ...mid.toArray(), r, a.distanceTo(b), r, 10)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}

export function sea(root, width, depth) {
  const water = group(root)
  water.scale.z = depth / width
  cyl(water, C.deep, 0, -.68, 0, width-.12, .32, width, 80)
  cyl(water, C.sea, 0, -.45, 0, width, .18, width-.06, 80)
  ring(water, '#a8c8bd', 0, -.38, 0, width-.08, .043)
  const glints = []
  for (let i = 0; i < 84; i++) {
    const a = i * 2.4
    // Keep the reflections in the exposed sea between the beaches.
    const r = width < 7 ? width-.21-.45*(i%7)/7 : Math.sqrt((i+.5)/84) * (width-.28)
    const x = r*Math.cos(a), z = r*Math.sin(a)
    const glint = ball(water, i%3 ? '#b0c8bc' : C.foam, x, -.354, z, .12, .017, .039)
    glints.push(glint)
  }
  return time => {
    glints.forEach((m, i) => {
      m.scale.x = .021 + .199 * (.5 + .5*Math.sin(i*45 + time*2.2))**2
      m.position.y = -.358 + .009*Math.sin(i*3 + time*2)
    })
  }
}

export function island(root, x, z, radius, depth = radius) {
  const land = group(root, x, 0, z)
  const base = group(land)
  base.scale.z = depth/radius
  cyl(base, '#b9d6cb', 0, -.35, 0, radius+.23, .03, radius+.17, 72)
  cyl(base, C.sand, 0, -.245, 0, radius, .23, radius-.18, 72)
  cyl(base, '#6a8a5c', 0, -.095, 0, radius-.21, .15, radius-.27, 72)
  cyl(base, C.grass, 0, -.025, 0, radius-.25, .05, radius-.33, 72)
  for (let i = 0; i < 36; i++) {
    const r = radius-.16, a = i*2.4, size = .065+.08*(i%3)
    ball(base, i%5 ? C.sand : '#e9d5aa', r*Math.cos(a), -.196, r*Math.sin(a), size, .072, size)
  }
  return land
}

export function tree(p, x, z, size = 1, kind = 'oak') {
  const t = group(p, x, 0, z, size)
  t.userData.shadow = .69
  cyl(t, C.brown, 0, .37, 0, .102, .74, .065, 10)
  if (kind === 'pine') {
    for (let i = 0; i<3; i++) cyl(t, [C.pine, '#497360', '#709365'][i], 0, .66+i*.31, 0, .46-.073*i, .77, .045, 10)
  } else {
    const bloom = kind === 'bloom'
    ball(t, bloom ? C.pink : C.leaf, 0, .89, 0, .45, .57, .44)
    ball(t, bloom ? '#e5ae9d' : '#728f58', -.22, .87, .13, .32, .36, .32)
    ball(t, bloom ? '#f2cdbb' : '#8ea764', .09, 1.21, .07, .33, .34, .32)
    if (kind === 'apple' || kind === 'orange' || bloom) for (let i = 0; i<10; i++) {
      const a = i * 2.4
      ball(t, bloom ? C.cream : kind === 'apple' ? C.red : C.orange,
        .428*Math.sin(a), .79+(i%4)*.14, .428*Math.cos(a), bloom ? .055 : .11)
    }
  }
  return t
}

export function flower(p, x, z, color) {
  rod(p, C.leaf, [x, 0, z], [x, .18, z], .019)
  ball(p, color, x, .21, z, .078, .065, .078)
  ball(p, C.butter, x, .265, z, .035)
}

export function flag(p, x, y, z, color, size = 1) {
  const f = group(p, x, y, z, size)
  cyl(f, C.cream, 0, .39, 0, .027, .78)
  ball(f, gold, 0, .79, 0, .05)
  box(f, color, .21, .59, 0, .43, .27, .047)
  return f
}

// Little wooden people, with independent shoulder joints for waves and votes.
const skin = ['#ffc396', '#ce8b61', '#ffcf9f', '#98573c', '#f2a876']
const hair = [C.dark, '#4b2820', '#ae572c', '#31252b', '#65332a']
export function citizen(p, i, color, size = 1) {
  const person = group(p, 0, 0, 0, size)
  person.userData.shadow = .394
  const face = skin[i%5], locks = hair[i%5]
  const arms = []
  for (const side of [-1, 1]) {
    ball(person, C.navy, side*.105, .073, .03, .09, .072, .135)
    const arm = group(person, side*.18, .37, 0)
    cyl(arm, color, 0, -.095, 0, .079, .2, .072, 10)
    ball(arm, face, 0, -.22, 0, .08)
    arm.rotation.z = side*.34
    arms.push(arm)
  }
  cyl(person, color, 0, .276, 0, .204, .37, .16, 16)
  ball(person, C.cream, 0, .438, .004, .17, .048, .157)
  ball(person, face, 0, .69, 0, .292, .292, .28)
  ball(person, locks, 0, .831, -.043, .303, .199, .286)
  for (const side of [-1, 1]) {
    ball(person, locks, side*.237, .75, -.014, .074, .138, .138)
    ball(person, C.ink, side*.103, .691, .26, .029, .041, .028)
    ball(person, '#eb8168', side*.161, .62, .225, .045, .024, .021)
    if (i%3 === 0) ball(person, locks, side*.246, .93, -.048, .125)
  }
  if (i%3 === 1) {
    ball(person, color, 0, .923, -.032, .312, .153, .29)
    ball(person, color, 0, .902, .22, .255, .03, .161)
    ball(person, C.butter, 0, 1.072, 0, .043)
  }
  if (i%3 === 2) ball(person, locks, -.099, .829, .181, .175, .083, .102).rotation.z = .3
  const smile = group(person, 0, .607, .272)
  for (const side of [-1, 1]) box(smile, C.dark, side*.021, 0, 0, .056, .018, .019).rotation.z = side*.45
  return { person, arms, smile }
}

// Local +X is the nose. Wheels and windows are visible on both sides.
export function car(p, color, size = 1, kind = 'car') {
  const body = group(p, 0, 0, 0, size)
  body.userData.shadow = .644
  const van = kind !== 'car'
  box(body, color, 0, .236, 0, 1.03, .274, .53)
  box(body, C.navy, 0, .14, 0, .92, .1, .46)
  box(body, C.glass, van ? .295 : -.032, .427, 0, van ? .32 : .61, .25, .46)
  box(body, color, van ? .284 : -.046, .556, 0, van ? .36 : .57, .075, .47)
  if (van) box(body, color, -.194, .436, 0, .586, .325, .49)
  for (const s of [-1, 1]) {
    for (const x of [-.32, .32]) {
      cyl(body, C.ink, x, .13, .25*s, .131, .083, .131, 14).rotation.x = Math.PI/2
      cyl(body, C.cream, x, .13, .297*s, .065, .02, .065, 12).rotation.x = Math.PI/2
    }
    ball(body, glow, .502, .247, .157*s, .036, .052, .057)
    if (!van) box(body, color, -.04, .44, .235*s, .052, .21, .027)
    if (kind === 'ambulance') {
      box(body, C.red, -.19, .435, .25*s, .19, .057, .02)
      box(body, C.red, -.19, .435, .25*s, .057, .19, .021)
    }
  }
  if (van) {
    cyl(body, paint(kind === 'fire' ? C.glass : C.red, 'lit'), .26, .651, 0, .074, .105)
    if (kind === 'fire') {
      for (const z of [-.106, .106]) box(body, C.cream, -.128, .668, z, .8, .046, .044)
      for (let i = 0; i<5; i++) box(body, C.cream, -.45+.16*i, .668, 0, .043, .045, .21)
    }
  }
  return body
}

export function cottage(p, x, z, size = 1, roof = C.red) {
  const house = group(p, x, 0, z, size)
  house.userData.shadow = 1.028
  box(house, C.cream, 0, .44, 0, 1.08, .88, .9)
  box(house, C.oak, 0, .27, .462, .28, .54, .045)
  for (const s of [-1, 1]) {
    box(house, C.glass, .35*s, .55, .46, .21, .26, .042)
    box(house, C.glass, .54*s, .53, 0, .033, .31, .36)
    box(house, roof, .308*s, 1.005, 0, .76, .12, 1.12).rotation.z = -s*.55
  }
  const gable = cyl(house, C.cream, 0, .956, 0, .28, .89, .28, 3)
  gable.scale.x = .624
  gable.rotation.x = -Math.PI/2
  box(house, C.brown, .33, 1.18, -.27, .17, .45, .18)
  return house
}
