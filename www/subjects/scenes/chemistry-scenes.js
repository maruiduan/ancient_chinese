import * as T from '/shared/three/three.module.js'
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

const scenes = {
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
