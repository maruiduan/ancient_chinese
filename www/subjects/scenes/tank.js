import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { unlockAudio } from '../stars.js'
import { label } from './labels.js'
import { glow } from './glow.js'
import { splash } from './workshop-audio.js'

// One world unit is 5 cm. The water mass stays fixed within each trial.
// Volume is in cubic world units until conversion to mL or kg.
const floor=.2, area=3.2*1.6, ml=125, base=floor+1250/(area*ml), gravity=9.81
const clayVolume=4*Math.PI*.36**3/3, clayMass=clayVolume*1.68
const cap=f=>f*f*(3-2*f)
// Integrate the cross-section of the elliptical hull up to its waterline.
// The outer radii increase from 72% at the keel to 100% at the lip.
const hull=f=>Math.PI*.67*.5*.516*f*(.72**2+.72*.28*f+(.28*f)**2/3)
const samples=[
  {key:'wood',height:.868,volume:.868**3,density:.42},
  {key:'iron',height:.618,volume:.618**3,density:7.8},
  {key:'ice',height:.862,volume:.862**3,density:.917},
  {key:'duck',height:.634,volume:.213,density:.28,shape:cap},
  {key:'clay_ball',height:.72,volume:clayVolume,mass:clayMass,shape:cap},
  {key:'clay_boat',height:.516,volume:hull(1),mass:clayMass,shape:f=>hull(f)/hull(1)}
]

function waterSurface(tank) {
  const water=new T.Mesh(new T.PlaneGeometry(3.2,1.6,40,20).rotateX(-Math.PI/2),
    new T.MeshPhysicalMaterial({color:0x26c7ec,roughness:.13,clearcoat:.64,
      transparent:true,opacity:.54,side:T.DoubleSide,depthWrite:false}))
  water.name='WaterSurface'
  water.renderOrder=2
  const rings=[0,1,2].map(()=>{
    const ring=new T.Mesh(new T.RingGeometry(.96,1,64).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color:0xe1ffff,transparent:true,depthWrite:false,side:T.DoubleSide}))
    ring.name='Ripple'
    ring.renderOrder=3
    return ring
  })
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,10,8),
    new T.MeshStandardMaterial({color:0xa5f6ff,emissive:0x467a99,roughness:.08,transparent:true,opacity:.8}),24)
  bubbles.name='Bubbles'
  bubbles.frustumCulled=false
  tank.add(water,...rings,bubbles)
  const p=water.geometry.attributes.position, transform=new T.Matrix4()
  p.setUsage(T.DynamicDrawUsage)
  return (time,level,age)=>{
    water.position.y=level
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), z=p.getZ(i), r=Math.hypot(x,z)
      const wave=.009*Math.sin(6*x+time*2)*Math.cos(z*5-time)
      const impact=age<1.6?.098*Math.sin(21*r-12*age)*Math.exp(-2.4*age-r):0
      p.setY(i,(wave+impact)*(1-(x/1.6)**2)*(1-(z/.8)**2))
    }
    p.needsUpdate=true
    water.geometry.computeVertexNormals()
    rings.forEach((ring,i)=>{
      const u=age-i*.147
      ring.visible=u>=0 && u<.763
      if(!ring.visible) return
      ring.scale.setScalar(.185+.792*u)
      ring.position.y=level+.024
      ring.material.opacity=1-u/.763
    })
    bubbles.visible=age<1.38
    if(!bubbles.visible) return
    for(let i=0;i<bubbles.count;i++) {
      const u=age/(.71+.027*i), drop=i%3===0
      const r=drop?.29+u*.65:.34+.177*Math.sin(i*4+u*3)
      const y=drop?1.71*u*(1-u):-(.34+i*.06)*(1-u)
      const size=Math.max(0,1-u)*(.032+.012*(i%4))
      transform.makeScale(size,size,size)
      transform.setPosition(r*Math.cos(i*7),level+y,r*Math.sin(i*7)*.76)
      bubbles.setMatrixAt(i,transform)
    }
    bubbles.instanceMatrix.needsUpdate=true
  }
}

function arrow(parent,name,direction,color,background) {
  const group=new T.Group()
  group.name=name
  parent.add(group)
  // Draw over the water tint so the two force colours survive immersion.
  const material=new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthWrite:false})
  const shaft=new T.Mesh(new T.CylinderGeometry(.048,.048,.713,16),material)
  const tip=new T.Mesh(new T.ConeGeometry(.146,.3,24),material)
  shaft.position.y=.356
  tip.position.y=.85
  shaft.renderOrder=tip.renderOrder=5
  group.rotation.z=direction>0?0:Math.PI
  group.add(shaft,tip)
  const halo=glow(group,color,.63)
  halo.position.y=.78
  halo.renderOrder=6
  const anchor=new T.Group()
  parent.add(anchor)
  const draw=label(anchor,[0,0,0],.81,.207,background)
  return (y,length)=>{
    group.position.set(direction*.764,y,.587)
    group.visible=length>.001
    group.scale.y=length
    anchor.position.copy(group.position)
    anchor.position.y+=direction*(length+.18)
    draw(group.visible?(direction>0?t('浮力','Buoyancy'):t('重力','Gravity')):'')
  }
}

export function tank(root,node,state,onChange) {
  const hud={}, vessel=node('WaterTank'), water=node('TankWater')
  const volume=water.children[0], surface=waterSurface(vessel)
  volume.material.setValues({depthWrite:false,side:T.FrontSide,opacity:.28})
  volume.castShadow=false
  volume.renderOrder=1
  root.traverse(o=>{
    if(!['TankGlass','FrostedIce'].includes(o.material?.name)) return
    o.castShadow=false
    o.material.depthWrite=false
    if(o.material.name==='TankGlass') {
      o.material.setValues({envMapIntensity:.32,opacity:.074,side:T.FrontSide})
      o.renderOrder=4
    } else {
      o.material.emissive.set(0x0d5c82)
      const normal=o.geometry.attributes.normal, colors=[], c=new T.Color()
      for(let i=0;i<normal.count;i++) {
        const max=Math.max(Math.abs(normal.getX(i)),Math.abs(normal.getY(i)),Math.abs(normal.getZ(i)))
        c.setHex(max>.95?0x32bdff:0xe0fcff).toArray(colors,i*3)
      }
      o.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      o.material.setValues({color:0xffffff,vertexColors:true})
    }
  })
  const marker=new T.Mesh(new T.BoxGeometry(.273,.046,.026),new T.MeshBasicMaterial({color:0xff5829}))
  marker.name='LevelMarker'
  vessel.add(marker)
  const forces=new T.Group()
  vessel.add(forces)
  const down=arrow(forces,'GravityArrow',-1,0xff4526,'#a72e19')
  const up=arrow(forces,'BuoyancyArrow',1,0x00ae8f,'#006453')
  const objects=samples.map(s=>{
    const object=node('Obj_'+s.key)
    return {...s,object,home:object.position.clone(),mass:s.mass??s.density*s.volume}
  })
  let trial,held,velocity,wet,age=2,level=base,displaced=0
  const density=()=>state.salt?1.25:1
  function select(sample,height=3.68) {
    if(trial) {
      trial.object.position.copy(trial.home)
      trial.object.rotation.z=0
      state[trial.key]=false
      onChange(trial.key)
    }
    trial=sample
    age=2
    displaced=velocity=0
    level=base
    wet=false
    if(sample) {
      state[sample.key]=true
      onChange(sample.key)
      sample.object.position.set(vessel.position.x,height,0)
      measure(sample)
    }
  }
  function action(key) {
    if(key==='salt') {
      state.salt=!state.salt
      onChange(key)
    } else select(objects.find(s=>s.key===key))
  }
  function measure(s) {
    // Couple water height and immersion, including partial submersion.
    const bottom=s.object.position.y-s.height/2
    for(let i=0;i<5;i++) {
      const f=T.MathUtils.clamp((level-bottom)/s.height,0,1)
      displaced=s.volume*(s.shape?s.shape(f):f)
      level=base+displaced/area
    }
  }
  function step(s,dt) {
    const p=s.object.position
    if(displaced>0 && !wet) {
      wet=true
      age=0
      splash()
    }
    const fraction=displaced/s.volume
    const damping=s.mass>s.volume?2.45:s.key==='duck'?8:13
    const drag=fraction*(damping+1.43*Math.abs(velocity))
    velocity+=dt*(gravity*(density()*displaced/s.mass-1)-drag*velocity)
    p.y+=velocity*dt
    if(p.y<floor+s.height/2) {
      p.y=floor+s.height/2
      velocity=0
    }
    measure(s)
  }
  const plane=new T.Plane(new T.Vector3(0,0,1),0), point=new T.Vector3()
  const items=objects.map(s=>({object:s.object,
    onStart(){
      unlockAudio()
      held=s
      const pos=s.object.position.clone()
      select()
      s.object.position.copy(pos)
    },
    onDrag({ray}) {
      if(!ray.intersectPlane(plane,point)) return
      point.y=T.MathUtils.clamp(point.y,.53,3.92)
      point.x=T.MathUtils.clamp(point.x,-2.5,2.58)
      s.object.position.copy(point)
    },
    onEnd({cancelled,dx,dy}){
      held=null
      const {x,y}=s.object.position
      s.object.position.copy(s.home)
      if(cancelled) return
      if(Math.hypot(dx,dy)<8) select(s)
      else if(Math.abs(x-vessel.position.x)<1.62) select(s,Math.max(y,base+s.height/2))
    }
  }))
  return {hud,action,getGrabbables:()=>items,fov:25,polarRange:[.43,1.51],
    view:[7.9,5.16,1.38,.113,.328],portrait:[7.84,5.1,1.38,.123,.345],
    update(dt,time) {
      forces.visible=!!trial && !held
      const rho=density()
      const medium=state.salt?t('盐水','Salt water'):t('淡水','Fresh water')
      if(trial) {
        for(let left=dt;left>0;left-=1/120) {
          const h=Math.min(left,1/120)
          step(trial,h)
          age+=h
        }
        if(trial.key==='duck') trial.object.rotation.z=.128*Math.sin(9*age)*Math.exp(-.87*age)+.035*Math.sin(3*time)
        const weight=trial.mass*ml*gravity/1000, buoyancy=displaced*rho*ml*gravity/1000
        // Fix the common arrow scale for this object throughout its fall.
        // Allow extra space for the upward push on a fully immersed float.
        const factor=Math.min(.82/weight,1.87/(trial.volume*1.25*ml*gravity/1000))
        const origin=Math.max(trial.object.position.y,floor+weight*factor+.047)
        down(origin,weight*factor)
        up(origin,buoyancy*factor)
        const upText=buoyancy.toFixed(2), downText=weight.toFixed(2)
        const relation=upText===downText?' = ':weight>buoyancy?' > ':' < '
        hud.text='+'+Math.round(displaced*ml)+' mL · ↓ '+downText+relation+'↑ '+upText+' N'
        hud.hint=(state.salt?t('盐水','Salt'):t('淡水','Fresh'))+' · '+(trial.mass>rho*trial.volume?t('沉','Sinks'):t('浮','Floats'))
      } else {
        hud.text=medium+' · 1250 mL'
        hud.hint=held?t('松手','Let go'):t('点小物','Tap an object')
      }
      water.scale.y=level-floor
      volume.material.color.setHex(state.salt?0x00b9be:0x138fd6)
      marker.position.set(-1.061,level,.912)
      surface(time,level,age)
    }}
}
