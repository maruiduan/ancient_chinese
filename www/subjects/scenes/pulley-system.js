import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { label } from './labels.js'

const radius=.38, metre=.4
// In rope order, starting at the load (fixed) or the overhead eye.
const routes={
  fixed:['UpperA'],
  movable:['LowerA'],
  tackle2:['LowerA','UpperA'],
  tackle4:['LowerA','UpperA','LowerB','UpperB']
}

export function pulleySystem(root,node,state,onChange) {
  const hud={}, cargo=node('CargoCrate'), anchor=node('RopeAnchor')
  const top=node('TopBlock'), block=node('RunningBlock'), gauge=node('ForceGauge')
  const base=cargo.position.y, rest=block.position.y, handle=node('PullHandle')
  const collar=node('Indicator'), spring=node('CoilSpring')
  const weightLabel=label(cargo,[0,0,.519],.76,.235)
  const badge=new T.Group()
  root.add(badge)
  const forceLabel=label(badge,[0,0,0],1.2,.253,'#863122')
  const rope=new T.Group()
  rope.name='HaulingRope'
  root.add(rope)
  const cord=new T.MeshStandardMaterial({color:0xb53d16,roughness:.72})
  function strand(name,geometry) {
    const mesh=new T.Mesh(geometry,cord)
    mesh.name=name
    mesh.castShadow=true
    rope.add(mesh)
    return mesh
  }
  const legs=Array.from({length:5},(_,i)=>strand('Strand'+i,new T.CylinderGeometry(.035,.035,1,12)))
  const wheels={}
  for(const name of routes.tackle4) {
    const arc=strand('Wrap'+name,new T.TorusGeometry(radius,.035,12,40,Math.PI))
    const upper=name.startsWith('Upper')
    if(!upper) arc.rotation.z=Math.PI
    wheels[name]={mount:node(name),spool:node(name+'Wheel'),arc,upper}
  }
  let ratio, direction
  function rig() {
    const {mode,lift}=state
    const path=routes[mode], rise=metre*lift/100
    const fixed=mode==='fixed', four=mode==='tackle4'
    direction=mode==='movable'?1:-1
    ratio=fixed?1:four?4:2
    const force=12/ratio
    block.visible=anchor.visible=!fixed
    node('Yoke').scale.x=four?1:.27
    cargo.position.y=base+rise
    block.position.y=rest+rise
    let x=cargo.position.x-(ratio-1)*radius
    let y=fixed?cargo.position.y+.6:anchor.position.y
    anchor.position.x=x

    // Each wrap moves the next vertical tangent by one diameter. The first
    // lower wheel rolls along the anchored strand. Each subsequent lower
    // adds two moving strands to the rope speed at the next fixed wheel.
    for(const [name,{mount,arc}] of Object.entries(wheels))
      mount.visible=arc.visible=path.includes(name)
    function leg(i,end) {
      legs[i].position.set(x,(y+end)/2,top.position.z)
      legs[i].scale.y=Math.abs(end-y)
      y=end
    }
    legs.forEach((leg,i)=>leg.visible=i<=path.length)
    path.forEach((name,i)=>{
      const {mount,spool,arc,upper}=wheels[name]
      const support=upper?top:block
      leg(i,support.position.y)
      mount.position.x=x+radius-support.position.x
      arc.position.set(x+radius,y,top.position.z)
      spool.rotation.z=(upper?-1:1)*(i+1)*rise/radius
      x+=2*radius
    })
    gauge.position.set(x,(direction>0?1.77:four?2.85:2.66)+direction*ratio*rise,top.position.z)
    gauge.rotation.z=direction>0?Math.PI:0
    leg(path.length,gauge.position.y)
    spring.scale.y=.16+force*.025
    collar.position.y=spring.position.y-spring.scale.y
    root.updateMatrixWorld()
    read()
  }
  function read() {
    const force=12/ratio, lift=state.lift/100
    weightLabel('12 N')
    forceLabel(t('拉力 ','Force ')+force+' N')
    badge.position.set(gauge.position.x+1.08,gauge.position.y+direction*.43,.23)
    hud.text=t('拉力 ','Force ')+force+' N   ·   '+t('拉绳距离 ','Rope ')+(lift*ratio).toFixed(2)+' m   ·   '+
      t('箱子升高 ','Lift ')+lift.toFixed(2)+' m\n'+(ratio===1?
        t('向下拉，箱子向上走，拉力不变。','Pull down to lift. Same force, same distance.'):
        ratio===2?t('用一半的力，拉两倍长的绳！','Half the force, twice the rope!'):
          t('只用四分之一的力，拉四倍长的绳！','A quarter of the force, four times the rope!'))
    hud.hint=direction>0?t('向上拉环','Pull ring up'):t('向下拉环','Pull ring down')
  }
  function action(key) {
    if(key==='reset') {
      state.mode='fixed'
      state.lift=0
      onChange('mode')
      onChange('lift')
    }
    rig()
  }
  // Intersect the vertical plane through the ring, facing the viewer even
  // after orbit. The point in the middle of the hole also catches a finger.
  const grip=new T.Mesh(new T.SphereGeometry(.34,16,12),new T.MeshBasicMaterial({visible:false}))
  handle.add(grip)
  const plane=new T.Plane(), p=new T.Vector3()
  let offset
  const drag={object:grip,
    onStart({ray}) {
      plane.setFromNormalAndCoplanarPoint(new T.Vector3(ray.direction.x,0,ray.direction.z).normalize(),handle.getWorldPosition(p))
      offset=ray.intersectPlane(plane,p).y-direction*ratio*metre*state.lift/100
    },
    onDrag({ray}) {
      if(!ray.intersectPlane(plane,p)) return
      state.lift=T.MathUtils.clamp(Math.round(100*(p.y-offset)/(direction*ratio*metre)),0,100)
      onChange('lift')
      rig()
    }}
  rig()
  return {hud,action,update:read,getGrabbables:()=>[drag],fov:28,polarRange:[.64,1.51],
    view:[7.63,5.75,1.95,.16,.205],portrait:[7.52,5.95,1.95,.1,.175]}
}
