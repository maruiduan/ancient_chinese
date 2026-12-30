import * as T from '../../shared/three/three.module.js'
import { findNode } from './nodes.js'

const {sin,cos,PI,sqrt} = Math
const {damp,lerp} = T.MathUtils
const clamp = x => Math.max(0,Math.min(1,x))
const series = (n,fn) => Array.from({length:n},(_,i)=>fn(i))
const vec = (...xyz) => new T.Vector3(...xyz)
const up = vec(0,1,0)
const color = hex => new T.Color(hex)
const turn = PI*2
const amber = color(0xb5620c), indigo = color(0x15115b)

// Meshopt exports can share one palette texture across unrelated parts.
function paint(mesh,hex,opacity=1) {
  mesh.material = new T.MeshStandardMaterial({color:hex,roughness:.4,
    opacity,transparent:opacity<1,depthWrite:opacity===1})
  return mesh.material
}

function add(parent,obj,x=0,y=0,z=0) {
  parent.add(obj)
  obj.position.set(x,y,z)
  return obj
}

function lamp(parent,x,y,z,hex) {
  return add(parent,new T.PointLight(hex,0,2.4),x,y,z)
}

function ball(parent,r,hex) {
  return add(parent,new T.Mesh(new T.SphereGeometry(r,20,14),new T.MeshStandardMaterial({color:hex})))
}

// One draw call per cloud. Radius zero hides unused instances.
function cloud(parent,n,hex,bright=false,geometry=new T.SphereGeometry(1,10,8)) {
  const material = bright ? new T.MeshBasicMaterial({color:hex,toneMapped:false})
    : new T.MeshStandardMaterial({color:hex,roughness:.33})
  const mesh = add(parent,new T.InstancedMesh(geometry,material,n))
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const dot = new T.Object3D()
  return {mesh,material, draw(fn) {
    for (let i=0;i<n;i++) {
      dot.scale.setScalar(1)
      fn(dot,i)
      dot.updateMatrix()
      mesh.setMatrixAt(i,dot.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }}
}

function sparks(parent,count,y,height,spread) {
  const dots = cloud(parent,count,0xffffff,true)
  return (t,hex,k) => {
    dots.material.color.set(hex)
    dots.mesh.visible = k>0
    dots.draw((dot,i)=>{
      const f = (t*(.6+i%5*.09)+i*.618)%1
      const a = i*2.4+f, r = spread*f*(.3+i%8*.1)
      dot.position.set(r*cos(a),y+height*f*k,r*sin(a))
      dot.scale.setScalar(.022*sin(PI*f)*k)
    })
  }
}

// Snap the final fraction so a stopped control reaches its exact endpoint.
function approach(value,target,dt,rate=9) {
  const next = damp(value,target,rate,dt)
  return Math.abs(next-target)<.001 ? target : next
}

const scenes = {
  fire_extinguisher(root,node) {
    const lever = node('Lever'), horn = node('NozzleHorn')
    const elbow = add(root,new T.Mesh(new T.CylinderGeometry(.033,.033,.2,12)),-.18,.97,0)
    elbow.rotation.z = .42
    paint(elbow,0x423b39)
    const origin = horn.position.clone().add(vec(0,.11,0).applyQuaternion(horn.quaternion))
    const logs = series(3,i=>node('Log_'+(i+1)))
    const flames = ['FlameOuter','FlameInner'].map((name,i)=>{
      const mesh = node(name), hex = i ? 0xffdd45 : 0xff5412
      paint(mesh,hex,i ? 1 : .68).emissive.set(hex)
      return {mesh,size:mesh.scale.clone()}
    })
    const jet = cloud(root,80,0xffffff)
    jet.material.transparent = true
    jet.material.depthWrite = false
    const glow = lamp(root,.38,.55,.22,0xff7624)
    let k = 0, gap = 0
    return {view:[2.85,2.1,.62],update(dt,t,s) {
      k = approach(k,s.spray/100,dt)
      gap = approach(gap,s.method==='fuel' ? k : 0,dt)
      const spray = s.method==='fuel' ? 0 : k, water = s.method==='water'
      lever.rotation.z = .32*spray
      lever.position.y = 1.17-.04*spray
      logs.forEach((log,i)=>log.position.set(.38+gap*(i===1 ? .5 : -.18),.25+i*.03,(i-1)*gap*.55))
      const fire = (1-k)*(1+.065*sin(18*t)+.04*cos(27*t))
      glow.intensity = .42*fire
      for (const {mesh,size} of flames) {
        mesh.visible = fire>0
        mesh.scale.copy(size).multiplyScalar(fire)
        mesh.position.y = .28+mesh.scale.y*.9
        mesh.rotation.z = .09*sin(10*t)
      }
      jet.material.color.set(water ? 0x258aff : 0xeaf9ff)
      jet.material.opacity = water ? .88 : .32
      jet.draw((dot,i)=>{
        const f = (2*t+i*.618)%1, r = f*(.04+.15*(i%9)/8)
        dot.position.copy(origin)
        dot.position.x += .51*f+r*cos(i*5)
        dot.position.y -= .16*f+.39*f*f
        dot.position.z += r*sin(i*5)
        dot.scale.setScalar(sqrt(spray)*(water ? .025 : .042+.09*f)*sin(PI*f))
      })
    }}
  },

  apple_browning(root,node) {
    const cream = color(0xf7edd0), brown = color(0x8f5928)
    const left = paint(node('AppleLeftFlesh'),cream), right = paint(node('AppleRightFlesh'),cream)
    const shield = cloud(root,24,0xffc319,true)
    let a = 0, b = 0
    return {view:[2.85,1.95,.57,.09,.24],update(dt,t,s) {
      a = approach(a,s.minutes/60,dt)
      b = approach(b,s.lemon ? 0 : s.minutes/60,dt)
      left.color.lerpColors(cream,brown,a)
      right.color.lerpColors(cream,brown,b)
      shield.mesh.visible = s.lemon
      shield.draw((dot,i)=>{
        const angle = i*2.4+t*.12, r = .15+.24*(i%7)/6
        dot.position.set(.56+r*cos(angle),.56+r*sin(angle),.235)
        dot.scale.setScalar(.012+.009*sin(4*t+i))
      })
    }}
  },

  yeast_balloon(root,node) {
    const balloon = node('Balloon'), size = balloon.scale.clone(), foam = node('FoamLayer')
    const neck = node('BalloonNeck')
    paint(node('BottleBody'),0xb7e9ff,.18)
    paint(node('Liquid'),0xd79843,.45)
    const bubbles = cloud(root,60,0xfff8dc,true)
    let activity = 0, phase = 0
    return {view:[2.6,3.18,1.31,.15,.14],update(dt,t,s) {
      const offset = (s.warmth-35)/(s.warmth<35 ? 30 : 20)
      activity = approach(activity,s.sugar/100*clamp(1-offset*offset)**2,dt,4)
      balloon.scale.copy(size).multiplyScalar(.33+1.14*activity)
      balloon.position.y = neck.position.y+balloon.scale.y*.97
      foam.scale.y = .09+activity*.61
      foam.position.y = .61+foam.scale.y*.13
      phase += dt*(.28+activity)
      bubbles.draw((dot,i)=>{
        const f = (phase*(1+.05*(i%5))+i*.754877)%1, a = i*2.4+.13*sin(t+i), r = .33*sqrt(i/60)
        dot.position.set(r*cos(a),.17+.46*f,r*sin(a))
        dot.scale.setScalar(.033*sqrt(activity)*sin(PI*f))
      })
    }}
  },

  firefly_glow(root,node) {
    const fly = add(root,new T.Group())
    for (const name of ['Head','EyeL','EyeR','Thorax','Abdomen','Lantern','WingL','WingR']) fly.add(node(name))
    const wings = ['WingL','WingR'].map(name=>node(name))
    const angles = wings.map(w=>w.rotation.x)
    const lantern = paint(node('Lantern'),0x526321), lime = 0xd6ff49
    lantern.emissive.set(lime)
    const light = lamp(fly,-.54,.78,.22,lime), motes = cloud(fly,45,lime,true)
    motes.material.transparent = true
    motes.material.depthWrite = false
    motes.material.blending = T.AdditiveBlending
    let phase = 0, oxygen = .75
    return {view:[3.25,2.28,.76,.32,.48],darkStage:true,update(dt,t,s) {
      phase += dt*s.tempo*.093
      oxygen = approach(oxygen,s.oxygen/100,dt)
      const flash = oxygen*(.04+.96*(.5+.5*sin(phase))**3)
      fly.position.y = .065*sin(t*2.3)
      wings.forEach((wing,i)=>{
        const flap = .16*sin(t*16)
        wing.rotation.x = angles[i]+(i ? -flap : flap)
        wing.position.y = 1.12+.32*flap
      })
      lantern.emissiveIntensity = 3*flash
      light.intensity = 1.28*flash
      motes.material.opacity = .7*sqrt(flash)
      motes.draw((dot,i)=>{
        const a = i*2.4+t*.43, r = .31+.15*(i%6)/5
        dot.position.set(-.54+r*cos(a),.84+.32*sin(i+t),r*sin(a))
        dot.scale.setScalar(.018*flash*(1+.6*sin(i+4*t)))
      })
    }}
  },

  black_powder(root,node) {
    const pile = node('MixPile'), size = pile.scale.clone(), orb = node('SparkOrb')
    paint(orb,0xffcf57).emissive.set(0xffae27)
    const glow = lamp(root,0,.86,.35,0xff9c27)
    const fountain = add(root,new T.Group(),0,.62,.35)
    const gold = sparks(fountain,130,0,1.55,.88), amber = sparks(fountain,94,0,1.15,1.18)
    let age = 3, mix = .7
    return {view:[3.1,2.88,.94,.22,.49],darkStage:true,
      action(key){if (key==='spark') age=0},
      update(dt,t,s) {
        mix = approach(mix,s.mix/100,dt)
        pile.scale.copy(size).multiplyScalar(sqrt(mix))
        age += dt
        const burst = age>=2.2 ? 0 : mix*clamp(age*12)*clamp((2.2-age)*1.7)
        orb.visible = burst>0
        orb.scale.setScalar(.14*burst*(1+.22*sin(age*29)))
        orb.material.emissiveIntensity = 6*burst
        glow.intensity = burst*(3+cos(age*29))
        gold(age*1.45,0xffdc52,burst)
        amber(age*1.82,0xff7715,burst)
      }}
  },

  lavoisier_oxygen(root,node) {
    const sample = node('MetalSample'), metal = paint(sample,0x9ea8b4)
    const grey = metal.color.clone(), oxide = color(0x852818)
    metal.emissive.set(0xff410d)
    const beam = node('ScaleBeam'), water = node('WaterLevel')
    // Keep the trough surface fixed and confine the rise to the jar bore.
    const pool = water.clone()
    root.add(pool)
    paint(pool,0x39abef,.45)
    paint(water,0x279cff,.48)
    water.scale.x = water.scale.z = .36
    paint(node('BellJar'),0xb5ecff,.16)
    paint(node('BellDome'),0xb5ecff,.16)
    const pans = ['Left','Right'].map((side,i)=>{
      const pan = node('Pan'+side), weight = node(i ? 'WeightBlock' : 'WeightSealed')
      const wire = add(root,new T.Mesh(new T.CylinderGeometry(.009,.009,.4,8)),pan.position.x,.87,-.07)
      wire.rotation.x = .38
      paint(wire,0xb99142)
      return [pan,weight,wire].map(part=>[part,part.position.y])
    })
    const oxygen = cloud(root,42,0x22cafa)
    let heat = 0
    return {view:[3,2.16,.67,.12,.24],update(dt,t,s) {
      heat = approach(heat,s.heat/100,dt,5)
      metal.color.lerpColors(grey,oxide,heat)
      metal.emissiveIntensity = 5*heat*(1-heat)
      water.position.y = .26+.086*heat
      water.scale.y = .48+.516*heat
      beam.rotation.z = .055*sin(12*t)*Math.abs(s.heat/100-heat)
      oxygen.draw((dot,i)=>{
        const f = (i*.754877+t*.19)%1, a = i*2.4+t*.45, r = .17+.14*(i%7)/6
        const caught = clamp(heat*5-i/42*4)
        dot.position.set(-.54+r*cos(a),.53+.59*f,r*sin(a)).lerp(sample.position,caught)
        dot.scale.setScalar(.025*(1-caught))
      })
    }}
  },

  mendeleev_table(root,node) {
    const tiles = ['Pred_Ga','Pred_Ge'].map((name,i)=>{
      const tile = node(name), slot = node(i ? 'Slot_2_4' : 'Slot_1_2')
      paint(slot,0x66401e).emissive.set(0xffbd26)
      return {tile,slot,start:tile.position.clone()}
    })
    const glitter = cloud(root,36,0xffc42d,true)
    let progress = 0, selected, age = 1
    return {view:[3.08,2.34,.86,.38,.23],update(dt,t,s) {
      const index = +(s.element==='ge')
      if (selected!==index) {
        selected = index
        progress = 0
        age = 1
      }
      const previous = progress
      progress = approach(progress,s.snap/100,dt)
      if (previous<1 && progress===1) age=0
      age += dt
      tiles.forEach(({tile,slot,start},i)=>{
        tile.visible = i===index
        slot.material.emissiveIntensity = tile.visible ? 1+.5*sin(t*4) : 0
        tile.position.lerpVectors(start,slot.position,progress)
        tile.position.y += .06*sin(2*t)*(1-progress)
      })
      glitter.draw((dot,i)=>{
        const r = .16+age*.4
        dot.position.copy(tiles[index].slot.position)
        dot.position.x += r*cos(i*2.4)
        dot.position.y += r*sin(i*2.4)
        dot.position.z += .12
        dot.scale.setScalar(.032*clamp(1-age))
      })
    }}
  },

  sugar_dissolve(root,node) {
    const cube = node('SugarCube'), size = cube.scale.clone(), start = cube.position.clone()
    const spoon = add(root,new T.Group())
    const handle = node('SpoonHandle'), bowl = node('SpoonBowl')
    spoon.add(handle,bowl)
    // Aim the lower end at the bowl and keep both clear of the glass.
    bowl.position.x = .29
    handle.position.x = .36
    handle.rotation.z = -Math.atan2(handle.position.x-bowl.position.x,handle.position.y-bowl.position.y)
    paint(node('Beaker'),0xc6edff,.14)
    paint(node('WaterVol'),0x41b4fd,.34)
    const sugar = cloud(root,120,0xffffff,true)
    let stir = 0, dissolved = 0, jiggle = 0
    return {view:[2.46,2.27,.76,.26,.42],update(dt,t,s) {
      stir = approach(stir,s.stir/100,dt)
      const warmth = (s.temp-10)/70
      dissolved = approach(dissolved,clamp(s.stir/100*(.45+.55*warmth)),dt)
      spoon.rotation.y += dt*stir*5
      cube.scale.copy(size).multiplyScalar(Math.cbrt(1-dissolved))
      cube.position.y = .15+cube.scale.y
      cube.visible = dissolved<1
      jiggle += dt*(2+warmth*10)
      sugar.draw((dot,i)=>{
        const f = clamp((dissolved-i/120)*12), a = i*2.4-spoon.rotation.y*.63
        const r = .46*sqrt((i*.7549)%1)+.014*cos(i+jiggle)
        dot.position.set(r*cos(a),.19+.72*((i*.56984)%1)+.016*sin(jiggle+i),r*sin(a))
        dot.position.lerpVectors(start,dot.position,f)
        dot.scale.setScalar(.015*f)
      })
    }}
  },

  density_rainbow(root,node) {
    const layers = ['Honey','Soap','Water','Oil','Alcohol'].map(name=>node('Layer_'+name))
    for (const layer of layers) {
      for (const mesh of layer.children) {
        // Composite the liquids over the transparent glass foot at every viewing angle.
        mesh.renderOrder=1
        mesh.material=new T.MeshPhongMaterial({color:mesh.material.color,transparent:true,
          emissive:mesh.material.color,emissiveIntensity:.38,shininess:55,specular:0x555555,toneMapped:false})
      }
    }
    const drop = node('DropObject')
    const objects = {grape:[node('Grape'),.69],lego:[node('Brick'),.97],
      cork:[node('Cork'),1.57],bolt:[node('Nut'),.25]}
    // Keep enlarged dry samples by the glass for comparison.
    for (const [key,x] of [['grape',-.882],['cork',.882]]) {
      const sample=add(root,objects[key][0].clone(),x,.363,0)
      sample.scale.setScalar(1.68)
    }
    for (const [part] of Object.values(objects)) drop.add(part)
    // Stand the nut on a hex face at the inner floor, keeping the drop pivot unchanged.
    const [nut,nutHeight]=objects.bolt
    nut.rotation.x=PI/2
    const floor=.135
    nut.position.set(0,floor+.146*cos(PI/6)-nutHeight,.085)
    const shadow=add(root,new T.Mesh(new T.CircleGeometry(1,24),
      new T.MeshBasicMaterial({color:0x321909,transparent:true})),0,floor+.001,.12+nut.position.z)
    shadow.rotation.x=-PI/2
    shadow.scale.set(.146,.105,1)
    root.traverse(o=>{
      if (o.material?.transparent) {
        o.material.depthWrite=false
        o.material.side=T.FrontSide
      }
    })
    let selected, height, swirl = 0
    return {studio:true,view:[3.22,2.73,.8,-.165,.165],update(dt,t,s) {
      const [object,target] = objects[s.object]
      if (selected!==object) {
        selected = object
        height = 2
        for (const part of drop.children) part.visible = part===object
      }
      swirl = approach(swirl,1-s.settle/100,dt)
      height = approach(height,target,dt,object===nut ? 6 : 3.8)
      const y=height+.04*swirl*sin(t*3)
      drop.position.set(.08*swirl*cos(3*t),object===nut ? Math.max(nutHeight,y) : y,.12)
      shadow.visible=object===nut && y<nutHeight+.08
      shadow.position.x=drop.position.x
      shadow.material.opacity=.85*clamp(1-(y-nutHeight)/.08)
      layers.forEach((layer,i)=>{
        layer.rotation.z = .11*swirl*sin(t*3+i)
        layer.rotation.x = .09*swirl*cos(t*3+i)
        layer.scale.y = 1+.32*swirl
        for (const mesh of layer.children) {
          mesh.material.opacity = (i===0 ? .64 : .54)-.25*swirl
        }
      })
    }}
  },

  lemon_battery(root,node) {
    const fruit=node('Fruit'), socket=node('BulbSocket'), bulb=node('LEDBulb').material
    bulb.emissive.set(0xffc72e)
    const light = lamp(root,0,.91,-.29,0xffda37)
    const halo = add(root,new T.Sprite(new T.SpriteMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffad0d
    })),0,.85,-.39)
    const glow=new Uint8Array(64*64*4)
    for (let i=0;i<4096;i++) {
      const r=Math.hypot(i%64-32,Math.floor(i/64)-32)/32
      glow.set([255,255,255,255*Math.max(0,1-r)**2],4*i)
    }
    halo.material.map=new T.DataTexture(glow,64,64)
    halo.material.map.needsUpdate=true
    const fruits=[]
    const cells=series(4,i=>{
      const cell=node('Lemon_'+(i+1))
      const lemon=add(cell,i ? fruit.clone() : fruit)
      fruits.push(lemon)
      lemon.rotation.x=-.07
      const shadow=add(cell,new T.Mesh(new T.PlaneGeometry(.9,.9),new T.MeshBasicMaterial({
        map:halo.material.map,color:0x240d02,transparent:true,depthWrite:false
      })),0,-.313,0)
      shadow.rotation.x=-PI/2
      return cell
    })
    const leads = [0xb41919,0x243848].map(color=>
      new T.MeshStandardMaterial({color,roughness:.32}))
    let wires=[], count, brightness=.2, phase=0
    function wire(a,b,rise,material) {
      const mid = vec().lerpVectors(a,b,.5)
      mid.y = Math.max(a.y,b.y)+rise
      if (rise<.2) {
        mid.z+=.28
        mid.y-=.21
      }
      const path = new T.CatmullRomCurve3([a,a.clone().add(vec(0,.078,0)),mid,
        b.clone().add(vec(0,.078,0)),b])
      const tube = add(root,new T.Mesh(new T.TubeGeometry(path,48,.018,8),material))
      const electrons = cloud(tube,5,0xffff51,true)
      wires.push({tube,path,electrons})
    }
    function connect(n) {
      for (const {tube,electrons} of wires) {
        root.remove(tube)
        tube.geometry.dispose()
        electrons.mesh.dispose()
        electrons.mesh.geometry.dispose()
        electrons.material.dispose()
      }
      wires=[]
      const terminal=(cell,sign)=>cell.position.clone().add(vec(.139*sign,.636,0))
      cells.forEach((cell,i)=>{
        cell.visible=i<n
        const x=(i-(n-1)/2)*(n===2 ? 1.03 : .733)
        cell.position.set(x,.566,.49-.38*x*x)
        fruits[i].rotation.y=x<0 ? -.77 : .77
        if (i && i<n) wire(terminal(cells[i-1],1),terminal(cell,-1),.11,leads[1])
      })
      // Electron flow along each lead is from zinc towards copper.
      wire(socket.position.clone().add(vec(-.265,.26,0)),terminal(cells[0],-1),.29,leads[0])
      wire(terminal(cells[n-1],1),socket.position.clone().add(vec(.265,.26,0)),.29,leads[1])
    }
    return {studio:true,view:[3.96,2.83,.58,-.04,.63],update(dt,t,s) {
      if (count!==s.lemons) {
        count=s.lemons
        connect(count)
      }
      brightness = approach(brightness,[0,.025,.23,.64,1][count],dt)
      phase += dt*(.23+.34*brightness)
      for (const {path,electrons} of wires) electrons.draw((dot,i)=>{
        path.getPointAt((phase+i/5)%1,dot.position)
        dot.scale.setScalar(.026)
      })
      halo.material.opacity=brightness
      halo.scale.setScalar(.5+.75*brightness)
      bulb.emissiveIntensity = brightness*5
      light.intensity = brightness**2*1.8
    }}
  },

  photosynthesis_leaf(root,node) {
    const sun = node('SunOrb'), leaf = node('MainLeaf'), pool = node('WaterPool')
    const sugar = node('SugarOutput'), size = sugar.scale.clone()
    paint(sun,0xd49518).emissive.set(0xffb80e)
    const glow = lamp(root,-.59,1.44,-.18,0xffd04a)
    const rays = cloud(root,42,0xffc518,true), drops = cloud(root,10,0x008eff)
    const bubbles = cloud(root,34,0x90faff)
    bubbles.material.emissive.set(0x32bacd)
    let light = .7, food = 0
    return {view:[3,2.65,.9,.19,.36],update(dt,t,s) {
      light = approach(light,s.sunlight/100,dt)
      food = approach(food,s.water && s.sunlight>10 ? light : 0,dt,4)
      sun.material.emissiveIntensity = light*3
      glow.intensity = light*.81
      pool.visible = drops.mesh.visible = s.water
      sugar.visible = food>0
      sugar.scale.copy(size).multiplyScalar(sqrt(food)*(1.42+.12*sin(5*t)))
      rays.draw((dot,i)=>{
        const f = (t*.76+i*.618)%1
        dot.position.lerpVectors(sun.position,leaf.position,f)
        dot.position.x += .49*f*cos(i)
        dot.position.z += .24*f*sin(i)
        dot.scale.setScalar(.028*light*sin(PI*f))
      })
      drops.draw((dot,i)=>{
        const f = (t*.6+i/10)%1
        dot.position.set(-.55+.06*cos(i),.5+.46*f,.055)
        dot.scale.set(.024,.037,.024)
      })
      bubbles.draw((dot,i)=>{
        const f = (t*.54+i*.618)%1
        dot.position.set(.47+.46*cos(i)+.035*sin(t*5+i),1.04+.81*f,.22*sin(i))
        dot.scale.setScalar(.043*sqrt(food)*sin(PI*f))
      })
    }}
  },

  oil_water_emulsion(root,node) {
    const jar = add(root,new T.Group())
    const water = node('WaterLayer'), oil = node('OilLayer'), yolk = node('YolkDrop')
    const size = yolk.scale.clone()
    paint(node('JarBody'),0xc3ecff,.15)
    jar.add(node('JarBody'),node('JarLid'),water,oil,yolk)
    const blue = color(0x389ee8), cream = color(0xffdc89)
    paint(water,blue,.38)
    paint(oil,0xffb600,.64)
    const drops = cloud(jar,135,0xffb317)
    let shake = 0, mixed = 0, phase = 0
    return {view:[2.52,2.16,.66,.24,.31],update(dt,t,s) {
      shake = approach(shake,s.shake/100,dt)
      // Keep the dispersed fraction after shaking only with an emulsifier.
      const target = s.emulsifier ? Math.max(mixed,shake) : shake
      mixed = approach(mixed,target,dt,target<mixed ? 1.6 : 7)
      phase += dt*(.12+shake*4)
      jar.rotation.z = .055*shake*sin(t*17)
      jar.position.x = .058*shake*cos(t*17)
      yolk.visible = s.emulsifier && mixed<1
      yolk.scale.copy(size).multiplyScalar(1-mixed)
      oil.visible = mixed<1
      oil.scale.y = .42*(1-mixed)
      oil.position.y = .83+.21*mixed
      water.scale.y = .42*(1+.42/.46*mixed)
      water.position.y = .38+.21*mixed
      water.material.color.lerpColors(blue,cream,s.emulsifier ? mixed : 0)
      drops.draw((dot,i)=>{
        const a = i*2.4+phase*(1+.08*(i%7)), r = .37*sqrt(i/135)
        const f = clamp(mixed*1.25-(i%9)*.03)
        const surface = .61+.42*mixed
        const depth = .08+.69*((i*.754877)%1)+.028*sin(phase+i)
        dot.position.set(r*cos(a),surface-mixed*depth,r*sin(a))
        dot.scale.setScalar(f*(s.emulsifier ? .024 : .038))
      })
    }}
  },

  water_lego(root,node) {
    const centre = node('Atom_O')
    const sides = [node('Atom_H1'),node('Atom_H2')]
    const bonds = [node('Bond_1'),node('Bond_2')]
    const delta = vec(), target = vec()
    let split = false, gap = 0
    return {view:[3.65,2.35,.8,.12,.21],
      action(key) { split = key==='snap' && !split },
      update(dt,t,s) {
        gap = damp(gap,+split,8,dt)
        const water = s.molecule==='H2O', pair = s.molecule==='O2'
        const angle = water ? 52.25*PI/180 : PI/2
        const distance = (pair ? 1 : water ? .78 : .94)+gap*.42
        centre.position.lerp(target.set(pair ? distance/2 : 0,water ? 1.13 : .87,0),1-Math.exp(-10*dt))
        centre.material.color.set(s.molecule==='CO2' ? 0x323542 : 0xee3736)
        sides.forEach((atom,i)=>{
          const bond = bonds[i]
          atom.visible = !pair || !i
          atom.material.color.set(water ? 0xf5faff : 0xee3736)
          atom.scale.setScalar(water ? .26 : .37)
          target.set((i*2-1)*distance*sin(angle),-distance*cos(angle),0).add(centre.position)
          atom.position.lerp(target,1-Math.exp(-10*dt))
          delta.subVectors(atom.position,centre.position)
          bond.visible = atom.visible && gap<.96
          bond.position.lerpVectors(centre.position,atom.position,.5)
          bond.scale.set(.28*(1-gap),delta.length()/2,.28*(1-gap))
          bond.quaternion.setFromUnitVectors(up,delta.normalize())
        })
      }}
  },

  periodic_explorer(root,node) {
    const model = node('AtomModel'), cube = paint(node('ElementCube'),0xffffff)
    const nucleus = paint(node('Nucleus'),0xffffff)
    const elements = {
      He:[0x40cfff,[2]], C:[0x798bb7,[2,4]], O:[0xff5050,[2,6]],
      Na:[0xbd79ff,[2,8,1]], Fe:[0xe78757,[2,8,14,2]], Au:[0xffba20,[2,8,18,32,18,1]]
    }
    const shells = series(6,i=>i<2 ? node('Shell'+(i+1)) : add(model,node('Shell1').clone()))
    const electrons = [node('Electron1'),node('Electron2')]
    const dots = cloud(model,77,0xffffff,true)
    const pos = vec(), matrix = new T.Matrix4()
    let phase = 0
    return {view:[2.85,2.8,1.04,.18,.46], update(dt,t,s) {
      const [hex,counts] = elements[s.element]
      cube.color.set(hex)
      nucleus.color.set(hex)
      dots.material.color.set(hex)
      phase += dt*(1+counts.length*.19+(counts[1] || 0)*.02)
      let j = 0
      shells.forEach((shell,i)=>{
        shell.visible = i<counts.length
        if (!shell.visible) return
        const radius = .34+.62*(i+1)/counts.length
        shell.scale.setScalar(radius+.02)
        shell.rotation.set(.58+i*.17,0,(i%2 ? -1 : 1)*.23)
        for (let k=0;k<counts[i];k++,j++) {
          const a = turn*k/counts[i]+phase/(1+i*.4)
          pos.set(radius*cos(a),0,radius*sin(a)).applyQuaternion(shell.quaternion)
          if (j<2) {
            const e = electrons[j]
            e.position.copy(pos)
            e.scale.setScalar(counts.length>3 ? .037 : .067)
            e.material.emissive.set(hex)
          } else dots.mesh.setMatrixAt(j-2,matrix.makeScale(.034,.034,.034).setPosition(pos))
        }
      })
      dots.mesh.count = j-2
      dots.mesh.instanceMatrix.needsUpdate = true
    }}
  },

  states_molecules(root,node) {
    const disc = node('HeaterDisc').material
    const chamber = node('GlassChamber')
    const oxygen = cloud(root,36,0xe83835), hydrogen = cloud(root,72,0xf8fdff)
    const centres = series(36,()=>vec()), target = vec()
    let phase = 0
    return {view:[2.45,2.55,.94],update(dt,t,{temperature:c}) {
      const ice = c<0, gas = c>=100
      phase += dt*(gas ? 2.8 : .65+c*.006)
      disc.emissiveIntensity = clamp(c/100)*1.6
      oxygen.draw((dot,i)=>{
        const layer = Math.floor(i/12)
        const a = i*PI/3+(i%12<6 ? 0 : PI/6)
        const r = i%12<6 ? .245 : .49
        if (ice) target.set(r*cos(a),-.48+layer*.32+.01*sin(i+t*17),r*sin(a))
        else {
          const angle = a+phase*(i%2 ? 1 : -.7)+layer
          const radius = r+.055*sin(i+phase*2)
          const y = gas ? ((phase*(1+i%4*.1)+i*.618)%1-.5)*1.32 : -.33+.27*sin(i*4+phase*1.7)
          target.set(radius*cos(angle),y,radius*sin(angle))
        }
        target.add(chamber.position)
        centres[i].lerp(target,dt && !gas ? 1-Math.exp(-dt*9) : 1)
        dot.position.copy(centres[i])
        dot.scale.setScalar(.064)
      })
      hydrogen.draw((dot,i)=>{
        const j = i>>1, a = j+(ice ? 0 : phase*2)+(i%2 ? 1 : -1)*52.25*PI/180
        dot.position.set(.083*cos(a),.083*sin(a),0).add(centres[j])
        dot.scale.setScalar(.039)
      })
    }}
  },

  cabbage_ph(root,node) {
    const red = color(0xf51042), purple = color(0x8420d5), green = color(0x00c67d)
    paint(node('Liquid_1'),red,.92)
    paint(node('Liquid_3'),green,.92)
    const middle = paint(node('Liquid_2'),purple,.92), pipette = node('Dropper')
    const drop = ball(root,.061,0xffffff), blue = color(0x215def)
    const target = color(0)
    let time = 0
    return {view:[3.64,2.65,.96],action(){time=0},update(dt,t,{ph}) {
      time += dt
      const f = time%1.6
      pipette.position.y = 1.55-.22*sin(PI*f/1.6)
      drop.visible = f>.42 && f<1.02
      drop.position.y = pipette.position.y-.35-.49*((f-.42)/.6)**2
      if (ph<7) target.lerpColors(red,purple,(ph-2)/5)
      else if (ph<9) target.lerpColors(purple,blue,(ph-7)/2)
      else target.lerpColors(blue,green,(ph-9)/3)
      drop.material.color.copy(target)
      middle.color.lerp(target,1-Math.exp(-dt*5))
    }}
  },

  iodine_starch(root,node) {
    const spot = node('IodineSpot'), bottle = node('AmberBottle')
    const stain = paint(spot,0xb5620c), drop = ball(root,.072,0xab5108)
    let age = -1
    return {view:[3.25,2.35,.52,.15,.8],action(key){if(key==='drop') age=0},
      update(dt,t,s) {
        if (age>=0) age+=dt
        const f = clamp(age/.76)
        drop.visible = age>=0 && f<1
        drop.position.lerpVectors(bottle.position,spot.position,f)
        drop.position.y += .55*(1-f)+.48*sin(PI*f)
        spot.visible = f===1
        spot.scale.setScalar(.32*sqrt(clamp((age-.76)*2)))
        stain.color.lerpColors(amber,indigo,s.starch ? clamp((age-.76)*2.7) : 0)
      }}
  },

  flame_test(root,node) {
    const salts = {Na:0xffbd05,Cu:0x00fc83,Sr:0xff1543,K:0xc081ff}
    const flame = node('FlameMesh'), loop = node('WireLoop')
    const mat = paint(flame,0xffffff,.94), glow = lamp(root,0,1.4,.16,0xffffff)
    const burst = sparks(root,82,1.42,1.05,.87)
    mat.toneMapped = false
    let age = 0
    return {view:[2.9,3,1.14,.18,.24],darkStage:true,action(){age=0},update(dt,t,s) {
      age+=dt
      const hex = salts[s.salt]
      loop.position.y = 1.29+.6*Math.exp(-age*4)
      mat.color.set(hex).multiplyScalar(.24)
      mat.emissive.set(hex).multiplyScalar(.81)
      flame.scale.y = .36+.03*sin(t*19)
      glow.color.set(hex)
      glow.intensity = .8+.14*sin(t*13)
      burst(t,hex,1)
    }}
  },

  soda_volcano(root,node) {
    const cap = node('FoamCap'), rim = node('CraterRim'), cone = node('VolcanoCone')
    const bubbles = cloud(root,180,0xff5722), fizz = cloud(root,72,0xffecb5,true)
    let age = 10
    return {view:[3.3,3.2,1.26,.23,.22],action(key){if(key==='erupt') age=0},
      update(dt,t,{vinegar}) {
        age+=dt
        const k = vinegar/100, power = clamp(age*5)*clamp(4-age)*sqrt(k)
        cap.scale.setScalar(.29*power*(1+.12*sin(age*20)))
        bubbles.draw((dot,i)=>{
          const f = (age*.76+i*.618)%1, a = i*2.4
          const slide = clamp((f-.42)/.58)
          const r = .08+.18*clamp(f/.42)+cone.scale.x*.82*slide
          const y = rim.position.y+power*sin(PI*clamp(f/.42))*(.4+.075*(i%9))-slide*1.13
          dot.position.set(r*cos(a),y,r*sin(a))
          dot.scale.setScalar((.065+i%5*.017)*power*clamp((age*.76-f)*12))
        })
        fizz.draw((dot,i)=>{
          const f = (age*1.25+i*.618)%1
          dot.position.set(f*cos(i)*.66,1.44+f*power*1.09,f*sin(i)*.66)
          dot.scale.setScalar(.037*power*sin(f*PI))
        })
      }}
  },

  elephant_toothpaste(root,node) {
    const neck = node('FlaskNeck'), liquid = node('FlaskLiquid'), plume = node('FoamPlume')
    const stripes = [cloud(root,56,0xfff4dc),cloud(root,56,0x28c6ba)]
    const mist = cloud(root,45,0xfff5dc,true)
    mist.material.transparent = true
    mist.material.opacity = .43
    let age = 9
    return {view:[3.1,4.55,2,.16,.14],action(key){if(key==='yeast') age=0},
      update(dt,t,{speed}) {
        age+=dt*(.36+speed/80)
        const k = clamp(age*1.6)*clamp((6-age)/2)
        plume.scale.setScalar(.34*k)
        liquid.scale.y = .56-.23*k
        liquid.position.y = .34-.09*k
        stripes.forEach((stripe,j)=>stripe.draw((dot,i)=>{
          const f = i/56, a = f*turn*2.5-age*5+PI*j
          dot.position.set(.13*cos(a)+.13*f*sin(age*3+f*4),neck.position.y+.24+2.04*f*k,.13*sin(a))
          dot.scale.setScalar((.19+.036*sin(i*23+age*6))*sqrt(k))
        }))
        mist.draw((dot,i)=>{
          const f = (age*.68+i*.618)%1
          dot.position.set((.28+f*.33)*cos(i),1.56+k*(1.65+f*.89),.35*sin(i))
          dot.scale.setScalar(.046*k*sin(f*PI))
        })
      }}
  },

  coke_mentos(root,node) {
    const stack = node('MentosStack'), neck = node('BottleNeck')
    const cola = cloud(root,150,0x9a4d26), froth = cloud(root,110,0xffdea2)
    let age = -1
    return {view:[3,4.75,2.06,.16,.14],action(){age=0},update(dt) {
      if (age>=0) age+=dt
      stack.position.y = 2.05-.76*clamp(age/.5)**2
      stack.visible = age<.5
      const k = clamp((age-.46)*4)*clamp((4.6-age)/2)
      ;[cola,froth].forEach((spray,j)=>spray.draw((dot,i)=>{
        const f = ((age+1)*(1+i%5*.035)+i*.618)%1
        const r = .055+f*f*(.43+i%8*.115)
        dot.position.set(r*sin(i*2.4),neck.position.y+.08+k*f*(9-10.55*f)*(1-i%7*.06),r*cos(i*2.4))
        dot.scale.setScalar(k*(j ? .023 : .052)*(1+i%4*.27)*sin(PI*f)**.35)
      }))
    }}
  },

  fire_triangle(root,node) {
    const wood = node('FuelWood'), flame = node('Flame'), dome = node('OxygenDome')
    const embers = sparks(root,52,.75,1,.42), glow = lamp(root,0,.67,.2,0xff7a1c)
    let size = 1
    return {view:[2.94,2.87,1.02],darkStage:true,update(dt,t,s) {
      wood.visible = s.fuel
      dome.position.y = damp(dome.position.y,s.oxygen ? 2.55 : .14,5,dt)
      dome.visible = dome.position.y<2.45
      size = damp(size,s.fuel && s.oxygen && s.heat ? 1 : 0,9,dt)
      flame.visible = size>.015
      flame.scale.setScalar(size*(1+.055*sin(t*18)))
      glow.intensity = size*1.25
      embers(t,0xffad41,flame.visible ? size : 0)
    }}
  },

  candle_jar(root,node) {
    const jar = node('GlassJar'), flame = node('Flame'), pool = node('WaterPool')
    const glow = lamp(root,0,1,.12,0xffa331)
    const ring = add(root,new T.Mesh(new T.RingGeometry(.15,.54,48),
      new T.MeshStandardMaterial({color:0x49bce0,side:T.DoubleSide})))
    ring.rotation.x = -PI/2
    let air = 1
    return {view:[2.92,3.36,1.32,.23,.23],darkStage:true,update(dt,t,s) {
      jar.position.y = damp(jar.position.y,.46+s.jarHeight*.012,7,dt)
      air = jar.position.y<.495 ? Math.max(0,air-dt*.37) : damp(air,1,5,dt)
      flame.visible = air>.02
      flame.scale.setScalar(.13*air*(1+.08*sin(t*16)))
      flame.position.y = .85+flame.scale.y
      glow.intensity = .62*air
      ring.position.y = pool.position.y+.041+.083*(1-air)**2
    }}
  },

  salt_crystal(root,node) {
    const group = node('CrystalGroup'), thread = node('String')
    const cubes = cloud(root,14,0xc1e7ff,false,new T.BoxGeometry(1,1,1))
    const stars = cloud(root,14,0xffffff,true)
    let growth = 0
    return {view:[2.78,2.38,.8],update(dt,t,s) {
      growth = damp(growth,(s.days-1)/6,6,dt)
      group.scale.setScalar(.19+.81*growth)
      function place(dot,i) {
        const size = clamp(growth*2-i/14)*(.1+i%4*.018)
        dot.position.set(.33*size*cos(i),thread.position.y-.32+i*.05,.33*size*sin(i))
        dot.rotation.set(i*.7,i,0)
        dot.scale.setScalar(size)
      }
      cubes.draw(place)
      stars.draw((dot,i)=>{
        place(dot,i)
        dot.position.z+=dot.scale.x*.69
        dot.scale.multiplyScalar(.17*Math.max(0,sin(t*4+i))**6)
      })
    }}
  },

  snowflake_hex(root,node) {
    const flake = node('Snowflake'), arms = series(6,i=>node('Arm_'+i))
    const stars = cloud(flake,72,0xbffaff,true)
    let growth = .65, age = 5
    return {view:[2.72,2.72,1.05,.12,.08],darkStage:true,
      action(key){if(key==='pulse') age=0},
      update(dt,t,s) {
        age+=dt
        growth = damp(growth,s.growth/100,6,dt)
        const pulse = sin(PI*clamp(age/1.2))**2
        const radius = growth*(1+.13*pulse)
        flake.rotation.z = .1*sin(t*.65)
        arms.forEach(arm=>arm.scale.setScalar(radius))
        stars.draw((dot,i)=>{
          const a = (i%6)*PI/3, f = 1-Math.floor(i/6)/13
          dot.position.set(radius*f*sin(a),radius*f*cos(a),.074)
          dot.scale.setScalar(radius*(.029*Math.max(0,sin(t*4+i))**4+(i<6 ? pulse*.093 : 0)))
        })
      }}
  },

  diamond_graphite(root,node) {
    const diamond = node('DiamondProp'), pencil = node('PencilProp')
    const cage = add(root,new T.Group(),diamond.position.x,1.58)
    const directions = [vec(1,1,1),vec(1,-1,-1),vec(-1,1,-1),vec(-1,-1,1)]
    const vertices = [vec()]
    for (const d of directions) {
      vertices.push(d.clone().multiplyScalar(.2))
      for (const other of directions) if (d!==other) vertices.push(vec().subVectors(d,other).multiplyScalar(.2))
    }
    lattice(cage,vertices,.2*sqrt(3),0x387eaa)
    const layers = series(3,i=>{
      const sheet = add(root,new T.Group(),.69,1.69+.18*i)
      const sites = []
      for (let j=0;j<7;j++) {
        const a = (j+.5)*PI/3, r = j===6 ? 0 : .19*sqrt(3)
        for (let k=0;k<6;k++) {
          const p = vec(r*cos(a)+.19*cos(k*PI/3),0,r*sin(a)+.19*sin(k*PI/3))
          if (!sites.some(q=>q.distanceTo(p)<.01)) sites.push(p)
        }
      }
      lattice(sheet,sites,.19,0x424355)
      return sheet
    })
    return {view:[3.65,3.3,1.1,.13,.36],update(dt,t,s) {
      const active = s.mode==='diamond'
      diamond.scale.setScalar(active ? 1 : .7)
      pencil.scale.setScalar(active ? .7 : 1)
      cage.visible = active
      cage.rotation.y = t*.48
      layers.forEach((layer,i)=>{
        layer.visible = !active
        layer.position.x = .68+.17*(i-1)*sin(t*2)
      })
    }}
  },

  iron_rust(root,node) {
    const nails = ['Dry','Water','Salt'].map(name=>node('Nail_'+name))
    const silver = color(0xc9d8df), rust = color(0xb04410)
    const metals = nails.map(nail=>paint(nail,silver))
    const flakes = nails.slice(1).map(nail=>cloud(nail,95,0x9d370f,false,new T.DodecahedronGeometry(1)))
    let days = 0
    return {view:[3,2.23,.68,.14,.19],update(dt,t,s) {
      days = damp(days,s.days,6,dt)
      metals.forEach((mat,i)=>{
        const k = clamp(days*[0,.046,.098][i])
        mat.color.lerpColors(silver,rust,k)
        mat.roughness = .23+.73*k
        mat.metalness = .42*(1-k)
        if (i) flakes[i-1].draw((dot,j)=>{
          dot.position.set(.12*cos(j*2.4),-.93+1.84*((j*.618)%1),.12*sin(j*2.4))
          dot.scale.setScalar(clamp(5*(k-j/100))*(.022+.008*(j%6)))
        })
      })
    }}
  },

  soap_oil(root,node) {
    const oil = node('OilDrop'), pump = node('SoapPump'), head = node('PumpHead')
    const drops = series(4,()=>ball(root,.112,0xffad11))
    const heads = cloud(root,40,0x0085fa)
    const tails = cloud(root,40,0xffda18,false,new T.CylinderGeometry(.012,.012,.135,6))
    const axis = vec(), centre = vec()
    let age = 8, stirred = false, mix = 0
    return {view:[3.22,2.45,.4,.12,1.18],action(key) {
      if (key==='stir') stirred=true
      age=0
    },update(dt,t,s) {
      age+=dt
      const amount = s.soapAmount/100
      if (!amount) stirred=false
      mix = damp(mix,stirred ? amount : 0,3,dt)
      pump.scale.y = .39-.045*sin(PI*clamp(age*2))
      head.position.y = .49+pump.scale.y
      oil.scale.setScalar(.38*(1-mix))
      const phase = .24*t+4*clamp(age/2)
      drops.forEach((drop,i)=>{
        const a = i*PI/2+phase
        drop.position.set(oil.position.x+.45*mix*cos(a),.48+.03*sin(t*2+i),.45*mix*sin(a))
        drop.scale.setScalar(mix)
      })
      function place(dot,i,tail) {
        const a = i%10*turn/10+phase, b = Math.floor(i/10)
        axis.set(cos(a),.32+.19*sin(t+i),sin(a)).normalize()
        centre.lerpVectors(oil.position,drops[b].position,mix)
        const distance = lerp(.53+.21*(1-amount),.218,mix)
        dot.position.copy(centre).addScaledVector(axis,distance-(tail ? .075 : 0))
        dot.quaternion.setFromUnitVectors(up,axis)
        dot.scale.setScalar(i<40*amount ? tail ? 1 : .042 : 0)
      }
      heads.draw((dot,i)=>place(dot,i,false))
      tails.draw((dot,i)=>place(dot,i,true))
    }}
  },

  glow_stick(root,node) {
    const stick = node('GlowStick'), vial = node('InnerVial'), tube = node('OuterTube')
    const liquid = node('GlowLiquid').material
    const glow = lamp(stick,0,.25,.23,0xffffff)
    const dust = cloud(stick,96,0xffffff,true)
    const palette = {green:0x1cff64,cyan:0x02ecff,pink:0xff1996}
    const pieces = [-1,1].map(sign=>{
      const piece = add(stick,vial.clone(),.37*sign)
      piece.scale.y *= .49
      piece.rotation.z += sign*.15
      return piece
    })
    let age = 5
    return {view:[3.24,2,.75,.16,.2],darkStage:true,action(key){if(key==='snap') age=0},
      update(dt,t,s) {
        age+=dt
        const k = s.snap ? clamp(age*1.36) : 0, hex = palette[s.color]
        stick.rotation.z = s.snap ? .24*sin(age*28)*Math.exp(-age*3) : 0
        vial.visible = !s.snap
        pieces.forEach(piece=>piece.visible=s.snap && k<1)
        tube.material.depthWrite = false
        liquid.opacity = .19+.63*k
        liquid.color.set(hex)
        liquid.emissive.set(hex)
        liquid.emissiveIntensity = k*2
        glow.color.set(hex)
        glow.intensity = 1.2*k
        dust.material.color.set(hex).lerp(white,.57)
        dust.draw((dot,i)=>{
          const a = i+t*3
          dot.position.set(1.88*((i*.618+t*.18)%1-.5),.195*cos(a),.195*sin(a))
          dot.scale.setScalar(k*(.017+.012*sin(i+t*6)))
        })
      }}
  },

  radium_curie(root,node) {
    const sample = node('RadiumSample'), vial = node('VialGlass')
    const glow = lamp(root,vial.position.x,sample.position.y,.24,0x29ffd9)
    glow.intensity = .28
    paint(sample,0x1bbda7).emissive.set(0x00ffd9)
    const halo = add(root,new T.Sprite(new T.SpriteMaterial({
      map:softDisc(),color:0x38ffda,transparent:true,depthWrite:false,blending:T.AdditiveBlending
    })),vial.position.x,sample.position.y,.25)
    halo.scale.setScalar(1.52)
    let lights, darkness = .3
    return {view:[3.32,2.15,.6,.21,.33],darkStage:true,update(dt,t,s) {
      const studio = root.parent
      lights ??= studio.children.filter(o=>o.isLight).map(o=>[o,o.intensity])
      darkness = damp(darkness,s.roomDarkness/100,6,dt)
      for (const [light,intensity] of lights) light.intensity = intensity*(1.68-1.65*darkness)
      studio.background.lerpColors(day,night,darkness)
      halo.material.opacity = .13+darkness*.65
    }}
  }
}

const white = color(0xffffff), day = color(0xd7d6de), night = color(0x03071b)

function softDisc() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'white')
  gradient.addColorStop(.4,'#ffffff66')
  gradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}

function lattice(parent,sites,length,hex) {
  const atoms = cloud(parent,sites.length,hex)
  atoms.draw((dot,i)=>{
    dot.position.copy(sites[i])
    dot.scale.setScalar(length*.24)
  })
  const pairs = []
  sites.forEach((p,i)=>{
    for (const q of sites.slice(i+1)) if (Math.abs(p.distanceTo(q)-length)<.001) pairs.push([p,q])
  })
  const rods = cloud(parent,pairs.length,0x92a8c2,false,new T.CylinderGeometry(.017,.017,length,8))
  rods.draw((dot,i)=>{
    const [p,q] = pairs[i]
    dot.position.lerpVectors(p,q,.5)
    dot.quaternion.setFromUnitVectors(up,vec().subVectors(q,p).normalize())
  })
}

export function chemistryScene(id,root) {
  return scenes[id](root,name=>findNode(root,name))
}
