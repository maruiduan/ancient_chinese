import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'

const waterline=1.2
const samples=[
  ['cork','软木塞','Cork',.24,.22],['wood','木块','Wood',.60,.20],
  ['apple','苹果','Apple',.84,.267],['ice','冰块','Ice',.92,.22],
  ['clay','黏土','Clay',1.60,.28],['nut','螺母','Nut',7.80,.12]
]

function finishSamples(node) {
  // The tray shares its original walnut with the bench and the apple stem.
  node('TrayBase').material=new T.MeshStandardMaterial({color:0x243043,roughness:.86})
  node('CorkBody').material.setValues({color:0xe3ac62,roughness:.9})
  node('WoodCube').material.setValues({color:0xa95620,roughness:.58})
  node('AppleBody').material.setValues({color:0xd60922,roughness:.27})
  node('AppleLeaf').material.color.setHex(0x5cb522)
  node('ClayBall').material.setValues({color:0xd65836,roughness:.88})

  // Frost the rounded bevels, leaving the broad faces translucent blue.
  const ice=node('IceBody'), normals=ice.geometry.attributes.normal
  const colors=[], color=new T.Color()
  for(let i=0;i<normals.count;i++) {
    const face=Math.max(Math.abs(normals.getX(i)),Math.abs(normals.getY(i)),Math.abs(normals.getZ(i)))
    color.setHex(face>.9?0x49bcff:0xe2faff).toArray(colors,i*3)
  }
  ice.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  ice.material.setValues({color:0xffffff,vertexColors:true,emissive:0x07466b,
    roughness:.16,transparent:true,opacity:.78,depthWrite:false})

  const steel=node('NutHex').material
  steel.setValues({color:0xc2d9f7,metalness:.78,roughness:.32,emissive:0x253044})
  node('NutRing').material=steel
  // The exported hexagon has a flat cap inside the raised ring.
  const bore=new T.Mesh(new T.CircleGeometry(.05,24),new T.MeshStandardMaterial({color:0x11192a}))
  bore.rotation.x=-Math.PI/2
  bore.position.y=.061
  node('Obj_nut').add(bore)
}

export async function tank(root,node,state,onChange) {
  const C=await import('../../shared/physics/cannon-es.js')
  const world=new C.World({gravity:new C.Vec3(0,-9.81,0)})
  world.addBody(new C.Body({mass:0,shape:new C.Box(new C.Vec3(1.06,.04,.61)),position:new C.Vec3(-.55,.04,0)}))
  const hud={}, water=node('TankWater'), density=()=>state.salt?1.25:1
  for(const pane of ['GlassBack','GlassFront','GlassLeft','GlassRight']) {
    node(pane).material.setValues({envMapIntensity:.16,roughness:.17})
  }
  water.material.transmission=0
  water.material.opacity=.4
  water.material.transparent=true
  water.material.depthWrite=false
  water.castShadow=false
  finishSamples(node)
  const slots=samples.map((_,i)=>new T.Vector3(-1.18+.63*(i%3),1.84,i<3?.36:-.08))
  const objects=samples.map(([key,zh,en,rho,height],index)=>{
    const object=node('Obj_'+key)
    const row=1-Math.floor(index/2)
    object.position.z=row*.49
    object.position.x+=row?-.065:.105
    const ring=new T.Mesh(new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({
      color:0xaefaff,transparent:true,depthWrite:false,side:T.DoubleSide}))
    ring.rotation.x=-Math.PI/2
    ring.visible=false
    root.add(ring)
    return {key,zh,en,rho,height,index,object,home:object.position.clone(),ring}
  })
  const clay=objects.find(s=>s.key==='clay')
  node('ClayBoat').visible=false
  let selected,held
  function remove(s) {
    if(s.body) world.removeBody(s.body)
    s.body=s.slot=null
    s.ring.visible=false
  }
  function reset(s) {
    remove(s)
    s.object.position.copy(s.home)
  }
  function drop(s,target=slots[s.index]) {
    remove(s)
    selected=s
    // Snap to the nearest free place so all six trials stay visible.
    s.slot=slots.filter(p=>!objects.some(other=>other.slot===p))
      .sort((a,b)=>a.distanceToSquared(target)-b.distanceToSquared(target))[0]
    const boat=s===clay && state.boat
    s.depth=boat?.174:s.height
    s.offset=boat?.025:0
    // Effective volume of the dry hull includes the air it keeps dry.
    const ballVolume=4*Math.PI*.14**3/3
    s.volume=boat?.026:s===clay?ballVolume:s.height**3
    const mass=s.rho*(s===clay?ballVolume:s.volume)
    s.body=new C.Body({mass,position:new C.Vec3(...s.slot),fixedRotation:true,
      shape:new C.Box(new C.Vec3(.1,s.depth/2,.1))})
    world.addBody(s.body)
    s.wet=false
    s.splash=1
    s.object.position.copy(s.slot)
  }
  world.addEventListener('preStep',()=>{
    for(const s of objects) {
      const b=s.body
      if(!b) continue
      const fraction=T.MathUtils.clamp((waterline-b.position.y)/s.depth+.5,0,1)
      // Spherical cap for round fruit and clay, constant cross section otherwise.
      const round=s.key==='apple'||(s===clay&&!state.boat)
      const submerged=round?fraction*fraction*(3-2*fraction):fraction
      const v=b.velocity.y
      b.force.y+=9.81*density()*s.volume*submerged-b.mass*fraction*(7+2*Math.abs(v))*v
      if(fraction>0 && !s.wet) {
        s.splash=0
        s.ring.position.set(b.position.x,waterline+.008,b.position.z)
      }
      s.wet=fraction>0
    }
  })
  const plane=new T.Plane(new T.Vector3(0,0,1),0)
  const items=objects.map(s=>({object:s.object,
    onStart(){
      held=selected=s
      remove(s)
    },
    onDrag({ray}){
      ray.intersectPlane(plane,s.object.position)
      s.object.position.y=Math.max(.2,s.object.position.y)
    },
    onEnd({cancelled,dx,dy}){
      held=null
      const p=s.object.position
      if(!cancelled && (Math.hypot(dx,dy)<6 || (p.x>=-1.85 && p.x<.75))) drop(s,p.clone())
      else {reset(s);selected=null}
    }
  }))
  const glitter=new T.InstancedMesh(new T.OctahedronGeometry(.012),new T.MeshBasicMaterial({color:0xb2fff4}),60)
  glitter.frustumCulled=false
  root.add(glitter)
  const transform=new T.Matrix4()
  return {boutique:true,view:[5.45,3.4,.78,.15,.55],
    portrait:[5,3.95,.76,.16,.72,.065],hud,getGrabbables:()=>items,
    action(key) {
      if(key==='boat'||key==='salt') {
        state[key]=!state[key]
        onChange(key)
        if(key==='salt') return
        node('ClayBoat').visible=state.boat
        node('ClayBall').visible=!state.boat
        drop(clay,clay.slot || slots[clay.index])
      } else if(key==='tray') {
        objects.forEach(reset)
        selected=null
      } else drop(objects.find(s=>s.key===key))
    },
    update(dt,time) {
      world.step(1/120,dt,20)
      for(const s of objects) if(s.body) {
        s.object.position.copy(s.body.position)
        s.object.position.y+=s.offset
        s.splash+=dt
        s.ring.visible=s.splash<.7
        s.ring.scale.setScalar(.09+s.splash*.43)
        s.ring.material.opacity=Math.max(0,1-s.splash/.7)
      }
      water.material.color.setHex(state.salt?0x0fffd5:0x239dff)
      glitter.visible=state.salt
      if(state.salt) {
        for(let i=0;i<glitter.count;i++) {
          transform.makeScale(1,1+.9*Math.sin(i+time*4),1)
          transform.setPosition(-1.54+(i*.618%2),.12+((i*.47+time*.08)%1.07),.55*Math.sin(i*36))
          glitter.setMatrixAt(i,transform)
        }
        glitter.instanceMatrix.needsUpdate=true
      }
      hud.text=t('水','Water')+' '+density().toFixed(2)+' g/cm³'
      if(selected?.body) {
        const rho=selected.body.mass/selected.volume
        const name=selected===clay&&state.boat?t('黏土船','Boat'):t(selected.zh,selected.en)
        hud.text=name+' '+rho.toFixed(2)+'  ·  '+hud.text+'  ·  '+(rho<density()?t('浮','Floats'):t('沉','Sinks'))
      }
      hud.hint=held?t('松手','Let go'):t('拖进水里','Drag into water')
    }}
}
