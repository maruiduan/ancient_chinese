import { findNode } from './nodes.js'
import * as T from '../../shared/three/three.module.js'
import { playGentleChime, unlockAudio } from '../stars.js'

const {sin,cos,PI,exp,abs} = Math
const rad = PI/180
const list = (n,fn) => Array.from({length:n},(_,i) => fn(i))
const damp = T.MathUtils.damp
const vector = (...xyz) => new T.Vector3(...xyz)

// A unit cylinder between two points keeps the rays legible at any pixel density.
function beam(parent,color,r=.012,opacity=1) {
  const mesh = new T.Mesh(new T.CylinderGeometry(r,r,1,8),
    new T.MeshBasicMaterial({color,toneMapped:false,transparent:opacity<1,opacity}))
  parent.add(mesh)
  const up = vector(0,1,0), delta = vector()
  const draw = (a,b) => {
    delta.subVectors(b,a)
    mesh.position.lerpVectors(a,b,.5)
    mesh.scale.y = delta.length()
    mesh.quaternion.setFromUnitVectors(up,delta.normalize())
  }
  draw.material = mesh.material
  return draw
}

function particles(parent,count,color,r) {
  const mesh = new T.InstancedMesh(new T.SphereGeometry(r,8,6),
    new T.MeshBasicMaterial({color,toneMapped:false}),count)
  mesh.frustumCulled = false
  parent.add(mesh)
  const dot = new T.Object3D()
  const place = (i,x,y,z,yaw=0,length=1,roll=0) => {
    dot.position.set(x,y,z)
    dot.rotation.set(0,yaw,roll)
    dot.scale.x = length
    dot.updateMatrix()
    mesh.setMatrixAt(i,dot.matrix)
    if (i === count-1) mesh.instanceMatrix.needsUpdate = true
  }
  place.mesh = mesh
  return place
}

function pivotGroup(root,position,parts) {
  const group = new T.Group()
  group.position.copy(position)
  root.add(group)
  for (const part of parts) group.attach(part)
  return group
}

function ring(parent,color) {
  const mesh = new T.Mesh(new T.TorusGeometry(1,.018,6,64),
    new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,toneMapped:false}))
  mesh.rotation.x = PI/2
  parent.add(mesh)
  return mesh
}

function light(parent,x,y,z,color) {
  const glow = new T.PointLight(color,0,1.6)
  glow.position.set(x,y,z)
  parent.add(glow)
  return glow
}

// The framing tuple specifies horizontal and vertical spans, target height,
// then optional horizontal and vertical offsets relative to camera depth.
const scenes = {
  ship_buoyancy(root,node) {
    const ship=node('SteelShip'), ball=node('SteelBall'), water=node('WaterVol')
    const boxes=list(3,i=>node('Cargo_'+(i+1))), ripple=ring(root,0xc4faff)
    let cargo=1, speed=0, splash=1
    ball.position.y=.385
    return {view:[3.9,2.75,1.05,.2,.32],
      action(key) {
        if (key==='dropBall') { ball.position.y=1.94; speed=0; splash=1 }
      },
      update(dt,t,s) {
        boxes.forEach((box,i)=>box.visible=i<s.cargo)
        cargo=damp(cargo,s.cargo,5,dt)
        const rise=.012*(cargo-1)+.018*T.MathUtils.clamp((1.3-ball.position.y)/.48,0,1)
        const level=1.06+rise
        water.scale.y=1.36*(1+rise/.92)
        water.position.y=.6+rise/2
        ship.position.y=level-.04-.032*(cargo-1)+.009*sin(3*t)
        const y=ball.position.y
        speed=y>level ? speed+6*dt : damp(speed,1.1,10,dt)
        ball.position.y=Math.max(.385,y-speed*dt)
        if (y>level && ball.position.y<=level) splash=0
        splash=Math.min(1,splash+dt*1.6)
        ripple.position.set(ball.position.x,level+.008,0)
        ripple.scale.setScalar(.2+.32*splash)
        ripple.material.opacity=1-splash
      }}
  },

  surface_tension_coin(root,node,state,onChange) {
    const coin=node('Coin'), rim=node('MeniscusRing'), drop=node('SoapDrop')
    const shimmer=ring(root,0xc5ffff)
    let falling=false, support=1
    return {view:[3.15,2.5,.82,.18,.52],
      action(key) {
        if (key==='addSoap') { falling=true; drop.position.y=1.24 }
      },
      update(dt,t,s) {
        if (falling) {
          drop.position.y-=dt*1.25
          if (drop.position.y<=.82) {
            falling=false
            s.tension=10
            onChange?.('tension')
          }
        }
        drop.visible=falling || s.tension>=45
        if (!falling) drop.position.y=1.24
        support=damp(support,s.tension>=45?1:0,4,dt)
        coin.position.y=.13+support*(.715+.007*sin(t*3))
        coin.rotation.z=.85*support*(1-support)
        rim.scale.y=.328*support
        rim.material.opacity=(.65+.12*sin(t*4))*support
        shimmer.position.y=.827
        shimmer.scale.setScalar(.34+.28*(t%2))
        shimmer.material.opacity=support*(1-t%2/2)*.55
      }}
  },

  vortex_tornado(root,node) {
    const funnel=node('FunnelMesh'), duck=node('RubberDuck'), foam=particles(root,72,0xdcffff,.015)
    let angle=0
    return {view:[2.95,2.95,1,.24,.67],update(dt,t,s) {
      const spin=s.spin/100, radius=.62-.29*spin
      angle+=dt*spin*3
      funnel.visible=spin>0
      funnel.rotation.y=angle*2
      funnel.scale.setScalar(.61*spin)
      funnel.position.y=1.505-.61*spin
      duck.position.set(radius*cos(angle),1.54+.018*sin(4*t)-.18*spin**4,-radius*sin(angle))
      duck.rotation.y=angle+PI/2
      for (let i=0;i<72;i++) {
        const f=(i/72+angle*.09)%1, a=i*2.4+angle*2+f*6
        const r=(.56-.49*f)*spin
        foam(i,r*cos(a),spin?1.52-1.2*f*spin:.1,-r*sin(a))
      }
    }}
  },

  heat_conduction(root,node) {
    const sides=['Metal','Wood'].map((name,i)=>{
      const ice=node('Ice'+name), puddle=node('Puddle'+name), block=node(name+'Block')
      const flow=new T.Group()
      root.add(flow)
      flow.position.x=block.position.x
      return {ice,puddle,flow,dot:particles(flow,24,0xff8224,.018),rate:i ? .16 : 1.4}
    })
    return {view:[3.5,2.15,.47,.1,.54],update(dt,t,s) {
      sides.forEach(({ice,puddle,flow,dot,rate},i)=>{
        const melted=Math.min(1,s.elapsed/100*(i ? .18 : 1.45))
        const size=.22*Math.cbrt(1-melted)
        ice.visible=flow.visible=size>0
        ice.scale.setScalar(size)
        ice.position.y=.46+size
        puddle.visible=melted>0
        puddle.scale.x=puddle.scale.z=.42*Math.sqrt(melted)
        if (!flow.visible) return
        for (let j=0;j<24;j++) {
          const f=(j*.618+t*rate)%1
          const y=.16+f*(.3+size)
          const z=.46-.4*Math.max(0,(y-.46)/size)
          dot(j,(j%6-2.5)*.075,y,z,0,1.7,PI/2)
        }
      })
    }}
  },

  egg_in_bottle(root,node) {
    const air=node('AirGlow'), egg=node('Egg'), rim=node('BottleRim')
    air.material.emissive.set(0xff6800)
    const arrows=[-.43,0,.43].map(x=>{
      const arrow=new T.ArrowHelper(vector(0,-1,0),vector(x,0,0),.33,0x168cd6,.13,.12)
      root.add(arrow)
      return arrow
    })
    let inside=0
    return {view:[3,3.35,1.34,.22,.2],update(dt,t,s) {
      const warm=(s.airTemp-10)/90
      air.material.opacity=.12+.34*warm
      air.material.emissiveIntensity=warm*1.8
      air.scale.setScalar(.29+.216*warm)
      inside=damp(inside,s.airTemp<45?1:0,2.1,dt)
      const travel=T.MathUtils.smoothstep(inside,0,1)
      egg.position.y=rim.position.y+.28-1.56*travel
      const squeeze=Math.max(0,1-abs(egg.position.y-1.59)/.55)
      egg.scale.set(.366-.065*squeeze,.366+.065*squeeze,.366-.065*squeeze)
      arrows.forEach(a=>{
        a.visible=warm<.6 && inside<.85
        a.position.y=2.86-.14*sin(t*5)-.32*travel
      })
    }}
  },

  ice_skater_spin(root,node) {
    const skater=node('SkaterPivot'), left=node('LeftArmPivot'), right=node('RightArmPivot')
    let fold=0
    return {view:[3,2.4,.78,.18,.32],update(dt,t,s) {
      fold=damp(fold,1.22*(1-s.armSpan/100),8,dt)
      left.rotation.z=fold
      right.rotation.z=-fold
      // Constant angular momentum, fixed torso inertia and two equal end masses.
      const radius=.18+.68*cos(fold)
      skater.rotation.y+=dt*.92/(.08+radius*radius)
    }}
  },

  pendulum_clock(root,node) {
    const ref=node('PendRef'), variable=node('PendVar'), rod=node('VarRod'), bob=node('VarBob')
    let phase=0
    // Leave clearance above the base even for the longest rod and largest bob.
    for (const pivot of [ref,variable]) pivot.position.y=2.23
    node('TopBeam').position.y+=.23
    for (const post of root.children.filter(n=>n.name.startsWith('Post'))) {
      post.position.y+=.115
      post.scale.y+=.115
    }
    return {view:[3,2.95,1.2,.09,.13],update(dt,t,s) {
      const ratio=s.length/100
      rod.scale.y=.64*ratio
      rod.position.y=-rod.scale.y
      bob.position.y=-1.28*ratio
      bob.scale.setScalar(.16*Math.cbrt(s.bobWeight))
      phase+=dt*PI/Math.sqrt(ratio)
      ref.rotation.z=.136*cos(t*PI)
      variable.rotation.z=.136*cos(phase)
    }}
  },

  gear_pulley(root,node) {
    const drive=node('DriveGear'), driven=node('DrivenGear'), crate=node('CrateGroup')
    const rope=beam(root,0xeac576,.016), guide=vector(1.02,1.73,.36)
    const drum=new T.Mesh(new T.CylinderGeometry(.12,.12,.21,32),node('DrivenHub').material)
    drum.rotation.x=PI/2
    drum.position.z=.28
    driven.add(drum)
    node('Crank').position.x=.16
    crate.position.z=.36
    const wheel=new T.Mesh(new T.CylinderGeometry(.09,.09,.045,32),drum.material)
    wheel.geometry.rotateX(PI/2)
    wheel.position.set(.93,1.73,.36)
    root.add(wheel)
    beam(root,0x795036,.03)(vector(.93,1.73,-.18),wheel.position)
    beam(wheel,0xffd78e,.011)(vector(0,0,.024),vector(.08,0,.024))
    // Common external tangent from the winding drum to the guide wheel.
    const tangent=vector(-.68,.65,0).normalize()
    beam(root,0xeac576,.016)(vector(.28,1.05,.36).addScaledVector(tangent,.12),
      wheel.position.clone().addScaledVector(tangent,.09))
    const wrap=new T.Mesh(new T.TorusGeometry(.09,.016,8,28,2.33),
      new T.MeshBasicMaterial({color:0xeac576}))
    wrap.position.copy(wheel.position)
    root.add(wrap)
    let turn=0
    return {view:[3.55,2.65,1,.15,.23],update(dt,t,s) {
      turn=T.MathUtils.clamp(turn+dt*s.crankSpeed*.018*(s.direction==='lift'?1:-1),-.5,8)
      drive.rotation.z=-2*turn
      driven.rotation.z=turn+PI/16
      wheel.rotation.z=turn*.12/.09
      crate.position.y=.42+.12*turn
      rope(guide,vector(crate.position.x,crate.position.y+.21,crate.position.z))
    }}
  },

  pinhole_camera(root,node) {
    const hole=node('PinholeRing'), flame=node('CandleFlame'), body=node('CandleBody')
    const screen=node('BackScreen'), frame=node('ScreenFrame'), plate=node('AperturePlate')
    const source=node('CandleGroup').position, centre=hole.position
    // Move the screen in so the full image fits even at maximum candle height.
    screen.position.set(.87,.72,0)
    frame.position.set(.9,.72,0)
    screen.scale.y=.59
    frame.scale.y=.63
    const planeX=.848, magnification=(planeX-centre.x)/(centre.x-source.x)
    const rays=[0xffac38,0xffe88c,0xff7633].map(c=>beam(root,c,.008,.86))
    const glow=light(root,source.x,1,.08,0xff922c)
    flame.material.emissive.set(0xff7818)
    screen.material.color.set(0x15223d)
    // The supplied plate is solid. Cut an actual circular opening around the ring.
    const shape=new T.Shape()
    shape.moveTo(-.525,-.565)
    shape.lineTo(.525,-.565)
    shape.lineTo(.525,.485)
    shape.lineTo(-.525,.485)
    shape.closePath()
    plate.visible=false
    const mask=new T.Mesh(new T.ShapeGeometry(shape),plate.material)
    mask.rotation.y=-PI/2
    mask.position.copy(centre)
    mask.material.side=T.DoubleSide
    root.add(mask)
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=512
    const ctx=canvas.getContext('2d'), map=new T.CanvasTexture(canvas)
    const image=new T.Mesh(new T.PlaneGeometry(1.1,1.1),
      new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
    image.rotation.y=-PI/2
    image.position.set(planeX,centre.y,0)
    root.add(image)
    let lastHole,lastHeight
    return {darkStage:true,view:[3.8,2.25,.72,-.67,.29],update(dt,t,s) {
      glow.intensity=.26+.024*sin(t*12)
      if (s.holeSize===lastHole && s.candleHeight===lastHeight) return
      lastHeight=s.candleHeight
      lastHole=s.holeSize
      const height=.68*lastHeight/100, radius=.024+.012*lastHole
      body.position.y=body.scale.y=height/2
      flame.position.y=height+.12
      glow.position.y=source.y+flame.position.y
      hole.scale.setScalar(radius)
      const opening=new T.Path()
      opening.absarc(0,0,radius*.72,0,2*PI,true)
      shape.holes=[opening]
      mask.geometry.dispose()
      mask.geometry=new T.ShapeGeometry(shape,48)
      const project=y=>centre.y+(centre.y-y)*magnification
      const levels=[source.y,source.y+height,source.y+height+.24]
      rays.forEach((draw,i)=>draw(vector(source.x,levels[i],0),vector(planeX,project(levels[i]),0)))
      // Canvas y increases downwards, so the flame extends below the wax.
      const pixels=512/1.1, scale=magnification*pixels
      const base=256+(centre.y-project(source.y))*pixels
      const wick=base+height*scale
      ctx.clearRect(0,0,512,512)
      ctx.filter='blur('+[0,0,1,5,11,18][lastHole]+'px)'
      ctx.fillStyle='#fff2b9'
      ctx.fillRect(256-.11*scale,base,.22*scale,height*scale)
      ctx.fillStyle='#ff9626'
      ctx.beginPath()
      ctx.moveTo(256-.07*scale,wick)
      ctx.lineTo(256+.07*scale,wick)
      ctx.lineTo(256,wick+.24*scale)
      ctx.closePath()
      ctx.fill()
      map.needsUpdate=true
    }}
  },

  color_mixing(root,node) {
    const wall=node('GalleryWall')
    wall.material.color.set(0x000000)
    wall.material.roughness=1
    const lamps=['R','G','B'].map((name,i)=>{
      const lamp=node('Lamp'+name), lens=node('Lamp'+name+'_Lens')
      const start=lamp.position.clone().add(lens.position)
      const end=vector(wall.position.x-.052,i===1?1.08:.72,(1-i)*.23)
      const color=[0xff0000,0x00ff00,0x0000ff][i]
      const material=new T.MeshBasicMaterial({color,transparent:true,blending:T.AdditiveBlending,
        depthWrite:false,toneMapped:false})
      const disc=new T.Mesh(new T.CircleGeometry(.415,80),material)
      disc.position.copy(end)
      disc.rotation.y=-PI/2
      const delta=end.clone().sub(start)
      const cone=new T.Mesh(new T.CylinderGeometry(.415,.095,delta.length(),48,1,true),material.clone())
      cone.position.lerpVectors(start,end,.5)
      cone.quaternion.setFromUnitVectors(vector(0,1,0),delta.normalize())
      cone.material.side=T.DoubleSide
      root.add(disc,cone)
      return {disc,cone,lens,key:['red','green','blue'][i]}
    })
    return {darkStage:true,view:[3.95,2.7,.78,-1.45,.54],update(dt,t,s) {
      for (const {disc,cone,lens,key} of lamps) {
        const power=s[key]/100
        disc.material.opacity=power
        cone.material.opacity=.075*power
        lens.material.emissive.copy(disc.material.color)
        lens.material.emissiveIntensity=power*2
        lens.material.color.copy(disc.material.color).multiplyScalar(power)
      }
    }}
  },

  static_hair(root,node) {
    const balloon=node('BalloonPivot'), head=node('HeadGroup')
    const hair=list(9,i=>node('Hair_'+(i+1)))
    const sparks=[0x008cff,0xffab16].map(c=>particles(root,9,c,.015))
    let charge=0
    return {view:[3.45,2.75,1,.12,.16],update(dt,t,s) {
      charge=damp(charge,s.charge/100,6,dt)
      balloon.position.set(.94-.56*charge,1.16+.73*charge+.026*sin(3*t),0)
      hair.forEach((strand,i)=>{
        const side=(4-i)/4
        strand.rotation.z=side*1.75*(1-charge)-charge*(.45-.16*side+.045*sin(t*6+i))
        const tip=strand.position.clone().add(head.position)
        tip.addScaledVector(vector(-sin(strand.rotation.z),cos(strand.rotation.z),0),.41)
        sparks.forEach((dot,j)=>{
          const f=(t*1.25+i*.618+j*.5)%1
          const p=tip.clone().lerp(balloon.position,.56*f)
          dot(i,p.x,charge*9>i?p.y+.035*sin(PI*f):.05,.14+.07*cos(i),0,1.8,f*PI)
        })
      })
    }}
  },

  lightning_cloud(root,node) {
    const cloud=node('CloudGroup'), tip=node('RodTip'), bolt=new T.Group()
    root.add(bolt)
    const flash=light(root,0,1.62,.25,0xbddcff)
    flash.distance=3
    const signs=list(12,i=>{
      const sign=new T.Group(), positive=i<6
      const color=positive?0xffbe43:0x51cfff
      beam(sign,color,.014)(vector(-.061,0,0),vector(.061,0,0))
      if (positive) beam(sign,color,.014)(vector(0,-.061,0),vector(0,.061,0))
      sign.position.set((i%6-2.5)*.254,positive?.15:-.17,.54)
      cloud.add(sign)
      return sign
    })
    const segments=list(10,()=>[beam(bolt,0xf4ffff,.017),beam(bolt,0x689aff,.045,.36)])
    const branch=list(3,()=>beam(bolt,0xa2deff,.011))
    let remaining=0, high=false
    function strike() {
      if (remaining>0) return
      remaining=.48
      playGentleChime(784)
      const start=cloud.position.clone().add(vector(-.32,-.24,.12))
      let prev=start
      segments.forEach((pair,i)=>{
        const p=start.clone().lerp(tip.position,(i+1)/segments.length)
        if (i<9) {
          p.x+=(i%2?1:-1)*(.045+Math.random()*.1)
          p.z+=Math.random()*.16
        }
        pair.forEach(draw=>draw(prev,p))
        if (i===3) branch.forEach((draw,j)=>{
          const next=prev.clone().add(vector(j===1 ? .04 : -.14,-.105,.05))
          draw(prev,next)
          prev=next
        })
        prev=p
      })
    }
    return {darkStage:true,view:[3.85,3.64,1.4,.14,.19],
      action(key) { if (key==='strike') strike() },
      update(dt,t,s) {
        if (s.charge>=85 && !high) strike()
        high=s.charge>=85
        signs.forEach((sign,i)=>{
          sign.visible=i%6<6*s.charge/100
          sign.scale.setScalar(.58+s.charge*.005+.05*sin(t*4+i))
        })
        remaining=Math.max(0,remaining-dt)
        bolt.visible=remaining>0
        flash.intensity=6*(remaining/.48)**4
      }}
  },

  newtons_cradle(root,node) {
    const pivots = list(5,i => node('BallPivot_'+(i+1)))
    let time = 0, running = false, previous = 1
    return {studio:true,view:[4.26,3.12,.8,-.43,.27],
      action(key) { running = key === 'release'; time = 0; previous = 1 },
      update(dt,t,s) {
        if (running) time += dt
        const swing = cos(time*4.5)*exp(-time*.14)
        if (previous*swing < 0 && time < 18) playGentleChime(1650)
        previous = swing
        pivots.forEach((p,i) => {
          const active = swing > 0 ? i < s.ballsCount : i >= 5-s.ballsCount
          p.rotation.z = active ? -.78*swing : 0
        })
      }}
  },

  gyroscope(root,node) {
    const rotor = node('Rotor'), pivot = node('GyroPivot')
    return {view:[2.9,3,1.16], update(dt,t,s) {
      const speed = s.spinSpeed/100
      rotor.rotation.y += speed*dt*22
      pivot.rotation.y += dt*(2-speed*1.55)
      pivot.rotation.z = damp(pivot.rotation.z,.07+(1-speed)**3*(1.1+.18*sin(t*6)),6,dt)
    }}
  },

  moon_drop(root,node) {
    const hammer = node('Hammer'), feather = node('Feather')
    const vane = node('Vane')
    vane.material = vane.material.clone()
    vane.material.color.set(0x8457ac)
    let time = 0, running = false
    return {view:[3,3.45,1.26,.12,.16],
      action(key) { time = 0; running = key === 'drop' },
      update(dt,t,s) {
        if (running) time += dt
        const air = s.environment === 'earth'
        const fall = Math.min(1,(air?4.9:.81)*time*time/1.38)
        const drift = air ? Math.min(1,time/2.6) : fall
        const flutter = air ? sin(drift*PI)*sin(10*time) : 0
        hammer.position.y = 2.05-1.38*fall
        feather.position.set(.42+.23*flutter,2.05-1.57*drift,0)
        feather.rotation.z = .56*flutter
      }}
  },

  lever_elephant(root,node) {
    const support = node('Fulcrum'), pivot = node('BeamPivot')
    const positions = pivot.children.map(child => child.position.x+pivot.position.x)
    const child = node('ChildWeight')
    let press = 0
    return {view:[4.45,2.75,.9,.14,.23],
      action(key) { press = key === 'press' ? 2 : 0 },
      update(dt,t,s) {
        press -= dt
        const x = .35-1.38*s.fulcrumPos/100
        support.position.x = pivot.position.x = x
        pivot.children.forEach((child,i) => child.position.x = positions[i]-x)
        child.scale.y = damp(child.scale.y,press>0 ? .8 : 1,9,dt)
        const torque = 5*(1.15+x)-(press>0 ? 1.28-x : 0)
        pivot.rotation.z = damp(pivot.rotation.z,.18*Math.tanh(torque*.55),6,dt)
      }}
  },

  prism_rainbow(root,node) {
    const prism=node('OpticalPrism'), table=node('PrismTurntable')
    const glass=new T.Group()
    table.add(glass)
    glass.add(prism,node('PrismCapBot'),node('PrismCapTop'))
    glass.rotation.y=-30*rad

    // Only the vertices at minimum X bound the flat white face, excluding its bevel.
    const panel=node('Screen'), frame=node('ScreenFrame'), screen=new T.Group()
    const frontX=new T.Box3().setFromObject(panel,true).min.x
    const surface=new T.Box3(), vertices=panel.geometry.attributes.position
    for (let i=0;i<vertices.count;i++) {
      const p=vector().fromBufferAttribute(vertices,i).applyMatrix4(panel.matrixWorld)
      if (abs(p.x-frontX)<1e-6) surface.expandByPoint(p)
    }
    const center=surface.getCenter(vector()), size=surface.getSize(vector())
    panel.position.sub(center)
    frame.position.sub(center)
    screen.name='Receiver'
    screen.add(panel,frame)
    root.add(screen)
    // Center the default (-20°) red and violet hits around the face origin.
    screen.position.set(.8,.82,.7505)
    screen.rotation.y=10*rad
    const plane=new T.Plane(), path=new T.Ray()

    prism.add(new T.LineSegments(new T.EdgesGeometry(prism.geometry),
      new T.LineBasicMaterial({color:0x99edff,transparent:true,opacity:.95,toneMapped:false})))
    glass.updateMatrix()
    prism.updateMatrix()
    const corners=[], positions=prism.geometry.attributes.position
    for (let i=0;i<positions.count;i++) {
      const p=vector().fromBufferAttribute(positions,i).applyMatrix4(prism.matrix).applyMatrix4(glass.matrix)
      p.y=.82
      if (!corners.some(q=>q.distanceToSquared(p)<1e-8)) corners.push(p)
    }
    // Each side is the line normal.dot(point) = offset, normal pointing out.
    const faces=corners.map((p,i)=>{
      const q=corners[(i+1)%3], normal=vector(q.z-p.z,0,p.x-q.x).normalize()
      if (normal.dot(p)<0) normal.negate()
      return {normal,initial:normal.clone(),offset:normal.dot(p)}
    })
    function hit(p,d) {
      let distance=Infinity, normal
      for (const face of faces) {
        const rate=d.dot(face.normal)
        if (rate<=1e-8) continue
        const t=(face.offset-p.dot(face.normal))/rate
        if (t<distance) { distance=Math.max(0,t); normal=face.normal }
      }
      return {point:p.clone().addScaledVector(d,distance),normal}
    }
    // Scale the tangential component by n1/n2. A negative discriminant
    // means total internal reflection, so trace to the next face.
    function refract(d,normal,ratio) {
      const c=d.dot(normal), k=1-ratio*ratio*(1-c*c)
      if (k < -1e-8) return null
      return d.clone().multiplyScalar(ratio).addScaledVector(normal,
        Math.sign(c)*Math.sqrt(Math.max(0,k))-ratio*c).normalize()
    }
    const lamp=node('LampLens').position, white=beam(root,0xffffff,.021)
    const colors=[0xff3242,0xff9023,0xffed23,0x24fa77,0x24dbff,0x536aff,0xc450ff]
    const rays=[1.46,1.49,1.52,1.55,1.58,1.61,1.65].map((n,i)=>{
      const color=colors[i], band=new T.Mesh(new T.PlaneGeometry(1,1),
        new T.MeshBasicMaterial({color,toneMapped:false}))
      const reflected=new T.Group(), outside=new T.Group()
      root.add(reflected,outside)
      band.rotation.y=-PI/2
      screen.add(band)
      return {n,band,reflected,outside,inside:beam(root,color,.009,.48),
        bounce:beam(reflected,color,.009,.48),exit:beam(outside,color,.014)}
    })
    let angle
    return {darkStage:true,view:[3.9,2.85,.72,-.48,1.05],update(dt,t,s) {
      if (angle===s.angle) return
      angle=s.angle
      table.rotation.y=angle*rad
      const axis=vector(0,1,0)
      for (const face of faces) face.normal.copy(face.initial).applyAxisAngle(axis,table.rotation.y)
      const incoming=vector(1,0,0)
      // Trace the incident axis backwards from the interior to find the entry face.
      const entry=hit(vector(0,.82,0),incoming.clone().negate())
      white(lamp,entry.point)
      plane.setFromNormalAndCoplanarPoint(
        vector(-1,0,0).applyQuaternion(screen.getWorldQuaternion(new T.Quaternion())),
        screen.getWorldPosition(vector()))
      const hits=[]
      for (const ray of rays) {
        let d=refract(incoming,entry.normal,1/ray.n)
        let out=hit(entry.point,d)
        ray.inside(entry.point,out.point)
        let transmitted=refract(d,out.normal,ray.n)
        ray.reflected.visible=!transmitted
        if (!transmitted) {
          d.reflect(out.normal)
          const next=hit(out.point,d)
          ray.bounce(out.point,next.point)
          out=next
          transmitted=refract(d,out.normal,ray.n)
        }
        ray.outside.visible=!!transmitted
        ray.band.visible=false
        if (!transmitted) continue
        path.set(out.point,transmitted).applyMatrix4(root.matrixWorld)
        const target=path.direction.dot(plane.normal)<-1e-6 && path.intersectPlane(plane,vector())
        const local=target && screen.worldToLocal(target.clone())
        if (!local || abs(local.y)>=size.y/2 || abs(local.z)>=size.z/2) {
          // Misses continue in the transmitted direction without bending to the edge.
          ray.exit(out.point,out.point.clone().addScaledVector(transmitted,1))
          continue
        }
        ray.exit(out.point,root.worldToLocal(target))
        hits.push({band:ray.band,y:local.y,z:local.z})
      }
      // Meet halfway between nearby hits without stretching across large gaps.
      hits.sort((a,b)=>a.z-b.z)
      for (const [i,{band,y,z}] of hits.entries()) {
        const left=Math.max(-size.z/2,z-.08,i ? (hits[i-1].z+z)/2 : z-.03)
        const right=Math.min(size.z/2,z+.08,i+1<hits.length ? (hits[i+1].z+z)/2 : z+.03)
        band.visible=right>left
        band.position.set(-.005,y,(left+right)/2)
        band.scale.set(right-left,Math.min(.38,size.y-2*abs(y)),1)
      }
    }}
  },

  bent_chopstick(root,node) {
    const water=node('WaterVol'), top=node('ChopstickTop'), sub=node('ChopstickSub')
    // The normalized cylinders span [-1,1] along local Y. Preserve the
    // exported tilt and center the full stick inside the cup.
    const tilt=top.rotation.z, height=top.position.y+top.scale.y*cos(tilt)
    water.geometry.computeBoundingBox()
    const waterHeight=water.geometry.boundingBox.getSize(vector()).y
    const handle=vector(-.44,height,0)
    const tip=vector(handle.x+(height-.11)*Math.tan(tilt),.11,0)
    function segment(mesh,a,b) {
      mesh.position.lerpVectors(a,b,.5)
      mesh.scale.y=a.distanceTo(b)/2
      mesh.rotation.z=Math.atan2(b.x-a.x,a.y-b.y)
    }
    const rays=new T.Group()
    root.add(rays)
    const incident=beam(rays,0xff9724), refracted=beam(rays,0xf64825)
    const azimuth=vector(-.8,0,.6)
    const theta=Math.atan(.48), airAngle=Math.asin(1.333*sin(theta))
    const apparentDepth=Math.tan(theta)/Math.tan(airAngle)
    return {view:[2.8,2.85,1,-.28,.34],update(dt,t,s) {
      const h=s.waterLevel*.0135, y=.11+h
      water.visible=sub.visible=h>0
      water.scale.y=h/waterHeight
      water.position.y=.11+h/2
      const joint=vector(tip.x-h*Math.tan(tilt),y,0)
      segment(top,handle,joint)
      segment(sub,joint,vector(tip.x,y-h*apparentDepth,0))
      rays.visible=s.showRays && h>0
      if (!rays.visible) return
      // The real tip emits the ray. Its emergent line extrapolates back
      // through the apparent tip of the submerged segment.
      const surface=vector(tip.x,y,0).addScaledVector(azimuth,h*Math.tan(theta))
      incident(tip,surface)
      refracted(surface,surface.clone().addScaledVector(azimuth,sin(airAngle)).add(vector(0,cos(airAngle),0)))
    }}
  },

  blue_sky_sunset(root,node) {
    const sun=node('SunOrb'), dome=node('Atmosphere'), sky=dome.material
    const noon=new T.Color(0x379aff), day=new T.Color(0x142d59), sunlight=new T.Color(0xfff3c4)
    const house=vector(0,2.16,.05)
    const direct=list(16,()=>beam(root,0xfff3c4,.019))
    const rays=list(24,i=>{
      const a=(i+.5)*PI/12
      return {angle:a,draw:beam(root,i%3?0x52caff:0xb0efff,.007,.9),
        glow:beam(root,0x279aff,.021,.18)}
    })
    // Thicken the shell for visibility at exhibit scale.
    dome.scale.setScalar(1.58)
    sky.opacity=.48
    return {darkStage:true,view:[4.65,4.6,1.53,0,.23],update(dt,t,s) {
      const a=s.sunElevation*rad, blue=Math.min(1,sin(a)*2)
      const direction=vector(-cos(a),sin(a),0)
      sun.position.copy(house).addScaledVector(direction,1.12+.58*cos(a)**2)
      sky.color.set(0xff3021).lerp(noon,blue)
      root.parent.background.set(0x641628).lerp(day,blue)
      sun.material.emissive.set(0xff3512).lerp(sunlight,blue)
      // Distance to the spherical atmosphere along the line to the sun.
      const offset=house.clone().sub(dome.position), radius=dome.scale.x
      function distance(p,d) {
        const b=p.dot(d)
        return Math.sqrt(Math.max(0,b*b+radius*radius-p.lengthSq()))-b
      }
      const path=distance(offset,direction), entry=house.clone().addScaledVector(direction,path)
      const warm=new T.Color(0xff481c)
      direct.forEach((draw,i)=>{
        const p=i ? entry.clone().lerp(house,(i-1)/15) : sun.position
        draw(p,entry.clone().lerp(house,i/15))
        draw.material.color.copy(sunlight).lerp(warm,(1-blue)*i/15)
      })
      const center=entry.clone().lerp(house,.17+.31*blue)
      rays.forEach(({angle,draw,glow},i)=>{
        // A fan around the beam with alternating near and far rays.
        const lateral=cos(angle)
        const p=center.clone().addScaledVector(direction,.065*sin(angle))
        const side=vector(sin(a)*lateral,cos(a)*lateral,i%2 ? .38 : -.38)
          .addScaledVector(direction,.5*sin(angle)).normalize()
        const reach=distance(p.clone().sub(dome.position),side)
        const length=Math.min(reach,.28+.37*blue)*(.88+.1*sin(2*t+angle))
        const end=p.clone().addScaledVector(side,length)
        draw(p,end)
        glow(p,end)
      })
    }}
  },

  magnifying_lens(root,node) {
    const lens = node('LensCarriage'), target = node('Target').position.x-.19
    const glow = light(root,target-.08,1.02,0,0xffba25)
    const spot = new T.Mesh(new T.SphereGeometry(1,16,12),
      new T.MeshBasicMaterial({color:0xffed74,transparent:true,toneMapped:false}))
    spot.position.set(target,1.02,0)
    // Keep the retinal image readable through the opaque back of the eye.
    spot.material.depthTest=false
    spot.renderOrder=2
    root.add(spot)
    const focalDot=new T.Mesh(new T.SphereGeometry(.028,12,8),
      new T.MeshBasicMaterial({color:0xfff5ab,toneMapped:false}))
    root.add(focalDot)
    const rays = list(8,()=>[beam(root,0xf5b833,.009),beam(root,0xff7712,.011)])
    return {view:[3.9,2.35,.8,-.34,.35],update(dt,t,s) {
      const x = lens.position.x = -1+s.lensPos*.014
      const error = 1-(target-x)/1.15
      glow.intensity = .26*exp(-160*error*error)
      const radius = .035+.34*abs(error)
      spot.scale.set(.016,radius,radius)
      spot.material.opacity = .035/radius
      rays.forEach(([before,after],i) => {
        const y = .34*cos(i*PI/4), z = .34*sin(i*PI/4)
        const p = vector(x,1.02+y,z)
        before(vector(-1.55,p.y,z),p)
        after(p,vector(target,1.02+y*error,z*error))
      })
    }}
  },

  chladni_plate(root,node) {
    const plate = node('Plate')
    const count = 720, dot = particles(root,count,0xffbf26,.013)
    const grains = list(count,()=>vector(Math.random(),0,Math.random()))
    let mode, targets, age
    // Sample zero crossings of two superposed square-plate standing waves.
    function nodes([m,n]) {
      const f = (x,z) => cos(m*PI*x)*cos(n*PI*z)-cos(n*PI*x)*cos(m*PI*z)
      const points = [], step = 1/160
      for (let i=0;i<160;i++) for (let j=0;j<160;j++) {
        const x=i*step,z=j*step,a=f(x,z)
        for (const dx of [0,step]) {
          const dz=step-dx, b=f(x+dx,z+dz)
          if (a*b<=0 && a!==b) points.push(vector(x+dx*a/(a-b),0,z+dz*a/(a-b)))
        }
      }
      return points
    }
    return {view:[2.55,2.55,.83,0,3.8],update(dt,t,s) {
      if (mode!==s.mode) {
        mode=s.mode
        const points=nodes([[1,0],[2,0],[3,1],[4,2],[5,3]][mode-1])
        targets=list(count,i=>points[Math.floor(points.length*((i*137)%count)/count)])
        age=0
      }
      age+=dt
      plate.position.y=.86+.004*sin(43*t)
      grains.forEach((g,i)=>{
        g.lerp(targets[i],1-exp(-dt*(2+i%4)))
        const jitter=.003+.04*exp(-age*3)
        dot(i,(g.x-.5)*1.8+jitter*sin(t*42+i),plate.position.y+.04+jitter*abs(cos(i+t*39)),(g.z-.5)*1.8)
      })
    }}
  },

  doppler_ambulance(root,node) {
    const van=node('Ambulance'), waves=list(10,()=>ring(root,0x278cd9)), period=.21
    let x=-.86, timer=-(waves.length-1)*period, index=0, audio, tone
    function stop() { tone?.stop(); tone=null }
    return {view:[5.3,3,.43,.05,.86],dispose:stop,
      action(key) {
        if (key!=='siren') return
        if (tone) return stop()
        audio=unlockAudio()
        if (!audio) return
        tone=audio.createOscillator()
        const volume=audio.createGain()
        volume.gain.value=.035
        tone.connect(volume).connect(audio.destination)
        tone.start()
      },
      update(dt,t,s) {
        const speed=s.speed*.013
        x+=dt*speed
        if (x>1.45) x=-1.48
        van.position.x=x
        // Wavefronts keep the source position at emission, with a fixed sound speed.
        timer-=dt
        while (timer<=0) {
          const wave=waves[index++%waves.length]
          wave.userData.start=t+timer
          wave.position.set(x+.22+timer*speed,.82,0)
          timer+=period
        }
        for (const w of waves) {
          const age=t-w.userData.start
          w.visible=age<1.23
          if (!w.visible) continue
          w.scale.setScalar(age*2)
          w.material.opacity=.8-age*.64
        }
        if (tone) {
          const radial=-speed*x/Math.hypot(x,.38)
          tone.frequency.setTargetAtTime(510/(1-radial/3),audio.currentTime,.04)
        }
      }}
  },

  water_glasses(root,node) {
    const mallet=node('Mallet'), ripple=ring(root,0x1186b6)
    const cups=list(5,i=>node('GlassUnit_'+(i+1)))
    const waters=list(5,i=>node('Water_'+(i+1)))
    let queue=[], age=1, index=0, sounded=true
    return {view:[3.95,2.4,.74,.15,.36],
      action(key) {
        queue=key==='song' ? [0,2,4,1,3,2,0] : [Number(key.slice(3))-1]
        age=1
      },
      update(dt) {
        age+=dt
        if (queue.length && age>.4) {
          index=queue.shift()
          age=0
          sounded=false
        }
        const strike=Math.max(0,1-abs(age-.14)/.14)
        const x=cups[index].position.x
        mallet.position.set(x,1.25-.19*strike,.55-.22*strike)
        mallet.rotation.y=.55*(index>2?-1:1)
        mallet.rotation.x=-strike*.57
        if (!sounded && age>=.14) {
          playGentleChime([392,440,523.25,587.33,659.25][index])
          sounded=true
        }
        const phase=(age-.14)*3
        ripple.visible=phase>=0 && phase<1
        ripple.position.set(x,.15+waters[index].position.y*2,0)
        ripple.scale.setScalar(Math.max(.001,phase*.18))
        ripple.material.opacity=1-phase
      }}
  },

  magnet_field(root,node) {
    const magnet=node('Magnet'), dot=particles(root,240,0x29394b,.01)
    const filings=list(240,i=>[(i%20-9.5)*.135,(Math.floor(i/20)-5.5)*.16])
    fieldLines(magnet,.62,.85)
    let flip=0, angle=0
    return {view:[3.65,3.25,.18,0,2.8],
      action(key) { if (key==='flip') flip+=PI },
      update(dt,t,s) {
        angle=magnet.rotation.y=damp(angle,s.angle*rad+flip,9,dt)
        const dx=.55*cos(angle),dz=-.55*sin(angle)
        filings.forEach(([x,z],i)=>{
          const a=Math.hypot(x+dx,z+dz,.08)**-3, b=Math.hypot(x-dx,z-dz,.08)**-3
          dot(i,x,.115,z,Math.atan2((z-dz)*b-(z+dz)*a,(x+dx)*a-(x-dx)*b),4)
        })
      }}
  },

  compass_earth(root,node) {
    const dial=node('CompassCase'), needle=node('CompassNeedle')
    const field=fieldLines(node('EarthGlobe'),.8,1.22)
    field.rotation.set(PI/2,PI/2,0)
    // Give the otherwise circular case a visible rotating index.
    beam(dial,0x493272,.032)(vector(0,.115,-.45),vector(0,.115,-.59))
    let velocity=0
    return {view:[4.65,3.65,.98,.16,1],update(dt,t,s) {
      dial.rotation.y=s.rotateCase*rad
      field.visible=s.showField
      const error=needle.rotation.y+dial.rotation.y
      velocity+=(-55*error-8*velocity)*dt
      needle.rotation.y+=velocity*dt
    }}
  },

  simple_circuit(root,node) {
    const lever=node('SwitchLever'), filament=node('BulbFilament')
    const glow=light(root,.82,.64,0,0xffba44)
    const electrons=new T.Group()
    root.add(electrons)
    const beads=particles(electrons,30,0x53faff,.036)
    for (const sign of [-1,1]) beam(root,0xb86739,.025)(vector(sign*.82,.18,.58),vector(sign*.19,.26,.58))
    const path=new T.CurvePath()
    const corners=[[-.82,.18,-.58],[.82,.18,-.58],[.82,.18,.58],[.19,.27,.58],[-.19,.27,.58],[-.82,.18,.58]]
    corners.forEach((p,i)=>path.add(new T.LineCurve3(vector(...p),vector(...corners[(i+1)%6]))))
    let offset=0
    return {darkStage:true,view:[3.5,2.6,.42,.23,1.1],update(dt,t,s) {
      const power=s.switchOn?s.voltage/6:0
      lever.rotation.z=damp(lever.rotation.z,s.switchOn?0:.92,16,dt)
      glow.intensity=power**2*2
      filament.material.emissive.set(0xffb436)
      filament.material.emissiveIntensity=power*8
      electrons.visible=power>0
      if (!electrons.visible) return
      offset+=dt*power*.26
      for (let i=0;i<30;i++) {
        const p=path.getPoint((i/30+offset)%1)
        beads(i,p.x,p.y+.03,p.z)
      }
    }}
  },

  hot_air_balloon(root,node) {
    const balloon=node('BalloonRoot'), flame=node('BurnerFlame')
    const skin=node('Envelope').material
    skin.transparent=true
    skin.opacity=.58
    skin.depthWrite=false
    const air=particles(balloon,90,0xff872d,.032)
    const ground=ring(root,0xb8842f)
    ground.scale.setScalar(.57)
    let rise=0
    return {view:[3.25,4.55,1.9,.21,.13],update(dt,t,s) {
      const heat=s.flame/100
      balloon.position.y=damp(balloon.position.y,Math.max(0,heat*1.38-.33),1.3,dt)
      flame.scale.y=.32*heat*(1+.1*sin(t*36))
      flame.visible=heat>0
      rise+=dt*heat
      for (let i=0;i<90;i++) {
        const f=(rise+i/90)%1,r=(.13+.43*sin(PI*f))*(i%7)/7
        air(i,r*cos(i*5),i<heat*90?.71+1.85*f:-100,r*sin(i*5))
      }
    }}
  },

  airplane_wing(root,node) {
    const wing=new T.Group()
    wing.name='WingPivot'
    wing.position.y=1
    root.add(wing)
    for (const mesh of [node('AirfoilWing'),node('Tip_')]) wing.attach(mesh)
    const lift=new T.ArrowHelper(vector(0,1,0),vector(1.07,1,.66),1,0x10b963)
    root.add(lift)
    const shaft=beam(root,0x10b963,.023)
    // Sample the cambered section at chord stations in pivot coordinates.
    const stations=[-.72,-.68,-.61,-.51,-.38,-.24,-.08,.08,.24,.38,.51,.61,.72]
    const upper=[0,.064,.112,.157,.191,.21,.209,.19,.157,.117,.077,.042,.002]
    const lower=[0,0,.015,.035,.056,.072,.08,.077,.065,.048,.03,.015,.002]
    const streams=[upper,lower].map((profile,index)=>{
      const color=index?0x216bda:0x00cfc9, dot=particles(root,96,color,.012)
      const paths=list(6,i=>{
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(81*3),3))
        const line=new T.Line(geometry,new T.LineBasicMaterial({color,transparent:true,opacity:.4}))
        line.frustumCulled=false
        root.add(line)
        function shape(pitch) {
          const sign=index?-1:1, gap=sign*(.055+.095*(i%3)), z=i<3?.49:-.45
          const points=stations.map((x,j)=>{
            const y=profile[j]+gap+(index ? 0 : .05*exp(-((x+.72)**2)/.008))
            return vector(x*cos(pitch)+y*sin(pitch),1+y*cos(pitch)-x*sin(pitch),z)
          })
          const lead=points[0], trail=points.at(-1)
          points.unshift(vector(-1.65,1+gap,z),vector(-1.16,1+gap+.22*pitch,z),
            vector(-.87,lead.y-(index ? .005 : .046),z))
          const slope=.105+pitch*.9
          points.push(vector(1.02,trail.y-.3*slope,z),vector(1.65,trail.y-.93*slope,z))
          const curve=new T.CatmullRomCurve3(points)
          const attr=geometry.attributes.position
          curve.getSpacedPoints(80).forEach((p,j)=>attr.setXYZ(j,p.x,p.y,p.z))
          attr.needsUpdate=true
          return curve
        }
        return {line,shape}
      })
      return {paths,dot,travel:0}
    })
    let pitch
    return {view:[3.85,2.9,1,.2,.28],update(dt,t,s) {
      const speed=s.windSpeed/100
      wing.rotation.z=-s.pitch*rad
      lift.visible=speed>0
      const length=speed>0 ? .22+speed**2*(.44+s.pitch*.048):0
      lift.setLength(length,.13,.13)
      shaft(lift.position,lift.position.clone().add(vector(0,Math.max(0,length-.11),0)))
      streams.forEach((stream,index)=>{
        stream.travel+=Math.max(0,dt)*speed*(index ? .68 : 1.04+s.pitch*.018)
        stream.paths.forEach((path,i)=>{
          if (pitch!==s.pitch) path.curve=path.shape(s.pitch*rad)
          path.line.visible=speed>0
          for (let j=0;j<16;j++) {
            const u=(stream.travel+(j+(i*.618+index*.47)%1)/16)%1
            const p=path.curve.getPointAt(u), d=path.curve.getTangentAt(u)
            stream.dot(i*16+j,p.x,p.y,p.z,0,speed>0?3.5:0,Math.atan2(d.y,d.x))
          }
        })
      })
      pitch=s.pitch
    }}
  },

  rooly_poly(root,node) {
    const doll=node('DollPivot')
    let time=0,running=false
    return {view:[3.55,3,1.03,.12,.22],
      action(key) { running=key==='push'; time=0 },
      update(dt,t,s) {
        if (running) time+=dt
        const angle=s.tilt*rad*cos(time*7)*exp(-time*1.15)
        doll.rotation.z=angle
        doll.position.set(.62*(sin(angle)-angle),.1+.62*(1-cos(angle)),0)
      }}
  },

  mirage_desert(root,node) {
    const pool=node('MiragePool'), eye=node('ObserverEye').position
    const rays=new T.Group()
    root.add(rays)
    const paths=list(3,()=>list(20,()=>beam(rays,0x54dfff,.01)))
    const haze=particles(root,36,0xffdf94,.009)
    haze.mesh.material.transparent=true
    let previous
    return {view:[3.6,2.45,.84,.08,.27],update(dt,t,s) {
      const heat=(s.groundHeat-20)/50
      pool.material.opacity=heat*(.83+.15*sin(9*t))
      pool.scale.x=.493*(1+heat*.08*sin(7*t))
      pool.scale.z=.231*(1+heat*.13*cos(11*t))
      rays.visible=s.showRays
      if (heat!==previous) {
        paths.forEach((segments,i)=>{
          const z=(i-1)*.13
          const curve=new T.CatmullRomCurve3([
            vector(1.32,1.22+z,z),vector(.65,.48+z*.3,z),
            vector(.2,.19+.32*(1-heat),z),vector(-.4,.28+.24*(1-heat),z*.6),eye
          ])
          const points=curve.getPoints(segments.length)
          segments.forEach((draw,j)=>draw(points[j],points[j+1]))
        })
        previous=heat
      }
      haze.mesh.material.opacity=heat*.8
      for (let i=0;i<36;i++) {
        const u=(t*.64+i*.618)%1
        haze(i,-.7+i*.05+.035*sin(9*t+i),.19+u*.5*heat,.24*sin(i*13),0,3*(1-u),PI/2)
      }
    }}
  },

  inertia_tablecloth(root,node,state) {
    const cloth=node('TableCloth'), hang=node('ClothHang')
    const pot=pivotGroup(root,vector(.15,.75,0),['Plate','TeapotBody','TeapotLid'].map(node))
    const cup=pivotGroup(root,vector(.64,.74,.18),[node('Teacup')])
    const arrow=new T.ArrowHelper(vector(-1,0,0),vector(-.25,.88,.58),1,0xf49b26)
    root.add(arrow)
    let time=2.4, speed=0
    return {view:[3.75,2.25,.68,.13,.28],
      action(key) {
        if (key==='pull') { time=0; speed=state.pullSpeed }
      },
      update(dt,t,s) {
        arrow.setLength(.28+.009*s.pullSpeed,.15,.14)
        arrow.setColor(s.pullSpeed>=65 ? 0x12bfaa : 0xf49b26)
        time=Math.min(2.4,time+dt)
        const fast=speed>=65, reset=1-T.MathUtils.smoothstep(time,1.72,2.4)
        const pull=reset*T.MathUtils.smoothstep(time,0,1.6-.014*speed)
        cloth.position.x=-.05-2.1*pull
        hang.position.x=-1.02-2.1*pull
        cloth.position.y=.72-.33*pull**5
        hang.position.y=.51-.33*pull**5
        const drag=fast ? .018*sin(time*32)*exp(-time*5)*reset : .79*pull
        const tilt=fast ? 0 : pull*(.48+.09*sin(9*time))
        pot.position.set(.15-drag,.75+.34*sin(tilt)-.04*pull,0)
        pot.rotation.z=tilt
        cup.position.set(.64-1.15*drag,.74+.11*sin(1.6*tilt)-.04*pull,.18)
        cup.rotation.z=1.6*tilt
      }}
  },

  tightrope_balance(root,node) {
    const pole=['PoleCenter','PoleWeightL','PoleWeightR'].map(node)
    for (const weight of pole.slice(1)) weight.position.y=pole[0].position.y
    const walker=pivotGroup(root,node('Tightrope').position,[node('WalkerBody'),node('WalkerHead'),...pole])
    let phase=0
    return {view:[3.7,2.65,.91,.79,.35],update(dt,t,s) {
      pole.forEach(part=>part.visible=s.usePole)
      const wind=s.wind/100
      phase+=dt*(s.usePole ? 1.45 : 3.4+wind*2)
      const swing=(s.usePole ? .13 : 1.25)*wind
      walker.rotation.x=damp(walker.rotation.x,(.025+swing)*sin(phase)+swing*.22*sin(2.4*phase),12,dt)
    }}
  },

  sundial_shadow(root,node) {
    const sun=node('SunOrb'), bar=node('ShadowBar'), pin=node('Gnomon')
    const tip=pin.position.clone().add(vector(0,pin.scale.y,0))
    const sunlight=beam(root,0xffcb55,.016,.84)
    return {view:[3.55,2.95,1,.06,.58],update(dt,t,s) {
      const angle=(s.hour-6)*PI/12, height=sin(angle)
      sun.position.set(-1.29*cos(angle),1.04+1.09*height,-.55*height)
      sunlight(sun.position,tip)
      const yaw=Math.atan2(sun.position.z,-sun.position.x)
      bar.rotation.y=yaw
      bar.scale.x=.46-.35*height
      bar.position.set(pin.position.x+bar.scale.x*cos(yaw),.362,pin.position.z-bar.scale.x*sin(yaw))
    }}
  },

  eye_lens_focus(root,node) {
    const glasses=node('GlassesLens'), lens=node('CrystalLens').position
    const source=node('ObjectTip').position, retina=node('Retina').position
    const prescriptions=[node('Diverging'),node('Plano'),node('Converging')]
    const paths=list(3,()=>list(4,()=>beam(root,0xffdc40,.008)))
    const dashes=list(3,()=>list(6,()=>beam(root,0xffeb94,.005)))
    function marker(radius,color,order) {
      const dot=new T.Mesh(new T.SphereGeometry(radius,24,16),
        new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}))
      dot.renderOrder=order
      root.add(dot)
      return dot
    }
    const spot=marker(1,0xffdb33,2), dot=marker(.029,0xffffb4,3)
    dot.name='FocalDot'
    const focus=dot.position
    spot.position.copy(retina)
    const entry=vector(), exit=vector(), hit=vector(), a=vector(), b=vector()
    return {studio:true,darkStage:true,view:[4.32,2.91,.89,-.24,.12],update(dt,t,s) {
      glasses.visible=s.glasses
      const error=s.vision==='near' ? -1 : s.vision==='far' ? 1 : 0
      prescriptions.forEach((part,i)=>{ part.visible=i===error+1 })
      const offset=s.glasses ? 0 : error*.38
      focus.copy(retina)
      focus.x+=offset
      paths.forEach(([incoming,corrected,refracted,extension],i)=>{
        const h=(i-1)*.153
        exit.copy(lens)
        exit.y+=h
        entry.copy(glasses.position)
        // Diverging correction for myopia, converging for hyperopia.
        entry.y+=h*((entry.x-source.x)/(exit.x-source.x)+error*.17)
        incoming(source,s.glasses ? entry : exit)
        corrected(entry,exit)
        corrected.material.visible=s.glasses
        hit.copy(retina)
        hit.y+=h*offset/(focus.x-lens.x)
        refracted(exit,offset>0 ? hit : focus)
        extension(focus,hit)
        extension.material.visible=offset<0
        dashes[i].forEach((dash,j)=>{
          dash.material.visible=offset>0
          if (offset>0) dash(a.lerpVectors(hit,focus,j/6),b.lerpVectors(hit,focus,(j+.55)/6))
        })
      })
      spot.scale.setScalar(offset ? .11 : .045)
      spot.material.opacity=offset ? .38 : 1
    }}
  },

  hand_generator(root,node) {
    const rotor=pivotGroup(root,node('RotorAxle').position,
      ['CopperCoil','RotorAxle','CrankArm','CrankKnob'].map(node))
    const bulb=node('LightBulb'), socket=node('BulbSocket')
    const glow=light(root,...bulb.position,0xffb641)
    const wire=new T.CatmullRomCurve3([vector(-.3,.54,.42),vector(-.22,.23,.46),
      vector(.27,.16,.48),vector(.72,.16,.33),socket.position])
    root.add(new T.Mesh(new T.TubeGeometry(wire,48,.022,8),
      new T.MeshStandardMaterial({color:0xbd5925,metalness:.54,roughness:.38})))
    const current=particles(root,12,0xffe569,.034), point=vector()
    let phase=0
    return {view:[3.55,2,.56,.18,.3],update(dt,t,s) {
      const speed=s.crankSpeed/100
      phase+=dt*speed
      rotor.rotation.z=-phase*9
      bulb.material.emissiveIntensity=4*speed
      glow.intensity=2.3*speed
      current.mesh.visible=speed>0
      for (let i=0;i<12;i++) {
        wire.getPointAt(T.MathUtils.euclideanModulo(phase*.45+i/12,1),point)
        current(i,point.x,point.y,point.z)
      }
    }}
  },

  vacuum_bell_jar(root,node) {
    const hammer=node('BellHammer'), bell=node('AlarmBell'), jar=node('BellJar')
    const needle=node('GaugeNeedle'), gauge=node('GaugeFace')
    const air=particles(root,84,0x36baff,.018), waves=list(4,()=>ring(root,0xffaa34))
    air.mesh.material.transparent=true
    return {view:[3.45,2.36,.79,.14,.19],update(dt,t,s) {
      const density=s.air/100, angle=(1-density)*PI
      hammer.position.x=.145-.073*cos(22*t)
      needle.rotation.z=angle
      needle.position.set(gauge.position.x+.055*cos(angle),gauge.position.y+.055*sin(angle),.22)
      air.mesh.count=Math.round(84*density)
      air.mesh.material.opacity=density
      for (let i=0;i<84;i++) {
        const a=i*2.4+.6*t, r=.5*Math.sqrt((i*.618)%1)
        air(i,jar.position.x+r*cos(a),jar.position.y+.46*sin(i*17+t*(1+i%4*.27)),r*sin(a))
      }
      waves.forEach((wave,i)=>{
        const u=(t*1.75+i/4)%1
        wave.position.copy(bell.position)
        wave.scale.setScalar(density*(.23+u*1.09))
        wave.material.opacity=density*(1-u)
      })
    }}
  },

  resonance_glass(root,node) {
    const cone=node('SpeakerCone'), bowl=node('GlassBowl'), rim=node('GlassRim')
    const waves=list(4,()=>ring(root,0x27afff)), halo=ring(root,0xffbc28)
    halo.position.copy(rim.position)
    rim.material.emissive.set(0xffa01c)
    let phase=0
    return {view:[3.45,2.04,.65,.14,.26],update(dt,t,s) {
      const detuning=(s.freq-520)/55, res=exp(-detuning*detuning)
      phase+=dt*s.freq*.027
      cone.position.x=-.42+.047*sin(phase)
      waves.forEach((wave,i)=>{
        const u=(phase/(2*PI)+i/4)%1
        wave.rotation.set(0,PI/2,0)
        wave.position.set(-.34+.86*u,.68+.12*u,0)
        wave.scale.setScalar(.15+.2*u)
        wave.material.opacity=1-u
      })
      const flex=(.008+.24*res)*sin(phase)
      bowl.scale.set(.28*(1+flex),.35,.28*(1-flex))
      rim.scale.set(.278*(1+flex),.278,.278*(1-flex))
      rim.material.emissiveIntensity=res*(.75+.45*cos(2*phase))
      halo.scale.set(.37*(1+flex),.37*(1-flex),.54)
      halo.material.opacity=res*(.78+.21*cos(phase))
    }}
  },

  siphon_water(root,node) {
    const tank=node('LowerTank'), water=node('LowerWater')
    const left=node('TubeLeft'), top=node('TubeTop'), right=node('TubeRight')
    const drops=particles(root,16,0x009cff,.039)
    drops.mesh.name='FlowDrops'
    const tube=left.material
    tube.emissive.set(0x007aff)
    let travel=0
    return {view:[3.55,2.42,.86,.1,.19],update(dt,t,s) {
      // Water surfaces start at 1.11 and .37. They meet at 80% lift.
      const lift=.74*s.lowerHeight/80, head=.74-lift
      tank.position.y=.44+lift
      water.position.y=.26+lift
      const bottom=water.position.y, crest=top.position.y
      right.scale.y=(crest-bottom)/2
      right.position.y=bottom+right.scale.y
      const rise=crest-(left.position.y-left.scale.y), across=right.position.x-left.position.x
      const length=rise+across+crest-bottom
      const flowing=s.primed && abs(head)>1e-6
      tube.emissiveIntensity=s.primed ? .62 : 0
      drops.mesh.visible=flowing
      if (!flowing) return
      travel+=dt*Math.sign(head)*Math.sqrt(abs(head))*.36
      for (let i=0;i<16;i++) {
        const d=T.MathUtils.euclideanModulo(travel+i/16,1)*length
        const x=left.position.x+T.MathUtils.clamp(d-rise,0,across)
        drops(i,x,crest-Math.max(0,rise-d,d-rise-across),0)
      }
    }}
  },

  echo_canyon(root,node) {
    const cliff=node('CliffBase'), ledge=node('CliffLedge'), horn=node('Megaphone')
    const waves=list(3,()=>ring(root,0xffa023))
    let time=0, strength=.55
    return {view:[3.8,2.38,.8,.17,.24],
      action(key) {
        if (key==='shout') { time=0; strength=1 }
      },
      update(dt,t,s) {
        cliff.position.x=.88+(s.distance-60)*.012
        ledge.position.x=cliff.position.x+.06
        const start=horn.position.x+.11, end=cliff.position.x-.31
        const duration=s.distance/60
        time+=dt
        if (time>2*duration+1.2) { time=0; strength=.55 }
        waves.forEach((wave,i)=>{
          const u=(time-.09*i)/duration
          wave.visible=u>=0 && u<=2
          if (!wave.visible) return
          const f=1-abs(1-u)
          wave.rotation.set(0,PI/2,0)
          wave.position.set(start+(end-start)*f,horn.position.y,0)
          wave.scale.setScalar(.115+.37*f)
          wave.material.color.set(u<1 ? 0xff9820 : 0x00caff)
          wave.material.opacity=strength*(1-.19*i)
        })
      }}
  },

  maglev_train(root,node) {
    const train=node('Train'), pulses=list(7,()=>ring(root,0x008aff))
    let phase=0
    return {view:[4.6,2.45,.68,.26,.26],update(dt,t,s) {
      train.position.y=damp(train.position.y,s.levitate ? .63 : .26,5,dt)
      if (s.levitate) phase+=s.speed*dt*.025
      train.position.x=.62*sin(phase)
      pulses.forEach((pulse,i)=>{
        const f=(2*t+i*.15)%1
        pulse.visible=s.levitate && abs(i*.5-1.5-train.position.x)<1.23
        pulse.position.set(i*.5-1.5,.24+.35*f,0)
        pulse.scale.setScalar(.14+.17*f)
        pulse.material.opacity=1-f
      })
    }}
  }
}

function fieldLines(parent,radius,height) {
  const group=new T.Group()
  parent.add(group)
  for (const sign of [-1,1]) for (let i=1;i<=5;i++) {
    const reach=radius+.085*i, z=sign*height*i/5
    const curve=new T.CatmullRomCurve3([
      vector(-radius,0,0),vector(-reach,0,z*.48),vector(0,0,z),
      vector(reach,0,z*.48),vector(radius,0,0)
    ])
    group.add(new T.Mesh(new T.TubeGeometry(curve,64,.007,5),
      new T.MeshBasicMaterial({color:0x3688ba,transparent:true,opacity:.68})))
  }
  return group
}

export function physicsScene(id,root,state,onChange) {
  return scenes[id](root,name=>findNode(root,name),state,onChange)
}
