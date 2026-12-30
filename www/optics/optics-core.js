// World units are centimetres on the model. Y is up, +Z faces the visitor.
export const rad = Math.PI / 180
export const clamp = (n, min, max) => Math.max(min, Math.min(n, max))
export const mix = (a, b, t) => a + (b - a) * t

export const filters = {
  none: [1, 1, 1], red: [1, 0, 0], green: [0, 1, 0], blue: [0, 0, 1], yellow: [1, 1, 0],
}
export function rgb(lamps, filter = 'none', blocked = []) {
  return filters[filter].map((pass, i) => lamps[i] && !blocked[i] ? 255 * pass : 0)
}

export const screenZ = -2.48
export const trackZ = x => Math.sqrt(11 ** 2 - x ** 2) - 8.25
export const lampCenter = x => [x, .92, trackZ(x)]
export function projectShadow([x, y, z], [u, v, w]) {
  const scale = (screenZ - w) / (z - w)
  return [u + (x - u) * scale, v + (y - v) * scale]
}

// The silhouette of each block is the convex hull of its eight projected corners.
export function shadowHull({ center, size }, light) {
  const corners = Array.from({length: 8}, (_, mask) =>
    projectShadow(center.map((n, i) => n + (mask & (1 << i) ? .5 : -.5) * size[i]), light))
  corners.sort(([x,y],[u,v]) => x-u || y-v)
  function half(points) {
    const edge = []
    for (const p of points) {
      while (edge.length >= 2) {
        const [a,b] = edge.at(-2), [x,y] = edge.at(-1)
        if ((x-a)*(p[1]-b) > (y-b)*(p[0]-a)) break
        edge.pop()
      }
      edge.push(p)
    }
    return edge.slice(0,-1)
  }
  return half(corners).concat(half(corners.reverse()))
}

// Plan view [x,z]. A dial reads counterclockwise from the positive x axis.
export const direction = angle => [Math.cos(angle * rad), -Math.sin(angle * rad)]
const dot = ([a,b], [c,d]) => a*c + b*d
const cross = ([a,b], [c,d]) => a*d - b*c
const advance = ([x,z], [u,v], t) => [x+u*t, z+v*t]
const delta = ([x,z], [u,v]) => [x-u, z-v]
const epsilon = 1e-7

export function reflect(ray, normal) {
  return advance(ray, normal, -2 * dot(ray, normal) / dot(normal, normal))
}

export const mirrorRadius = .82
export const bellRadius = .48
export const levels = [
  { source: [-3.76,1.38], bell: [3.78,-1.38], walls: [[0,.77,.44,3.38]],
    mirrors: [[-1.65,1.38,25],[-1.65,-1.38,45]] },
  { source: [-3.76,1.48], bell: [-3.85,-1.48], walls: [[-2.15,0,4.85,.46]],
    mirrors: [[2.24,1.48,45],[2.24,-1.48,110]] },
  { source: [-3.76,1.57], bell: [2.55,1.67], walls: [[.26,1.04,.5,3.55],[-3.6,-.28,2.6,.43]],
    mirrors: [[-1.56,1.57,30],[-1.56,-1.59,45],[2.55,-1.59,115]] },
  { source: [-3.76,1.36], bell: [3.72,-1.36], walls: [],
    mirrors: [[-.98,1.36,60],[-.98,-1.36,25],[2.48,1.47,0]] },
]

function rectangle([x,z,w,h]) {
  const p = [[x-w/2,z-h/2],[x+w/2,z-h/2],[x+w/2,z+h/2],[x-w/2,z+h/2]]
  return p.map((a,i) => [a,p[(i+1)%4]])
}

export function trace({source, bell, mirrors, walls}, limit = 16) {
  const edges = [
    ...rectangle([0,0,9.8,6.18]).map(([a,b]) => ({a,b,type:'edge'})),
    ...walls.flatMap(rectangle).map(([a,b]) => ({a,b,type:'wall'})),
    ...mirrors.map(([x,z,angle], index) => {
      const tangent = direction(angle)
      return { a: advance([x,z],tangent,-mirrorRadius), b: advance([x,z],tangent,mirrorRadius),
        normal: direction(angle+90), type:'mirror', index }
    }),
  ]
  const points = [source], bounces = []
  let ray = [1,0], end = 'limit'
  // Intersect finite segments, including both faces of each rotating mirror.
  for (;;) {
    const p = points.at(-1)
    let near = Infinity, hit
    for (const edge of edges) {
      const side = delta(edge.b, edge.a), offset = delta(edge.a, p)
      const det = cross(ray, side)
      if (Math.abs(det) < epsilon) continue
      const t = cross(offset, side)/det, u = cross(offset, ray)/det
      if (t > epsilon && t < near && u >= -epsilon && u <= 1+epsilon) {
        near = t
        hit = edge
      }
    }
    const toBell = delta(bell,p), along = dot(toBell,ray)
    const square = bellRadius**2 - cross(toBell,ray)**2
    if (along > 0 && square >= 0 && along - Math.sqrt(square) < near) {
      points.push(advance(p,ray,along-Math.sqrt(square)))
      end = 'bell'
      break
    }
    if (!hit) break
    const point = advance(p,ray,near)
    points.push(point)
    if (hit.type !== 'mirror') {
      end = hit.type
      break
    }
    if (bounces.length >= limit) break
    const normal = dot(ray,hit.normal) > 0 ? hit.normal.map(n => -n) : hit.normal
    const outgoing = reflect(ray,normal)
    const angle = Math.acos(clamp(-dot(ray,normal),0,1)) / rad
    bounces.push({point, incoming:ray, outgoing, normal, angle, index:hit.index})
    ray = outgoing
  }
  return {points, bounces, end, hit: end === 'bell'}
}

export function canPlace({mirrors, source, bell}, index, [x,z]) {
  const distance = ([a,b]) => Math.hypot(a-x,b-z)
  return Math.abs(x) <= 3.84 && Math.abs(z) <= 2.05 &&
    distance(bell) >= 1.06+.77 && distance(source) >= 1.6 &&
    mirrors.every((m,i) => i === index || distance(m) >= 2.12)
}

// Vertical gnomon on a horizontal dial, equinox at 35° N. The visitor faces
// south. At sunrise and sunset the ray is parallel to the dial.
export const gnomon = 1.12
export function sundial(time) {
  const hour = (clamp(time, 6, 18) - 12) * 15 * rad
  const up = Math.cos(hour) * Math.cos(35*rad)
  const sun = [Math.sin(hour), up, -Math.cos(hour) * Math.sin(35*rad)]
  const angle = Math.atan2(-sun[0], -sun[2])
  const length = up < 1e-8 ? Infinity : gnomon * Math.hypot(sun[0],sun[2]) / up
  const tip = radius => [Math.sin(angle)*radius, Math.cos(angle)*radius]
  return {sun, angle:angle/rad, length, tip}
}

export const imageDistance = 3.3
export const holes = [.024, .055, .124]
export function pinhole(distance, aperture) {
  if (distance <= 0 || aperture <= 0) throw new RangeError('Positive distance and aperture required')
  const magnification = -imageDistance / distance
  // Diameter of the footprint of one object point on the screen. Ideal
  // geometric optics, ignoring diffraction. Irradiance scales with area.
  return {magnification, blur:aperture*(1-magnification), brightness:(aperture/holes[2])**2}
}

// The triangle is a single chain along three orthogonal axes. Its open
// ends are sawn in planes parallel to the viewing direction (1,1,1).
export const barLength = 5.6
export const barWidth = 1.08
export function trianglePoint([i,j,k]) {
  const l = barLength
  return [(2*i-j-k-l)/Math.sqrt(6), (j-k-l/2)/Math.sqrt(2), (i+j+k-2*l)/Math.sqrt(3)]
}
export function cutPoint(y, z, far) {
  const d = far ? barLength : 0
  return trianglePoint([barLength/2 + (y+z)/2 + d, y+d, z+d])
}

export const arrowPitch = 32 * rad
// Intersect two orthographic silhouettes. Each transverse section joins
// the near edge of a right arrow to the far edge of a left arrow.
export function arrowHalfWidth(x) {
  if (x <= .83) return .44
  if (x < .94) return mix(.44,1.09,(x-.83)/.11)
  return 1.09 * (2.6-x) / (2.6-.94)
}
export function arrowPoint(x, side) {
  const a = arrowHalfWidth(x), b = arrowHalfWidth(-x)
  return [x, side*(a-b)/(2*Math.cos(arrowPitch)), -side*(a+b)/(2*Math.sin(arrowPitch))]
}

// A projective shear keeps every ray from the peephole fixed while making
// the left wall much deeper than the right one. Figures are NOT sheared.
export const eye = 7
export function roomPoint(x,y,depth) {
  const scale = 1 / (.94 + .12*x)
  return [x*scale,y*scale,eye-depth*scale]
}
export const robotPositions = [-2.35,2.35].map(x=>roomPoint(x,-1.9,5.33))
// Choose a reveal direction perpendicular to the line joining the robots.
// Thus every corresponding pair of points has identical camera depth.
function roomReveal(pitch) {
  const [a,b] = robotPositions
  const [x,y,z] = b.map((n,i)=>n-a[i])
  return [-Math.atan2(z,x)-Math.asin(y*Math.tan(pitch)/Math.hypot(x,z)),pitch]
}
export const views = {
  triangle: {magic:[0,.1], reveal:[1.34,.42]},
  arrow: {magic:[0,arrowPitch], reveal:[1.06,.18]},
  room: {magic:[0,0], reveal:roomReveal(.64)},
}
export function viewError(model, yaw, pitch) {
  const [a,b] = views[model].magic
  return Math.acos(clamp(Math.cos(pitch)*Math.cos(b)*Math.cos(yaw-a) + Math.sin(pitch)*Math.sin(b),-1,1))
}
