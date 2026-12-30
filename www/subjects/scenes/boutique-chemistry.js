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

function sprite(parent,size,glow=false) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'), map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:false,
    blending:glow?T.AdditiveBlending:T.NormalBlending,toneMapped:false}))
  tag.scale.setScalar(size)
  tag.renderOrder=glow?2:3
  parent.add(tag)
  if(glow) {
    const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'white')
    gradient.addColorStop(1,'transparent')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,128,128)
  }
  tag.write=value=>{
    tag.visible=!!value
    if(!value || tag.name===value) return
    tag.name=value
    ctx.clearRect(0,0,128,128)
    ctx.font='bold 53px sans-serif'
    ctx.textAlign='center'
    ctx.lineJoin='round'
    ctx.lineWidth=13
    ctx.strokeStyle='#101929'
    ctx.fillStyle=value==='e⁻'?'#ffe765':'white'
    ctx.strokeText(value,64,82,120)
    ctx.fillText(value,64,82,120)
    map.needsUpdate=true
  }
  return tag
}

function molecularStage(root) {
  const group=new T.Group(), stage=new T.Group()
  root.add(group)
  group.add(stage)
  group.position.y=.48
  stage.rotation.order='XYZ'
  stage.rotation.x=-.38
  stage.scale.setScalar(.79)
  for(const radius of [.68,1.34,2,2.06]) {
    const ring=new T.Mesh(new T.RingGeometry(radius-.017,radius,128),
      new T.MeshBasicMaterial({color:0x74dfff,transparent:true,opacity:radius===2?.6:.19,side:T.DoubleSide}))
    ring.rotation.x=-Math.PI/2-.32
    ring.position.y=-1.29
    group.add(ring)
  }
  const sphere=new T.SphereGeometry(1,32,20), rod=new T.CylinderGeometry(.055,.055,1,12)
  const atoms=Array.from({length:24},()=>{
    const atom=new T.Mesh(sphere,new T.MeshStandardMaterial({roughness:.26}))
    stage.add(atom)
    return {atom,tag:sprite(stage,.59)}
  })
  const links=[], pulse=sprite(stage,1.7,true)
  pulse.material.color.set(0xffb730)
  const sparks=Array.from({length:2},()=>({tag:sprite(stage,.67),light:sprite(stage,.88,true)}))
  let current, bonds
  function prepare(model) {
    current=model
    const all=new Map()
    for(const side of ['reactants','products']) for(const bond of model[side].bonds) {
      const key=bond.join('/')
      if(!all.has(key)) all.set(key,{bond})
      all.get(key)[side]=true
    }
    bonds=[...all.values()]
  }
  function update(model,time,tint) {
    if(current!==model) prepare(model)
    const phase=time%7.5, u=smoothstep(phase,2,4.5)-smoothstep(phase,6.8,7.5)
    const energy=phase<6.8?Math.sin(Math.PI*u):0
    // Transfer charge while the metal and ions are still near their initial sites.
    const travel=model.electrons?.length && phase<4.5?smoothstep(phase,3.22,4.5):u
    const {reactants,products}=model
    stage.rotation.y=.21*Math.sin(time*.92)
    atoms.forEach(({atom,tag},i)=>{
      const from=reactants.atoms[i]
      atom.visible=tag.visible=!!from
      if(!from) return
      const to=products.atoms[i], [x,y,z=0]=from.position, [a,b,c=0]=to.position
      const moving=x!==a || y!==b || z!==c
      atom.position.set(lerp(x,a,travel),lerp(y,b,travel),lerp(z,c,travel)+(moving?Math.sin(i*2.3)*Math.sin(travel*Math.PI)*.55:0))
      atom.scale.setScalar(({H:.19,C:.29,O:.27,N:.28,S:.34}[from.element]||.36))
      const color=atom.material.color.set(cpk[from.element]).multiplyScalar(.75)
      atom.material.emissive.copy(color).multiplyScalar(.15+.35*energy)
      tag.write((travel<.5?from:to).label)
      tag.position.copy(atom.position)
    })
    let count=0
    for(const {bond:[i,j,order=1],reactants:old,products:next} of bonds) {
      const strength=old&&next?1:1-smoothstep(old?travel:1-travel,.04,.48)
      if(strength<.001) continue
      const a=atoms[i].atom.position,b=atoms[j].atom.position
      if(a.distanceToSquared(b)<1e-8) continue
      const dir=b.clone().sub(a).normalize()
      const offset=v(-dir.y,dir.x,0).normalize()
      for(let n=0;n<(order===2?2:1);n++) {
        if(!links[count]) {
          const link=new T.Mesh(rod,new T.MeshStandardMaterial({roughness:.28}))
          links.push(link)
          stage.add(link)
        }
        const mesh=links[count++], width=(order===.5?.6:1)*strength
        mesh.visible=true
        mesh.position.lerpVectors(a,b,.5).addScaledVector(offset,order===2?(n?-.098:.098):0)
        mesh.quaternion.setFromUnitVectors(up,dir)
        mesh.scale.set(width,a.distanceTo(b),width)
        mesh.material.color.set(order===.5?0x80aecf:0xcfdfef)
        mesh.material.emissive.set(0xffab24).multiplyScalar(energy*(old&&next?.27:2.5))
      }
    }
    for(let i=count;i<links.length;i++) links[i].visible=false
    pulse.material.opacity=.53*energy+(tint?.22*u:0)
    pulse.material.color.set(tint && u>.5?tint:0xffb730)
    pulse.position.copy(atoms[tint?6:0].atom.position).multiplyScalar(tint?1:.35)
    sparks.forEach(({tag,light},i)=>{
      const transfer=model.electrons?.[i], f=(phase-2.03-i*.29)/.9
      tag.visible=light.visible=!!transfer && f>0 && f<1
      if(!tag.visible) return
      tag.write('e⁻')
      tag.position.lerpVectors(v(...transfer.from),v(...transfer.to),f)
      tag.position.x+=Math.sin(f*Math.PI)*(i?-.5:.5)
      tag.position.z+=.7*Math.sin(f*Math.PI)
      light.position.copy(tag.position)
      light.material.color.set(0xffba20).multiplyScalar(2.4)
    })
    return phase<2?t('反应前 · 反应物','Before · Reactants'):
      phase<4.5?t('断键重组中 ⚡','Breaking & forming bonds ⚡'):
      phase<6.8?t('反应后 · 生成物','After · Products'):t('再看一次 ↻','Replay ↻')
  }
  return {group,update}
}

function effects(beaker,nail,wire) {
  function mesh(parent,geometry,options) {
    const object=new T.Mesh(geometry,new T.MeshStandardMaterial(options))
    parent.add(object)
    return object
  }
  const shell=mesh(beaker,new T.SphereGeometry(.2,28,16,0,2*Math.PI,1.92,1.22),
    {color:0xfff2d3,side:T.DoubleSide})
  const ribbon=mesh(beaker,new T.BoxGeometry(.14,.61,.027),{color:0xe6f2ff,metalness:.78,roughness:.21})
  ribbon.rotation.z=-.32
  const straw=mesh(beaker,new T.CylinderGeometry(.036,.036,1.21,20,1,true),
    {color:0xc0f5ff,transparent:true,opacity:.52,side:T.DoubleSide,roughness:.12})
  straw.rotation.z=-.29
  straw.position.x=.15
  const solids={iron_nail:nail,copper_wire:wire,eggshell:shell,magnesium:ribbon,co2_breath:straw}
  const sediment=mesh(beaker,new T.CylinderGeometry(.356,.35,1,48),{})
  const rim=mesh(beaker,new T.TorusGeometry(.397,.012,10,60),{emissive:0xffb448,emissiveIntensity:1.6})
  rim.rotation.x=Math.PI/2
  rim.position.y=.92
  const dot=new T.Object3D(), sphere=new T.SphereGeometry(1,12,8)
  const batches=[]
  function batch(parent,geometry,options,capacity) {
    const particles=new T.InstancedMesh(geometry,new T.MeshStandardMaterial(options),capacity)
    particles.frustumCulled=false
    particles.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(particles)
    batches.push(particles)
    return particles
  }
  function stamp(batch,x,y,z,w,h=w,d=w,angle=0) {
    // Three divides by squared instance scales to transform normals. Keep
    // zero-sized particles out of the HDR buffer and the bloom mip chain.
    if(!(Math.min(w,h,d)>.0001)) return
    dot.position.set(x,y,z)
    dot.rotation.set(0,0,angle)
    dot.scale.set(w,h,d)
    dot.updateMatrix()
    batch.setMatrixAt(batch.count++,dot.matrix)
  }
  const bubbles=batch(beaker,sphere,{color:0xd7f9ff,transparent:true,opacity:.48,roughness:.05,
    emissive:0x638aa1,depthWrite:false},200)
  const foam=batch(beaker,sphere,{color:0xffefc9,roughness:.52},650)
  const flocks=batch(beaker,new T.IcosahedronGeometry(1,0),{},280)
  const coating=parent=>batch(parent,new T.IcosahedronGeometry(1,0),{},155)
  const flakes=coating(nail), crystals=coating(ribbon)
  // Preserve the original finishes for the next pour.
  const surfaces=[nail.getObjectByName('NailShaft'),...wire.children].map(part=>{
    const original=part.material
    const copper=part.parent===nail
    const finish=new T.MeshStandardMaterial(copper?
      {color:0xff722c,metalness:.72,roughness:.2,emissive:0x9f3109}:
      {color:0x04c795,metalness:.19,roughness:.64,emissive:0x006754})
    return {part,original,finish,copper}
  })
  const silver=batch(wire,new T.CylinderGeometry(.6,1,1,6),{color:0xeefaff,metalness:.76,roughness:.14,
    emissive:0x708495},130)
  const mist=batch(beaker,sphere,{transparent:true,opacity:.12,depthWrite:false},80)
  mist.renderOrder=2
  const glints=Array.from({length:8},()=>sprite(wire,.13,true))
  const warm=sprite(beaker,1.1,true)
  warm.material.color.set(0xff9828)
  warm.position.y=.42
  function update(fx={},time=0,level=0) {
    for(const b of batches) b.count=0
    for(const {part,original,finish,copper} of surfaces) {
      part.material=(copper?fx.copperPlating:fx.patina) && time>(copper?.48:.7+part.position.y*2) ? finish : original
    }
    const grow=smoothstep(time,0,2), rise=smoothstep(time,0,1.15)
    warm.visible=!!fx.warm
    warm.material.opacity=.29*rise
    if(fx.warm) ribbon.scale.y=1-.8*smoothstep(time,0,9)
    if(fx.shell) {
      shell.position.y=.35+.16*Math.sin(time*3)
      shell.rotation.z=.49*Math.sin(time*4)
      shell.rotation.y=time
    }
    if(fx.bubbles || fx.breath) {
      bubbles.renderOrder=fx.breath?2:0
      bubbles.material.opacity=fx.breath?.42:.48
      const count=fx.breath?36:fx.bubbles<.2?18:fx.silverTree || fx.precipitate?70:175
      for(let i=0;i<count;i++) {
        const a=i*2.4, seed=i*.618%1, f=(time*(.83+i%5*.12)+seed)%1
        const r=fx.breath?.018+.064*f:fx.warm?.04+.13*f:.31*Math.sqrt(seed)
        let y=.07+level*f
        if(fx.warm) y+=f**3*.83
        if(fx.breath) y=.15+(level-.12)*f
        if(fx.shell && i<36) {
          const p=v(.18*Math.cos(a),-.09,.18*Math.sin(a)).applyQuaternion(shell.quaternion).add(shell.position)
          stamp(bubbles,p.x,p.y,p.z,.029+.012*f)
        } else stamp(bubbles,r*Math.sin(a),y,r*Math.cos(a),(.012+.032*f)*Math.sqrt(fx.bubbles||1))
      }
    }
    const tall=fx.foam>1
    const foamRise=tall?rise:smoothstep(time,fx.shell?1.5:.3,fx.shell?2.65:1.45)*(1-.96*smoothstep(time,3.6,6))
    rim.visible=!!fx.foam && foamRise>.72
    if(fx.foam && foamRise>.04) {
      const height=(.35+fx.foam)*foamRise
      const count=tall?650:320
      for(let i=0;i<count;i++) {
        const f=i/count, a=i*2.4+time*.4, seed=i*.733%1
        // Keep the neck inside the glass, then let the plume billow above the lip.
        const width=tall?.22+.17*smoothstep(f,.18,.46):.35
        const radius=width*Math.sqrt(seed)*Math.sqrt(1-f**(tall?9:3))
        const spill=i%(tall?18:6)===0 && foamRise>.8
        stamp(foam,spill?.405*Math.cos(a):radius*Math.cos(a)+.065*Math.sin(6*f+time)*f,
          spill?.95-.24*f*grow:.56+height*f,spill?.405*Math.sin(a):radius*Math.sin(a),
          ((tall?.093:.063)+.054*seed)*foamRise)
      }
    }
    if(tall || ((fx.wave || fx.instant) && time<2.8)) {
      mist.material.color.set(tall?0xfffefa:fx.color)
      mist.material.emissive.set(tall?0xaaaaaa:fx.color).multiplyScalar(fx.instant?0:1.3)
      mist.material.opacity=tall?.11:fx.instant?.9:.43
      for(let i=0;i<75;i++) {
        const f=(i/75+time*.66)%1,a=i*.2+time*3
        if(tall) stamp(mist,.16*Math.sin(a)+.08*Math.cos(i),.59+(.35+fx.foam)*rise+f*.56,
          .13*Math.cos(a),.06*(1-f)*rise,.14*(1-f)*rise,.05)
        else {
          const size=(fx.instant?.155:.08)*Math.min(1,time*9)*(1-smoothstep(time,.7,2.8))
          const r=fx.instant?.2*Math.sin(i*13+time):.27
          stamp(mist,r*Math.cos(a),.12+i/185,r*Math.sin(a),size,size*1.42,size)
        }
      }
    }
    sediment.visible=!!fx.precipitate
    if(fx.precipitate) {
      sediment.material.color.set(fx.color)
      flocks.material.color.set(fx.color)
      sediment.scale.y=Math.max(.0001,.115*smoothstep(time,0,4))
      sediment.position.y=.035+sediment.scale.y/2
      for(let i=0;i<280;i++) {
        const seed=i*.754%1, a=i*2.4+time*(.5+seed), r=.33*Math.sqrt(i*.618%1)
        const y=.08+seed*level*(1-(i%4?.81:.14)*smoothstep(time,0,5))+.035*Math.sin(a*3)
        const size=(.017+.035*(i%7)/6)*smoothstep(time,0,.47)
        stamp(flocks,r*Math.sin(a),y,r*Math.cos(a),size,size*.66,size,a)
      }
    }
    if(fx.copperPlating || fx.rust) {
      const deposit=ribbon.visible?crystals:flakes
      const m=deposit.material
      m.color.set(fx.rust?0xc85416:0xef5717)
      m.metalness=fx.rust?.05:.65
      m.roughness=fx.rust?.89:.23
      m.emissive.set(fx.rust?0x321000:0x811e04)
      for(let i=0;i<155;i++) {
        const f=i/155,a=i*2.4,r=ribbon.visible?.071:.031
        const s=(.016+.019*(i%5)/4)*smoothstep(time,f*.39,f*.39+.24)
        stamp(deposit,r*Math.cos(a),-.29+.49*f,.023*Math.sin(a),s,s*1.45,s,a)
      }
    }
    glints.forEach(g=>g.visible=false)
    if(fx.silverTree) {
      const frost=fx.silverTree==='frost', rapid=fx.silverTree==='rapid'
      const parent=frost?nail:rapid?ribbon:wire
      if(silver.parent!==parent) parent.add(silver,...glints)
      const elapsed=time*(rapid?3.5:frost?1.45:1)
      for(let i=0;i<16;i++) {
        const sign=i%2?1:-1, angle=-sign*(.62+i%3*.25), z=.067*Math.cos(i)
        const x=(frost?.025:.06)*sign,y=-.23+i*(frost?.029:.019)
        const len=(frost?.117:sign>0?.19:.29)*smoothstep(elapsed,i*.06,i*.06+1.7)
        if(len<.001) continue
        const dx=-Math.sin(angle)*len, dy=Math.cos(angle)*len
        stamp(silver,x+dx/2,y+dy/2,z,.013,len,.013,angle)
        for(let j=1;j<=6;j++) {
          const branch=angle+(j%2?.68:-.68), h=len*(.48-j*.043)
          stamp(silver,x+dx*j/7-Math.sin(branch)*h/2,y+dy*j/7+Math.cos(branch)*h/2,z,.007,h,.007,branch)
        }
        if(i%2===0) {
          const g=glints[i/2]
          g.visible=true
          g.position.set(x+dx,y+dy,z)
          g.material.color.setScalar(Math.min(1,len*10)*1.8*Math.max(0,Math.sin(time*5+i))**6)
        }
      }
    }
    for(const b of batches) {
      b.visible=b.count>0
      if(b.visible) b.instanceMatrix.needsUpdate=true
    }
  }
  function dispose() {
    for(const {part,original,finish} of surfaces) {
      part.material=original
      finish.dispose()
    }
  }
  return {solids,update,dispose}
}

export function chemLab(root,node,state,onChange) {
  const proto=node('BottlePrototype'), shelf=node('ReagentShelf'), beaker=node('BeakerGroup')
  const liquid=node('BeakerLiquid'), nail=node('IronNail'), wire=node('CopperWire')
  const liquidOpacity=liquid.material.opacity
  // Composite the colour over the glass transmission pass, keeping submerged solids visible.
  liquid.material.transmission=0
  liquid.renderOrder=1
  // Bring the cup forward so the label row stays reachable through the lip.
  for(const part of [beaker,node('CoasterMat'),node('CoasterBrassRim')]) part.position.z+=.28
  node('CoasterMat').material.color.set(0x415364)
  const target=beaker.getWorldPosition(v()).add(v(0,.5,0))
  const shelfHeights=[0,1].map(i=>new T.Box3().setFromObject(node('ShelfPlank_'+i),true).max.y)
  const bottles=substances.map((s,i)=>{
    const object=proto.clone()
    object.name=s.id
    root.add(object)
    object.scale.setScalar(.92)
    object.position.set((i%9-4)*.44,shelfHeights[Math.floor(i/9)],shelf.getWorldPosition(v()).z)
    const fill=object.getObjectByName('BottleLiquid')
    fill.material=fill.material.clone()
    fill.material.color.set(s.color)
    fill.material.emissive.set(s.color).multiplyScalar(.22)
    return {s,object,home:object.position.clone(),label:bottleLabel(object,s),cork:object.getObjectByName('BottleCork')}
  })
  proto.visible=false
  const stream=new T.Mesh(new T.CylinderGeometry(.022,.03,1,12),new T.MeshStandardMaterial())
  root.add(stream)
  const {solids,update:particles,dispose}=effects(beaker,nail,wire)
  // Slide the rack out of the close-up so the labels do not shine through the glass.
  const rack=new T.Group()
  root.add(rack)
  rack.add(shelf,...bottles.map(b=>b.object))
  const bench=new T.Group()
  bench.add(...root.children)
  root.add(bench)
  const micro=molecularStage(root)
  const hud={}, queue=[]
  let result,fx,clock,age,language,level,base,product,dragging
  const discovered=new Set()
  try {
    const saved=JSON.parse(localStorage.getItem(storage)||'[]')
    // Older saves recorded each indicator colour under its ingredient pair.
    for(const key of saved) {
      const r=reactions.find(r=>r.id===key) ?? findReaction(...key.split('+'))
      if(r.id) discovered.add(r.id)
    }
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
    liquid.visible=stream.visible=false
    for(const solid of Object.values(solids)) solid.visible=false
    solids.magnesium.scale.y=1
    solids.eggshell.rotation.set(0,0,0)
    liquid.material.opacity=liquidOpacity
    beaker.scale.setScalar(1)
    rack.position.x=0
    rack.visible=true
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
        discovered.add(result.id)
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
    const solid=solids[s.id]
    stream.visible=!solid && amount>0 && amount<1
    if(amount>0) {
      if(solid) {
        solid.visible=true
        solid.position.y=({iron_nail:.38,co2_breath:.74,eggshell:.25}[s.id]??.36)+1.15*(1-amount)
      } else {
        const fillLevel=index===1 && !solids[state.selected[1]] ? .31 : .56
        level=lerp(index===1?0:bottle.initialLevel,fillLevel,amount)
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
        if(solid && level) {
          level=.56
          liquid.scale.y=1
          liquid.position.y=.31
        }
        state.reacting=true
        fx=result.vfx
        age=0
        base=liquid.material.color.clone()
        if(fx.clears) base.set('#612006')
        if(fx.wave) base.set('#832aad')
        if(fx.instant) base.set('#fff6d9')
        if(fx.copperPlating) base.set('#0067ed')
        if(fx.silverTree || fx.rust) base.set('#ddf5ff')
        liquid.material.opacity=fx.instant || fx.wave ? (fx.breath?.72:.95) : fx.precipitate ? .2 : .38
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
  return {dispose,boutique:true,darkStage:true,view:[5.6,4.25,.6,.02,.63],hud,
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
      hud.hint=state.micro || result?t('拖空白处旋转','Drag to orbit'):t('拖瓶到烧杯','Drag to beaker')
      hud.text=state.micro?micro.update(result.molecules,clock,result.vfx.wave && result.vfx.color)+'\n'+pick(result.molecules.caption):result?pick(result.subtitle || result.title):
        dragging?pick(dragging.s.name):state.selected.length?pick(bottles.find(b=>b.s.id===state.selected[0]).s.name):t('选择第一种物质','Pick an ingredient')
      if(state.micro) return
      if(queue.length) {
        const next=queue[0]
        if(!next.time) {next.initialLevel=level;next.initialColor=liquid.material.color.clone()}
        pour(next,dt)
      }
      if(fx) {
        age+=dt
        const progress=smoothstep(age,0,fx.instant?.06:fx.copperPlating?.64:1.3)
        liquid.material.color.lerpColors(base,product,progress)
        if(fx.copperPlating) liquid.material.opacity=lerp(.88,solids.magnesium.visible?.13:.17,progress)
        if(fx.clears) liquid.material.opacity=lerp(.97,.11,progress)
        const focus=smoothstep(age,.7,1.46)
        rack.position.x=-7*focus
        rack.visible=focus<1
        beaker.scale.setScalar(lerp(1,fx.foam>1?1:fx.foam?1.65:1.94,focus))
        particles(fx,age,level)
      }
    }}
}
