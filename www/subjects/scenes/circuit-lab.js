import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { unlockAudio } from '../stars.js'
import { currents } from './circuit.js'
import { glow } from './glow.js'
import { click } from './workshop-audio.js'

const v=(x,z,y=.077)=>new T.Vector3(x,y,z)

// Round each copper bend without bowing the straight runs away from the posts.
function track(points) {
  const path=new T.CurvePath()
  let previous=points[0]
  for(let i=1;i<points.length-1;i++) {
    const p=points[i]
    const a=p.clone().addScaledVector(points[i-1].clone().sub(p).normalize(),.16)
    const b=p.clone().addScaledVector(points[i+1].clone().sub(p).normalize(),.16)
    path.add(new T.LineCurve3(previous,a))
    path.add(new T.QuadraticBezierCurve3(a,p,b))
    previous=b
  }
  path.add(new T.LineCurve3(previous,points.at(-1)))
  return path
}

function circuitPaths(root) {
  const series=new T.Group(), parallel=new T.Group()
  series.name='SeriesWire'
  parallel.name='ParallelWire'
  const copper=new T.MeshStandardMaterial({color:0xff904e,roughness:.244,metalness:.57,emissive:0x56200b})
  const paths=[]
  function wire(parent,channel,...points) {
    const curve=track(points)
    const mesh=new T.Mesh(new T.TubeGeometry(curve,points.length*12,.063,12),copper)
    mesh.castShadow=true
    parent.add(mesh)
    paths.push({parent,curve,channel,length:curve.getLength()})
  }
  const a=-.282, b=2.012, z=1.544
  const top=v(a,-z), bottom=v(a,z), far=v(b,z)
  wire(root,0,v(-2.291,-z),top)
  wire(root,0,bottom,v(-.695,z))
  wire(root,0,v(-1.491,z),v(-2.291,z))
  paths.push({parent:root,curve:new T.LineCurve3(v(-.695,z,.568),v(-1.491,z,.568)),channel:0,length:.796})
  wire(root,1,top,v(a,-.711))
  wire(root,2,v(b,.711),far,bottom)
  wire(series,0,v(a,.711),v(a,1.061),v(.865,1.061),v(.865,-1.061),v(b,-1.061),v(b,-.711))
  wire(parallel,1,v(a,.711),bottom)
  wire(parallel,2,top,v(b,-z),v(b,-.711))
  for(const p of [top,bottom]) {
    const junction=new T.Mesh(new T.SphereGeometry(.129,20,12),copper)
    junction.position.copy(p)
    parallel.add(junction)
  }
  const beads=new T.InstancedMesh(new T.SphereGeometry(.081,14,10),
    new T.MeshStandardMaterial({color:0x3ad3ff,emissive:0x33cbff,roughness:.23}),96)
  const halos=new T.InstancedMesh(new T.SphereGeometry(.139,10,8),
    new T.MeshBasicMaterial({color:0x27dfff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),96)
  beads.name='CurrentBeads'
  halos.instanceMatrix=beads.instanceMatrix
  beads.frustumCulled=halos.frustumCulled=false
  root.add(series,parallel,beads,halos)
  const transform=new T.Matrix4(), point=new T.Vector3()
  let elapsed=0
  return (dt,current,isSeries)=>{
    series.visible=isSeries
    parallel.visible=!isSeries
    beads.material.emissiveIntensity=isSeries?.42:2.9
    halos.material.opacity=isSeries?.09:.28
    beads.count=0
    elapsed+=dt
    for(const {parent,channel,curve,length} of paths) {
      const amps=current[channel]
      if(!parent.visible || !amps) continue
      const count=Math.max(1,Math.round(length/.36))
      const scale=isSeries?.81:1.1
      for(let i=0;i<count;i++) {
        curve.getPointAt((i/count+elapsed*amps*2.54/length)%1,point)
        transform.makeScale(scale,scale,scale)
        transform.setPosition(point.x,point.y+.044,point.z)
        beads.setMatrixAt(beads.count++,transform)
      }
    }
    halos.count=beads.count
    beads.instanceMatrix.needsUpdate=true
  }
}

function lightBulb(node,i) {
  const bulb=node('Bulb'+i), glass=node('BulbGlass'+i), filament=node('Filament'+i).children[0]
  const light=new T.PointLight(0xffac43,0,2.38)
  light.position.y=.86
  bulb.add(light)
  const halo=glow(bulb,0xffa21a,2.37)
  halo.position.y=.97
  glass.castShadow=false
  glass.material=glass.material.clone()
  glass.material.depthWrite=false
  filament.material=filament.material.clone()
  filament.material.color.setHex(0x361d14)
  return amps=>{
    const power=(amps/.5)**2
    const tint=amps===.5?0xffd35a:0xff7312
    filament.material.emissive.setHex(tint)
    filament.material.emissiveIntensity=power*19
    glass.material.emissive.setHex(tint)
    glass.material.emissiveIntensity=power*2.28
    glass.material.opacity=.21+power*.145
    light.intensity=power*1.95
    halo.material.opacity=power*.66
  }
}

export function circuitLab(root,node,state,onChange) {
  const hud={}, blade=node('KnifeBlade'), bulb=node('Bulb1')
  const illuminate=[lightBulb(node,1),lightBulb(node,2)], flow=circuitPaths(root)
  const base=bulb.position.y
  let loose=Number(state.unscrew)
  blade.rotation.z=state.power?0:1.16
  function action(key) {
    if(key==='series'||key==='parallel') {
      state.series=key==='series'
      state.parallel=!state.series
      onChange('series')
      onChange('parallel')
      click()
    } else {
      state[key]=!state[key]
      onChange(key)
      click(key==='power'?'switch':'thread')
    }
  }
  const tap=(object,key)=>({object,cursor:'pointer',onStart:unlockAudio,onDrag(){},
    onEnd({dx,dy,cancelled}){if(!cancelled && Math.hypot(dx,dy)<9) action(key)}})
  const items=[tap(node('BrassSwitch'),'power'),tap(bulb,'unscrew')]
  return {hud,action,getGrabbables:()=>items,fov:24,polarRange:[.24,1.48],
    view:[7.65,5.55,-.039,.07,1.65,-.13],portrait:[7.61,5.69,-.044,.075,1.75,-.13],
    update(dt) {
      const mode=state.series?'series':'parallel'
      blade.rotation.z=T.MathUtils.damp(blade.rotation.z,state.power?0:1.16,21,dt)
      loose=T.MathUtils.clamp(loose+(state.unscrew?1:-1)*dt*1.95,0,1)
      bulb.rotation.y=loose*Math.PI*2.7
      bulb.position.y=base+.25*loose+.49*T.MathUtils.smoothstep(loose,.62,1)
      const current=currents(mode,state.power,[!state.unscrew,true])
      illuminate.forEach((light,i)=>light(current[i+1]))
      flow(dt,current,state.series)
      hud.text=(state.series?t('串联','Series'):t('并联','Parallel'))+' · '+current[0]+' A'
      hud.hint=t('亮灯 ','Lit ')+current.slice(1).filter(Boolean).length+' / 2'
    }}
}
