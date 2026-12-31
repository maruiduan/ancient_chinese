import * as T from '../../shared/three/three.module.js'
import { group, kit } from './hardware.js'
import { t } from '../i18n.js'
import { click } from './workshop-audio.js'

// MIT 6.007, Supplemental Notes: Energy Method for Finding Forces, p. 11
// https://live.ocw.mit.edu/courses/6-007-electromagnetic-energy-from-motors-to-lasers-spring-2011/bb0b652d60dca5e0aa6da65e8428b81c_MIT6_007S11_forces.pdf
// Two equal air gaps in series, ideal high-permeability U and keeper.
// These dimensions describe our example, not a commercial lifting rating.
const mu0=4*Math.PI*1e-7, gap=.0001, area=64e-6, weight=.2*9.81
export function holdingForce(amps,turns) {
  const field=mu0*turns*amps/(2*gap)
  return 2*area*field**2/(2*mu0)
}

const tau=2*Math.PI, {clamp}=T.MathUtils
function cable(mesh,parent,points,r,m) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(parent,new T.TubeGeometry(curve,40,r,10),m,0,0,0)
}

function print(parent,w,h,x,y,z,paint) {
  if(!globalThis.document) return
  const face=document.createElement('canvas')
  face.width=512
  face.height=Math.round(512*h/w)
  const ctx=face.getContext('2d')
  ctx.fillStyle='#fff6db'
  ctx.fillRect(0,0,face.width,face.height)
  ctx.strokeStyle=ctx.fillStyle='#282823'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  paint(ctx,face.height)
  const map=new T.CanvasTexture(face)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const faceMat=new T.MeshBasicMaterial({map,toneMapped:false})
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),faceMat)
  plane.position.set(x,y,z)
  parent.add(plane)
}

const dial=amps=>.91*(1-amps/2.5)
function powerSupply(root,{box:block,cyl,disk,mesh,material,jade,black,red,ivory,brass,steel}) {
  const box=group(root,-1.77,0,.06)
  block(box,black,1.89,.21,1.49,0,.125,0,.09)
  block(box,jade,1.99,2.21,1.54,0,1.25,0,.12)
  block(box,ivory,1.77,1.96,.1,0,1.24,.77,.05)
  block(box,black,1.58,.84,.13,0,1.7,.825,.06)
  print(box,1.44,.70,0,1.7,.892,(c,h)=>{
    c.translate(256,h-36)
    for(let i=0;i<=25;i++) {
      c.save()
      c.rotate(-dial(i/5))
      c.lineWidth=i%5?3:7
      c.beginPath()
      c.moveTo(0,-154)
      c.lineTo(0,i%5?-145:-132)
      c.stroke()
      c.restore()
      if(i%5===0) {
        c.font='bold 37px sans-serif'
        c.fillText(i/5,-184*Math.sin(dial(i/5)),-184*Math.cos(dial(i/5)))
      }
    }
    c.font='bold 46px serif'
    c.fillText('A',0,-74)
  })
  const meter=group(box,0,1.45,.915)
  block(meter,red,.024,.45,.018,0,.2,0,.007)
  disk(box,brass,.066,.039,0,1.45,.94)
  for(const x of [-.69,.69]) {
    disk(box,steel,.059,.027,x,.47,.823)
    block(box,black,.067,.012,.007,x,.47,.838,.003).rotation.z=.65
    for(let i=0;i<3;i++) block(box,black,.247,.046,.008,x*.9,.78+.099*i,.824,.003)
  }
  const button=group(box,0,.77,.84)
  button.name='Switch'
  block(button,black,.807,.83,.153,0,0,0,.069)
  const rocker=group(button,0,0,.09)
  block(rocker,red,.667,.707,.234,0,0,0,.064)
  block(rocker,ivory,.045,.171,.01,0,.15,.12,.004)
  mesh(rocker,new T.TorusGeometry(.081,.018,8,24),ivory,0,-.145,.12)
  const lamp=material(0x423e25)
  cyl(box,brass,.10,.05,0,2.355,.31)
  const cap=mesh(box,new T.SphereGeometry(.083,24,16),lamp,0,2.38,.31)
  cap.scale.y=.76
  for(const side of [-1,1]) {
    const x=side*.45, lead=side===1?red:black
    cyl(box,black,.132,.15,x,2.37,-.24)
    cyl(box,lead,.098,.22,x,2.53,-.24)
    cyl(box,brass,.096,.045,x,2.61,-.24)
    // Flexible leads feed the two insulated sliding contact rails.
    const rail=2.7+.79*side
    cable(mesh,box,[[x,2.6,-.24],[x+.11,2.96,-.55],[x+.60,3.02,-1.17],
      [rail-.63,2.1,-1.47],[rail-.34,.51,-1.33],[rail,.27,-1.05]],.052,lead)
  }
  return {button,update(dt,amps) {
    meter.rotation.z=T.MathUtils.damp(meter.rotation.z,dial(amps),20,dt)
    rocker.rotation.x=T.MathUtils.damp(rocker.rotation.x,amps?-.33:.33,26,dt)
    lamp.color.setHex(amps?0xffbd32:0x463e25)
    lamp.emissive.setHex(amps?0xbb6900:0)
  }}
}

function load(stand,{box:block,disk,black,ivory,steel,brass,blue}) {
  const box=group(stand,0,0,0)
  box.name='Crate'
  block(box,blue,2.7,.735,1.215,0,.395,0,.045)
  block(box,steel,2.89,.394,1.22,0,.96,0,.025)
  block(box,black,2.74,.095,1.24,0,.74,0,.025)
  for(const x of [-1.096,1.096]) {
    block(box,brass,.20,.69,1.27,x,.36,0,.033)
    for(const y of [.16,.57]) disk(box,black,.061,.038,x,y,.638)
  }
  block(box,ivory,1.46,.487,.055,0,.355,.605,.026)
  print(box,1.39,.427,0,.355,.634,(c,h)=>{
    c.font='bold 118px sans-serif'
    c.fillText('200 g',256,h*.5)
  })
  return box
}

function rack(stand,{box:block,cyl,jade,black,brass,steel,red}) {
  block(stand,jade,3.05,.195,.50,0,.096,-.99,.054)
  block(stand,jade,2.31,.177,.38,0,3.84,-.99,.055)
  for(const x of [-.79,.79]) {
    cyl(stand,black,.164,.28,x,.214,-.99)
    cyl(stand,x<0?black:red,.143,.117,x,.36,-.99)
    cyl(stand,brass,.082,3.51,x,2.08,-.99)
    cyl(stand,black,.115,.224,x,3.805,-.99)
    cyl(stand,steel,.089,.074,x,3.951,-.99)
  }
}

function head(stand,{box:block,cyl,mesh,jade,black,ivory,steel,copper,brass,red}) {
  const coil=group(stand,0,0,0)
  coil.name='Coil'
  block(coil,jade,1.91,.389,.27,0,.986,-.913,.06)
  const iron=group(coil,0,0,0)
  iron.name='Core'
  block(iron,steel,2.74,.4,.4,0,.995,0,.034)
  cyl(coil,ivory,.335,1.716,0,.995,0).rotation.z=Math.PI/2
  for(const side of [-1,1]) {
    const x=.79*side
    cyl(coil,brass,.145,.52,x,.995,-.99)
    block(coil,jade,.15,.265,.73,x,.995,-.543,.05)
    cyl(coil,ivory,.524,.106,.847*side,.995,0).rotation.z=Math.PI/2
    cyl(coil,brass,.50,.042,.909*side,.995,0).rotation.z=Math.PI/2
    block(iron,steel,.4,.847,.4,1.17*side,.4235,0,.015)
    cable(mesh,coil,[[.746*side,.995,-.395],[.656*side,1.147,-.56],[.79*side,1.17,-.87]],.046,side<0?black:red)
  }
  // A continuous winding. Keep the terminals fixed as the pitch changes.
  const wire=new T.Mesh(undefined,copper)
  wire.name='Winding'
  wire.castShadow=true
  coil.add(wire)
  function wind(turns) {
    const helix=new T.Curve()
    helix.getPointAt=(u,p=new T.Vector3())=>{
      const a=tau*turns*u
      return p.set(1.49*(u-.5),.995+.397*Math.sin(a),-.397*Math.cos(a))
    }
    helix.getTangentAt=(u,p=new T.Vector3())=>{
      const a=tau*turns*u
      return p.set(1.49/(tau*turns),.397*Math.cos(a),.397*Math.sin(a)).normalize()
    }
    wire.geometry.dispose()
    wire.geometry=new T.TubeGeometry(helix,turns*30,.045,12)
  }
  return {coil,iron,wind}
}

export default function create(root,state,onChange) {
  const k=kit()
  const {material,box,cyl,oak,walnut,brass}=k
  Object.assign(k,{
    jade:material(0x22605c), blue:material(0x285577),
    ivory:material(0xf5e2bb), black:material(0x262928),
    red:material(0xb9271d,{roughness:.32}),
    copper:material(0xc65d27,{roughness:.29,metalness:.6})
  })
  box(root,oak,6.03,.225,2.86,0,-.113,-.14,.075)
  box(root,walnut,5.98,.11,2.81,0,-.26,-.14,.04)
  for(const x of [-2.67,2.67]) for(const z of [-1.22,1.01]) {
    cyl(root,k.black,.162,.11,x,-.36,z)
    cyl(root,brass,.064,.013,x,.006,z)
  }
  const stand=group(root,.93)
  rack(stand,k)
  const supply=powerSupply(root,k)
  const crate=load(stand,k)
  const {coil,iron,wind}=head(stand,k)
  wind(state.turns)
  const rest=1.162, travel=1.26, hud={}
  let height=0, target=0, speed=0, held=false
  const amps=()=>state.power?state.amps:0
  const strength=()=>state.iron?holdingForce(amps(),state.turns):0
  const atLid=()=>height===crate.position.y
  function position(y) {
    // Quasi-static pickup only at contact. Turning on a distant coil
    // must never teleport the crate from the base to the carriage.
    if(strength()>weight && atLid()) {
      crate.position.y=y
      speed=0
    }
    height=y
    coil.position.y=rest+y
  }
  function setLift(raised) {
    if(state.lift===raised) return
    state.lift=raised
    onChange('lift')
  }
  function action(key) {
    if(key==='turns') wind(state.turns)
    if(key==='lift') {
      setLift(!state.lift)
      target=state.lift?travel:0
    }
    if(key==='power'||key==='iron') {
      state[key]=!state[key]
      onChange(key)
      click(key==='power'?'switch':'thread')
    }
  }
  function update(dt) {
    iron.visible=state.iron
    supply.update(dt,amps())
    if(!held) position(height+clamp(target-height,-dt*1.7,dt*1.7))
    if(crate.position.y>0 && (!atLid() || strength()<=weight)) {
      // 20 mm per model unit. Slow time by 7 for a visible fall.
      const t=dt/7
      crate.position.y-=speed*t+.5*(9.81/.02)*t*t
      speed+=9.81/.02*t
      if(crate.position.y<=0) {
        crate.position.y=0
        speed=0
        click()
      } else if(crate.position.y>=height) {
        crate.position.y=height
        if(strength()>weight) speed=0
      }
    }
    const pull=strength()
    hud.text=state.iron?t('最大吸力 ','Max pull ')+pull.toFixed(2)+' N  ·  '+t('箱重 ','Weight ')+weight.toFixed(2)+' N':
      amps()+' A  ·  '+t('空心线圈','Air core')
    hud.hint=!state.power?t('点红开关','Tap red switch'):
      !state.iron?t('装回铁芯','Fit the core'):
      pull<=weight?t('吸力不够','Too weak'):
      !atLid()?t('放低线圈','Lower coil'):
      height>0?t('试试断电','Switch off'):t('向上拖线圈','Drag coil up')
  }

  const plane=new T.Plane(), point=new T.Vector3()
  let start, offset
  const items=[
    {object:supply.button,cursor:'pointer',onDrag(){},
      onEnd({cancelled,dx,dy}){if(!cancelled && Math.hypot(dx,dy)<9) action('power')}},
    {object:coil,cursor:'ns-resize',
      onStart({camera,hit}) {
        held=true
        start=target=height
        offset=height-hit.point.y
        camera.getWorldDirection(point)
        point.y=0
        plane.setFromNormalAndCoplanarPoint(point.normalize(),hit.point)
      },
      onDrag({ray}) {
        if(!ray.intersectPlane(plane,point)) return
        target=clamp(point.y+offset,0,travel)
        position(target)
      },
      onEnd({cancelled,dx,dy}) {
        held=false
        if(cancelled) target=start
        else if(Math.hypot(dx,dy)<6) action('lift')
        else {
          if(target<.10) target=0
          setLift(target>0)
        }
      }
    }
  ]
  supply.update(1,amps())
  update(0)
  return {hud,action,update,getGrabbables:()=>items,
    fov:24,polarRange:[.34,1.52],
    view:[7.15,6.40,1.57,.17,.26],portrait:[7.25,6.31,1.63,.17,.31]}
}
