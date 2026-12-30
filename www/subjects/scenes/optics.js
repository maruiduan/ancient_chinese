import * as T from '../../shared/three/three.module.js'

export const indices=[1.510,1.515,1.520,1.526,1.533,1.540,1.548]
const rad=Math.PI/180
const up=new T.Vector3(0,1,0)
const cross=(a,b)=>a.x*b.z-a.z*b.x

// The optical axis stays in a horizontal section of the glass. Normals
// always point back into the medium the ray is leaving.
function intersect(vertices,origin,direction) {
  let nearest
  vertices.forEach((a,i)=>{
    const edge=vertices[(i+1)%3].clone().sub(a), offset=a.clone().sub(origin)
    const det=cross(direction,edge)
    if(Math.abs(det)<1e-9) return
    const d=cross(offset,edge)/det, u=cross(offset,direction)/det
    if(d<1e-6 || u< -1e-7 || u>1+1e-7 || d>=nearest?.d) return
    const normal=edge.cross(up).normalize()
    if(normal.dot(direction)>0) normal.negate()
    nearest={d,edge:u<1e-7 || u>1-1e-7,point:origin.clone().addScaledVector(direction,d),normal}
  })
  return nearest
}

function refract(dir,normal,ratio) {
  const c=-dir.dot(normal), k=1-ratio*ratio*(1-c*c)
  if(k<0) return null
  return dir.clone().multiplyScalar(ratio).addScaledVector(normal,ratio*c-Math.sqrt(k)).normalize()
}

export function trace(lens,prism) {
  const vertices=[0,120,240].map(deg=>{
    const point=new T.Vector3(0,0,-.48).applyAxisAngle(up,deg*rad).applyMatrix4(prism.matrixWorld)
    point.y=lens.y
    return point
  })
  const direction=prism.getWorldPosition(new T.Vector3()).sub(lens).setY(0).normalize()
  const entry=intersect(vertices,lens,direction)
  const incidence=Math.acos(Math.min(1,-direction.dot(entry.normal)))/rad
  const rays=indices.map(n=>{
    if(entry.edge) return {points:[entry.point],edge:true}
    let dir=refract(direction,entry.normal,1/n)
    const points=[entry.point]
    for(let i=0;i<4;i++) {
      const face=intersect(vertices,points.at(-1),dir)
      if(!face) break
      points.push(face.point)
      if(face.edge) return {points,edge:true}
      const out=refract(dir,face.normal,n)
      if(out) return {points,out,reflected:i>0}
      dir.reflect(face.normal)
    }
    return {points,reflected:true}
  })
  const reflected=rays.some(r=>r.reflected)
  const edge=rays.some(r=>r.edge)
  const spread=edge || reflected ? 0 : rays[0].out.angleTo(rays.at(-1).out)/rad
  return {incidence,spread,reflected,edge,rays}
}
