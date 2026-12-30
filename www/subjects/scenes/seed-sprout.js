import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { label } from './labels.js'

const V=T.Vector3, tau=Math.PI*2
const {smoothstep,lerp}=T.MathUtils
const soilHeight=1.508

// The first few days draw on food stored in the bean. Changing either
// slider asks what the plant would look like after *all* these days.
export function growthDay(day,sunlight,water) {
  const wetDays=(day-1)*Math.sqrt(water/80)
  return Math.min(14,1+Math.min(5,wetDays)+Math.max(0,wetDays-5)*Math.sqrt(sunlight/80))
}

function add(parent,name,shape,material) {
  const mesh=new T.Mesh(shape,material)
  mesh.name=name
  parent.add(mesh)
  return mesh
}

// Sweep tapered rings along each growing tip. The stem bends in depth as
// it clears the cutaway. A fixed binormal keeps the surface from twisting.
function growingTube(parent,name,material,radius,segments) {
  const sides=8, geometry=new T.BufferGeometry(), faces=[]
  const positions=new T.BufferAttribute(new Float32Array((segments+1)*sides*3),3)
  for(let j=0;j<segments;j++) for(let i=0;i<sides;i++) {
    const a=j*sides+i, b=j*sides+(i+1)%sides
    faces.push(a,b,a+sides,b,b+sides,a+sides)
  }
  geometry.setAttribute('position',positions)
  geometry.setIndex(faces)
  const tube=add(parent,name,geometry,material)
  tube.castShadow=true
  const p=new V(), tangent=new V(), u=new V(), v=new V()
  return (path,length)=>{
    tube.visible=length>0
    if(!tube.visible) return
    for(let i=0;i<=segments;i++) {
      const f=i/segments
      path.getPoint(f*length,p)
      path.getTangent(f*length,tangent)
      u.set(tangent.y,-tangent.x,0).normalize()
      v.crossVectors(tangent,u)
      const r=radius*(1-.48*f)*(i===segments?.09:1)*Math.min(1,length*5)
      for(let j=0;j<sides;j++) {
        const a=tau*j/sides, x=r*Math.cos(a), y=r*Math.sin(a)
        positions.setXYZ(i*sides+j,p.x+x*u.x+y*v.x,p.y+x*u.y+y*v.y,p.z+x*u.z+y*v.z)
      }
    }
    positions.needsUpdate=true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
}

function makeRoots(root) {
  const roots=new T.Group()
  roots.name='Roots'
  root.add(roots)
  const ivory=new T.MeshStandardMaterial({color:0xfff4cf,roughness:.81})
  const taproot=new T.CatmullRomCurve3([
    new V(-.23,1.21,.78),new V(-.26,1.062,.756),new V(-.17,.858,.752),
    new V(-.235,.696,.768),new V(-.166,.541,.745),new V(-.192,.398,.75),new V(-.13,.307,.75)])
  const grow=growingTube(roots,'PrimaryRoot',ivory,.052,42)
  const branches=[]
  for(let i=0;i<10;i++) {
    const side=i%2?1:-1
    const start=taproot.getPoint(.144+i*.068), width=(1.58-.112*i)*side
    const path=new T.CatmullRomCurve3(Array.from({length:9},(_,j)=>{
      const f=j/8
      return new V(start.x+width*f,lerp(start.y,.41+.07*Math.cos(i),f**.72)+.05*Math.sin(12*f)*f,.738+.021*Math.sin(i+j))
    }))
    const day=3.1+i*.57
    branches.push({day,duration:6-i*.26,path,grow:growingTube(roots,'LateralRoot'+i,ivory,.021,26)})
    for(let j=0;j<4;j++) {
      const f=.22+.19*j, a=path.getPoint(f)
      const b=a.clone().add(new V(side*.117,(j%2?.08:-.082),.01))
      const end=b.clone().add(new V(side*(.082+.031*j),-.034,0))
      branches.push({day:day+f*(6-i*.26)+.61,duration:2.3,path:new T.QuadraticBezierCurve3(a,b,end),
        grow:growingTube(roots,'Rootlet'+i+'_'+j,ivory,.009,8)})
    }
  }
  return day=>{
    // By day three the tip must be clear of the swollen seed coat.
    grow(taproot,smoothstep(day,1.4,5.5))
    for(const b of branches) b.grow(b.path,smoothstep(day,b.day,b.day+b.duration))
  }
}

// Broad, folded blades with a raised midrib, paired veins and pointed tips.
// The local X axis runs along the petiole, so the whole leaf can unfurl.
function beanLeaf(name,color,seedLeaf) {
  const leaf=new T.Group()
  leaf.name=name
  const green=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.57})
  const vein=new T.MeshStandardMaterial({color:seedLeaf?0xd4df65:0x95bc44})
  function point(f,side) {
    const width=Math.sin(Math.PI*f)**.72*(seedLeaf?.31:.48-.29*f)
    return new V(.191+f,.208*Math.sin(Math.PI*f)+.14*f-.34*width*Math.abs(side),width*side)
  }
  const vertices=[], indices=[]
  for(let i=0;i<=24;i++) for(let j=0;j<=12;j++) {
    vertices.push(...point(i/24,j/6-1).toArray())
    if(i && j) {
      const k=i*13+j
      indices.push(k-14,k-13,k-1,k-1,k-13,k)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const blade=add(leaf,'Blade',geometry,green)
  blade.castShadow=blade.receiveShadow=true
  function rib(path,r) {
    add(leaf,'Vein',new T.TubeGeometry(new T.CatmullRomCurve3(path),12,r,5),vein)
  }
  rib([new V(),new V(.1,0,0),...Array.from({length:11},(_,i)=>point(i*.096,0))],seedLeaf?.025:.014)
  if(!seedLeaf) for(const side of [-1,1]) for(const f of [.1,.28,.46,.65])
    rib([point(f,0),point(f+.073,side*.46),point(f+.193,side*.88)],.006)
  const pore=new T.Object3D()
  pore.position.copy(point(.64,0))
  leaf.add(pore)
  return {leaf,pore}
}

function plant(root,node) {
  const bean=node('Bean'), left=node('CoatL'), right=node('CoatR')
  const roots=makeRoots(root)
  const stem=new T.MeshStandardMaterial({color:0x5a981e})
  const shoot=growingTube(root,'Stem',stem,.057,44)
  const leaves=[
    // emergence, attachment along stem, azimuth, length, colour
    [5.7,.38,.26,.48,0x8fbb2b],[5.7,.38,3.42,.48,0xa1c933],
    [6.8,.59,-.32,1.12,0x257e32],[6.8,.59,2.76,1.08,0x3a9032],
    [9,.78,.44,.96,0x52a725],[9,.78,3.67,1.03,0x439c24],
    [10.9,.93,-.52,.78,0x76b51c],[11.3,.98,2.92,.73,0x72b92c],
    [12.4,1,3.93,.49,0x9ac734]
  ].map(([day,at,angle,size,color],i)=>{
    const {leaf,pore}=beanLeaf(i<2?'Cotyledon'+i:'Leaf'+(i-2),color,i<2)
    root.add(leaf)
    return {day,at,angle,size,leaf,pore,seedLeaf:i<2}
  })
  function grow(day,light) {
    const split=smoothstep(day,1.6,4)
    bean.scale.setScalar(.83+.32*smoothstep(day,1,2.5)-.55*smoothstep(day,4,11))
    left.position.x=-.088*split
    right.position.x=.088*split
    left.rotation.z=.33*split
    right.rotation.z=-.33*split
    roots(day)
    const emergence=smoothstep(day,3,7), tall=smoothstep(day,6,14)
    const bend=smoothstep(day,3,5)*(1-smoothstep(day,5.4,8))
    const droop=(1-light)*emergence
    const height=.74*emergence+1.25*tall-.21*droop
    const z=.785-.53*smoothstep(day,5,9)
    const path=new T.CatmullRomCurve3([
      new V(-.23,1.21,.78),new V(-.27,1.21+height*.23,.78),
      new V(-.15,1.21+height*.48,lerp(.785,z,.36)),
      new V(-.25+.128*bend,1.21+height*.76+.217*bend,lerp(.785,z,.68)),
      new V(-.207+.019*bend,1.21+height*.93+.211*bend,z),
      new V(-.15-.223*bend-.211*droop,1.21+height-.083*bend,z)])
    shoot(path,smoothstep(day,3,4))
    for(const {leaf,day:start,at,angle,size,seedLeaf} of leaves) {
      const open=smoothstep(day,start,start+(seedLeaf?2.2:3.1))
      leaf.visible=open>0
      if(!leaf.visible) continue
      path.getPoint(lerp(1,at,open),leaf.position)
      const tilt=lerp(1.21,seedLeaf?-.21:.085,open)-.57*droop
      leaf.rotation.set(.53*Math.sign(Math.cos(angle)),angle,tilt,'YZX')
      leaf.scale.setScalar((.15+.85*open)*size)
      leaf.scale.z*=.32+.68*open
    }
  }
  return {grow,leaves}
}

function lamp(node) {
  const head=node('SunLamp'), bulb=node('SunBulb')
  const sun=new T.PointLight(0xffd777,0,3.95,1.5)
  sun.position.y=-.28
  head.add(sun)
  const rays=new T.Group()
  rays.name='Sunbeams'
  head.add(rays)
  const gold=new T.MeshBasicMaterial({color:0xffc23c,transparent:true,depthWrite:false})
  const beam=add(rays,'Sunbeam',new T.CylinderGeometry(.564,1.66,2.145,48,1,true),gold)
  beam.position.y=-1.118
  for(let i=-2;i<=2;i++) {
    const shaft=add(rays,'Ray',new T.CylinderGeometry(.025,.135,2.12,12,1,true),gold)
    shaft.position.set(i*.476,-1.11,.163)
    shaft.rotation.z=i*.229
  }
  return light=>{
    bulb.material.emissive.setHex(0xffb32b)
    bulb.material.emissiveIntensity=light*2.4
    bulb.material.color.setHex(light?0xffdf77:0x857963)
    sun.intensity=light*2.2
    gold.opacity=light*.18
    rays.visible=light>0
  }
}

function watering(root,node) {
  const can=node('WateringCan'), rose=node('ShowerRose')
  const drops=new T.Group()
  drops.name='WaterDrops'
  root.add(drops)
  const water=new T.MeshStandardMaterial({color:0x149fe4,roughness:.14,transparent:true,opacity:.9,depthWrite:false})
  const shape=new T.SphereGeometry(.041,12,8)
  for(let i=0;i<15;i++) add(drops,'Drop'+i,shape,water)
  const tip=new V()
  return (amount,time)=>{
    can.rotation.z=amount?.65+.066*Math.sin(time*2):0
    drops.visible=amount>0
    if(!drops.visible) return
    rose.getWorldPosition(tip)
    drops.children.forEach((drop,i)=>{
      const f=(time*(1.12+amount*.35)+i*.397)%1
      const stream=i%3-1
      drop.position.set(tip.x-f*(.72+stream*.24),lerp(tip.y,soilHeight,f*f),tip.z+stream*(.095+.12*f))
      drop.scale.set(.67,1.61,.67).multiplyScalar(.5+amount*.68)
      drop.rotation.z=-Math.atan2(.72+stream*.24,2*f*(tip.y-soilHeight))
    })
  }
}

function oxygen(root,leaves) {
  const bubbles=new T.Group()
  bubbles.name='OxygenBubbles'
  root.add(bubbles)
  const skin=new T.MeshStandardMaterial({color:0x59dace,emissive:0x0c827c,emissiveIntensity:.46,
    roughness:.12,transparent:true,opacity:.56,depthWrite:false})
  const highlight=new T.MeshBasicMaterial({color:0xf5ffff})
  const sphere=new T.SphereGeometry(.085,16,12), glint=new T.SphereGeometry(.022,8,6)
  const sources=leaves.slice(0,6)
  const gas=sources.map((source,i)=>{
    const bubble=add(bubbles,'Oxygen'+i,sphere,skin)
    add(bubble,'Glint',glint,highlight).position.set(-.03,.039,.066)
    return {bubble,source}
  })
  const oxygenLabel=label(bubbles,[0,0,0],.49,.239,'#146a60')
  const tag=bubbles.children.find(obj=>obj.isSprite)
  oxygenLabel('O₂')
  return (active,time)=>{
    bubbles.visible=active
    if(!active) return
    gas.forEach(({bubble,source},i)=>{
      bubble.visible=source.leaf.visible
      if(!bubble.visible) return
      source.pore.getWorldPosition(bubble.position)
      const phase=(time*.49+i*.383)%1
      bubble.position.y+=.07+phase*(i<2?1.12:.73)
      bubble.position.x+=(i%2?-1:1)*phase*.39+.076*Math.sin(phase*tau)
      bubble.position.z+=.12
      bubble.scale.setScalar(.32+.83*Math.sin(Math.PI*phase))
    })
    tag.position.copy(gas[0].bubble.position)
    tag.position.x+=.39
  }
}

export function seedSprout(root,node,state,onChange) {
  const hud={}, {grow,leaves}=plant(root,node)
  const illuminate=lamp(node), pour=watering(root,node), release=oxygen(root,leaves)
  const top=node('Topsoil').children[0].material, sub=node('Subsoil').children[0].material
  const moist=new T.Color(0x3d2116), clay=new T.Color(0x824222)
  let day=state.day, lastStage, lastLight, lastWater
  function playing(value) {
    state.play=value
    onChange('play')
  }
  function action(key) {
    if(key==='reset') {
      Object.assign(state,{day:1,sunlight:80,water:80})
      for(const key of ['day','sunlight','water']) onChange(key)
      day=1
      playing(false)
    } else if(key==='day') {
      day=state.day
      if(state.play) playing(false)
    } else if(key==='play') {
      if(day===14) {
        day=state.day=1
        onChange('day')
      }
      playing(!state.play)
    }
  }
  // Follow the lamp shade and the tilting can without picking rays or drops.
  // One box covers both the glass and the bean just behind it.
  const invisible=new T.MeshBasicMaterial({visible:false})
  function tap(name,size,offset,trigger) {
    const object=add(node(name),name+'Hit',new T.BoxGeometry(...size),invisible)
    object.position.set(...offset)
    return {object,cursor:'pointer',onDrag(){},
      onEnd({cancelled,dx=0,dy=0}) {
        if(!cancelled && Math.hypot(dx,dy)<24) trigger()
      }}
  }
  function cycle(key) {
    state[key]=state[key]<80?80:state[key]<100?100:0
    onChange(key)
  }
  const targets=[
    tap('SunLamp',[1.4,.94,1.4],[0,.12,0],()=>cycle('sunlight')),
    tap('WateringCan',[2,1.12,.94],[-.2,.1,0],()=>cycle('water')),
    tap('Terrarium',[4.67,1.7,1.99],[0,.85,0],()=>action('play'))
  ]
  function update(dt,time) {
    if(state.play) {
      day=Math.min(14,day+dt*1.65)
      if(Math.floor(day)!==state.day) {
        state.day=Math.floor(day)
        onChange('day')
      }
      if(day===14) playing(false)
    }
    const light=state.sunlight/100, water=state.water/100
    const stage=growthDay(day,state.sunlight,state.water)
    if(stage!==lastStage || light!==lastLight) {
      grow(stage,light)
      illuminate(light)
      lastStage=stage
      lastLight=light
    }
    if(water!==lastWater) {
      top.color.setHex(0xc9a379).lerp(moist,Math.sqrt(water))
      sub.color.setHex(0xe6bd8d).lerp(clay,Math.sqrt(water))
      lastWater=water
    }
    const active=stage>=7 && light>0 && water>0
    pour(water,time)
    release(active,time)
    const status=!water?t('缺水','No water'):!light?t('缺光','No sun'):active?t('吐 O₂','O₂!'):''
    hud.text=t('第 '+state.day+' 天','Day '+state.day)+' · '+t('阳 ','Sun ')+state.sunlight+'% · '+
      t('水 ','Water ')+state.water+'%'+(status?' · '+status:'')
    hud.hint=!water?t('缺水','Dry'):!light?t('缺光','Dark'):active?t('吐 O₂','O₂'):
      stage<2?t('喝水','Soak'):stage<4?t('长根','Root'):stage<6?t('破土','Sprout'):t('长叶','Leaves')
  }
  update(0,0)
  return {hud,action,update,getGrabbables:()=>targets,fov:28,polarRange:[.69,1.5],
    view:[8.19,5.95,1.97,.13,.203],portrait:[8.04,5.95,1.95,.076,.147]}
}
