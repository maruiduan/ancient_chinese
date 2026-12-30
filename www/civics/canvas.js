// Canvas 2D renderer for the same orthographic diorama. A depth buffer keeps
// a moving ballot, a boat under a bridge, etc. correctly occluded from every
// camera angle. Interpolate light and depth along each triangle's scan lines.
import * as T from '/shared/three/three.module.js'

export function canvasRenderer(canvas) {
  const ctx = canvas.getContext('2d')
  const projection = new T.Matrix4(), model = new T.Matrix4(), normal = new T.Matrix3()
  const sun = new T.Vector3(-.52, .78, .35).normalize(), light = new T.Vector3()
  const tint = new T.Color()
  let frame, depth, pixels, width, height, red, green, blue, alpha
  let vertex = new Float32Array(0)

  function size(w, h) {
    const ratio = Math.min(1.6, Math.sqrt(950000/(w*h)))
    width = canvas.width = Math.round(w*ratio)
    height = canvas.height = Math.round(h*ratio)
    frame = ctx.createImageData(width, height)
    pixels = frame.data
    depth = new Float32Array(width*height)
  }

  function triangle(a, b, c) {
    const v = vertex
    if ((v[b]-v[a])*(v[c+1]-v[a+1]) >= (v[c]-v[a])*(v[b+1]-v[a+1])) return
    if (v[a+1]>v[b+1]) { const t = a; a = b; b = t }
    if (v[b+1]>v[c+1]) { const t = b; b = c; c = t }
    if (v[a+1]>v[b+1]) { const t = a; a = b; b = t }
    const start = Math.max(0, Math.ceil(v[a+1])), end = Math.min(height, Math.ceil(v[c+1]))
    for (let y = start; y<end; y++) {
      const u = y<v[b+1] ? a : b, w = u === a ? b : c
      const f = (y-v[a+1])/(v[c+1]-v[a+1]), g = (y-v[u+1])/(v[w+1]-v[u+1])
      const x0 = v[a]+(v[c]-v[a])*f, x1 = v[u]+(v[w]-v[u])*g
      const left = Math.max(0, Math.ceil(Math.min(x0, x1))), right = Math.min(width, Math.ceil(Math.max(x0, x1)))
      if (left >= right) continue
      const z0 = v[a+2]+(v[c+2]-v[a+2])*f, s0 = v[a+3]+(v[c+3]-v[a+3])*f
      const dz = (v[u+2]+(v[w+2]-v[u+2])*g-z0)/(x1-x0)
      const ds = (v[u+3]+(v[w+3]-v[u+3])*g-s0)/(x1-x0)
      let z = z0+dz*(left-x0), s = s0+ds*(left-x0)
      for (let i = y*width+left, stop = y*width+right; i<stop; i++, z += dz, s += ds) {
        if (depth[i] <= z) continue
        const k = i*4
        if (alpha === 1) {
          depth[i] = z
          pixels[k] = red*s
          pixels[k+1] = green*s
          pixels[k+2] = blue*s
          pixels[k+3] = 255
        } else {
          const out = alpha+(1-alpha)*pixels[k+3]/255
          const mix = alpha/out
          pixels[k] = pixels[k]*(1-mix)+red*s*mix
          pixels[k+1] = pixels[k+1]*(1-mix)+green*s*mix
          pixels[k+2] = pixels[k+2]*(1-mix)+blue*s*mix
          pixels[k+3] = 255*out
        }
      }
    }
  }

  function draw(mesh) {
    const { geometry, matrixWorld, material } = mesh
    const p = geometry.attributes.position.array, n = geometry.attributes.normal.array
    const m = model.multiplyMatrices(projection, matrixWorld).elements
    normal.getNormalMatrix(matrixWorld)
    const v = vertex.length >= p.length*4/3 ? vertex : (vertex = new Float32Array(p.length*4/3))
    const glow = material.name === 'lit' ? .2 : 0
    for (let i = 0, j = 0; i<p.length; i += 3, j += 4) {
      const x = p[i], y = p[i+1], z = p[i+2]
      v[j] = (m[0]*x+m[4]*y+m[8]*z+m[12]+1)*width/2
      v[j+1] = (1-m[1]*x-m[5]*y-m[9]*z-m[13])*height/2
      v[j+2] = m[2]*x+m[6]*y+m[10]*z+m[14]
      light.fromArray(n, i).applyNormalMatrix(normal)
      v[j+3] = .74+.09*light.y+.29*Math.max(0, light.dot(sun))+glow
    }
    tint.copyLinearToSRGB(material.color)
    red = tint.r*255
    green = tint.g*255
    blue = tint.b*255
    alpha = material.opacity
    const index = geometry.index.array
    for (let i = 0; i<index.length; i += 3) triangle(index[i]*4, index[i+1]*4, index[i+2]*4)
  }

  // Project soft contact shadows onto the floor. Compare against the depth
  // of the floor at each scan line so the shadow never stains the toy itself.
  const point = new T.Vector3()
  function contact(node, camera) {
    const units = width*camera.zoom/(camera.right-camera.left)
    const sine = camera.matrixWorld.elements[9]
    const slope = Math.sqrt(Math.max(0, 1-sine*sine))/sine
    const depthUnit = 2/(camera.far-camera.near)
    const radius = node.userData.shadow*node.matrixWorld.getMaxScaleOnAxis()
    point.setFromMatrixPosition(node.matrixWorld)
    point.x += radius*.33
    point.z -= radius*.24
    point.applyMatrix4(projection)
    const cx = (point.x+1)*width/2, cy = (1-point.y)*height/2
    const rx = radius*units, ry = rx*sine
    const left = Math.max(0, Math.floor(cx-rx)), right = Math.min(width, cx+rx)
    for (let y = Math.max(0, Math.floor(cy-ry)); y<Math.min(height, cy+ry); y++) {
      const dy = (y-cy)/ry, z = point.z-(y-cy)*depthUnit*slope/units
      for (let x = left; x<right; x++) {
        const i = y*width+x, dx = (x-cx)/rx, falloff = 1-dx*dx-dy*dy
        if (falloff <= 0 || Math.abs(depth[i]-z)>.17*depthUnit) continue
        const shade = 1-.24*falloff
        pixels[i*4] *= shade
        pixels[i*4+1] *= shade
        pixels[i*4+2] *= shade
      }
    }
  }
  function render(root, camera) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    depth.fill(Infinity)
    pixels.fill(0)
    const glass = [], shadows = []
    root.traverseVisible(m => {
      if (m.userData.shadow) shadows.push(m)
      if (!m.isMesh) return
      if (m.material.transparent) glass.push(m)
      else draw(m)
    })
    shadows.forEach(m => contact(m, camera))
    glass.forEach(draw)
    ctx.putImageData(frame, 0, 0)
  }
  return { size, render }
}
