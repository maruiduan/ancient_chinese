import * as T from '/shared/three/three.module.js'

export { T }
export const v = (...args) => new T.Vector3(...args)
export const tau = Math.PI * 2
export const sample = (n, fn) => Array.from({length:n}, (_,i) => fn(i/(n-1),i))

export function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  // These maps are sampled by the CPU renderer and uploaded to WebGL.
  draw?.(canvas.getContext('2d',{willReadFrequently:true}), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export const flat = (color, options) => new T.MeshBasicMaterial({color, ...options})
export const glass = (color, opacity) => flat(color, {opacity, transparent:true, depthWrite:false, side:T.DoubleSide})

// Long fibres, dark pores and growth rings. Use a repeatable grain so adjacent
// pieces of a moving instrument never change their appearance.
function timber() {
  let seed = 1
  const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647
  return texture(768,384,(c,w,h) => {
    c.fillStyle = '#fffbf3'
    c.fillRect(0,0,w,h)
    for (let i=0; i<1600; i++) {
      const a = noise()*w, b = noise()*h
      const long = i < 440
      c.strokeStyle = 'rgba(92,58,32,'+(.025+noise()*.14)+')'
      c.lineWidth = long ? noise()*1.9+.35 : .65
      c.beginPath()
      for (let x=long ? -2 : a, end=long ? w+3 : a+noise()*48; x<end; x+=3) {
        const u = x/w*tau
        c.lineTo(x,b+5*Math.sin(u+b*.022)+1.6*Math.sin(4*u+b*.017)+.45*noise()+
          10*Math.sin(b*.05)*Math.exp(-((x-267)**2+(b-130)**2)/14000))
      }
      c.stroke()
    }
  })
}

// Matcap of a brushed metal sphere under two long softboxes. The highlights
// travel over curved brass as the instrument or the viewing angle changes.
function polished() {
  const matcap = texture(256,256,(c,w,h) => {
    const pixels = c.createImageData(w,h)
    for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
      const x = (i-128)/128, y = (128-j)/128, z = Math.sqrt(Math.max(0,1-x*x-y*y))
      const u = 2*x*z, v = 2*y*z
      const stripe = Math.exp(-((u+.54)**2)*56)+.75*Math.exp(-((u-.76)**2)*100)
      const sheen = .66+.23*y+.13*v-.34*Math.exp(-((v+.18)**2)*25)+stripe*.46+.39*Math.exp(-((v-.66)**2)*17)
      const k = 4*(j*w+i), grain = 3*Math.sin(123*j+Math.sin(i*.03))
      pixels.data.set([245*sheen+grain,205*sheen+grain,141*sheen+Math.max(0,sheen-1)*230+grain,255],k)
    }
    c.putImageData(pixels,0,0)
  })
  return new T.MeshMatcapMaterial({matcap})
}

const grain = timber()
const wood = color => new T.MeshStandardMaterial({map:grain,color,roughness:.66})
export const oak = wood(0xc8a77d), walnut = wood(0x775343), maple = wood(0xe7d0ab)
export const brass = polished(), bronze = new T.MeshStandardMaterial({color:0x805124,roughness:.35})
export const enamel = new T.MeshStandardMaterial({color:0x28574f,roughness:.32})
const finishes = new Map()
const common = new Set([oak,walnut,maple,brass,bronze,enamel])
export function clear(group) {
  group.traverse(node => {
    node.geometry?.dispose()
    if (node.material && !common.has(node.material)) {
      if (node.material.map !== grain) node.material.map?.dispose()
      node.material.dispose()
    }
  })
  group.clear()
}
function add(parent,node,pos) {
  node.position.set(...pos)
  parent.add(node)
  return node
}
export const group = (parent,pos=[0,0,0]) => add(parent,new T.Group(),pos)
export function mesh(parent,geometry,finish,pos=[0,0,0]) {
  if (!finish.isMaterial) {
    if (!finishes.has(finish)) {
      const mat = new T.MeshStandardMaterial({color:finish,roughness:.44})
      finishes.set(finish,mat)
      common.add(mat)
    }
    finish = finishes.get(finish)
  }
  const m = add(parent,new T.Mesh(geometry,finish),pos)
  m.castShadow = !finish.transparent && !finish.isMeshBasicMaterial
  m.receiveShadow = finish.isMeshStandardMaterial
  return m
}

// A narrow bevel on all twelve edges catches the key light. Keep flat
// faces broad (UVs are recalculated after shifting the bevel vertices).
export function box(parent,finish,pos,[w,h,d],bevel=.035) {
  const r = Math.min(bevel,w*.32,h*.32,d*.32)
  const n = r ? 3 : 1
  const geo = new T.BoxGeometry(w,h,d,n,n,n)
  if (r) {
    const {position:p,normal,uv} = geo.attributes
    const half = v(w,h,d).multiplyScalar(.5), inner = half.clone().subScalar(r)
    for (let i=0; i<p.count; i++) {
      const a = v().fromBufferAttribute(p,i), face = v().fromBufferAttribute(normal,i)
      const dir = v(...a.toArray().map((val,j)=>Math.abs(val) > half.getComponent(j)*.8 ? Math.sign(val) : 0)).normalize()
      const b = v(...a.toArray().map(Math.sign)).multiply(inner).addScaledVector(dir,r)
      normal.setXYZ(i,dir.x,dir.y,dir.z)
      p.setXYZ(i,b.x,b.y,b.z)
      const {x,y,z} = b.divide(half)
      uv.setXY(i,.5+.5*(face.x ? -z*face.x : x),.5+.5*(face.y ? -z*face.y : y))
    }
  }
  return mesh(parent,geo,finish,pos)
}
export function drum(parent,finish,pos,r,h,base=r,sides=40) {
  return mesh(parent,new T.CylinderGeometry(r,base,h,sides),finish,pos)
}
export function ring(parent,finish,pos,r,thickness,horizontal=false) {
  const m = mesh(parent,new T.TorusGeometry(r,thickness,8,r<.5 ? 32 : 72),finish,pos)
  if (horizontal) m.rotation.x = Math.PI/2
  return m
}
export function ball(parent,finish,pos,r,h=r,d=r) {
  const m = mesh(parent,new T.SphereGeometry(1,r<.14 ? 10 : 28,r<.14 ? 8 : 18),finish,pos)
  m.scale.set(r,h,d)
  return m
}
export function rod(parent,finish,a,b,r,end=r) {
  const axis = v(...b).sub(v(...a))
  const m = drum(parent,finish,v(...a).lerp(v(...b),.5).toArray(),end,axis.length(),r,14)
  m.quaternion.setFromUnitVectors(v(0,1,0),axis.normalize())
  return m
}
export function tube(parent,finish,points,r) {
  const path = new T.CatmullRomCurve3(points.map(p=>v(...p)))
  return mesh(parent,new T.TubeGeometry(path,Math.max(12,points.length),r,8),finish)
}
export function lathe(parent,finish,pos,profile) {
  return mesh(parent,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48),finish,pos)
}
export function plane(parent,finish,pos,w,h) {
  return mesh(parent,new T.PlaneGeometry(w,h),finish,pos)
}
export function quad(parent,finish,a,b,c,d) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2))
  geo.setIndex([0,1,2,0,2,3])
  geo.computeVertexNormals()
  return mesh(parent,geo,finish)
}
export function screw(parent,pos,r=.074,vertical=false) {
  const g = group(parent,pos)
  if (vertical) g.rotation.x = Math.PI/2
  drum(g,brass,[0,0,0],r,.028,r,16)
  box(g,bronze,[0,.014,0],[r*1.45,.009,r*.27],0).rotation.y = .7
  return g
}
export function halo(parent,color,pos,w,h,opacity) {
  const map = texture(128,128,c => {
    const g = c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'white')
    g.addColorStop(.57,'#ffffff62')
    g.addColorStop(1,'#ffffff00')
    c.fillStyle = g
    c.fillRect(0,0,128,128)
  })
  const mat = glass(color,opacity)
  mat.map = map
  return plane(parent,mat,pos,w,h)
}
export function contact(parent,x,y,z,w,d,strength=.34) {
  const m = halo(parent,0x4c230d,[x,y,z],w,d,strength)
  m.rotation.x = -Math.PI/2
  m.renderOrder = -2
  return m
}

export function bench(parent,w,d) {
  box(parent,walnut,[0,-.32,0],[w-.18,.36,d-.15],.09)
  box(parent,brass,[0,-.23,0],[w-.04,.06,d-.04],.018)
  box(parent,oak,[0,-.11,0],[w,.22,d],.061)
  box(parent,walnut,[0,-.38,d/2-.055],[w-.34,.035,.04],.009)
  for (const i of [-1,1]) for (const j of [-1,1]) {
    screw(parent,[i*(w/2-.23),.01,j*(d/2-.23)],.095)
    drum(parent,bronze,[i*(w/2-.53),-.54,j*(d/2-.52)],.29,.16,.25)
  }
  contact(parent,.1,-.616,.18,w*1.47,d*1.52,.45)
  contact(parent,.2,-.615,.26,w*1.24,d*1.29,.38)
}
