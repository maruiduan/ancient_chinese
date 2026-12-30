import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { unlockAudio } from '../stars.js'

const {clamp}=T.MathUtils
const vec=(...args)=>new T.Vector3(...args)
const half=1.06, side=.34, inset=.94
const up=vec(0,1,0)

// Each bar is represented by two opposite poles just inside its ends.
// The same softened inverse-square law drives motion, needles and streamlines.
function field(poles,p,out) {
  out.set(0,0,0)
  for(const {point,q} of poles) {
    const x=p.x-point.x,y=p.y-point.y,z=p.z-point.z
    const strength=q/(x*x+y*y+z*z+.002)**1.5
    out.x+=x*strength
    out.y+=y*strength
    out.z+=z*strength
  }
  return out
}

function fieldDisplay(root,poles) {
  const display=new T.Group()
  display.name='Field'
  root.add(display)
  // Trace from N in a fan of planes above the bench. Reuse the same
  // vertex buffers as the field changes, including during a drag.
  const steps=128, seeds=[]
  for(const pole of poles) if(pole.q>0) {
    for(const angle of [21,44,65,82,99,109,122,136]) {
      for(const roll of [0,Math.PI]) seeds.push({pole,angle,roll})
    }
    for(const angle of [55,99,117]) {
      for(const roll of [.6,Math.PI-.6]) seeds.push({pole,angle,roll})
    }
  }
  const sides=5, capacity=steps*seeds.length*sides
  const geo=new T.BufferGeometry()
  const attr=()=>new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  const vertices=attr(), colours=attr(), indices=[]
  geo.setAttribute('position',vertices)
  geo.setAttribute('color',colours)
  for(let i=0;i<capacity-sides;i++) {
    const j=i%sides===sides-1?i+1-sides:i+1
    indices.push(i,j,i+sides,j,j+sides,i+sides)
  }
  geo.setIndex(indices)
  const lines=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}))
  lines.name='FieldLines'
  lines.frustumCulled=false
  display.add(lines)
  const filings=new T.InstancedMesh(new T.BoxGeometry(.075,.012,.018),
    new T.MeshBasicMaterial({color:0x537880}),25*14)
  filings.name='Filings'
  filings.frustumCulled=false
  display.add(filings)

  const path=Array.from({length:steps},()=>vec()), dir=vec(), mid=vec(), u=vec(), v=vec()
  const n=new T.Color(0xff8647), s=new T.Color(0x4fbfff), ivory=new T.Color(0xffe5a1), colour=new T.Color()
  const section=Array.from({length:sides},(_,i)=>[Math.cos(i*2*Math.PI/sides),Math.sin(i*2*Math.PI/sides)])
  const stroke=new T.Object3D()
  let last=''
  return visible=>{
    display.visible=visible
    if(!visible) return
    const key=poles.map(({point:p})=>p.x.toFixed(3)+','+p.z.toFixed(3)).join('/')
    if(last===key) return
    last=key
    let count=0
    for(const {pole,angle,roll} of seeds) {
      const a=angle*Math.PI/180
      path[0].set(pole.end*Math.cos(a),Math.sin(a)*Math.sin(roll),Math.sin(a)*Math.cos(roll))
        .multiplyScalar(.15).add(pole.point)
      let length=1, closed=false
      for(;length<steps;length++) {
        const p=path[length-1]
        field(poles,p,dir).normalize()
        mid.copy(p).addScaledVector(dir,.026)
        const next=path[length].copy(p).addScaledVector(field(poles,mid,dir).normalize(),.052)
        if(Math.abs(next.x)>2.92 || Math.abs(next.z)>1.68 || next.y>1.44) break
        if(poles.some(o=>o.q<0 && next.distanceToSquared(o.point)<.018)) {
          closed=true
          break
        }
      }
      if(!closed || length<3) continue
      // Collapse the end rings to separate neighbouring tubes in one draw.
      u.copy(up)
      for(let i=0;i<length;i++) {
        dir.subVectors(path[Math.min(i+1,length-1)],path[Math.max(0,i-1)]).normalize()
        v.crossVectors(dir,u).normalize()
        u.crossVectors(v,dir)
        const fraction=i/(length-1)
        if(fraction<.5) colour.lerpColors(n,ivory,2*fraction)
        else colour.lerpColors(ivory,s,2*fraction-1)
        const arrow=i-Math.floor(length/2)
        const radius=i===0||i===length-1?0:
          length>26 && arrow>=0 && arrow<2 && roll===0 ? .048-arrow*.019 : .011
        for(const [cos,sin] of section) {
          mid.copy(path[i]).addScaledVector(u,cos*radius).addScaledVector(v,sin*radius)
          vertices.setXYZ(count,mid.x,mid.y,mid.z)
          colours.setXYZ(count++,colour.r,colour.g,colour.b)
        }
      }
    }
    geo.setDrawRange(0,Math.max(0,(count-sides)*6))
    vertices.needsUpdate=colours.needsUpdate=true
    count=0
    for(let i=0;i<25;i++) for(let j=0;j<14;j++) {
      const p=stroke.position.set((i-12)*.215+.04*Math.sin(i*4+j),.015,(j-6.5)*.218+.04*Math.cos(i+j*7))
      field(poles,p,dir)
      stroke.rotation.y=Math.atan2(-dir.z,dir.x)
      stroke.updateMatrix()
      filings.setMatrixAt(count++,stroke.matrix)
    }
    filings.instanceMatrix.needsUpdate=true
  }
}

function clack() {
  const ctx=unlockAudio()
  if(!ctx) return
  const now=ctx.currentTime
  for(const f of [510,1490,2940]) {
    const tone=ctx.createOscillator(), gain=ctx.createGain()
    tone.frequency.setValueAtTime(f,now)
    tone.frequency.exponentialRampToValueAtTime(.58*f,now+.04)
    gain.gain.setValueAtTime(.07,now)
    gain.gain.exponentialRampToValueAtTime(.0001,now+.075)
    tone.connect(gain).connect(ctx.destination)
    tone.start(now)
    tone.stop(now+.08)
  }
}

export function magnet(root,node,state,onChange) {
  const hud={}, poles=[], bars=['A','B'].map(key=>{
    const object=node('Magnet'+key)
    const bar={object,p:object.position,home:object.position.clone(),velocity:vec()}
    for(const q of [1,-1]) {
      const block=node('Pole'+key+(q===1?'N':'S'))
      poles.push({bar,block,point:vec(),q,end:-q})
    }
    return bar
  })
  const [a,b]=bars
  const pairs=poles.slice(0,2).flatMap(l=>poles.slice(2).map(r=>({l,r})))
  const drawField=fieldDisplay(root,poles), delta=vec(), force=vec(), target=vec()
  let held, contact=false, cooldown=0, flippedFor=0
  function locate() {
    for(const pole of poles) {
      pole.end=pole.bar===b && state.flipped?pole.q:-pole.q
      pole.block.position.x=.603*pole.end
      pole.point.copy(pole.bar.p)
      pole.point.x+=inset*pole.end
      pole.point.y=.225
    }
  }
  function constrain(bar) {
    for(const k of ['x','z']) {
      const limit=k==='x'?1.78:1.31
      if(Math.abs(bar.p[k])>limit) {
        bar.p[k]=clamp(bar.p[k],-limit,limit)
        bar.velocity[k]=0
      }
    }
  }
  function collide() {
    const x=2*half-Math.abs(a.p.x-b.p.x), z=2*side-Math.abs(a.p.z-b.p.z)
    const wasTouching=contact
    contact=x>=-.008 && z>=-.008
    if(x<0||z<0) return
    const axis=x<z?'x':'z', sign=a.p[axis]>b.p[axis]?1:-1
    const overlap=Math.min(x,z)
    const share=held===a?0:held===b?1:.5
    a.p[axis]+=sign*overlap*share
    b.p[axis]-=sign*overlap*(1-share)
    // At a table edge the other bar has to absorb the remaining correction.
    constrain(a)
    constrain(b)
    const distance=axis==='x'?2*half:2*side
    const rest=distance-Math.abs(a.p[axis]-b.p[axis])
    if(rest>0) {
      const outer=sign*a.p[axis]>-sign*b.p[axis]?b:a
      outer.p[axis]+=outer===a?sign*rest:-sign*rest
    }
    const speed=(b.velocity[axis]-a.velocity[axis])*sign
    if((speed>.9 || (held && !wasTouching)) && cooldown<=0) {
      clack()
      cooldown=.24
    }
    if(speed<=0) return
    const impulse=speed*(speed>.9?1.32:1)
    a.velocity[axis]+=sign*impulse*share
    b.velocity[axis]-=sign*impulse*(1-share)
  }

  function step(h) {
    cooldown-=h
    locate()
    force.set(0,0,0)
    for(const {l,r} of pairs) {
      delta.subVectors(l.point,r.point)
      force.addScaledVector(delta,7*l.q*r.q/(delta.lengthSq()+.035)**1.5)
    }
    for(const bar of bars) {
      if(held===bar) continue
      const v=bar.velocity
      // Static friction keeps the opening experiment still until disturbed.
      if(flippedFor<=0 && v.lengthSq()<.0001 && force.length()<4.4) { v.setScalar(0); continue }
      v.addScaledVector(force,bar===a?h:-h)
      v.setLength(Math.max(0,v.length()-2.8*h)*Math.exp(-3.4*h))
      bar.p.addScaledVector(v,h)
      constrain(bar)
    }
    flippedFor-=h
    collide()
  }

  const tools=['Compass0','Compass1','Clip0','Clip1','Clip2'].map((name,i)=>{
    const object=node(name), needle=i<2?node('Needle'+i):null
    const radius=needle ? .365 : .31
    const touch=new T.Mesh(new T.CylinderGeometry(radius,radius,.13,20),
      new T.MeshBasicMaterial({visible:false}))
    touch.position.y=.07
    object.add(touch)
    return {object,needle,radius,p:object.position,home:object.position.clone(),key:needle?'compasses':'clips'}
  })
  const clips=tools.filter(tool=>!tool.needle)
  function overlapsBar(bar,x,z,radius) {
    return Math.abs(x-bar.p.x)<half+radius-1e-6 && Math.abs(z-bar.p.z)<side+radius-1e-6
  }
  function overlapsTool(tool,x,z) {
    return tools.some(o=>o!==tool && state[o.key] && Math.hypot(x-o.p.x,z-o.p.z)<tool.radius+o.radius-.01)
  }
  // A dial only moves on contact. Try the nearest edges first, allowing it
  // to slide along a bar if another tool or the table edge blocks the way.
  function pushClear(tool) {
    const {p,radius}=tool
    const blocked=(x,z)=>bars.some(bar=>overlapsBar(bar,x,z,radius))
    if(!blocked(p.x,p.z)) return
    const xs=[p.x], zs=[p.z]
    for(const other of [...bars,...tools]) {
      if(other===tool || (other.key && !state[other.key])) continue
      const dx=radius+(other.radius??half), dz=radius+(other.radius??side)
      xs.push(other.p.x-dx,other.p.x+dx)
      zs.push(other.p.z-dz,other.p.z+dz)
    }
    let best=Infinity
    for(const x of xs) for(const z of zs) {
      if(Math.abs(x)+radius>2.87 || Math.abs(z)+radius>1.71) continue
      const d=(x-p.x)**2+(z-p.z)**2
      if(d>=best || blocked(x,z) || overlapsTool(tool,x,z)) continue
      best=d
      target.set(x,0,z)
    }
    if(best<Infinity) p.copy(target)
  }
  // Reserve a place beside the pole, then along its flank. Several clips
  // can follow one magnet without occupying the same point or hiding a dial.
  function dock(tool) {
    const {pole:{bar,end,point},radius,sign}=tool
    const other=bar===a?b:a
    const tip=bar.p.x+end*(half+radius)
    function fits(x,z) {
      if(Math.abs(x)+radius>2.87 || Math.abs(z)+radius>1.71) return false
      if(overlapsBar(other,x,z,radius)) return false
      if(overlapsTool(tool,x,z)) return false
      target.set(x,0,z)
      return true
    }
    if(tool.end && fits(tip,bar.p.z)) return
    const start=clamp(point.x,-2.87+radius,2.87-radius)
    // At a crowded edge a clip can hang from another clip.
    for(const row of [0,.73,1.46,2.19]) {
      const dz=sign*(side+radius+row)
      for(const offset of [0,.73,1.46,2.19]) {
        const x=start-end*offset
        if(fits(x,bar.p.z+dz) || fits(x,bar.p.z-dz)) return
        if(!offset && fits(tip+end*row,bar.p.z)) return
      }
      if(fits(bar.p.x-end*(half+radius+row),bar.p.z)) return
    }
    target.copy(tool.p)
  }
  function moveClip(tool,dt) {
    const {p}=tool
    if(held!==tool && !tool.pole) {
      let best=Infinity
      for(const pole of poles) {
        const d=Math.hypot(pole.point.x-p.x,pole.point.z-p.z)
        // A bar can slide over a clip between the poles, outside either
        // pole's capture radius. Bring it out to the nearest free spot too.
        if(d<best && (d<.66 || overlapsBar(pole.bar,p.x,p.z,tool.radius))) {
          best=d
          tool.pole=pole
          tool.jump=0
          tool.sign=p.z>=pole.point.z?1:-1
          tool.end=(p.x-pole.point.x)*pole.end>Math.abs(p.z-pole.point.z)
        }
      }
    }
    if(tool.pole) {
      dock(tool)
      tool.jump=Math.min(1,tool.jump+dt*6)
      p.lerp(target,Math.min(1,dt*25+tool.jump))
      p.y=.16*Math.sin(Math.PI*tool.jump)
    }
  }
  function moveTool(tool,dt) {
    const {object,p,needle}=tool
    object.visible=state[tool.key]
    if(!object.visible) return
    if(needle) pushClear(tool)
    else moveClip(tool,dt)
    target.copy(p)
    target.y=.18
    field(poles,target,delta)
    const pivot=needle||object
    const angle=Math.atan2(-delta.z,delta.x)-pivot.rotation.y
    pivot.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-22*dt))
  }

  const plane=new T.Plane(), offset=vec(), point=vec()
  function item(part) {
    return {object:part.object,
      onStart({hit}) {
        unlockAudio()
        held=part
        part.velocity?.setScalar(0)
        part.pole=null
        plane.setFromNormalAndCoplanarPoint(up,hit.point)
        offset.subVectors(part.p,hit.point)
      },
      onDrag({ray}) {
        if(held!==part || !ray.intersectPlane(plane,point)) return
        point.add(offset)
        point.y=0
        if(part.velocity) {
          // Sweep the held bar to prevent tunnelling on a fast swipe.
          point.clampScalar(-2,2)
          const steps=Math.ceil(part.p.distanceTo(point)/.09)
          for(let i=steps;i>0;i--) {
            part.p.lerp(point,1/i)
            constrain(part)
            collide()
          }
          locate()
        } else {
          const x=clamp(point.x,-2.48,2.48), z=clamp(point.z,-1.32,1.32)
          // Keep free tools separately grabbable. A drop on a bar will be
          // resolved by pushClear() or dock() even at a crowded pole.
          if(!overlapsTool(part,x,z) || bars.some(bar=>overlapsBar(bar,x,z,part.radius))) part.p.set(x,0,z)
        }
      },
      onEnd(){ held=null }}
  }
  const items=[...bars,...tools].map(item)
  function action(key) {
    if(key==='reset') {
      held=null
      contact=state.flipped=false
      cooldown=flippedFor=0
      for(const part of [...bars,...tools]) {
        part.p.copy(part.home)
        part.velocity?.setScalar(0)
        part.pole=null
      }
      for(const name of ['field','compasses','clips']) {
        state[name]=true
        onChange(name)
      }
    } else if(key==='flip') {
      state.flipped=!state.flipped
      // Release static friction briefly. The field determines the impulse,
      // even when the two bars have traded places.
      flippedFor=.15
      for(const tool of clips) if(tool.pole?.bar===b) {
        tool.pole=tool.pole===poles[2]?poles[3]:poles[2]
      }
    } else {
      state[key]=!state[key]
      onChange(key)
    }
    locate()
  }
  locate()
  return {darkStage:true,view:[7.26,4.75,.08,.015,1.28],portrait:[6.65,5.2,.14,0,1.8],
    polarRange:[.24,1.25],hud,action,getGrabbables:()=>items.filter(i=>i.object.visible),
    update(dt) {
      for(let left=dt;left>0;left-=1/120) step(Math.min(left,1/120))
      locate()
      drawField(state.field)
      for(const tool of tools) moveTool(tool,dt)
      const distance=({l,r})=>l.point.distanceToSquared(r.point)
      const near=pairs.reduce((best,pair)=>distance(pair)<distance(best)?pair:best)
      const same=near.l.q===near.r.q, pole=o=>o.q>0?'N':'S'
      hud.text=pole(near.l)+'  ·  '+pole(near.r)+'   '+(same?t('同极相斥','Like poles repel'):t('异极相吸','Opposites attract'))
      hud.hint=contact?t('咔嗒！','Clack!'):clips.some(o=>o.object.visible && o.pole)?
        t('吸住啦！','Stuck!'):t('拖动磁铁','Drag a magnet')
    }}
}
