// A small set of turned, carved and painted parts. One palette per exhibit
// lets the shared loader release all of its geometry and textures together.
import * as T from '../shared/three/three.module.js'
export { T }
export const tau = Math.PI * 2
export const vec = (...args) => new T.Vector3(...args)

export function sheet(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
export function texture(ctx) {
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const finishes = {
  walnut: ['#99522b', .42, .03, true], rose: ['#6d311b', .46, .02, true],
  oak: ['#e1944c', .45, 0, true], maple: ['#ffcd80', .43, 0, true],
  brass: ['#e6a346', .29, .73], gold: ['#ffcf70', .26, .68], bronze: ['#a7692c', .34, .59],
  iron: ['#3a5054', .31, .58], teal: ['#197f7b', .34, .12], red: ['#d54a30', .33, .09],
  blue: ['#287db1', .32, .02], cream: ['#fff1cd', .52], ivory: ['#fffae8', .38],
  honey: ['#ffad23', .3, .12], ink: ['#30221d', .48],
}
const materials = new Map(), shapes = new Map()
let grain
export function newPalette() {
  materials.clear()
  shapes.clear()
  grain = null
}

function timber() {
  const ctx = sheet(512)
  const pixels = ctx.createImageData(512, 512)
  let seed = 35
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    seed = (seed * 16807) % 2147483647
    const v = y + Math.sin(y * .03 + x * .02) * 4 + Math.sin(x * .041 + y * .055)
    const ring = Math.sin(v * .34 + 2 * Math.sin(v * .11))
    const shade = 213 + 19 * ring + 9 * Math.sin(v * 1.51) + seed / 2147483647 * 22
    pixels.data.set([shade, shade, shade, 255], 4 * (x + y * 512))
  }
  ctx.putImageData(pixels, 0, 0)
  return texture(ctx)
}
export function material(key) {
  if (key.isMaterial) return key
  if (!materials.has(key)) {
    const [color, roughness = .48, metalness = 0, wood] = finishes[key] || [key]
    const mat = new T.MeshStandardMaterial({ color, roughness, metalness })
    if (wood) mat.map = grain ??= timber()
    materials.set(key, mat)
  }
  return materials.get(key)
}
export function glass(color = '#a6e4e6', opacity = .12) {
  return new T.MeshPhongMaterial({
    color, opacity, transparent: true, depthWrite: false, side: T.DoubleSide,
    shininess: 88, specular: 0xcee7e0,
  })
}
export function paint(color, opacity = 1) {
  return new T.MeshBasicMaterial({ color, opacity, transparent: opacity < 1,
    depthWrite: opacity >= 1, side: T.DoubleSide })
}

function shape(id, build) {
  if (!shapes.has(id)) shapes.set(id, build())
  return shapes.get(id)
}
function place(parent, item, x, y, z) {
  item.position.set(x, y, z)
  parent.add(item)
  return item
}
export function group(parent, x = 0, y = 0, z = 0) {
  return place(parent, new T.Group(), x, y, z)
}
export function mesh(parent, geo, key, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material(key))
  m.castShadow = m.receiveShadow = !m.material.transparent && !m.material.isMeshBasicMaterial
  return place(parent, m, x, y, z)
}
export function box(parent, key, x, y, z, w, h, d) {
  const m = mesh(parent, shape('box', () => new T.BoxGeometry()), key, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function ball(parent, key, x, y, z, rx, ry = rx, rz = rx) {
  const m = mesh(parent, shape('sphere', () => new T.SphereGeometry(1, 24, 16)), key, x, y, z)
  m.scale.set(rx, ry, rz)
  return m
}
export function cyl(parent, key, x, y, z, radius, height, top = radius, sides = 32) {
  const geo = shape('cyl' + sides + '/' + top / radius, () => new T.CylinderGeometry(top / radius, 1, 1, sides))
  const m = mesh(parent, geo, key, x, y, z)
  m.scale.set(radius, height, radius)
  return m
}
export function rod(parent, key, a, b, radius) {
  const start = vec(...a), end = vec(...b)
  const c = cyl(parent, key, ...start.clone().lerp(end, .5).toArray(), radius, start.distanceTo(end), radius, 12)
  c.quaternion.setFromUnitVectors(vec(0, 1, 0), end.sub(start).normalize())
  return c
}
export function ring(parent, key, x, y, z, radius, wire, sides = 48) {
  return mesh(parent, shape('torus' + [radius, wire, sides], () =>
    new T.TorusGeometry(radius, wire, 8, sides)), key, x, y, z)
}
export function tube(parent, key, points, radius, segments = 40) {
  const path = new T.CatmullRomCurve3(points.map(p => vec(...p)))
  return mesh(parent, new T.TubeGeometry(path, segments, radius, 7, false), key)
}
export function carve(parent, key, path, depth, bevel = .02) {
  const geo = new T.ExtrudeGeometry(path, { depth, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, bevelEnabled: !!bevel, curveSegments: 16 })
  geo.center()
  // Map wood grain across the whole face of an extruded piece.
  const bounds = geo.boundingBox, size = bounds.getSize(vec())
  const { position, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, position.getX(i) / size.x + .5, position.getY(i) / size.y + .5)
  }
  return mesh(parent, geo, key)
}
export function slab(parent, key, x, y, z, w, h, d, corner = .16) {
  const r = Math.min(corner, d / 2, w / 2)
  const s = new T.Shape()
  s.moveTo(r, 0)
  s.lineTo(w - r, 0)
  s.quadraticCurveTo(w, 0, w, r)
  s.lineTo(w, d - r)
  s.quadraticCurveTo(w, d, w - r, d)
  s.lineTo(r, d)
  s.quadraticCurveTo(0, d, 0, d - r)
  s.lineTo(0, r)
  s.quadraticCurveTo(0, 0, r, 0)
  const bevel = Math.min(.045, h / 4)
  const m = carve(parent, key, s, h - bevel * 2, bevel)
  m.rotation.x = -Math.PI / 2
  m.position.set(x, y, z)
  return m
}

// Flatten repeated fixed parts into one draw call per mould and finish.
export function batch(root) {
  root.updateMatrixWorld(true)
  const inverse = root.matrixWorld.clone().invert()
  const sets = new Map()
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.material.transparent) return
    const id = o.geometry.id + '/' + o.material.id
    if (!sets.has(id)) sets.set(id, [])
    sets.get(id).push(o)
  })
  for (const parts of sets.values()) {
    if (parts.length < 3) continue
    const one = parts[0]
    const instances = new T.InstancedMesh(one.geometry, one.material, parts.length)
    instances.castShadow = one.castShadow
    instances.receiveShadow = one.receiveShadow
    for (const [i, part] of parts.entries()) {
      instances.setMatrixAt(i, part.matrixWorld.clone().premultiply(inverse))
      part.removeFromParent()
    }
    root.add(instances)
  }
}

// Soft contact shadow and a turned, brass-inlaid plinth. The work surface is y=0.
export function base(parent, width, depth) {
  const root = group(parent)
  const ctx = sheet(512, 256)
  ctx.filter = 'blur(15px)'
  ctx.fillStyle = '#68380f69'
  ctx.fillRect(46, 48, 420, 165)
  const shadow = mesh(root, new T.PlaneGeometry(width * 1.27, depth * 1.52), new T.MeshBasicMaterial({
    map: texture(ctx), transparent: true, depthWrite: false,
  }), .13, -.65, .15)
  shadow.rotation.x = -Math.PI / 2
  slab(root, 'rose', 0, -.47, 0, width - .18, .22, depth - .18)
  slab(root, 'walnut', 0, -.27, 0, width, .32, depth)
  slab(root, 'gold', 0, -.125, 0, width + .025, .055, depth + .025)
  slab(root, 'walnut', 0, -.045, 0, width + .07, .1, depth + .07)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    cyl(root, 'bronze', x * (width / 2 - .5), -.58, z * (depth / 2 - .45), .22, .14)
    const stud = cyl(root, 'gold', x * (width / 2 - .2), .02, z * (depth / 2 - .2), .069, .033)
    box(root, 'bronze', stud.position.x, .038, stud.position.z, .09, .01, .014).rotation.y = x
  }
  batch(root)
  return root
}

export function dial(parent, x, y, z, size, color, sign) {
  const face = group(parent, x, y, z)
  face.scale.setScalar(size)
  const ctx = sheet(256)
  ctx.fillStyle = '#fff5d9'
  ctx.fillRect(0, 0, 256, 256)
  ctx.translate(128, 128)
  for (let i = 0; i <= 24; i++) {
    ctx.save()
    ctx.rotate((i / 24 - .5) * 4.35)
    ctx.fillStyle = i >= 20 ? '#bb3e22' : '#493824'
    ctx.fillRect(-2, -105, i % 4 ? 3 : 6, i % 4 ? 13 : 23)
    ctx.restore()
  }
  ctx.font = 'bold 57px Georgia,serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = color
  ctx.fillText(sign, 0, 77)
  cyl(face, 'bronze', 0, 0, 0, 1.06, .29).rotation.x = Math.PI / 2
  ring(face, 'gold', 0, 0, .16, .99, .105)
  mesh(face, new T.CircleGeometry(.95, 48), new T.MeshBasicMaterial({ map: texture(ctx) }), 0, 0, .17)
  const pointer = group(face, 0, 0, .20)
  box(pointer, paint(color), 0, .30, 0, .074, .99, .03)
  ball(face, 'iron', 0, 0, .24, .13)
  return value => { pointer.rotation.z = ( .5 - Math.max(0, Math.min(1, value))) * 4.35 }
}

export function propeller(parent, x, y, z, r, blades) {
  const rotor = group(parent, x, y, z)
  ball(rotor, 'brass', 0, 0, 0, r * .24, r * .22, r * .22)
  for (let i = 0; i < blades; i++) {
    const blade = group(rotor)
    blade.rotation.x = i * tau / blades
    ball(blade, 'gold', 0, r * .52, 0, r * .06, r * .46, r * .185).rotation.y = .56
    ball(blade, 'bronze', -.07 * r, .44 * r, -.02 * r, r * .025, r * .38, r * .043).rotation.y = .56
  }
  batch(rotor)
  return rotor
}

// Moving patches of reflected light on the water, seen through the ripples.
export function water(parent, width, depth, y, opacity) {
  const geo = new T.PlaneGeometry(width, depth, 65, 52)
  const mat = new T.MeshPhongMaterial({ color: 0x5ac4bd, transparent:true, opacity,
    shininess: 58, specular: 0xabcfc9, side:T.DoubleSide, depthWrite:false })
  const surface = mesh(parent, geo, mat, 0, y, 0)
  surface.rotation.x = -Math.PI / 2
  surface.renderOrder = 2
  const pos = geo.attributes.position
  return t => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getY(i)
      pos.setZ(i, .022 * Math.sin(7 * z + t * 1.7 + 1.6 * Math.cos(3 * x - t)) + .014 * Math.cos(5 * x + 5 * z - t))
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}
