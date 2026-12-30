import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { unlockAudio } from '../stars.js'
import { trace } from './optics.js'
import { glow } from './glow.js'
import { click } from './workshop-audio.js'

const {clamp,degToRad}=T.MathUtils
const colors=[0xff2023,0xff8300,0xffeb12,0x11e741,0x00baff,0x3040ff,0x9815ff]
const v=(...p)=>new T.Vector3(...p)
const up=v(0,1,0)

function beam(parent,name,color,radius) {
  const line=new T.Group()
  line.name=name
  parent.add(line)
  for(const scale of [1,3.1]) {
    const material=new T.MeshBasicMaterial({color,toneMapped:false,transparent:scale>1,
      opacity:scale>1?.115:1,depthWrite:scale===1})
    const r=scale*radius
    line.add(new T.Mesh(new T.CylinderGeometry(r,r,1,12),material))
  }
  return (a,b)=>{
    line.position.lerpVectors(a,b,.5)
    line.scale.y=a.distanceTo(b)
    line.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
  }
}

function projection(screen) {
  // The seven bands share boundaries halfway between the actual ray hits.
  const bands=colors.map((color,i)=>{
    const band=new T.Mesh(new T.PlaneGeometry(1,.982),new T.MeshBasicMaterial({color,toneMapped:false}))
    band.name='Spectrum'+i
    screen.add(band)
    return band
  })
  const spot=new T.Group()
  spot.name='FocalSpot'
  screen.add(spot)
  for(const [r,color] of [[.203,0xffaa13],[.153,0xffdf56],[.118,0xffffff]]) {
    const dot=new T.Mesh(new T.CircleGeometry(r,40),new T.MeshBasicMaterial({color,toneMapped:false}))
    dot.position.z=.013-.05*r
    spot.add(dot)
  }
  const shine=glow(spot,0xffd249,1.04)
  shine.position.z=.03
  const light=new T.PointLight(0xffda65,.65,.85)
  light.position.z=.27
  spot.add(light)
  return (hits,focused)=>{
    const x=hits.map(p=>screen.worldToLocal(p.clone()).x)
    spot.visible=focused
    spot.position.set(x[3],0,.044)
    bands.forEach((band,i)=>{
      band.visible=!focused
      const a=x[i]+(i===0?x[0]-x[1]:x[i-1]-x[i])/2
      const b=x[i]+(i===6?x[6]-x[5]:x[i+1]-x[i])/2
      band.position.set((a+b)/2,0,.043)
      band.scale.x=Math.abs(a-b)+.002
    })
  }
}

export function opticalPrism(root,node,state,onChange) {
  const hud={}, prism=node('CrystalPrism'), lamp=node('BenchLamp'), screen=node('WhiteScreen')
  const lens=node('ConvexLens'), crystal=node('CrystalGlass'), torch=node('TorchWindow')
  for(const mesh of [crystal,node('LensGlass')]) {
    mesh.material=new T.MeshPhysicalMaterial({color:0x8adaff,clearcoat:1,roughness:.065,metalness:.16,
      transparent:true,opacity:.37,depthWrite:false,side:T.DoubleSide})
    mesh.castShadow=false
  }
  torch.material.emissive.setRGB(2,1.67,.81)
  glow(lamp,0xffdb8a,1.37).position.set(.64,1.09,0)
  const incident=beam(root,'IncidentLight',0xfff6ce,.044)
  const paint=projection(screen)
  const rays=colors.map((color,i)=>[
    beam(root,'Internal'+i,color,.013),beam(root,'Ray'+i,color,.02),beam(root,'Exit'+i,color,.02)
  ])
  const normal=v(0,0,1).applyQuaternion(screen.quaternion)
  const across=v(1,0,0).applyQuaternion(screen.quaternion)
  const screenPoint=screen.position.clone().addScaledVector(normal,.047)
  const lampDirection=v(-1,0,0).applyQuaternion(lamp.quaternion)
  const face=point=>new T.Plane().setFromNormalAndCoplanarPoint(normal,point)
  const target=face(screenPoint), lensPlane=face(screenPoint.clone().addScaledVector(normal,1.41))
  // trace() works on a .48 radius triangle. The cut glass here has radius .81.
  const triangle=new T.Object3D()
  triangle.position.copy(prism.position)
  triangle.scale.setScalar(.81/.48)
  let insertion=Number(state.lens), spread

  function draw() {
    prism.rotation.y=degToRad(state.angle-110)
    triangle.rotation.copy(prism.rotation)
    triangle.updateMatrixWorld()
    lamp.position.copy(prism.position).addScaledVector(lampDirection,2.72-state.lamp*.0076)
    root.updateMatrixWorld()
    const start=lamp.localToWorld(v(.613,1.09,0))
    const result=trace(start,triangle)
    spread=result.spread
    incident(start,result.rays[0].points[0])
    const axis=result.rays[3].out
    // Magnify angular dispersion around green for a legible spectrum on
    // a phone. Both refracting faces and the screen remain in world space.
    const paths=result.rays.map(({points:[a,b],out})=>{
      const delta=Math.atan2(up.dot(axis.clone().cross(out)),axis.dot(out))
      const ray=new T.Ray(b,out.applyAxisAngle(up,delta*5.3))
      return {a,b,mid:ray.intersectPlane(lensPlane,v()),end:ray.intersectPlane(target,v())}
    })
    const centre=paths[3]
    lens.position.copy(centre.mid).setY(0).addScaledVector(across,-1.37*(1-insertion))
    const focused=insertion===1
    // Ideal adjustable thin lens. Its centre ray goes straight through.
    // Bring the whole fan to that ray's image point on the white card.
    const hits=paths.map(({a,b,mid,end},i)=>{
      const hit=focused?centre.end:end
      rays[i][0](a,b)
      rays[i][1](b,mid)
      rays[i][2](mid,hit)
      return hit
    })
    paint(hits,focused)
  }
  function action(key) {
    if(key==='lens') {
      state.lens=!state.lens
      onChange(key)
      click('lens')
    }
    draw()
  }
  function drag(object,key,range,unitsPerWidth) {
    let initial
    return {object,cursor:'ew-resize',
      onStart(){unlockAudio();initial=state[key]},
      onDrag({dx,width}){
        const value=clamp(Math.round(initial+unitsPerWidth*dx/width),...range)
        if(value===state[key]) return
        state[key]=value
        onChange(key)
        draw()
      },
      onEnd({cancelled}) {
        if(cancelled) {state[key]=initial;onChange(key);draw()}
        else click()
      }}
  }
  const items=[drag(prism,'angle',[34,56],59),drag(lamp,'lamp',[0,100],850),
    {object:lens,cursor:'pointer',onStart:unlockAudio,onDrag(){},
      onEnd({dx,dy,cancelled}){if(!cancelled && Math.hypot(dx,dy)<8) action('lens')}}]
  draw()
  return {hud,action,getGrabbables:()=>items,fov:26,polarRange:[.21,1.47],
    view:[9.04,7.93,.296,-.52,1.13],portrait:[9.04,7.93,.296,-.51,1.23],
    update(dt) {
      if(insertion!==Number(state.lens)) {
        insertion=clamp(insertion+(state.lens?1:-1)*dt*2.65,0,1)
        draw()
      }
      hud.text=t('入射 ','In ')+state.angle+'° · '+(insertion===1?t('聚焦','Focused'):'Δθ '+spread.toFixed(1)+'°')
      hud.hint=t('拖棱镜或灯','Drag prism or lamp')
    }}
}
