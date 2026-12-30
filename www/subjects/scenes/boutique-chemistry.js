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
  const face=new T.Mesh(new T.PlaneGeometry(.31,.18),new T.MeshBasicMaterial({map}))
  face.position.set(0,.19,.16)
  face.rotation.x=-.22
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
  const shell=mesh(beaker,new T.SphereGeometry(.21,28,16,0,2*Math.PI,1.84,1.3),
    {color:0xe5a366,side:T.DoubleSide,roughness:.7})
  const ribbon=mesh(beaker,new T.BoxGeometry(.14,.61,.027,10),{color:0xdce8ef,metalness:.57,roughness:.28,emissive:0x151e2b})
  // Bow the metal slightly across its width so the studio strip lights
  // reflect off a narrow band even when the ribbon faces the camera.
  const strip=ribbon.geometry.attributes.position
  for(let i=0;i<strip.count;i++) strip.setZ(i,strip.getZ(i)+.013*(1-(strip.getX(i)/.07)**2))
  ribbon.geometry.computeVertexNormals()
  ribbon.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float reflection = 1.-smoothstep(.01,.21,abs(normal.x+.19));
      outgoingLight = .48*outgoingLight + vec3(.66,.75,.88)*reflection;
      #include <opaque_fragment>`)
  }
  ribbon.rotation.z=-.32
  const straw=mesh(beaker,new T.CylinderGeometry(.036,.036,1,20,1,true),
    {color:0xc0f5ff,transparent:true,opacity:.52,side:T.DoubleSide,roughness:.12})
  straw.rotation.z=-.29
  straw.position.x=.12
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
  function stamp(batch,x,y,z,w,h=w,d=w,angle=0,yaw=0,color) {
    // Three divides by squared instance scales to transform normals. Keep
    // zero-sized particles out of the HDR buffer and the bloom mip chain.
    if(!(Math.min(w,h,d)>.0001)) return
    dot.position.set(x,y,z)
    dot.rotation.set(0,yaw,angle,'YXZ')
    dot.scale.set(w,h,d)
    dot.updateMatrix()
    if(color) batch.setColorAt(batch.count,color)
    batch.setMatrixAt(batch.count++,dot.matrix)
  }
  const bubbles=batch(beaker,quad,billboard(`
    uniform float contrast;
    uniform bool metal;
    void main() {
      float r = length(p);
      float aa = min(.25,fwidth(r));
      float rim = smoothstep(.52,.87,r);
      float glint = 1.0-smoothstep(.06,.32,length(p-vec2(-.36,.48)));
      float bounce = smoothstep(.25,.91,dot(p,vec2(.52,-.85)));
      vec3 edge = mix(vec3(.012,.045,.086),vec3(.63,.98,1.25),.5+p.y*.5);
      vec3 color = mix(vec3(.012,.04,.09),edge,rim) + 3.8*glint + bounce*vec3(.39,.8,.94);
      float alpha = min(1.0,.1+.68*rim+glint+.25*bounce);
      // A dark inner reflection separates gas from a bright chalk cloud.
      float band = contrast*smoothstep(.32,.57,r)*(1.0-smoothstep(.57,.82,r));
      color = mix(color,vec3(.012,.04,.09)+3.8*glint,band);
      alpha = max(alpha,band);
      if (metal) {
        // A strip of reflected sky and a smaller catchlight survive even
        // on the tiny bubbles still clinging to the metal.
        float strip = smoothstep(.42,.86,dot(p,vec2(-.48,.88)));
        color = mix(vec3(.003,.015,.04),vec3(.46,.91,1.27),rim)
          + 2.4*strip + 4.5*glint + bounce*vec3(.38,.78,1.2);
        alpha = min(1.,.14+.8*smoothstep(.27,.56,r)+glint);
      }
      gl_FragColor = vec4(color,alpha*(1.0-smoothstep(.97-aa,1.0,r)));
    }`,{uniforms:{contrast:{value:0},metal:{value:false}}}),220)
  bubbles.renderOrder=3
  bubbles.name='GasBubbles'
  const foam=batch(beaker,sphere,{color:0xe2edf6,roughness:.41},480)
  foam.name='Foam'
  foam.castShadow=foam.receiveShadow=true
  const tint=new T.Color()
  for(let i=0;i<foam.instanceMatrix.count;i++) {
    const shade=.59+.41*(i*.618%1)
    foam.setColorAt(i,tint.setRGB(shade,shade,shade))
  }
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
  const flakes=batch(nail,flocks.geometry,{color:0xd5460f,metalness:.8,roughness:.32,emissive:0x701302},155)
  // Break up the regular icosahedron silhouette. Identical vertices on
  // adjoining triangles get identical relief, keeping the surface closed.
  const grain=new T.IcosahedronGeometry(1,1), pos=grain.attributes.position, point=v()
  for(let i=0;i<pos.count;i++) {
    const p=point.fromBufferAttribute(pos,i)
    const r=.93+.18*Math.sin(19*p.x+31*p.y+23*p.z)
    pos.setXYZ(i,r*p.x,r*p.y,r*p.z)
  }
  grain.computeVertexNormals()
  const oxide=batch(nail,grain,{roughness:.96},155)
  const debris=batch(beaker,flocks.geometry,{roughness:.91},128)
  oxide.name='RustCrust'
  debris.name='RustSediment'
  const shaft=nail.getObjectByName('NailShaft')
  nail.position.x=-.018
  shaft.scale.x=shaft.scale.z=1.42
  nail.getObjectByName('NailHead').scale.set(1.27,1.35,1.27)
  shaft.material.setValues({color:0x86a1c2,roughness:.31,metalness:.82})
  const plate=mesh(nail,new T.CylinderGeometry(.038,.038,1,28),
    {color:0xd73d10,metalness:.8,roughness:.27,emissive:0x721100})
  plate.name='CopperCoat'
  const skin=mesh(ribbon,new T.BoxGeometry(.152,1,.058),
    {color:0xa53111,metalness:.63,roughness:.38,emissive:0x370900})
  skin.name='RibbonCoat'
  const crystals=batch(ribbon,grain,{metalness:.54,roughness:.36,emissive:0x3d0900},155)
  crystals.name='CopperCrystals'
  wire.position.x=0
  // Each ring has a UV seam. Lift the seam by one pitch and line the
  // five rings up with the stem to make a single continuous winding.
  const coils=wire.children.filter(o=>o.name.startsWith('CopperCoil'))
  const pitch=coils[1].position.y-coils[0].position.y
  const offset=(u,z)=>(u-.5)*pitch+.12*z
  for(const coil of coils) {
    coil.rotation.set(0,Math.PI,0)
    const {position,uv}=coil.geometry.attributes
    for(let i=0;i<position.count;i++) {
      position.setY(i,position.getY(i)+offset(uv.getX(i),-position.getZ(i)))
    }
    coil.geometry.computeVertexNormals()
    coil.geometry.computeBoundingBox()
    coil.geometry.computeBoundingSphere()
  }
  const stem=wire.getObjectByName('CopperStem')
  stem.scale.y=.82
  stem.position.y=.279
  const copper=stem.material
  copper.setValues({color:0xf1702d,emissive:0x752000,metalness:.76,roughness:.24})
  const verdigris=batch(wire,grain,{roughness:.9,emissive:0x00211a},180)
  verdigris.name='Verdigris'
  const silver=batch(wire,new T.ConeGeometry(1,1,4),
    {color:0xe0eeff,metalness:.54,roughness:.19,flatShading:true,emissive:0x253045},272)
  silver.name='SilverBranches'
  // The square needles reflect a bright studio strip from one facet and
  // the dark surroundings from the next, even at only a few pixels wide.
  silver.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float strip = max(0.,dot(normal,normalize(vec3(-.25,.86,.41))));
      outgoingLight *= .27+.4*strip;
      outgoingLight += vec3(.45,.54,.65)*smoothstep(.39,.97,strip);
      #include <opaque_fragment>`)
  }
  const glints=batch(wire,quad,billboard(`
    void main() {
      vec2 uv = abs(p);
      float star = max(0.0,1.0-uv.x-uv.y-23.0*uv.x*uv.y);
      gl_FragColor = vec4(vec3(3.1,4.2,5.0),star+.021*max(0.,1.-length(p)));
    }`,{blending:T.AdditiveBlending}),16)
  glints.renderOrder=4
  const warm=sprite(beaker,1.1,true)
  warm.material.color.set(0xff9828)
  warm.material.depthTest=true
  // Stable variation across frames and replays, without random calls during animation.
  let seed=413
  const noise=Array.from({length:420},()=> (seed=seed*16807%2147483647)/2147483647)
  function metalBubbles(solid,time,surface) {
    const iron=solid===nail
    const rise=smoothstep(time,.12,.85)
    // Small seeds grow in place along the shaft. Give the larger bubbles
    // room to separate into streams before they reach the meniscus.
    if(iron) for(let i=0;i<44;i++) {
      const a=i*2.4, size=(.012+.013*noise[i])*(.87+.13*Math.sin(i+time*4))*rise
      const r=.034+.55*size
      point.set(r*Math.sin(a),-.29+.46*(i*.56984%1),r*Math.cos(a))
        .applyQuaternion(nail.quaternion).add(nail.position)
      stamp(bubbles,point.x,point.y,point.z,size)
    }
    for(let i=0;i<(iron?54:12);i++) {
      const stream=i%6, side=i%2?1:-1
      const f=(time*(.42+.033*stream)+i*.61803)%1
      const size=(.015+.02*noise[i]+.004*f)*(iron?1:.58)*rise*smoothstep(f,0,.09)
      const height=-.281+.063*stream
      point.set((iron?.04:.08)*side,height,.018+.028*Math.sin(7*stream))
        .applyQuaternion(solid.quaternion).add(solid.position)
      const drift=(.136+.051*side+.074*Math.sin(stream*2.4))*Math.sqrt(f)
      const x=point.x+side*drift+.018*Math.sin(9*f+stream+time)+.04*(noise[i+54]-.5)
      stamp(bubbles,x,lerp(point.y,surface-size,f),point.z+.086*f*Math.cos(stream),size)
    }
  }
  function fizz(fx,time,surface) {
    const metal=bubbles.material.uniforms.metal
    metal.value=fx.bubbles<.2 || !!fx.copperPlating
    if(metal.value) return metalBubbles(nail.visible?nail:ribbon,time,surface)
    bubbles.material.uniforms.contrast.value=fx.breath && fx.precipitate?.86:.22
    const count=fx.breath?58:fx.silverTree?42:fx.precipitate?90:fx.shell||fx.warm?145:205
    const strength=(fx.silverTree?.74:fx.breath?1.2:1)*smoothstep(time,0,.2)
    for(let i=0;i<count;i++) {
      const f=(time*(.67+i%5*.12)*(fx.warm?1.5:1)+i*.75488)%1
      const a=i*2.4+.31*Math.sin(time*3+i), u=i*.56984%1
      const size=(.012+.023*noise[i]+.01*f)*strength
      if(fx.shell && i<30) {
        point.set(.2*Math.cos(a),-.065,.2*Math.sin(a)).applyQuaternion(shell.quaternion).add(shell.position)
        stamp(bubbles,point.x,point.y,point.z,size)
      } else if(fx.warm) {
        // Nucleate along the immersed length of the metal, then detach.
        point.set(.078*Math.sin(a),(u*.41-.28)*ribbon.scale.y,.043*Math.cos(a))
          .applyQuaternion(ribbon.quaternion).add(ribbon.position)
        const drift=.24*f
        stamp(bubbles,point.x+drift*Math.sin(a),lerp(point.y,surface,f),point.z+drift*Math.cos(a),size)
      } else {
        const r=fx.breath?.03+.135*f:.315*Math.sqrt(u)
        const y=lerp(fx.breath?.15:.07,surface,f)
        stamp(bubbles,r*Math.sin(a),y,r*Math.cos(a)+(fx.breath?.08:0),size)
      }
    }
  }
  function froth(fx,time,surface) {
    const tall=fx.foam>1
    const rise=smoothstep(time,fx.shell?1.3:.08,fx.shell?2.65:tall?1.85:1.35)
    const height=fx.foam*rise*(tall?1:1-.64*smoothstep(time,4.6,8))
    if(height<.001) return
    const count=tall?420:400
    // The mass climbs through the neck, then folds out over the lip.
    for(let i=0;i<count;i++) {
      const f=(i*.75488+time*.13)%1, a=i*2.4+time*.26
      const y=surface+height*f, free=smoothstep(y,.87,1.15)
      const width=tall?.242+free*(.076+.045*Math.sin(f*13-time*2)):.305
      const radius=width*Math.sqrt((i*.56984%1)*(1-smoothstep(f,.69,1)))
      const curl=tall?.14*free*Math.sin(6*f-time*1.25):.024*f*Math.cos(time)
      const size=(tall?.046:.018)+noise[i]*(tall?.074:.05)
      const s=size*Math.min(1,rise*4)*(.52+.48*smoothstep(1-f,0,.15))
      stamp(foam,curl+radius*Math.cos(a),y,radius*Math.sin(a),s,s*.94,s)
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
    tint.value.setRGB(.9,.86,.82)
    opacity.value=.037*rise
    for(let i=0;i<96;i++) {
      const f=(i/32+time*.64)%1, strand=Math.floor(i/32)-1
      const x=.14*Math.sin(6-time*1.25)+strand*.15+.19*f*Math.sin(8*f+strand*2-time*2)
      const radius=(.074+.067*noise[i])*(1-f*f)
      stamp(haze,x,surface+height-.04+(.46-.08*strand)*f,.08*Math.sin(5*f+strand),radius,radius*1.3)
    }
  }
  function precipitate(fx,time,surface) {
    const {tint,opacity}=haze.material.uniforms
    const snow=fx.texture==='snow', milky=fx.texture==='milk'
    tint.value.set(fx.color)
    opacity.value=(fx.breath?.15:snow?.13:milky?.51:.32)*smoothstep(time,0,.66)*(1-smoothstep(time,1.7,5))
    flocks.material.color.copy(tint.value).multiplyScalar(.72)
    sediment.material.color.copy(tint.value).multiplyScalar(.4)
    sediment.scale.y=Math.max(.0002,.092*smoothstep(time,.8,5.5))
    sediment.position.y=.035+sediment.scale.y/2
    // Larger flocks fall first. Angular drift dies away as the bed builds.
    const spin=4*(1-Math.exp(-Math.min(time,6.2)*.52))
    for(let i=0;i<360;i++) {
      const seed=i*.75488%1, size=i*.56984%1
      const formed=smoothstep(time,.62*seed,.62*seed+.43)
      const fall=smoothstep(time,.7+seed,6.2-2.3*size)
      const a=i*2.4+spin*(.64+seed), r=.315*Math.sqrt(noise[i])
      const start=.1+seed*(surface-.155)+.036*Math.sin(a*2)
      const y=lerp(start,.035+sediment.scale.y+.012*Math.cos(i),fall)
      const x=r*Math.sin(a), z=r*Math.cos(a)
      const s=(.008+.022*size)*formed*(snow?1.38:milky?.53:1)
      stamp(flocks,x,y,z,s,s*(snow?.22:.48),s*.78,a*(1-fall),a)
      if(i%4===0 && opacity.value>0) {
        const w=Math.min(.36-r,.16)*formed
        stamp(haze,x,y,z,w,w*.86)
      }
    }
  }
  const greens=[0x00574f,0x00776a,0x05998c,0x00c29c,0x42dfba,0x1cbea1]
  function patinate(time) {
    // Wrap the deposits around the wire. Patches merge on the lower
    // turns and leave islands of bare copper higher up.
    for(let i=0;i<180;i++) {
      const turn=i%4, u=i*.61803%1, a=2*Math.PI*u
      const patch=.5+.5*Math.sin(3*a+turn*5)
      const start=.32+.32*turn+.36*noise[i]
      const growth=smoothstep(time,start,start+.59)
      const cover=smoothstep(patch+.32*noise[i],.29*turn-.42,.29*turn+.15)
      const s=(.017-.002*turn+.01*noise[i+180])*growth*cover
      const side=i*1.7, r=.075+.012*Math.cos(side)
      const z=-r*Math.sin(a), y=coils[turn].position.y+offset(u,z)+.012*Math.sin(side)
      const color=tint.setHex(greens[Math.floor(noise[i]*greens.length)])
      stamp(verdigris,r*Math.cos(a),y,z,s*1.15,s*.84,s,a,side,color)
    }
    const {tint:cloud,opacity}=haze.material.uniforms
    cloud.value.set(0x00c79c)
    opacity.value=.07*smoothstep(time,.72,2.3)
    for(let i=0;i<14;i++) {
      stamp(haze,.14*Math.sin(i*3),.12+i*.021,-.08,.115+.021*Math.cos(i+time),.092)
    }
  }
  const ochres=[0x2e1006,0x4a1b05,0x762708,0xa83908,0xc84b0d,0xe97b21]
  function rust(time) {
    const {tint:cloud,opacity}=haze.material.uniforms
    cloud.value.set(0x814014)
    opacity.value=.14*smoothstep(time,.57,2.2)
    for(let i=0;i<8;i++) {
      point.set(0,.13-.053*i,-.09).applyQuaternion(nail.quaternion).add(nail.position)
      stamp(haze,point.x,point.y,point.z,.144,.102)
    }
    for(let i=0;i<155;i++) {
      const f=i/155, a=i*2.4+noise[i], patch=Math.sin(21*f+1.4*Math.sin(a*3))
      const start=.26+.59*f+.4*noise[i+155]
      const s=(.013+.021*noise[i]+.004*patch)*smoothstep(time,start,start+.72)
      const shade=.32*(1+patch)+.36*noise[i+155]
      const color=tint.setHex(ochres[Math.floor(shade*ochres.length)])
      stamp(oxide,.035*Math.cos(a),-.296+.48*f,.035*Math.sin(a),s,s*1.23,s*.85,a,2*a,color)
    }
    // Flakes start on the tilted shaft, drift outwards and collect on
    // the glass floor. The smaller grains stay suspended for longer.
    for(let i=0;i<128;i++) {
      const a=i*2.4, size=noise[i], start=.71+noise[i+128]*1.24
      const fall=smoothstep(time,start,start+3.26-2.68*size)
      const s=(.004+.012*size)*smoothstep(time,start-.26,start+.3)
      point.set(.051*Math.sin(a),-.255+.42*noise[i+256],.051*Math.cos(a))
        .applyQuaternion(nail.quaternion).add(nail.position)
      const spread=.208*Math.sqrt(fall)*(.35+.65*noise[i+128])
      const x=point.x+Math.sin(a)*spread+.032*Math.sin(fall*7+i)*fall
      const z=point.z+Math.cos(a)*spread
      const y=lerp(point.y,.042+.012*noise[i+256],fall)
      const color=tint.setHex(ochres[i%ochres.length])
      stamp(debris,x,y,z,s,s*.49,s*.82,a*(1-fall),a,color)
      if(i%4===0) stamp(haze,x,y,z-.04,.152,.128-.059*fall)
    }
  }
  const reds=[0x9f2d10,0xe55317,0xfa7b36,0xcd3a0a,0x8e1b07,0xe3450e]
  function plateRibbon(time) {
    const growth=smoothstep(time,1.02,2.08)
    skin.visible=growth>0
    if(!skin.visible) return
    skin.scale.y=.526*growth
    skin.position.y=-.308+skin.scale.y/2
    // Grow across both broad faces, with larger copper grains out at
    // the edges. Leave the dry end of the ribbon silver-grey.
    for(let i=0;i<155;i++) {
      const f=i/155, x=(i*.56984%1-.5)*.142
      const s=(.015+.018*noise[i]+.09*Math.abs(x))*smoothstep(growth,.8*f,.8*f+.19)
      const color=tint.setHex(reds[Math.floor(noise[i+155]*reds.length)])
      stamp(crystals,x,-.29+.49*f,i%2?.03:-.03,s,s*1.18,s*.65,i*2.4,i*.7,color)
    }
  }
  function silverTree(kind,time,surface) {
    const frost=kind==='frost', rapid=kind==='rapid'
    const parent=frost?nail:rapid?ribbon:wire
    if(silver.parent!==parent) parent.add(silver,glints)
    const elapsed=time*(rapid?2.8:frost?1.45:1)
    for(let i=0;i<16;i++) {
      // Four long fans on either side, with shorter sprays growing
      // towards and away from the viewer in the spaces between them.
      const turn=Math.floor(i/2)%4, sign=i%2?1:-1, main=i<8
      const yaw=main?.31*Math.sin(i*4):(turn%2?1:-1)*(1.08+.37*noise[i])
      const cos=Math.cos(yaw), sin=Math.sin(yaw)
      const radius=frost?.031:.075
      const x=sign*(rapid?(main?.068:.036):radius*cos)
      const z=-sign*(rapid?.014*Math.sign(sin):radius*sin)
      const u=(sign>0?1:.5)+yaw/(2*Math.PI)
      const y=kind==='wire'?coils[turn].position.y+offset(u,z):-.24+turn*.095+(main?0:.047)
      const angle=-sign*(1.38-turn*.15+.085*Math.sin(i*7)-(main?0:.26))
      const grow=smoothstep(elapsed,i*.032,i*.032+1.07)
      // Limit growth in beaker space, including the slope of a tilted ribbon.
      const origin=point.set(x,y,z).applyQuaternion(parent.quaternion).y+parent.position.y
      const direction=-Math.sin(angle)
      const slope=point.set(direction*cos,Math.cos(angle),-direction*sin).applyQuaternion(parent.quaternion).y
      const reach=(surface-.014-origin)/Math.max(.001,slope)
      const len=Math.min(reach,(frost?.163:.253)*(main?1:.72)*(.89+.19*noise[i]))*grow
      if(len<.001) continue
      const dx=direction*len, dy=Math.cos(angle)*len
      const width=(main?.022:.013)*grow
      stamp(silver,x+dx*cos/2,y+dy/2,z-dx*sin/2,width,len,width,angle,yaw)
      for(let j=1;j<=8;j++) {
        const f=.11+.087*j, fork=angle+(j%2?1:-1)*(.65+.27*noise[8*i+j])
        const bud=smoothstep(grow,.13+.42*f,.91)
        const h=len*(.38-.21*f)*bud
        if(h<.001) continue
        const bx=-h*Math.sin(fork), by=h*Math.cos(fork)
        const mid=dx*f+bx/2, w=width*(.66-.24*f)*bud
        stamp(silver,x+mid*cos,y+dy*f+by/2,z-mid*sin,w,h,w,fork,yaw)
        const tip=mid+bx*.08+dx*.069*bud
        stamp(silver,x+tip*cos,y+dy*f+by*.58+dy*.069*bud,z-tip*sin,w*.6,len*.138*bud,w*.6,angle,yaw)
      }
      const sparkle=(main?.083:.055)*grow*Math.max(0,Math.cos(time*4.2+i*7))**5
      stamp(glints,x+dx*cos,y+dy,z-dx*sin,sparkle)
    }
  }
  function update(fx={},time=0,level=0) {
    for(const b of batches) b.count=0
    const rise=smoothstep(time,0,1.15)
    const patina=fx.patina?rise:0
    wire.scale.set(1+.7*patina,1+.27*patina,1+.7*patina)
    if(fx.patina) patinate(time)
    if(fx.rust) rust(time)
    warm.visible=!!fx.warm || fx.foam>1
    warm.position.y=.42
    warm.material.opacity=.29*rise
    if(fx.warm) ribbon.scale.y=1-.8*smoothstep(time,0,9)
    if(fx.shell) {
      shell.position.y=.38+.1*Math.sin(time*3)
      shell.rotation.z=.59*Math.sin(time*4)
      shell.rotation.y=time
    }
    const surface=.03+level
    const swap=fx.copperPlating && ribbon.visible
    if(fx.bubbles || fx.breath || swap) fizz(fx,time,surface)
    if(fx.foam) froth(fx,time,surface)
    sediment.visible=!!fx.precipitate
    if(fx.precipitate) precipitate(fx,time,surface)
    // Grow a continuous metallic skin up to the waterline. The dry collar
    // and nail head retain their steel finish as a point of comparison.
    plate.visible=!!fx.copperPlating && nail.visible && rise>0
    if(plate.visible) {
      plate.scale.y=.52*rise
      plate.position.y=-.31+plate.scale.y/2
      for(let i=0;i<155;i++) {
        const f=i/155,a=i*2.4+noise[i]
        const s=.009*(.47+noise[i])*smoothstep(time,f*.85,f*.85+.33)
        stamp(flakes,.036*Math.cos(a),-.29+.49*f,.036*Math.sin(a),s,s*1.35,s,a)
      }
    }
    skin.visible=false
    if(swap) plateRibbon(time)
    if(fx.silverTree) silverTree(fx.silverTree,time,surface)
    for(const b of batches) {
      b.visible=b.count>0
      if(b.visible) b.instanceMatrix.needsUpdate=true
      if(b.visible && b.instanceColor && b!==foam) b.instanceColor.needsUpdate=true
    }
  }
  return {solids,update}
}

function glassware(beaker,liquid) {
  // Keep the physical highlights. Move a diffuse mixing front down the
  // liquid in object space, including the fading opacity of brown iodine.
  const front={value:1}, start={value:new T.Color()}, strength={value:.94}
  liquid.material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{front,start,strength})
    shader.vertexShader='varying vec3 samplePoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n samplePoint=position;')
    shader.fragmentShader=`
      varying vec3 samplePoint;
      uniform float front;
      uniform vec3 start;
      uniform float strength;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float depth = .5-samplePoint.y/.56;
      float swirl = .09*sin(13.*samplePoint.x+front*6.)*cos(17.*samplePoint.z+depth*5.);
      float mixed = smoothstep(-.22,.22,1.7*front-.35-depth+swirl);
      diffuseColor = mix(vec4(start,strength),diffuseColor,mixed);
      diffuseColor.rgb *= 1.-.42*depth;
    `)
  }
  // A curved meniscus picks up a narrow highlight, even for a clear solution.
  const rim=new T.Mesh(new T.TorusGeometry(.362,.005,8,72),new T.MeshStandardMaterial({
    transparent:true,opacity:.56,roughness:.17,depthWrite:false}))
  rim.rotation.x=Math.PI/2
  rim.renderOrder=2
  beaker.add(rim)
  // White enamel graduations follow the cylinder, so they foreshorten as
  // the beaker is turned. Only paint a short arc outside the reaction area.
  const ticks=new T.InstancedMesh(new T.CylinderGeometry(.401,.401,.006,12,1,true,-.05,.18),
    new T.MeshBasicMaterial({color:0xc8e3ef,transparent:true,opacity:.67,depthWrite:false}),13)
  const matrix=new T.Matrix4()
  for(let i=0;i<ticks.count;i++) {
    matrix.makeRotationY(-.91).setPosition(0,.13+i*.055,0)
    if(i%3) matrix.scale(v(.58,.62,1))
    ticks.setMatrixAt(i,matrix)
  }
  ticks.renderOrder=5
  beaker.add(ticks)
  const white=new T.Color(0xffffff)
  return (level,fx,base,progress,swap)=>{
    front.value=fx?.clears || fx?.wave || fx?.instant || swap ? progress : 1
    strength.value=swap?.57:.94
    if(front.value<1) start.value.copy(base)
    rim.visible=liquid.visible
    rim.position.y=.03+level
    rim.material.color.copy(liquid.material.color).lerp(white,.37)
    if(swap) rim.material.color.lerp(base,1-progress)
  }
}

export function chemLab(root,node,state,onChange) {
  const proto=node('BottlePrototype'), shelf=node('ReagentShelf'), beaker=node('BeakerGroup')
  const liquid=node('BeakerLiquid'), nail=node('IronNail'), wire=node('CopperWire')
  const liquidOpacity=liquid.material.opacity
  // Composite the colour over the glass transmission pass, keeping submerged solids visible.
  liquid.material.transmission=0
  liquid.renderOrder=1
  const meniscus=glassware(beaker,liquid)
  const counter=node('CounterTop').material, mat=node('CoasterMat').material, glass=node('BeakerGlass').material
  counter.setValues({color:0x13253d,metalness:.15,roughness:.71})
  glass.opacity=.28
  // The cup fits the brass coaster throughout the shot. Keep the rim clear
  // of the bottom row of reagents, including when picking with a finger.
  const scale=1.23
  beaker.scale.setScalar(scale)
  for(const part of [beaker,node('CoasterMat'),node('CoasterBrassRim')]) part.position.z=.69
  mat.color.set(0x132b42)
  const dim={value:0}
  counter.onBeforeCompile=shader=>{
    shader.uniforms.dim=dim
    shader.vertexShader='varying vec2 benchPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n benchPoint=position.xz;')
    shader.fragmentShader='varying vec2 benchPoint; uniform float dim;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      float falloff = smoothstep(.49,1.72,length(benchPoint-vec2(0.,.69)));
      outgoingLight = mix(outgoingLight,vec3(.001,.002,.006),dim*(.37+.63*falloff));
      #include <opaque_fragment>`)
  }
  const target=beaker.getWorldPosition(v()).add(v(0,.5*scale,0))
  const focus={amount:0}
  let travel=0, close=false, metal=false
  function pushIn(fx) {
    // Leave space for the fountain and the straw. The other reactions are
    // viewed almost side-on so the surface won't obscure the submerged solid.
    metal=fx.patina || fx.rust || fx.bubbles<.2 || fx.silverTree || (fx.copperPlating && solids.magnesium.visible)
    const [span,y]=fx.foam>1?[3.52,1.1]:fx.breath?[1.91,.53]:metal?[1.64,.384]:[1.64,.395]
    focus.view=[1.34*scale,span*scale,beaker.position.y+y*scale,.04,metal?.2:.28,0,target.z]
    close=true
  }
  const shelfHeights=[0,1].map(i=>new T.Box3().setFromObject(node('ShelfPlank_'+i),true).max.y)
  shelf.scale.x=.935
  shelf.position.z=-.94
  const bottles=substances.map((s,i)=>{
    const object=proto.clone()
    object.name=s.id
    root.add(object)
    object.scale.setScalar(.92)
    object.position.set((i%9-4)*.41,shelfHeights[Math.floor(i/9)],shelf.getWorldPosition(v()).z)
    const fill=object.getObjectByName('BottleLiquid')
    fill.material=fill.material.clone()
    fill.material.color.set(s.color)
    fill.material.emissive.set(s.color).multiplyScalar(.49)
    return {s,object,home:object.position.clone(),label:bottleLabel(object,s),cork:object.getObjectByName('BottleCork')}
  })
  proto.visible=false
  const stream=new T.Mesh(new T.CylinderGeometry(.022,.03,1,12),new T.MeshStandardMaterial())
  root.add(stream)
  const {solids,update:particles}=effects(beaker,nail,wire)
  // Slide the rack out of the close-up so the labels do not shine through the glass.
  const rack=new T.Group()
  root.add(rack)
  rack.add(shelf,...bottles.map(b=>b.object),node('TestTubeRack'))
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
  function setTravel(value) {
    travel=T.MathUtils.clamp(value,0,1)
    focus.amount=smoothstep(travel,0,1)
    // Keep the bright bench and refracted glass from veiling fine metalwork.
    dim.value=metal?focus.amount:0
    mat.roughness=.35+.49*dim.value
    mat.metalness=.52*dim.value
    glass.opacity=.28-.11*dim.value
    const slide=smoothstep(travel,.48,.94)
    rack.position.x=-7*slide
    rack.visible=slide<1
  }
  function view(show) {
    clock=0
    state.micro=show
    bench.visible=!show
    micro.group.visible=show
    // Frame the whole molecule. Returning to a close-up starts the push-in
    // from this wide view, with the shelf and camera moving together.
    if(show) setTravel(0)
  }
  function restore(bottle) {
    if(bottle.object.parent!==rack) rack.add(bottle.object)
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
    liquid.material.emissive.set(0)
    close=false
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
    object.position.lerpVectors(from,v(-.46,1.75,target.z),smoothstep(time,0,.35))
    object.position.lerp(bottle.home,smoothstep(time,1,1.35))
    object.rotation.z=-1.96*tilt
    cork.visible=tilt<.2
    const solid=solids[s.id]
    stream.visible=!solid && amount>0 && amount<1
    if(amount>0) {
      if(solid) {
        solid.visible=true
        solid.position.y=({iron_nail:.38,co2_breath:.63,eggshell:.25}[s.id]??.36)+1.15*(1-amount)
      } else {
        const fillLevel=index===1 && !solids[state.selected[1]] ? .31 : .56
        level=lerp(index===1?0:bottle.initialLevel,fillLevel,amount)
        liquid.visible=true
        liquid.scale.y=level/.56
        liquid.position.y=.03+level/2
        stream.material.color.set(s.color)
        const lip=cork.getWorldPosition(v()), bottom=beaker.position.y+scale*(.03+level)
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
        pushIn(fx)
        age=0
        base=liquid.material.color.clone()
        if(fx.clears) base.set('#612006')
        if(fx.wave) base.set('#832aad')
        if(fx.instant) base.set('#fff6d9')
        if(fx.copperPlating) base.set('#0047cc')
        if(fx.silverTree || fx.rust) base.set('#ddf5ff')
        liquid.material.opacity=fx.instant || fx.wave ? (fx.breath?.7:.96) :
          fx.patina || fx.rust || fx.shell ? .18 : .26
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
  return {boutique:true,darkStage:true,view:[5.6,4.25,.6,.02,.88],
    portrait:[5.2,4.1,.64,.02,1.02],focus,hud,
    resetView(){if(!state.micro) close=false},
    getGrabbables:()=>state.micro || travel>0 || state.selected.length===2 ? [] : items.filter(i=>!state.selected.includes(i.object.name)),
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
        if(!next.time) {
          // A new pour can start while the rack is sliding back after clear.
          bench.attach(next.object)
          next.from.copy(next.object.position)
          next.initialLevel=level
          next.initialColor=liquid.material.color.clone()
        }
        pour(next,dt)
      }
      let progress
      const swap=fx?.copperPlating && solids.magnesium.visible
      if(fx) {
        age+=dt
        progress=swap?smoothstep(age,.8,2.46):smoothstep(age,fx.instant?0:.32,fx.instant?.12:fx.clears?2.05:1.62)
        if(fx.wave || fx.instant || fx.clears || swap) liquid.material.color.copy(product)
        else liquid.material.color.lerpColors(base,product,progress)
        liquid.material.emissive.copy(liquid.material.color).multiplyScalar(fx.wave?.18:fx.instant?.09:0)
        if(fx.copperPlating) liquid.material.opacity=swap?.036:lerp(.76,.19,progress)
        if(fx.silverTree) liquid.material.opacity=lerp(.021,fx.silverTree==='wire'?.092:.04,progress)
        if(fx.patina || fx.rust) liquid.material.opacity=.042
        if(fx.bubbles<.2) liquid.material.opacity=.09
        if(fx.precipitate) liquid.material.opacity=lerp(.23,.075,smoothstep(age,2,5))
        if(fx.clears) liquid.material.opacity=.065
        particles(fx,age,level)
      }
      meniscus(level,fx,base,progress,swap)
      setTravel(travel+(close?dt:-dt*1.25))
    }}
}
