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

// Camera-facing quads keep the bubble rims, wisps and sparkles sharp while
// orbiting. Each kind of particle takes a single instanced draw.
function billboard(fragment,options={}) {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,...options,
    vertexShader:`
      varying vec2 p;
      void main() {
        p = position.xy;
        mat4 m = modelViewMatrix * instanceMatrix;
        vec4 center = m[3];
        center.xy += p * vec2(length(m[0].xyz), length(m[1].xyz));
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader:'varying vec2 p;\n'+fragment
  })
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
  const sediment=mesh(beaker,new T.CylinderGeometry(.35,.35,1,48),{roughness:.86})
  const dot=new T.Object3D(), sphere=new T.SphereGeometry(1,12,8), quad=new T.PlaneGeometry(2,2)
  const batches=[]
  function batch(parent,geometry,options,capacity) {
    const material=options.isMaterial?options:new T.MeshStandardMaterial(options)
    const particles=new T.InstancedMesh(geometry,material,capacity)
    particles.frustumCulled=false
    particles.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(particles)
    batches.push(particles)
    return particles
  }
  function stamp(batch,x,y,z,w,h=w,d=w,angle=0,yaw=0) {
    // Three divides by squared instance scales to transform normals. Keep
    // zero-sized particles out of the HDR buffer and the bloom mip chain.
    if(!(Math.min(w,h,d)>.0001)) return
    dot.position.set(x,y,z)
    dot.rotation.set(0,yaw,angle,'YXZ')
    dot.scale.set(w,h,d)
    dot.updateMatrix()
    batch.setMatrixAt(batch.count++,dot.matrix)
  }
  const bubbles=batch(beaker,quad,billboard(`
    void main() {
      float r = length(p);
      float rim = smoothstep(.61,.9,r);
      float glint = 1.0-smoothstep(.06,.31,length(p-vec2(-.36,.5)));
      vec3 color = mix(vec3(.04,.18,.25),vec3(.78,1.12,1.3),rim) + 2.4*glint;
      float alpha = min(1.0, .11+.54*rim+.88*glint)*(1.0-smoothstep(.91,1.0,r));
      gl_FragColor = vec4(color,alpha);
    }`),220)
  bubbles.renderOrder=3
  bubbles.name='GasBubbles'
  const foam=batch(beaker,sphere,{color:0xc8d9e8,roughness:.68},480)
  foam.name='Foam'
  foam.castShadow=foam.receiveShadow=true
  const flocks=batch(beaker,new T.IcosahedronGeometry(1,0),{roughness:.8},360)
  flocks.name='Precipitate'
  const haze=batch(beaker,quad,billboard(`
    uniform vec3 tint;
    uniform float opacity;
    void main() {
      float falloff = max(0.0,1.0-dot(p,p));
      gl_FragColor = vec4(tint,opacity*falloff*falloff);
    }`,{uniforms:{tint:{value:new T.Color()},opacity:{value:0}}}),96)
  haze.renderOrder=2
  haze.name='Haze'
  const coating=parent=>batch(parent,new T.IcosahedronGeometry(1,0),{},155)
  const flakes=coating(nail), crystals=coating(ribbon)
  const shaft=nail.getObjectByName('NailShaft')
  shaft.scale.x=shaft.scale.z=1.42
  shaft.material.setValues({color:0x86a1c2,roughness:.31,metalness:.82})
  const plate=mesh(nail,new T.CylinderGeometry(.038,.038,1,28),
    {color:0xd73d10,metalness:.8,roughness:.27,emissive:0x721100})
  plate.name='CopperCoat'
  wire.position.x=0
  const coils=wire.children.slice(), copper=coils[0].material
  copper.setValues({color:0xe1652b,emissive:0x762302,metalness:.82})
  const patina=new T.MeshStandardMaterial({color:0x04c795,metalness:.19,roughness:.64,emissive:0x006754})
  const silver=batch(wire,new T.CylinderGeometry(.15,1,1,6),{color:0xe3efff,metalness:.86,roughness:.21,
    emissive:0x8197b5},272)
  const mist=batch(beaker,sphere,{transparent:true,opacity:.12,depthWrite:false},80)
  mist.renderOrder=2
  const glints=batch(wire,quad,billboard(`
    void main() {
      vec2 uv = abs(p);
      float star = max(0.0,1.0-uv.x-uv.y-12.0*uv.x*uv.y);
      gl_FragColor = vec4(vec3(3.1,4.2,5.0),star*star);
    }`,{blending:T.AdditiveBlending}),16)
  glints.renderOrder=4
  const warm=sprite(beaker,1.1,true)
  warm.material.color.set(0xff9828)
  warm.material.depthTest=true
  const point=v()
  // Stable variation across frames and replays, without random calls during animation.
  let seed=413
  const noise=Array.from({length:420},()=> (seed=seed*16807%2147483647)/2147483647)
  function fizz(fx,time,surface) {
    const count=fx.breath?36:fx.bubbles<.2?18:fx.silverTree || fx.precipitate?70:220
    const strength=Math.sqrt(fx.bubbles||1)*smoothstep(time,0,.26)
    for(let i=0;i<count;i++) {
      const f=(time*(.63+i%5*.12)+i*.75488)%1
      const a=i*2.4+.27*Math.sin(time*3+i), seed=i*.56984%1
      if(fx.shell && i<36) {
        point.set(.18*Math.cos(a),-.09,.18*Math.sin(a)).applyQuaternion(shell.quaternion).add(shell.position)
        stamp(bubbles,point.x,point.y,point.z,(.022+.014*f)*strength)
      } else {
        const r=fx.breath?.018+.064*f:fx.warm?.04+.13*f:.31*Math.sqrt(seed)
        const y=lerp(fx.breath?.15:.07,surface,f)
        const size=(.009+.021*noise[i]+.012*f)*strength
        stamp(bubbles,r*Math.sin(a),y,r*Math.cos(a),size)
      }
    }
  }
  function froth(fx,time,surface) {
    const tall=fx.foam>1
    const rise=smoothstep(time,fx.shell?1.3:.08,fx.shell?2.65:tall?1.85:1.35)
    const height=fx.foam*rise*(tall?1:1-.85*smoothstep(time,3.6,6))
    if(height<.001) return
    const count=tall?420:225
    // The mass climbs through the neck, then folds out over the lip.
    for(let i=0;i<count;i++) {
      const f=(i*.75488+time*.19)%1, a=i*2.4+time*.34
      const y=surface+height*f, free=smoothstep(y,.87,1.15)
      const width=tall?.237+free*(.076+.045*Math.sin(f*13-time*2)):.286
      const radius=width*Math.sqrt((i*.56984%1)*(1-smoothstep(f,.65,1)))
      const curl=tall?.14*free*Math.sin(6*f-time*1.25):.024*f*Math.cos(time)
      const size=(tall?.059:.03)+noise[i]*(tall?.069:.048)
      const s=size*Math.min(1,rise*4)*(.52+.48*smoothstep(1-f,0,.15))
      stamp(foam,curl+radius*Math.cos(a),y,radius*Math.sin(a),s,s*.9,s)
    }
    if(!tall) return
    const spill=smoothstep(time,.74,2.4)
    for(let i=0;i<60;i++) {
      const f=i%20/20, lobe=Math.floor(i/20)
      const a=lobe*2.1+.43+.11*Math.sin(8*f+time)+.36*(noise[i]-.5)
      const r=.29+.16*Math.sin(f*2.2)
      const y=1.04-(.33+.12*lobe)*spill*f*f
      stamp(foam,r*Math.cos(a),y,r*Math.sin(a),(.098+.046*noise[i]-.047*f)*spill)
    }
    // Three trails of warm vapour curl away from the moving crest.
    const {tint,opacity}=haze.material.uniforms
    warm.position.y=surface+height
    tint.value.setRGB(1.65,.77,.31)
    opacity.value=.066*rise
    for(let i=0;i<96;i++) {
      const f=(i/32+time*.64)%1, strand=Math.floor(i/32)-1
      const x=.14*Math.sin(6-time*1.25)+strand*.15+.19*f*Math.sin(8*f+strand*2-time*2)
      const radius=(.074+.067*noise[i])*(1-f*f)
      stamp(haze,x,surface+height-.04+(.46-.08*strand)*f,.08*Math.sin(5*f+strand),radius,radius*1.3)
    }
  }
  function precipitate(fx,time,surface) {
    const {tint,opacity}=haze.material.uniforms
    tint.value.set(fx.color)
    opacity.value=.24*smoothstep(time,0,.66)*(1-smoothstep(time,1.7,5))
    flocks.material.color.copy(tint.value).multiplyScalar(.68)
    sediment.material.color.copy(tint.value).multiplyScalar(.4)
    sediment.scale.y=Math.max(.0002,.092*smoothstep(time,.8,5.5))
    sediment.position.y=.035+sediment.scale.y/2
    // Larger flocks fall first. Angular drift dies away as the bed builds.
    const spin=4*(1-Math.exp(-Math.min(time,6.2)*.52))
    for(let i=0;i<360;i++) {
      const seed=i*.75488%1, size=i*.56984%1
      const formed=smoothstep(time,.62*seed,.62*seed+.43)
      const fall=smoothstep(time,.7+seed,6.2-2.3*size)
      const a=i*2.4+spin*(.64+seed), r=.318*Math.sqrt(noise[i])
      const start=.1+seed*(surface-.155)+.036*Math.sin(a*2)
      const y=lerp(start,.035+sediment.scale.y+.012*Math.cos(i),fall)
      const x=r*Math.sin(a), z=r*Math.cos(a), s=(.012+.023*size)*formed
      stamp(flocks,x,y,z,s,s*.42,s*.78,a*(1-fall),a)
      if(i%4===0 && opacity.value>0) {
        const w=Math.min(.36-r,.135)*formed
        stamp(haze,x,y,z,w,w*.86)
      }
    }
  }
  function silverTree(kind,time) {
    const frost=kind==='frost', rapid=kind==='rapid'
    const parent=frost?nail:rapid?ribbon:wire
    if(silver.parent!==parent) parent.add(silver,glints)
    const elapsed=time*(rapid?2.8:frost?1.45:1)
    for(let i=0;i<16;i++) {
      // Attach to the five coil turns, fanning out around the wire in 3D.
      const turn=i%5, sign=i%2?1:-1
      const yaw=i<10?.24*Math.sin(i*4):sign*(i===15?1.67:-1.13)
      const cos=Math.cos(yaw), sin=Math.sin(yaw)
      const radius=frost?.025:rapid?.057:.075
      const y=kind==='wire'?-.18+.075*turn:-.24+i*.025
      const angle=-sign*(.78+turn*.112+.15*Math.sin(i*8))
      const grow=smoothstep(elapsed,i*.028,i*.028+.95)
      const len=(frost?.115:.26-.033*Math.cos(i*5))*grow
      if(len<.001) continue
      const dx=-Math.sin(angle)*len, dy=Math.cos(angle)*len, x=radius*sign
      const trunk=x+dx/2
      stamp(silver,trunk*cos,y+dy/2,-trunk*sin,.015,len,.015,angle,yaw)
      for(let j=1;j<=8;j++) {
        const f=j/10, fork=angle+(j%2?.72:-.72)
        const h=len*(.48-.29*f)*smoothstep(grow,.1*f,.87)
        const bx=-h*Math.sin(fork), by=h*Math.cos(fork)
        const mid=x+dx*f+bx/2
        stamp(silver,mid*cos,y+dy*f+by/2,-mid*sin,.009,h,.009,fork,yaw)
        const tip=mid+bx*.12+dx*.062
        stamp(silver,tip*cos,y+dy*f+by*.62+dy*.062,-tip*sin,.005,len*.124,.005,angle,yaw)
      }
      const sparkle=.092*grow*Math.max(0,Math.cos(time*4.2+i*7))**8
      stamp(glints,(x+dx)*cos,y+dy,-(x+dx)*sin,sparkle)
    }
  }
  function update(fx={},time=0,level=0) {
    for(const b of batches) b.count=0
    for(const part of coils) part.material=fx.patina && time>.7+part.position.y*2?patina:copper
    const rise=smoothstep(time,0,1.15)
    warm.visible=!!fx.warm || fx.foam>1
    warm.position.y=.42
    warm.material.opacity=.29*rise
    if(fx.warm) ribbon.scale.y=1-.8*smoothstep(time,0,9)
    if(fx.shell) {
      shell.position.y=.35+.16*Math.sin(time*3)
      shell.rotation.z=.49*Math.sin(time*4)
      shell.rotation.y=time
    }
    const surface=.03+level
    if(fx.bubbles || fx.breath) fizz(fx,time,surface)
    if(fx.foam) froth(fx,time,surface)
    if((fx.wave || fx.instant) && time<2.8) {
      mist.material.color.set(fx.color)
      mist.material.emissive.set(fx.color).multiplyScalar(fx.instant?0:1.3)
      mist.material.opacity=fx.instant?.9:.43
      const size=(fx.instant?.155:.08)*Math.min(1,time*9)*(1-smoothstep(time,.7,2.8))
      for(let i=0;i<75;i++) {
        const a=i*.2+time*3, r=fx.instant?.2*Math.sin(i*13+time):.27
        stamp(mist,r*Math.cos(a),.12+i/185,r*Math.sin(a),size,size*1.42,size)
      }
    }
    sediment.visible=!!fx.precipitate
    if(fx.precipitate) precipitate(fx,time,surface)
    // Grow a continuous metallic skin up to the waterline. The dry collar
    // and nail head retain their steel finish as a point of comparison.
    plate.visible=!!fx.copperPlating && nail.visible && rise>0
    if(plate.visible) {
      plate.scale.y=.52*rise
      plate.position.y=-.31+plate.scale.y/2
    }
    if(fx.copperPlating || fx.rust) {
      const deposit=ribbon.visible?crystals:flakes
      const m=deposit.material
      m.color.set(fx.rust?0xc85416:0xc9370a)
      m.metalness=fx.rust?.05:.8
      m.roughness=fx.rust?.89:.32
      m.emissive.set(fx.rust?0x321000:0x701302)
      for(let i=0;i<155;i++) {
        const f=i/155,a=i*2.4,r=ribbon.visible?.071:.034
        const s=(fx.rust?.025:ribbon.visible?.019:.006)*(1+.54*noise[i])*smoothstep(time,f*.85,f*.85+.33)
        stamp(deposit,r*Math.cos(a),-.29+.49*f,(ribbon.visible?.014:r)*Math.sin(a),s,s*1.45,s,a)
      }
    }
    if(fx.silverTree) silverTree(fx.silverTree,time)
    for(const b of batches) {
      b.visible=b.count>0
      if(b.visible) b.instanceMatrix.needsUpdate=true
    }
  }
  function dispose() {
    for(const part of coils) part.material=copper
    patina.dispose()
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
    const time=bottle.time+=dt*1.4, amount=smoothstep(time,.42,.93)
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
        if(fx.copperPlating) base.set('#0047cc')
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
        const progress=smoothstep(age,0,fx.instant?.06:fx.copperPlating?1.55:1.3)
        liquid.material.color.lerpColors(base,product,progress)
        if(fx.copperPlating) liquid.material.opacity=lerp(.76,solids.magnesium.visible?.13:.19,progress)
        if(fx.silverTree) liquid.material.opacity=lerp(.14,.29,progress)
        if(fx.precipitate) liquid.material.opacity=lerp(.26,.08,smoothstep(age,2,5))
        if(fx.clears) liquid.material.opacity=lerp(.97,.11,progress)
        const focus=smoothstep(age,.49,1.05)
        rack.position.x=-7*focus
        rack.visible=focus<1
        beaker.scale.setScalar(lerp(1,fx.foam>1?1:fx.foam?1.85:2.02,focus))
        particles(fx,age,level)
      }
    }}
}
