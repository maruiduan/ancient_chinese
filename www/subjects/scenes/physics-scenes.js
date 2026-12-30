import { lever } from "./lever.js"
import { circuit } from "./circuit.js"
import { prism,coaster } from './boutique-physics.js'
import { findNode } from './nodes.js'
import * as T from '../../shared/three/three.module.js'
import { playGentleChime,unlockAudio } from '../stars.js'

const {cos,exp} = Math
const list = (n,fn) => Array.from({length:n},(_,i) => fn(i))
const vector = (...xyz) => new T.Vector3(...xyz)

// A unit cylinder between two points keeps the rays legible at any pixel density.
function beam(parent,color,r=.012,opacity=1) {
  const mesh = new T.Mesh(new T.CylinderGeometry(r,r,1,8),
    new T.MeshBasicMaterial({color,toneMapped:false,transparent:opacity<1,opacity}))
  parent.add(mesh)
  const up = vector(0,1,0), delta = vector()
  const draw = (a,b) => {
    delta.subVectors(b,a)
    mesh.position.lerpVectors(a,b,.5)
    mesh.scale.y = delta.length()
    mesh.quaternion.setFromUnitVectors(up,delta.normalize())
  }
  draw.material = mesh.material
  return draw
}
const scenes = {
  lever_balance:lever, circuit_board:circuit,
  prism_rainbow:prism, marble_coaster:coaster,
  newton_cradle(root,node,state,onChange) {
    const pivots = list(5,i => node('BallPivot_'+(i+1)))
    let time = 0, running = false, previous = 1
    let amplitude=.78, direction=1
    const items=pivots.map((object,i)=>({object,
      onStart(){
        unlockAudio()
        running=false
        time=0
        direction=previous=i<3?1:-1
        state.ballsCount=Math.min(i+1,5-i)
        onChange('ballsCount')
      },
      onDrag({dx,width}){amplitude=T.MathUtils.clamp(Math.abs(dx)*4/width,.08,1.04)},
      onEnd({cancelled}){running=!cancelled}
    }))
    return {studio:true,darkStage:true,getGrabbables:()=>items,view:[4.26,3.12,.8,-.43,.27],
      action(key) { running = key === 'release'; time = 0; previous = direction = 1; amplitude=.78 },
      update(dt,t,s) {
        if (running) time += dt
        const swing = direction*cos(time*4.5)*exp(-time*.14)
        if (previous*swing < 0 && time < 18) playGentleChime(1650)
        previous = swing
        pivots.forEach((p,i) => {
          const active = swing > 0 ? i < s.ballsCount : i >= 5-s.ballsCount
          p.rotation.z = active ? -amplitude*swing : 0
        })
      }}
  },

  eye_lens_focus(root,node,state,onChange) {
    const glasses=node('GlassesLens'), lens=node('CrystalLens').position
    const source=node('ObjectTip').position, retina=node('Retina').position
    const prescriptions=[node('Diverging'),node('Plano'),node('Converging')]
    const paths=list(3,()=>list(4,()=>beam(root,0xffdc40,.008)))
    const dashes=list(3,()=>list(6,()=>beam(root,0xffeb94,.005)))
    function marker(radius,color,order) {
      const dot=new T.Mesh(new T.SphereGeometry(radius,24,16),
        new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}))
      dot.renderOrder=order
      root.add(dot)
      return dot
    }
    const spot=marker(1,0xffdb33,2), dot=marker(.029,0xffffb4,3)
    dot.name='FocalDot'
    const focus=dot.position
    spot.position.copy(retina)
    const entry=vector(), exit=vector(), hit=vector(), a=vector(), b=vector()
    const items=[node('CrystalLens'),glasses].map(object=>({object,cursor:'pointer',onDrag(){},
      onEnd({cancelled}){
        if(cancelled) return
        state.glasses=!state.glasses
        onChange('glasses')
      }
    }))
    return {studio:true,darkStage:true,getGrabbables:()=>items.filter(i=>i.object.visible),view:[4.32,2.91,.89,-.24,.12],update(dt,t,s) {
      glasses.visible=s.glasses
      const error=s.vision==='near' ? -1 : s.vision==='far' ? 1 : 0
      prescriptions.forEach((part,i)=>{ part.visible=i===error+1 })
      const offset=s.glasses ? 0 : error*.38
      focus.copy(retina)
      focus.x+=offset
      paths.forEach(([incoming,corrected,refracted,extension],i)=>{
        const h=(i-1)*.153
        exit.copy(lens)
        exit.y+=h
        entry.copy(glasses.position)
        // Diverging correction for myopia, converging for hyperopia.
        entry.y+=h*((entry.x-source.x)/(exit.x-source.x)+error*.17)
        incoming(source,s.glasses ? entry : exit)
        corrected(entry,exit)
        corrected.material.visible=s.glasses
        hit.copy(retina)
        hit.y+=h*offset/(focus.x-lens.x)
        refracted(exit,offset>0 ? hit : focus)
        extension(focus,hit)
        extension.material.visible=offset<0
        dashes[i].forEach((dash,j)=>{
          dash.material.visible=offset>0
          if (offset>0) dash(a.lerpVectors(hit,focus,j/6),b.lerpVectors(hit,focus,(j+.55)/6))
        })
      })
      spot.scale.setScalar(offset ? .11 : .045)
      spot.material.opacity=offset ? .38 : 1
    }}
  },

}

export function physicsScene(id,root,state,onChange) {
  return scenes[id](root,name=>findNode(root,name),state,onChange)
}
