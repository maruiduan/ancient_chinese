import * as T from '../../shared/three/three.module.js'
import { substances,reactions,findReaction,cpk } from '../data/reactions.js'
import { t,pick,getLang } from '../i18n.js'

const v=(...xyz)=>new T.Vector3(...xyz)
const up=v(0,1,0)
const {smoothstep,lerp}=T.MathUtils
const storage='lucca-chem-discoveries-v1'

function bottleLabel(object,s) {
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=288
  const ctx=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const face=new T.Mesh(new T.PlaneGeometry(.27,.16),new T.MeshBasicMaterial({map}))
  face.position.set(0,.18,.146)
  object.add(face)
  return ()=>{
    ctx.fillStyle='#fff6d9'
    ctx.fillRect(0,0,512,288)
    ctx.fillStyle=s.color
    ctx.fillRect(0,0,512,40)
    ctx.fillStyle='#20170c'
    ctx.textAlign='center'
    ctx.font='bold 94px sans-serif'
    ctx.fillText(pick(s.name),256,159,480)
    ctx.font='bold 69px sans-serif'
    ctx.fillText(/[A-Z]/.test(s.formula)?s.formula:'•',256,250)
    map.needsUpdate=true
  }
}

// Animate the same atoms between two layouts. Fade the old links before
// moving the atoms and grow the new links once they are in place.
function molecularStage(root) {
  const group=new T.Group()
  root.add(group)
  group.position.y=.7
  const sphere=new T.SphereGeometry(1,32,20), rod=new T.CylinderGeometry(.042,.042,1,12)
  const atoms=Array.from({length:16},()=>{
    const atom=new T.Mesh(sphere,new T.MeshStandardMaterial({roughness:.22}))
    group.add(atom)
    return atom
  })
  const links=atoms.map(()=>{
    const link=new T.Mesh(rod,new T.MeshStandardMaterial({color:0xbcd7eb,metalness:.5,roughness:.26}))
    group.add(link)
    return link
  })
  group.visible=false
  function update(model,time) {
    const phase=time%6, u=smoothstep(phase,1.4,3.4)-smoothstep(phase,5.3,6)
    const {reactants,products}=model
    const bonds=u<.5?reactants.bonds:products.bonds
    const length=1-smoothstep(Math.min(u,1-u),0,.23)
    group.rotation.y=.37*Math.sin(time*1.3)
    atoms.forEach((atom,i)=>{
      const from=reactants.atoms[i]
      atom.visible=!!from
      if(!from) return
      const to=products.atoms[i], [x,y,z=0]=from.position, [a,b,c=0]=to.position
      atom.position.set(lerp(x,a,u),lerp(y,b,u),lerp(z,c,u)+Math.sin(i*2.3)*Math.sin(u*Math.PI)*.65)
      atom.position.multiplyScalar(.81-.08*Math.sin(u*Math.PI))
      atom.scale.setScalar(from.element==='H'?.16:.255)
      atom.material.color.set(cpk[from.element])
      atom.material.emissive.copy(atom.material.color).multiplyScalar(.12+.6*Math.sin(Math.PI*u))
    })
    links.forEach((mesh,i)=>{
      mesh.visible=!!bonds[i] && length>.01
      if(!mesh.visible) return
      const [a,b]=bonds[i].map(j=>atoms[j].position)
      mesh.position.lerpVectors(a,b,.5)
      mesh.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
      mesh.scale.y=a.distanceTo(b)*length
    })
  }
  return {group,update}
}

function effects(beaker) {
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,12,8),
    new T.MeshStandardMaterial({roughness:.23,metalness:.08}),128)
  mesh.frustumCulled=false
  beaker.add(mesh)
  const dot=new T.Object3D()
  return (fx,time,level)=>{
    mesh.visible=!!(fx?.bubbles || fx?.precipitate || fx?.silverTree)
    if(!mesh.visible) return
    mesh.material.color.set(fx.precipitate?fx.color:0xfffaf2)
    mesh.material.metalness=fx.silverTree?.88:.08
    mesh.material.emissive.set(fx.silverTree?0x70889e:0x34302a)
    mesh.count=fx.bubbles<.2?14:128
    for(let i=0;i<mesh.count;i++) {
      const a=i*2.4, seed=(i*.618)%1, r=.31*Math.sqrt(seed)
      const f=(time*(.59+i%5*.09)+seed)%1
      dot.position.set(r*Math.sin(a),.04+level*f,r*Math.cos(a))
      dot.rotation.set(0,0,0)
      if(fx.silverTree) {
        const grow=smoothstep(time,seed,seed+2)
        dot.position.set(.06,.18+(i%6)*.075,0)
        dot.rotation.set(0,a,.55+seed*1.1,'YXZ')
        dot.translateY(.11*grow)
        dot.scale.set(.012,.15,.012).multiplyScalar(grow)
        mesh.setColorAt(i,new T.Color().setScalar(1.3+Math.sin(time*4+i)*1.15))
      } else if(fx.precipitate) {
        dot.position.y=.05+seed*level*(1-.88*smoothstep(time,0,4))
        dot.scale.setScalar((.015+.025*f)*smoothstep(time,0,.5))
      } else if(fx.foam && i>45) {
        const rise=fx.foam*smoothstep(time,0,1.3)*(1-.85*smoothstep(time,3,8))
        dot.position.y=level+.03+f*rise*(1-r)
        dot.scale.setScalar((.05+.04*seed)*(1-f*.5))
      } else dot.scale.setScalar((.012+.018*f)*Math.sqrt(fx.bubbles))
      if(!fx.silverTree && mesh.instanceColor) mesh.setColorAt(i,new T.Color(1,1,1))
      dot.updateMatrix()
      mesh.setMatrixAt(i,dot.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true
  }
}

export function chemLab(root,node,state,onChange) {
  const proto=node('BottlePrototype'), shelf=node('ReagentShelf'), beaker=node('BeakerGroup')
  const liquid=node('BeakerLiquid'), nail=node('IronNail'), wire=node('CopperWire')
  const metal=node('NailShaft').material, iron=metal.color.clone()
  // Bring the cup forward so the label row stays reachable through the lip.
  for(const part of [beaker,node('CoasterMat'),node('CoasterBrassRim')]) part.position.z+=.28
  node('CoasterMat').material.color.set(0x415364)
  const target=beaker.getWorldPosition(v()).add(v(0,.5,0))
  const shelfHeights=[0,1].map(i=>new T.Box3().setFromObject(node('ShelfPlank_'+i),true).max.y)
  const bottles=substances.map((s,i)=>{
    const object=proto.clone()
    object.name=s.id
    root.add(object)
    object.position.set((i%7-3)*.55,shelfHeights[Math.floor(i/7)],shelf.getWorldPosition(v()).z)
    const fill=object.getObjectByName('BottleLiquid')
    fill.material=fill.material.clone()
    fill.material.color.set(s.color)
    fill.material.emissive.set(s.color).multiplyScalar(.22)
    return {s,object,home:object.position.clone(),label:bottleLabel(object,s),cork:object.getObjectByName('BottleCork')}
  })
  proto.visible=false
  const stream=new T.Mesh(new T.CylinderGeometry(.022,.03,1,12),new T.MeshStandardMaterial())
  root.add(stream)
  const particles=effects(beaker)
  const bench=new T.Group()
  bench.add(...root.children)
  root.add(bench)
  const micro=molecularStage(root)
  const hud={}, queue=[]
  let result,fx,clock,age,language,level,base,product,dragging
  const discovered=new Set()
  try {
    const saved=JSON.parse(localStorage.getItem(storage)||'[]')
    for(const r of reactions) if(saved.includes(r.pair.join('+'))) discovered.add(r.pair.join('+'))
  } catch { /* Local storage is optional. */ }
  function view(show) {
    clock=0
    state.micro=show
    bench.visible=!show
    micro.group.visible=show
  }
  function restore(bottle) {
    bottle.object.position.copy(bottle.home)
    bottle.object.rotation.z=0
    bottle.cork.visible=true
  }
  function clear() {
    bottles.forEach(restore)
    state.selected=[]
    state.discovered=[...discovered]
    queue.length=0
    level=age=0
    fx=result=null
    state.reacting=false
    liquid.visible=stream.visible=nail.visible=wire.visible=false
    metal.color.copy(iron)
    view(false)
    particles()
  }
  clear()
  function add(bottle) {
    const {selected}=state
    if(selected.length===2 || selected.includes(bottle.s.id)) return restore(bottle)
    selected.push(bottle.s.id)
    queue.push({...bottle,from:bottle.object.position.clone(),time:0,index:selected.length})
    if(selected.length===2) {
      result=findReaction(...selected)
      if(result.pair) {
        discovered.add(result.pair.join('+'))
        state.discovered=[...discovered]
        try {localStorage.setItem(storage,JSON.stringify(state.discovered))} catch { /* Session only */ }
      }
    }
    onChange('reaction')
  }
  function pour(bottle,dt) {
    const {object,from,s,cork,index}=bottle
    const time=bottle.time+=dt, amount=smoothstep(time,.42,.93)
    const tilt=smoothstep(time,.24,.49)-smoothstep(time,.91,1.1)
    object.position.lerpVectors(from,v(-.46,1.49,target.z),smoothstep(time,0,.35))
    object.position.lerp(bottle.home,smoothstep(time,1,1.35))
    object.rotation.z=-1.96*tilt
    cork.visible=tilt<.2
    const solid=s.id==='iron_nail'?nail:s.id==='copper_wire'?wire:null
    stream.visible=!solid && amount>0 && amount<1
    if(amount>0) {
      if(solid) {
        solid.visible=true
        solid.position.y=(solid===nail?.38:.36)+1.15*(1-amount)
      } else {
        level=lerp(index===1?0:bottle.initialLevel,index===1?.31:.56,amount)
        liquid.visible=true
        liquid.scale.y=level/.56
        liquid.position.y=.03+level/2
        stream.material.color.set(s.color)
        const lip=cork.getWorldPosition(v()), bottom=.055+level
        stream.position.set(lip.x,(lip.y+bottom)/2,lip.z)
        stream.scale.y=lip.y-bottom
        if(index===1 || !bottle.initialLevel) liquid.material.color.set(s.color)
        else if(!result?.vfx) liquid.material.color.copy(bottle.initialColor).lerp(new T.Color(s.color),amount*.5)
      }
      if(index===2 && !fx && result.vfx && amount>.48) {
        state.reacting=true
        fx=result.vfx
        age=0
        base=liquid.material.color.clone()
        if(state.selected.includes('cabbage')) base.set('#832aad')
        product=new T.Color(fx.color)
      }
    }
    if(time>=1.35) {restore(bottle);queue.shift()}
  }
  const plane=new T.Plane()
  const items=bottles.map(bottle=>({
    object:bottle.object,
    onStart({camera}){
      dragging=bottle
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(v()),target)
    },
    onDrag({ray}) {
      const point=ray.intersectPlane(plane,v())
      if(point) bottle.object.position.copy(point).y-=.22
    },
    onEnd({ray,cancelled}){
      dragging=null
      if(!cancelled && ray.distanceToPoint(target)<.64) add(bottle)
      else restore(bottle)
    }
  }))
  return {boutique:true,darkStage:true,view:[5.6,4.25,.6,.02,.63],hud,
    getGrabbables:()=>state.micro || state.selected.length===2 ? [] : items.filter(i=>!state.selected.includes(i.object.name)),
    action(key){
      if(dragging) return
      if(key==='clear') clear()
      else if(key==='molecules' && result?.molecules) view(!state.micro)
      else {
        const bottle=bottles.find(b=>b.s.id===key)
        if(bottle) add(bottle)
        return
      }
      onChange('reaction')
    },
    update(dt){
      if(language!==getLang()) {
        language=getLang()
        bottles.forEach(b=>b.label())
      }
      clock+=dt
      hud.hint=state.micro?t('拖空白处旋转','Drag to orbit'):t('拖瓶到烧杯','Drag to beaker')
      hud.text=state.micro?pick(result.molecules.caption):result?pick(result.title):
        dragging?pick(dragging.s.name):state.selected.length?pick(bottles.find(b=>b.s.id===state.selected[0]).s.name):t('选择第一种物质','Pick an ingredient')
      if(state.micro) micro.update(result.molecules,clock)
      if(queue.length) {
        const next=queue[0]
        if(!next.time) {next.initialLevel=level;next.initialColor=liquid.material.color.clone()}
        pour(next,dt)
      }
      if(fx) {
        age+=dt
        liquid.material.color.lerpColors(base,product,smoothstep(age,0,fx.instant?.06:1.3))
        if(fx.copperPlating) metal.color.lerpColors(iron,new T.Color(0xe26932),smoothstep(age,0,2))
        particles(fx,age,level)
      }
    }}
}
