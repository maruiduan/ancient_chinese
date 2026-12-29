import { findNode } from './nodes.js'
import * as T from '/shared/three/three.module.js'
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
  return (i,x,y,z,yaw=0,length=1,roll=0) => {
    dot.position.set(x,y,z)
    dot.rotation.set(0,yaw,roll)
    dot.scale.x = length
    dot.updateMatrix()
    mesh.setMatrixAt(i,dot.matrix)
    if (i === count-1) mesh.instanceMatrix.needsUpdate = true
  }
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
  newtons_cradle(root,node) {
    // Blender batched the strings separately. Reattach a pair to each pivot.
    root.traverse(n => { if (n.isInstancedMesh) n.visible = false })
    const pivots = list(5,i => {
      const pivot = node('BallPivot_'+(i+1))
      for (const z of [-.42,.42]) beam(pivot,0x746148,.008)(vector(0,0,z),vector(0,-1.1,0))
      return pivot
    })
    let time = 0, running = false, previous = 1
    return {view:[3.5,2.65,.92,.22,.25],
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
    const prism=node('OpticalPrism'), base=node('LabBase')
    // The optimized GLB batches the brass caps and screen into LabBase.
    // Split their triangles while retaining the original palette UVs.
    base.updateMatrix()
    const geometry=base.geometry, indices=geometry.index
    const bench=[], caps=[], panel=[]
    for (let i=0;i<indices.count;i+=3) {
      const p=vector().fromBufferAttribute(geometry.attributes.position,indices.getX(i)).applyMatrix4(base.matrix)
      const part=p.x>1.25 && p.y>.165 ? panel :
        p.y>.22 && Math.hypot(p.x,p.z)<.6 ? caps : bench
      part.push(indices.getX(i),indices.getX(i+1),indices.getX(i+2))
    }
    function piece(indices) {
      const mesh=base.clone()
      mesh.geometry=geometry.clone().setIndex(indices)
      return mesh
    }
    const table=new T.Group(), glass=new T.Group(), screen=new T.Group()
    table.name='PrismTurntable'
    screen.name='Screen'
    root.add(table,screen)
    table.add(glass)
    glass.add(prism,piece(caps))
    glass.rotation.y=-30*rad
    // Bring the receiver closer and across the bench to catch the dispersed fan.
    const frame=piece(panel)
    frame.position.sub(vector(1.315,.7,0))
    screen.add(frame)
    screen.position.set(.83,.7,.46)
    geometry.setIndex(bench)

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
      const color=colors[i], band=new T.Mesh(new T.BoxGeometry(.004,.38,.055),
        new T.MeshBasicMaterial({color,toneMapped:false}))
      const reflected=new T.Group(), outside=new T.Group()
      root.add(reflected,outside)
      outside.add(band)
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
        if (!transmitted) continue
        // Reflected rays can leave towards the lamp and miss the screen.
        ray.band.visible=transmitted.x>1e-6
        if (!ray.band.visible) {
          ray.exit(out.point,out.point.clone().addScaledVector(transmitted,1))
          continue
        }
        const x=screen.position.x-.03
        const z=out.point.z+(x-out.point.x)*transmitted.z/transmitted.x
        const target=vector(x,.82,T.MathUtils.clamp(z,screen.position.z-.64,screen.position.z+.64))
        ray.exit(out.point,target)
        ray.band.position.copy(target)
        ray.band.position.x-=.003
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
    root.add(spot)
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

export function physicsScene(id,root,state) {
  return scenes[id](root,name=>findNode(root,name),state)
}
