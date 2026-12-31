import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'

const tau=2*Math.PI
const pitch=teeth=>teeth*.08

export function gears(root,node,state,onChange) {
  const hud={}, a=node('GearA'), b=node('GearB'), middle=node('GearMiddle')
  let angle, direction, ratio, previous
  // The gaps between spokes and the central bearing are also part of the handle.
  const grip=new T.Mesh(new T.CylinderGeometry(1,1,.02,48),new T.MeshBasicMaterial({visible:false}))
  grip.position.y=.31
  a.parent.add(grip)

  function configure() {
    const driver=Number(state.driver), driven=Number(state.driven)
    ratio=driver/driven
    angle=0
    direction=0
    const radiusA=pitch(driver), radiusB=pitch(driven), gap=state.idler?2*pitch(8):0
    // Scale the entire train with the same module, including both centre distances.
    const width=2*(radiusA+radiusB)+gap
    const scale=Math.min(5.15/(width+.3),3.43/(2*Math.max(radiusA,radiusB)+.3))
    function place(gear,teeth,x) {
      gear.parent.position.x=x*scale
      gear.scale.set(scale,1,scale)
      for(const wheel of gear.children) wheel.visible=wheel.name===gear.name+teeth
    }
    place(a,driver,radiusA-width/2)
    place(b,driven,width/2-radiusB)
    place(middle,8,radiusA-radiusB)
    middle.parent.visible=state.idler
    grip.scale.x=grip.scale.z=scale*(radiusA+.15)
  }

  function action(key) {
    if(key==='reset') {
      Object.assign(state,{driver:'16',driven:'8',idler:false,auto:false})
      for(const name of ['driver','driven','idler','auto']) onChange(name)
    }
    if(key==='auto'||key==='idler') {
      state[key]=!state[key]
      onChange(key)
    }
    if(key!=='auto') configure()
  }
  configure()

  // Intersect the gear plane even after an orbit. Unwrap across ±π so a
  // continuous touch can count any number of complete revolutions.
  const plane=new T.Plane(new T.Vector3(0,1,0),-.31), p=new T.Vector3()
  function bearing(ray) {
    if(!ray.intersectPlane(plane,p)) return
    const x=p.x-a.parent.position.x
    if(Math.hypot(x,p.z)>.08) return Math.atan2(-p.z,x)
  }
  const handle={object:grip,
    onStart({ray}) {
      if(state.auto) action('auto')
      previous=bearing(ray)
    },
    onDrag({ray}) {
      const next=bearing(ray)
      if(previous!=null && next!=null) {
        const delta=next-previous
        const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
        angle+=turn
        if(Math.abs(turn)>.001) direction=Math.sign(turn)
      }
      previous=next
    }}
  // Start directly above the gear plane so a circular gesture stays circular.
  return {darkStage:true,fov:24,view:[6.95,4.85,.21,0,1],overhead:true,
    polarRange:[0,1.24],hud,action,getGrabbables:()=>[handle],
    update(dt) {
      if(state.auto && dt>0) {
        direction||=-1
        angle+=direction*dt*tau/5
      }
      const sign=state.idler?1:-1
      // The next gear starts half a tooth out of phase, then rolls in
      // the opposite direction. Derive every angle from A to avoid drift.
      a.rotation.y=angle
      middle.rotation.y=Math.PI/8-angle*state.driver/8
      b.rotation.y=(state.idler?0:Math.PI/state.driven)+sign*ratio*angle
      const turns=Math.abs(angle)/tau
      const row=(key,n,dir)=>key+'  '+n.toFixed(2)+t(' 圈',' turns')+
        (dir?'   ·   '+(dir<0?t('顺时针','Clockwise'):t('逆时针','Counterclockwise')):'')
      hud.text=row('A',turns,direction)+'\n'+row('B',ratio*turns,direction*sign)
      const gcd=[24,16,8].find(n=>!(state.driver%n || state.driven%n))
      hud.hint=t('转速比 ','Speed ')+'A ∶ B = '+state.driven/gcd+' ∶ '+state.driver/gcd
    }}
}
