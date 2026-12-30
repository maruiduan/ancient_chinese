import { T, v } from './model.js'

// Software rasterizer for the same meshes as WebGL. Depth testing matters
// here, in particular at the cut in the triangle and inside the skew room.
const maps = new WeakMap()
function pixels(map) {
  if (!map) return
  if (maps.get(map)?.version !== map.version) {
    const {width,height} = map.image
    const {data} = map.image.getContext('2d').getImageData(0,0,width,height)
    maps.set(map,{width,height,data,version:map.version})
  }
  return maps.get(map)
}

export function canvasRenderer(canvas) {
  const ctx = canvas.getContext('2d')
  const matrix = new T.Matrix4(), projection = new T.Matrix4(), normal = new T.Matrix3()
  const key = v(-.5,.82,.38).normalize(), n = v(), color = new T.Color()
  let width, height, frame, depth, image
  const size = (w,h) => {
    const ratio = Math.min(2, Math.sqrt(1050000/(w*h)))
    width = canvas.width = Math.round(w*ratio)
    height = canvas.height = Math.round(h*ratio)
    frame = ctx.createImageData(width,height)
    image = frame.data
    depth = new Float32Array(width*height)
  }
  let verts = new Float32Array(0)
  function draw(mesh,camera) {
    const {geometry,material,matrixWorld} = mesh
    const tex = pixels(material.matcap || material.map)
    const {position,uv,normal:normals} = geometry.attributes
    const m = matrix.multiplyMatrices(projection,matrixWorld).elements
    normal.getNormalMatrix(matrixWorld)
    const p = verts.length >= position.count*7 ? verts : (verts = new Float32Array(position.count*7))
    for (let i=0, j=0; i<position.count; i++, j+=7) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      const q = 1/(m[3]*x + m[7]*y + m[11]*z + m[15])
      p[j] = (1+(m[0]*x+m[4]*y+m[8]*z+m[12])*q)*width/2
      p[j+1] = (1-(m[1]*x+m[5]*y+m[9]*z+m[13])*q)*height/2
      p[j+2] = (m[2]*x+m[6]*y+m[10]*z+m[14])*q
      n.fromBufferAttribute(normals,i).applyNormalMatrix(normal)
      p[j+3] = material.isMeshStandardMaterial ? .69+.075*n.y+.39*Math.max(0,key.dot(n)) : 1
      p[j+4] = q
      if (material.matcap) {
        n.transformDirection(camera.matrixWorldInverse)
        p[j+5] = (.5+.49*n.x)*q
        p[j+6] = (.5-.49*n.y)*q
      } else if (tex) {
        p[j+5] = uv.getX(i)*q
        p[j+6] = (1-uv.getY(i))*q
      }
    }
    color.copyLinearToSRGB(material.color)
    const reverse = matrixWorld.determinant() < 0
    const indices = geometry.index?.array
    const count = indices ? indices.length : position.count
    for (let i=0; i<count; i+=3) {
      const a = 7*(indices ? indices[i] : i)
      const b = 7*(indices ? indices[i+1] : i+1)
      const c = 7*(indices ? indices[i+2] : i+2)
      const ax = p[a], ay = p[a+1], bx = p[b], by = p[b+1], cx = p[c], cy = p[c+1]
      const det = (by-cy)*(ax-cx) + (cx-bx)*(ay-cy)
      if (!det || p[a+4]<=0 || p[b+4]<=0 || p[c+4]<=0) continue
      if (material.side !== T.DoubleSide && (det<0) === reverse) continue
      const x0 = Math.max(0,Math.ceil(Math.min(ax,bx,cx))), x1 = Math.min(width-1,Math.floor(Math.max(ax,bx,cx)))
      const y0 = Math.max(0,Math.ceil(Math.min(ay,by,cy))), y1 = Math.min(height-1,Math.floor(Math.max(ay,by,cy)))
      const du = (by-cy)/det, dv = (cy-ay)/det
      for (let y=y0; y<=y1; y++) {
        let u = du*(x0-cx)+(cx-bx)*(y-cy)/det
        let v = dv*(x0-cx)+(ax-cx)*(y-cy)/det
        for (let x=x0, j=y*width+x; x<=x1; x++,j++,u+=du,v+=dv) {
          const w = 1-u-v
          if (u < -1e-7 || v < -1e-7 || w < -1e-7) continue
          const z = u*p[a+2]+v*p[b+2]+w*p[c+2]
          if ((material.depthTest && depth[j] <= z) || z < -1 || z > 1) continue
          if (material.depthWrite) depth[j] = z
          const light = u*p[a+3]+v*p[b+3]+w*p[c+3]
          let alpha = material.opacity, r = 255, g = 255, blue = 255
          if (tex) {
            // Interpolate UV/w and 1/w separately, also for the peephole.
            const q = u*p[a+4]+v*p[b+4]+w*p[c+4]
            const tx = (u*p[a+5]+v*p[b+5]+w*p[c+5])/q
            const ty = (u*p[a+6]+v*p[b+6]+w*p[c+6])/q
            const k = 4*(Math.min(tex.height-1,ty*tex.height|0)*tex.width+Math.min(tex.width-1,tx*tex.width|0))
            r = tex.data[k]
            g = tex.data[k+1]
            blue = tex.data[k+2]
            alpha *= tex.data[k+3]/255
          }
          const k = j*4
          const out = alpha+(1-alpha)*image[k+3]/255
          if (!out) continue
          const old = 1-alpha/out, gain = light*alpha/out
          image[k] = image[k]*old+color.r*r*gain
          image[k+1] = image[k+1]*old+color.g*g*gain
          image[k+2] = image[k+2]*old+color.b*blue*gain
          image[k+3] = out*255
        }
      }
    }
  }
  function render(root,camera) {
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    depth.fill(Infinity)
    image.fill(0)
    const glass = []
    root.traverseVisible(m => {
      if (!m.isMesh || !m.material.visible) return
      if (m.material.transparent) glass.push(m)
      else draw(m,camera)
    })
    glass.sort((a,b)=>a.renderOrder-b.renderOrder).forEach(m=>draw(m,camera))
    ctx.putImageData(frame,0,0)
  }
  return {size, render}
}
