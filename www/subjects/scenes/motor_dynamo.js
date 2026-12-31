import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { group, kit } from './hardware.js'
import { click } from './workshop-audio.js'

// MIT Physics Demonstrations H7, Hand Crank Generator (one reversible machine)
// https://web.mit.edu/~tsg/DemoPage/H/H7/H7.htm
// University of Michigan CTMS, DC Motor Speed, System Modeling:
// https://ctms.engin.umich.edu/CTMS/index.php?example=MotorSpeed&section=SystemModeling
// E = Kω, torque = KI, J dω/dt = KI − bω. Averaged commutation, L ≈ 0.
// Illustrative SI parameters, not measurements of a particular commercial motor.
const K=.18, J=.0048, b=.0015, winding=4, lamp=12, cell=1.5
const PI=Math.PI, tau=2*PI
const x=-.99, y=1.18, z=1.24

// Solve the linear speed equation and integrate the angle exactly between
// circuit changes. Positive current here enters the positive motor terminal.
export function machine(speed,dt,motor,open,reversed) {
  const source=motor?(reversed?-cell:cell):0
  const resistance=motor?winding:open?Infinity:winding+lamp
  const damping=b+K*K/resistance
  const steady=K*source/(resistance*damping)
  const decay=Math.exp(-dt*damping/J)
  const turn=steady*dt+(speed-steady)*(1-decay)*J/damping
  const omega=steady+(speed-steady)*decay
  const current=(source-K*omega)/resistance
  const voltage=K*omega+winding*current
  return {omega,turn,current,voltage,power:motor?0:lamp*current**2}
}

function tube(parent,parts,material,radius,points,closed=false,segments=32) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
  return parts.mesh(parent,new T.TubeGeometry(curve,segments,radius,8,closed),material)
}

function armature(root,parts) {
  const {box,cyl,disk,ring,mesh,bar,brass,gold,iron,steel,copper,jade,ivory,red,blue}=parts
  const frame=group(root,x,0,0), rotor=group(frame,0,y,0)
  rotor.name='Armature'
  box(frame,iron,2.55,.21,1.47,0,.106,-.78,.045)
  for(const side of [-1,1]) {
    const pole=group(frame,side*.96,y,-.78)
    box(pole,side<0?red:blue,.63,1.54,1.39,0,-.21,0,.06)
    box(pole,iron,.12,1.1,1.28,-side*.33,0,0,.035)
    // Lettering in enamel on the upper face of each pole.
    const mark=group(pole,0,.564,0)
    mark.rotation.x=-PI/2
    const stroke=(a,c,d,f)=>bar(mark,ivory,.065,.014,[a,c,0],[d,f,0],.001)
    if(side<0) {
      for(const d of [-.14,.14]) stroke(d,-.23,d,.23)
      stroke(-.14,.21,.14,-.21)
    } else {
      for(const d of [-.21,0,.21]) stroke(-.16,d,.16,d)
      stroke(-.13,0,-.13,.21)
      stroke(.13,-.21,.13,0)
    }
    // Carbon brush held against the segmented copper cylinder by a post.
    box(frame,brass,.14,1.1,.15,side*.48,.65,.28)
    box(frame,iron,.34,.135,.18,side*.367,y,.28)
    box(frame,brass,.19,.18,.22,side*.51,y,.28)
    cyl(frame,iron,.145,.16,side*.48,.08,.28)
  }
  for(const a of [-1.65,.82]) {
    box(frame,jade,.56,.12,.38,0,.06,a)
    cyl(frame,jade,.215,1.07,0,.64,a,12,.13)
    disk(frame,jade,.235,.27,0,y,a)
    disk(frame,brass,.155,.315,0,y,a)
  }
  disk(rotor,steel,.092,3.25,0,0,-.26)
  disk(rotor,iron,.305,1.12,0,0,-.78)
  disk(rotor,iron,.195,.43,0,0,.28)
  for(let i=0;i<3;i++) {
    const winding=group(rotor,0,0,-.78)
    winding.rotation.z=tau*i/3
    // Show bundles of enamelled turns on each of the three rotor teeth.
    box(winding,steel,.35,.38,.98,0,.32,0)
    box(winding,iron,.5,.08,1.04,0,.46,0)
    for(let j=0;j<4;j++) {
      const h=.205+j*.057
      tube(winding,parts,copper,.029,[[-.22,h,-.45],[-.22,h,.45],[-.15,h,.55],[.15,h,.55],
        [.22,h,.45],[.22,h,-.45],[.15,h,-.55],[-.15,h,-.55]],true,44)
    }
    tube(winding,parts,copper,.021,[[.15,.38,.55],[.13,.28,.7],[.09,.17,.93]])
    const plate=new T.CylinderGeometry(.202,.202,.362,20,1,true,.04,tau/3-.08)
    mesh(winding,plate,copper,0,0,1.06).rotation.x=PI/2
  }
  const wheel=group(rotor,0,0,z)
  wheel.name='Flywheel'
  ring(wheel,jade,.916,.105,0,0,0)
  ring(wheel,brass,.92,.046,0,0,.08)
  ring(wheel,gold,.86,.018,0,0,.071)
  for(let i=0;i<6;i++) {
    const spoke=group(wheel)
    spoke.rotation.z=tau*i/6
    box(spoke,jade,.79,.133,.134,.49,0,0,.05)
    if(i!==0) disk(spoke,brass,.035,.025,.915,0,.126,6)
  }
  disk(wheel,jade,.226,.254,0,0,0)
  disk(wheel,brass,.164,.051,0,0,.135)
  disk(wheel,iron,.11,.052,0,0,.17,6)
  disk(wheel,steel,.067,.02,0,0,.203)
  disk(wheel,brass,.152,.29,.886,0,.061)
  disk(wheel,steel,.09,.246,.886,0,.308)
  // A rounded, turned wooden crank grip.
  const shape=[[.098,.246],[.128,.26],[.138,.285],[.16,.48],[.171,.555],
    [.155,.6],[.135,.62],[.095,.63],[.02,.63]].map(p=>new T.Vector2(...p))
  mesh(wheel,new T.LatheGeometry(shape,32),red,.886,0,0).rotation.x=PI/2
  disk(wheel,brass,.074,.02,.886,0,.63)
  ring(wheel,ivory,.153,.014,.886,0,.489)
  // Count the spaces between spokes too, especially on small touchscreens.
  const grip=new T.Mesh(new T.CircleGeometry(1.075,48),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}))
  grip.position.z=.14
  wheel.add(grip)
  return {rotor,wheel}
}

function luminaire(root,parts) {
  const {mesh,ring,box,cyl,material,ivory,gold,iron,brass,steel,jade,red}=parts
  const hub=group(root,1.47,0,-.69), socket=group(hub), bulb=group(socket), battery=group(hub)
  bulb.name='Lamp'
  battery.name='Battery'
  cyl(hub,iron,.718,.095,0,.05,0,48)
  cyl(socket,ivory,.686,.165,0,.158,0,48,.59)
  cyl(socket,ivory,.535,.21,0,.331,0,48,.42)
  cyl(socket,brass,.427,.085,0,.46,0,48)
  cyl(socket,iron,.342,.012,0,.506,0)
  cyl(bulb,brass,.28,.396,0,.495,0)
  cyl(bulb,iron,.23,.041,0,.286,0)
  for(let i=0;i<5;i++) ring(bulb,gold,.28,.025,0,.36+.072*i,0).rotation.x=PI/2
  const glass=material(0x435b6b,{roughness:.135,transparent:true,opacity:.23,depthWrite:false,emissive:0xff8108})
  const profile=[[.27,.681],[.322,.733],[.34,.856],[.4,.965],[.565,1.154],[.66,1.34],
    [.698,1.563],[.65,1.818],[.51,2.026],[.28,2.18],[0,2.235]]
  const shape=new T.SplineCurve(profile.map(p=>new T.Vector2(...p)))
  mesh(bulb,new T.LatheGeometry(shape.getPoints(38),48),glass)
  // Give the thin glass a visible edge even in the studio's diffuse light.
  mesh(bulb,new T.LatheGeometry(shape.getPoints(38),48),
    material(0x447590,{roughness:.15,transparent:true,side:T.BackSide,depthWrite:false,opacity:.215})).scale.set(.983,.991,.983)
  const filament=material(0x392922,{emissive:0xffba41})
  for(const sign of [-1,1]) {
    tube(bulb,parts,iron,.024,[[sign*.079,.68,0],[sign*.113,1.09,0],[sign*.306,1.501,0]])
  }
  cyl(bulb,steel,.075,.346,0,.864,0)
  const coil=Array.from({length:121},(_,i)=>{
    const a=tau*i/10
    return [-.306+.612*i/120,1.501+.056*Math.cos(a),.048*Math.sin(a)]
  })
  tube(bulb,parts,filament,.018,coil,false,144).name='Filament'
  const light=new T.PointLight(0xffae48,0,3)
  light.position.y=1.56
  bulb.add(light)

  // The same pair of terminals accepts the cell cradle instead of the lamp.
  box(battery,iron,.24,2.04,.14,0,1.13,-.544)
  box(battery,brass,.37,.065,.686,0,2.17,-.24)
  cyl(battery,brass,.343,.08,0,.133,0)
  const can=group(battery,0,1.155,0)
  cyl(can,jade,.474,1.766,0,0,0,48)
  cyl(can,red,.476,.425,0,.673,0,48)
  cyl(can,ivory,.477,.047,0,.439,0,48)
  for(const sign of [-1,1]) {
    cyl(can,steel,.476,.057,0,sign*.895,0,48)
    cyl(can,steel,.151,.062,0,sign*.951,0)
  }
  const symbols=group(can)
  symbols.rotation.y=.32
  for(const h of [-.565,.663]) box(symbols,ivory,.286,.059,.018,0,h,.478,.004)
  box(symbols,ivory,.059,.294,.018,0,.663,.477,.004)

  return {socket,battery,show(motor,open,reverse,power) {
    battery.visible=motor
    socket.visible=!motor
    can.rotation.z=reverse?PI:0
    symbols.rotation.y=reverse?-.32:.32
    bulb.position.y=open?.53:0
    const strength=T.MathUtils.clamp(power/.127,0,1)
    light.intensity=strength*1.8
    filament.emissiveIntensity=strength*16
    glass.emissiveIntensity=strength*1.55
    glass.opacity=.23+strength*.42
  }}
}

// Centre-zero voltmeter wired across the red and black binding posts.
function voltmeter(root,parts) {
  const {box,disk,cyl,iron,ivory,brass,red}=parts
  const dial=group(root,1.43,.568,1.005)
  dial.rotation.x=-.636
  box(root,iron,1.532,.383,.783,1.43,.195,.94,.061)
  box(dial,iron,1.665,1.08,.33,0,0,0,.077)
  box(dial,brass,1.553,.972,.033,0,0,.163,.033)
  box(dial,ivory,1.482,.897,.037,0,0,.18,.029)
  for(let i=-8;i<=8;i++) {
    const tick=group(dial,0,-.331,.201)
    tick.rotation.z=i*PI/24
    const h=i%4===0?.136:.07
    box(tick,iron,i%4===0?.033:.018,h,.009,0,.731-h/2,0,0)
  }
  for(const sign of [-1,1]) {
    box(dial,sign>0?red:iron,.203,.045,.011,sign*.577,-.236,.2,.004)
  }
  box(dial,red,.045,.203,.012,.577,-.236,.2,.004)
  const needle=group(dial,0,-.331,.221)
  needle.name='Voltmeter'
  box(needle,red,.036,.68,.026,0,.335,0,.007)
  disk(needle,iron,.075,.042,0,0,.017)
  disk(needle,brass,.041,.019,0,0,.041)
  for(const d of [-1,1]) cyl(root,iron,.065,.16,1.43+d*.57,.267,.472)
  return needle
}

function bench(root) {
  const parts=kit()
  const {material,box,cyl,steel,brass,oak,walnut}=parts
  parts.jade=material(0x126661,{metalness:.25,roughness:.35})
  parts.copper=material(0xe67844,{metalness:.61,roughness:.34})
  parts.ivory=material(0xfff6dc,{roughness:.37})
  parts.red=material(0xc33727,{roughness:.32})
  parts.blue=material(0x245799,{roughness:.32})
  box(root,oak,5.06,.195,3.937,0,-.098,0,.071)
  box(root,walnut,5,.092,3.875,0,-.226,0,.034)
  for(const side of [-1,1]) {
    for(const end of [-1,1]) {
      const u=side*2.344,v=end*1.787
      cyl(root,brass,.067,.018,u,.005,v)
      box(root,walnut,.087,.006,.015,u,.015,v,.002).rotation.y=side*.8
    }
    const postX=side>0?1.877:.929, m=side>0?parts.red:0x24232a
    const start=x+side*.48
    tube(root,parts,m,.037,[[start,.16,.28],[start+.08,.126,.534],
      [start+.37,.073,.59],[.326,side>0?.182:.066,side>0?.49:.675],[.525,side>0?.16:.066,side>0?.36:.188],
      [postX-.14,.076,.136],[postX,.138,.079]])
    parts.bar(root,brass,.09,.056,[postX,.058,.079],[1.47+side*.29,.058,-.28])
    tube(root,parts,m,.029,[[postX,.097,.079],[postX+.128,.103,.19],[1.43+side*.57,.14,.474]])
    cyl(root,brass,.103,.154,postX,.095,.079)
    cyl(root,m,.083,.076,postX,.191,.079,12)
    cyl(root,steel,.036,.022,postX,.239,.079)
  }
  return {...armature(root,parts),...luminaire(root,parts),needle:voltmeter(root,parts)}
}

export default function create(root,state,onChange) {
  const {rotor,wheel,socket,battery,show,needle}=bench(root)
  const hud={}
  let speed=0, angle=.8, reversed=false, held=false, previous, lastTime, travel
  function set(key,value) {
    if(state[key]===value) return
    state[key]=value
    onChange(key)
  }
  function switchMode(motor) {
    set('motor',motor)
    set('generator',!motor)
    if(motor) set('unplug',false)
  }
  function action(key) {
    held=false
    if(key==='reset') {
      speed=0
      angle=.8
      reversed=false
      set('unplug',false)
    }
    switchMode(key==='motor' || key==='flip')
    if(key==='flip') reversed=!reversed
    if(key==='unplug') set('unplug',!state.unplug)
    if(key==='flick') speed=10.8
    click(key==='unplug'?'thread':'switch')
  }
  const plane=new T.Plane(new T.Vector3(0,0,1)), p=new T.Vector3()
  function bearing(ray) {
    if(!ray.intersectPlane(plane,p) || Math.hypot(p.x-x,p.y-y)<.11) return
    return Math.atan2(p.y-y,p.x-x)
  }
  const crank={object:wheel,
    onStart({hit,ray,event}) {
      switchMode(false)
      plane.constant=-hit.point.z
      held=true
      speed=0
      travel=0
      previous=bearing(ray)
      lastTime=event.timeStamp
    },
    onDrag({ray,event}) {
      if(!held) return
      const current=bearing(ray)
      if(previous!=null && current!=null) {
        const delta=current-previous
        const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
        angle+=turn
        travel+=Math.abs(turn)
        const dt=Math.max(.004,(event.timeStamp-lastTime)/1000)
        speed=T.MathUtils.lerp(speed,T.MathUtils.clamp(turn/dt,-11,11),1-Math.exp(-dt*26))
      }
      previous=current
      lastTime=event.timeStamp
    },
    onEnd({dx,dy,cancelled,event}) {
      if(!held) return
      held=false
      if(cancelled || event.timeStamp-lastTime>110) speed=0
      if(!cancelled && travel<.1 && Math.hypot(dx,dy)<6) action('flick')
    }}
  const tap=(object,key)=>({object,cursor:'pointer',onDrag(){},
    onEnd({dx,dy,cancelled}) {
      if(!cancelled && Math.hypot(dx,dy)<8) action(key)
    }})
  const bulb=tap(socket,'unplug'), cell=tap(battery,'flip')
  return {
    action,hud,fov:24,view:[6.75,5.96,.285,.36,.782,-.12,0],portrait:[6.53,5.92,.365,.36,.782,-.12,0],
    polarRange:[.25,1.48],getGrabbables:()=>[crank,state.motor?cell:bulb],
    update(dt) {
      if(held && performance.now()-lastTime>110) speed=0
      if(!held && !state.motor && Math.abs(speed)<.03) speed=0
      const {omega,turn,voltage,power}=machine(speed,held?0:dt,state.motor,state.unplug,reversed)
      angle=(angle+turn)%tau
      speed=omega
      rotor.rotation.z=angle
      needle.rotation.z=-PI/6*voltage
      show(state.motor,state.unplug,reversed,power)
      const signedV=Math.abs(voltage)<.005?0:voltage
      const reading=signedV.toFixed(2)+' V'
      const rpm=Math.round(Math.abs(speed)*60/tau)+t(' 转/分',' rpm')
      hud.text=rpm+'   ·   '+reading
      hud.hint=state.motor?t('电池 → 转动','Cell → spin'):state.unplug?t('断路，灯灭','Open circuit'):
        power>.002?t('转动 → 亮灯','Spin → light'):t('点“拨一下”','Tap Flick wheel')
    }
  }
}
