// Bench parts for the hand-operated mechanisms. Like engineering/models.js,
// parts use local Y for the axle, with a disk facing the viewer on +Z.
// Each experiment owns its geometries and maps. stage releases them together.
import * as T from '../../shared/three/three.module.js'

export function group(parent,x=0,y=0,z=0) {
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

const up=new T.Vector3(0,1,0)
export function link(part,a,b) {
  const axis=new T.Vector3().fromArray(b)
  part.position.fromArray(a)
  axis.sub(part.position)
  part.position.addScaledVector(axis,.5)
  part.scale.y=axis.length()
  if (part.scale.y) part.quaternion.setFromUnitVectors(up,axis.normalize())
  return part
}

// Round the corners without tessellating the broad flat faces. Project a
// subdivided unit cube onto a smaller box swept with a ball of radius r.
function bevelBox(w,h,d,radius) {
  if (!radius) return new T.BoxGeometry(w,h,d)
  const r=Math.min(radius,.49*w,.49*h,.49*d)
  const core=new T.Vector3(w/2-r,h/2-r,d/2-r)
  const geometry=new T.BoxGeometry(2,2,2,5,5,5)
  const {position,normal,uv}=geometry.attributes
  const p=new T.Vector3(), corner=new T.Vector3()
  for (let i=0;i<position.count;i++) {
    p.fromBufferAttribute(position,i)
    corner.set(Math.sign(p.x),Math.sign(p.y),Math.sign(p.z))
    p.multiplyScalar(1.25).addScaledVector(corner,-.25)
    for (const k of ['x','y','z']) if (Math.abs(p[k])<1e-6) p[k]=0
    p.normalize()
    normal.setXYZ(i,p.x,p.y,p.z)
    p.multiplyScalar(r).add(corner.multiply(core))
    position.setXYZ(i,p.x,p.y,p.z)
    // Respace the grain as the bevel pulls the vertices to the edges.
    const face=Math.floor(i/36)
    const u=face<2 ? p.z/d : p.x/w
    const v=face===2 || face===3 ? p.z/d : p.y/h
    uv.setXY(i,.5+u,.5+v)
  }
  return geometry
}

function woodMap() {
  const width=512,height=256,pixels=new Uint8Array(width*height*4)
  let seed=311
  const noise=()=> (seed=seed*16807%2147483647)/2147483647
  const fibers=Array.from({length:height},noise)
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const line=y+1.6*Math.sin(x*.018+y*.1)+Math.sin(x*.037-y*.07)
    const band=Math.sin(line*.48+.55*Math.cos(line*.28))
    const shade=211+band*14+22*fibers[Math.floor(line+height)%height]+noise()*8
    pixels.set([shade,shade-3,shade-7,255],(y*width+x)*4)
  }
  const map=new T.DataTexture(pixels,width,height)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

export function kit() {
  const geometries=new Map(), finishes=new Map()
  function geometry(key,make) {
    if (!geometries.has(key)) geometries.set(key,make())
    return geometries.get(key)
  }
  function material(color,options={}) {
    return new T.MeshStandardMaterial({color,roughness:.5,...options})
  }
  function mesh(parent,geo,m,x=0,y=0,z=0) {
    if (!m.isMaterial && !Array.isArray(m)) {
      if (!finishes.has(m)) finishes.set(m,material(m))
      m=finishes.get(m)
    }
    const part=new T.Mesh(geo,m)
    part.position.set(x,y,z)
    part.castShadow=part.receiveShadow=!m.transparent
    parent.add(part)
    return part
  }
  function box(p,m,w,h,d,x,y,z,r=.024) {
    return mesh(p,geometry('box'+[w,h,d,r],()=>bevelBox(w,h,d,r)),m,x,y,z)
  }
  function cyl(p,m,r,h,x,y,z,n=32,top=r) {
    return mesh(p,geometry('cyl'+[r,h,n,top],()=>new T.CylinderGeometry(top,r,h,n)),m,x,y,z)
  }
  function disk(...args) {
    const part=cyl(...args)
    part.rotation.x=Math.PI/2
    return part
  }
  function ring(p,m,r,tube,x,y,z) {
    return mesh(p,geometry('ring'+[r,tube],()=>new T.TorusGeometry(r,tube,10,r>.45?72:32)),m,x,y,z)
  }
  function ball(p,m,r,x,y,z) {
    const part=mesh(p,geometry('ball',()=>new T.SphereGeometry(1,32,20)),m,x,y,z)
    part.scale.setScalar(r)
    return part
  }
  const bar=(p,m,w,d,a,b,r=.012)=>link(box(p,m,w,1,d,0,0,0,r),a,b)
  const rod=(p,m,r,a,b)=>link(cyl(p,m,r,1,0,0,0,16),a,b)
  const grain=woodMap()
  const wood=color=>material(color,{map:grain,bumpMap:grain,bumpScale:.008,roughness:.63})
  const metal=(color,metalness=.68,roughness=.34)=>material(color,{metalness,roughness})
  return {mesh,material,box,cyl,disk,ring,ball,bar,rod,wood,
    oak:wood(0xc49a77),walnut:wood(0x704937),maple:wood(0xefd7aa),
    brass:metal(0xcca367),gold:metal(0xf1d398),bronze:metal(0x936441),
    iron:metal(0x374044,.55,.4),steel:metal(0xc3ccd2,.74,.3)}
}
