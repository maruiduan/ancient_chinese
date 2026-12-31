import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { label } from './labels.js'
import { narrowBoard } from './nodes.js'

const masses=[4,2,1], pitch=.5
export function lever(root,node) {
  const beam=node('LeverBeam'), pivot=node('FulcrumGroup'), hud={}
  narrowBoard(node,.91)
  // A taller fulcrum gives the plank room to swing. Keep the base seated
  // on the rail and measure the stops from the actual tip of the wedge.
  node('FulcrumWedge').scale.y=1.48
  node('FulcrumWedge').position.y+=.22*.48
  node('FulcrumHandle').scale.setScalar(1.24)
  const height=new T.Box3().setFromObject(pivot,true).max.y
  const weights=masses.map((mass,i)=>{
    const weight=node('Weight_'+mass+'kg')
    beam.attach(weight)
    const radius=[1.08,1.23,1.39][i]
    weight.scale.set(radius,1.36,radius)
    weight.position.y=.1+[.19,.14,.1][i]*weight.scale.y
    label(weight,[0,[.46,.39,.34][i],0],.45,.24,['#922729','#194b99','#07634d'][i])(mass+' kg')
    return weight
  })
  const ticks=Array.from({length:9},(_,i)=>label(beam,[(i-4)*pitch,.025,.235],.245,.205,undefined,true))
  const trim=node('BeamTrimF'), gold=trim.material.clone()
  trim.material=gold
  gold.emissive.set(0xffab26)
  let velocity=0
  function placePivot(x) {
    pivot.position.x=x
    ticks.forEach((draw,i)=>draw(String(Number(Math.abs(i-4-x/pitch).toFixed(2)))))
  }
  function action(key) {
    placePivot(0)
    const slots=key==='balance'?[-2,2,4]:[-3,3,4]
    weights.forEach((w,i)=>w.position.x=slots[i]*pitch)
    if(key==='reset') beam.rotation.z=velocity=0
  }
  action('reset')
  const items=[pivot,...weights].map(object=>{
    const plane=new T.Plane()
    let start,origin
    return {object,cursor:'ew-resize',
      onStart({hit,camera}){
        start=object.position.x
        origin=hit.point
        plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),origin)
      },
      onDrag({ray}){
        const p=ray.intersectPlane(plane,new T.Vector3())
        if(!p) return
        const x=start+p.x-origin.x
        const snap=T.MathUtils.clamp(Math.round(x/pitch),-4,4)*pitch
        if(object===pivot) placePivot(Math.abs(x)>=1.62?Math.sign(x)*1.68:snap)
        else {
          // Swap occupied slots so all three handles remain accessible.
          const other=weights.find(w=>w!==object && w.position.x===snap)
          if(other) other.position.x=object.position.x
          object.position.x=snap
        }
      },
    }
  })
  return {boutique:true,fov:22,view:[6.55,3.65,.86,0,.135],
    portrait:[5.84,4.55,.92,0,.135],hud,action,getGrabbables:()=>items,
    update(dt,time){
      const x=pivot.position.x, sides=[[],[]], sums=[0,0]
      let torque=0,inertia=.65
      weights.forEach((w,i)=>{
        const arm=w.position.x-x, mass=masses[i], side=Number(arm>0)
        torque+=mass*9.81*arm
        inertia+=mass*arm**2
        if(arm) {
          sides[side].push(mass+'kg×'+Number((Math.abs(arm)/pitch).toFixed(2)))
          sums[side]+=mass*Math.abs(arm)/pitch
        }
      })
      const balanced=Math.abs(torque)<.01
      // Positive rotation lowers the left end. Limit each end independently
      // against the mat as the pivot shifts under the plank.
      const stop=length=>Math.asin(Math.min(.45,(height-.015)/length))
      const min=-stop(2.3-x), max=stop(2.3+x)
      let a=beam.rotation.z
      for(let left=dt;left>0;left-=1/120) {
        const h=Math.min(left,1/120)
        velocity-=h*(torque*Math.cos(a)/inertia+(balanced?36:0)*a+(balanced?9:3)*velocity)
        a+=h*velocity
        if(a<min || a>max) {
          a=T.MathUtils.clamp(a,min,max)
          velocity=Math.abs(velocity)>.08?-.29*velocity:0
        }
      }
      if(balanced && Math.abs(a)+Math.abs(velocity)<.001) a=velocity=0
      beam.rotation.z=a
      beam.position.set(x-x*Math.cos(a),height-x*Math.sin(a),0)
      gold.emissiveIntensity=balanced?2.5+Math.sin(time*4):0
      const side=i=>sides[i].length?sides[i].join(' + ')+' = '+Number(sums[i].toFixed(2)):'0'
      hud.text=t('左 ','Left ')+side(0)+'  ·  '+t('右 ','Right ')+side(1)
      hud.hint=balanced?t('平衡啦！','Balanced!'):torque<0?t('左边下沉','Left dips'):t('右边下沉','Right dips')
    }}
}
