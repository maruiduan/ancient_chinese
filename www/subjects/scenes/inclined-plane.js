import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { unlockAudio } from '../stars.js'
import { click, friction } from './workshop-audio.js'

const {clamp,degToRad,radToDeg}=T.MathUtils
const coefficients={ice:.04,wood:.28,sandpaper:.65}
const top=4.106, bottom=.686, g=9.81

function surfaces(group) {
  const wood=group.children[0], ice=wood.clone(), sandpaper=wood.clone()
  group.add(ice,sandpaper)
  ice.material=new T.MeshPhysicalMaterial({color:0x78daff,roughness:.075,clearcoat:.9,metalness:.23})
  const grit=new Uint8Array(256*256*4)
  for(let i=0;i<grit.length;i+=4) {
    const value=60+Math.random()*195
    grit.set([value,value,value,255],i)
  }
  const map=new T.DataTexture(grit,256,256)
  map.needsUpdate=true
  map.wrapS=map.wrapT=T.RepeatWrapping
  sandpaper.material=new T.MeshStandardMaterial({color:0x65352d,map,bumpMap:map,bumpScale:.022,roughness:1})
  sandpaper.geometry=wood.geometry.clone()
  const pos=sandpaper.geometry.attributes.position, uv=[]
  for(let i=0;i<pos.count;i++) uv.push(pos.getX(i),pos.getZ(i))
  sandpaper.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return {ice,wood,sandpaper}
}

export function inclinedPlane(root,node,state,onChange) {
  const hud={}, ramp=node('Ramp'), block=node('WeightedBlock'), grip=node('RampGrip')
  const body=node('ScaleBody')
  const foot=node('SlidingFoot'), legs=node('Legs'), gauge=node('SpringScale')
  const spring=node('ScaleSpring'), index=node('ScaleIndex'), pin=node('ScalePin')
  const decks=surfaces(node('RampSurface')), rub=friction()
  const focus={amount:0,view:[7.13,7.91,2.14,.22,.39]}
  let speed=0, mode='ready', age=0, mu, acceleration, force

  function configure() {
    const angle=degToRad(state.angle)
    focus.amount=clamp((state.angle-30)/20,0,1)
    ramp.rotation.z=angle
    foot.position.x=ramp.position.x+grip.position.x*Math.cos(angle)
    legs.scale.y=ramp.position.y+grip.position.x*Math.sin(angle)-legs.position.y
    for(const [key,mesh] of Object.entries(decks)) {
      mesh.visible=state[key]
      if(mesh.visible) mu=coefficients[key]
    }
    const downhill=g*Math.sin(angle), resistance=mu*g*Math.cos(angle)
    acceleration=downhill-resistance
    // The block is 1 kg. Friction opposes the direction of motion.
    force=downhill+resistance
    root.updateMatrixWorld()
  }
  function action(key) {
    if(key in decks) {
      for(const surface of Object.keys(decks)) {
        state[surface]=key===surface
        onChange(surface)
      }
      click()
    }
    if(key==='release'||key==='pull') {
      mode=key
      age=speed=0
      block.position.x=mode==='pull'?bottom:top
      click()
    }
    configure()
  }
  const plane=new T.Plane(), point=new T.Vector3()
  let start, offset
  const angleTo=p=>radToDeg(Math.atan2(p.y-ramp.position.y,p.x-ramp.position.x))
  const items=[{object:grip,cursor:'ns-resize',
    onStart({hit}) {
      unlockAudio()
      start=state.angle
      plane.set(new T.Vector3(0,0,1),-hit.point.z)
      offset=start-angleTo(hit.point)
    },
    onDrag({ray,dy,width}) {
      const angle=Math.abs(ray.direction.z)>.24 && ray.intersectPlane(plane,point)?
        angleTo(point)+offset:start-80*dy/width
      state.angle=clamp(Math.round(angle),10,50)
      onChange('angle')
      configure()
    },
    onEnd({cancelled}) {
      if(cancelled) {state.angle=start;onChange('angle');configure()}
      else click()
    }},
    {object:block,cursor:'pointer',onStart:unlockAudio,onDrag(){},
      onEnd({dx,dy,cancelled}){if(!cancelled && Math.hypot(dx,dy)<9) action('release')}}]
  configure()
  return {hud,action,getGrabbables:()=>items,dispose:()=>rub(0),
    focus,fov:28,view:[7.04,5.81,1.145,.22,.38],portrait:[7,5.81,1.145,.22,.49],
    update(dt) {
      const pulling=mode==='pull'
      age+=dt
      gauge.visible=pulling
      if(pulling) {
        // Drop the hook into the eye, take up the load, then pull steadily.
        const hook=1-T.MathUtils.smoothstep(age,0,.32)
        gauge.position.y=.293+.46*hook
        gauge.rotation.z=.22*hook
        const stretch=force*.039*T.MathUtils.smoothstep(age,.23,.52)
        body.position.x=.27+stretch
        spring.scale.x=.181+stretch
        index.position.x=spring.position.x-spring.scale.x
        pin.scale.x=index.position.x+body.position.x-.24
        const x=bottom+Math.max(0,age-.52)*1.28
        block.position.x=Math.min(3.36,x)
        speed=x>bottom && x<3.36?1.28:0
      } else if(mode==='release') {
        // Integrate constant acceleration in metres, stopping exactly at
        // zero speed if the surface changes partway through a slide.
        const h=acceleration<0?Math.min(dt,-speed/acceleration):dt
        const next=Math.max(0,speed+acceleration*h)
        block.position.x-=(speed+next)*h/2
        speed=next
        if(block.position.x<=bottom) {
          block.position.x=bottom
          speed=0
          mode='landed'
          click()
        }
      }
      rub(speed,mu)
      const stuck=mode==='release' && !speed && acceleration<=0
      const result=pulling?t('拉力 ','Pull ')+force.toFixed(2)+' N':
        stuck?t('静止','Stuck'):mode==='ready'?'a '+Math.max(0,acceleration).toFixed(2)+' m/s²':speed.toFixed(2)+' m/s'
      hud.text=state.angle+'° · μ '+mu.toFixed(2)+' · '+result
      hud.hint=pulling?t('弹簧秤','Spring scale'):t('拖红把手','Drag red grip')
    }}
}
