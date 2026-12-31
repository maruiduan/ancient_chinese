import * as T from '../../shared/three/three.module.js'
import { group, kit } from './hardware.js'
import { t } from '../i18n.js'
import { click } from './workshop-audio.js'

// OpenStax Physics §9.3, “Simple Machines”, figures 9.8 and 9.10.
// The dimensions and load describe this apparatus. Model units are dm.
// A single-start thread advances by its pitch, the rim travels 2πr.
// https://openstax.org/books/physics/pages/9-3-simple-machines
const tau=2*Math.PI, load=100, travel=12, rest=1.72, wheelY=.67
const clamp=T.MathUtils.clamp

// Sweep a trapezoid along a right-handed helix. Keep the three faces
// separate for crisp highlights on the crest of each machined thread.
function thread(step) {
  const vertices=[], indices=[]
  const profile=[[.22,-.41],[.32,-.15],[.32,.15],[.22,.41]]
  const segments=48
  for(let face=0;face<3;face++) {
    for(let i=0;i<=Math.round(2.8/step)*segments;i++) {
      const n=i/segments, angle=tau*n
      for(const [r,fraction] of profile.slice(face,face+2))
        vertices.push(r*Math.cos(angle),step*(n+fraction),-r*Math.sin(angle))
      if(i) {
        const a=vertices.length/3-4
        indices.push(a,a+2,a+1,a+1,a+2,a+3)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function machine(root) {
  const {mesh,material,box,cyl,disk,ring,ball,oak,walnut,brass,gold,steel,bronze,iron}=kit()
  const teal=material(0x28605e,{roughness:.36,metalness:.28})
  const red=material(0xbe3a22,{roughness:.29,metalness:.2})
  const ebony=material(0x20262a)
  const floor=mesh(root,new T.PlaneGeometry(18,18),new T.ShadowMaterial({opacity:.14}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true

  // Laminated plinth, bearing blocks and parallel anti-rotation guides.
  box(root,walnut,5.48,.21,2.52,0,.18,0,.09)
  box(root,oak,5.41,.12,2.46,0,.32,0,.055)
  box(root,brass,5.39,.017,2.47,0,.263,0,.008)
  box(root,teal,4.67,.21,.71,0,3.58,0,.08)
  box(root,iron,3.37,.076,.03,0,3.58,.348,.014)
  for(const x of [-2.07,2.07]) {
    for(const z of [-.89,.89]) {
      cyl(root,ebony,.22,.12,x,.06,z)
      cyl(root,brass,.11,.035,x,.39,z)
      cyl(root,iron,.073,.063,x,.42,z,6)
    }
    cyl(root,teal,.285,.15,x,.45,0,32,.235)
    cyl(root,brass,.19,.11,x,.565,0)
    cyl(root,steel,.115,3.11,x,2.06,0)
    cyl(root,brass,.19,.34,x,3.568,0)
    cyl(root,iron,.126,.093,x,3.78,0,6)
    cyl(root,steel,.076,.025,x,3.836,0)
  }
  for(const y of [.48,3.62]) {
    cyl(root,teal,.465,.2,0,y,0)
    cyl(root,brass,.39,.245,0,y,0)
  }
  cyl(root,iron,.268,.125,0,3.79,0,6)

  // Sliding crosshead. An enamel plate identifies the total moving load.
  const carriage=group(root,0,rest,0)
  carriage.name='Crosshead'
  box(carriage,teal,4.26,.34,.54,0,0,0,.084)
  for(const x of [-2.07,2.07]) {
    cyl(carriage,bronze,.239,.578,x,0,0)
    cyl(carriage,teal,.256,.414,x,0,0)
    for(const y of [-.216,.216]) cyl(carriage,gold,.252,.047,x,y,0)
    disk(carriage,brass,.084,.046,x,.003,.25)
  }
  box(carriage,brass,2.56,.631,1.095,0,0,0,.087)
  cyl(carriage,bronze,.424,.744,0,0,0,8)
  box(carriage,ebony,1.76,.43,.056,0,0,.556,.027)
  if(globalThis.document) {
    const sign=document.createElement('canvas')
    sign.width=384
    sign.height=112
    const c=sign.getContext('2d')
    c.fillStyle='#fff6db'
    c.textAlign='center'
    c.font='bold 94px sans-serif'
    c.fillText(load+' N',192,91)
    const map=new T.CanvasTexture(sign)
    map.colorSpace=T.SRGBColorSpace
    mesh(carriage,new T.PlaneGeometry(1.34,.4),
      new T.MeshBasicMaterial({map,transparent:true,toneMapped:false}),0,0,.589)
  }
  for(const x of [-.755,.755]) disk(carriage,gold,.052,.023,x,0,.585)

  // Each engraved graduation is exactly one model centimetre apart.
  box(root,bronze,.284,3.3,.12,2.494,2.02,.125,.027)
  box(root,gold,.236,3.21,.041,2.494,2.02,.196,.016)
  box(root,teal,.36,.153,.366,2.37,3.57,.04,.028)
  for(let i=0;i<=travel;i++)
    box(root,ebony,i%2?.096:.177,.026,.012,i%2?2.45:2.49,rest+.1*i,.22,0)
  box(carriage,red,.24,.078,.101,2.246,0,.259)
  cyl(carriage,red,.094,.154,2.391,0,.26,4,0).rotation.z=-Math.PI/2

  // The wheel and screw rotate together. Two helices share one shaft.
  const spindle=group(root)
  spindle.name='Spindle'
  cyl(spindle,iron,.229,2.91,0,2.145,0)
  const threads={}
  for(const p of [1,2]) {
    threads[p]=mesh(spindle,thread(p/10),steel,0,.766,0)
    threads[p].name='Thread'+p
  }
  cyl(spindle,red,.407,.235,0,wheelY,0)
  cyl(spindle,brass,.354,.051,0,wheelY+.131,0)
  const wheels={}
  for(const radius of [8,16]) {
    const wheel=group(spindle,0,wheelY,0), r=radius/10
    wheel.name='Wheel'+radius
    wheels[radius]=wheel
    ring(wheel,red,r,.127,0,0,0).rotation.x=Math.PI/2
    for(let i=0;i<5;i++) {
      const arm=group(wheel)
      arm.rotation.y=-.85+i*tau/5
      box(arm,red,r-.342,.141,.164,(r+.28)/2,0,0,.059)
      if(i===0) {
        cyl(arm,brass,.166,.215,r,.038,0)
        cyl(arm,iron,.092,.24,r,.203,0)
        ball(arm,gold,.194,r,.342,0)
        cyl(arm,bronze,.069,.038,r,.515,0,6)
      }
    }
    // Fill the gaps between spokes for small fingers.
    const touch=mesh(wheel,new T.CylinderGeometry(r+.19,r+.19,.15,48),
      new T.MeshBasicMaterial({visible:false}))
    touch.castShadow=touch.receiveShadow=false
  }
  return {spindle,carriage,threads,wheels}
}

export default function create(root,state,onChange) {
  const {spindle,carriage,threads,wheels}=machine(root)
  const hud={}
  let turns=0, target=0
  const limit=()=>travel/state.pitch
  function read() {
    const rise=turns*state.pitch, push=load*state.pitch/(tau*state.radius)
    spindle.rotation.y=-tau*turns
    carriage.position.y=rest+rise/10
    hud.text=t('推力 ','Push ')+push.toFixed(1)+' N · '+t('','Turns ')+turns.toFixed(1)+
      t(' 圈 · 升高 ',' · Lift ')+rise.toFixed(1)+' cm'
    hud.hint=rise===travel?t('到顶啦！','At the top!'):t('拖红轮或重物','Drag wheel or load')
  }
  function stop() {
    target=turns
    if(state.auto) {
      state.auto=false
      onChange('auto')
    }
  }
  function configure() {
    for(const key in wheels) wheels[key].visible=key===state.radius
    for(const key in threads) threads[key].visible=key===state.pitch
    read()
    root.updateMatrixWorld()
  }
  function action(key) {
    if(key==='auto' && state.auto) stop()
    else if(key==='auto') {
      state.auto=true
      onChange('auto')
      target=turns===limit()?0:limit()
    } else if(key==='turn') {
      if(state.auto) stop()
      target=turns===limit()?turns-1:Math.min(target+1,limit())
    } else {
      stop()
      if(key!=='radius') target=turns=0
      configure()
    }
  }
  configure()

  const point=new T.Vector3(), plane=new T.Plane()
  let start, previous, grabbed, moved
  function bearing(p) {
    if(p && Math.hypot(p.x,p.z)>.12) return Math.atan2(p.z,p.x)
  }
  function dragTo(n) {
    moved=true
    target=turns=clamp(n,0,limit())
    read()
  }
  function begin() {
    stop()
    moved=false
    start=turns
  }
  function end({cancelled}) {
    if(cancelled) dragTo(start)
    else if(!moved) action('turn')
  }
  const wheel={
    onStart({hit}) {
      begin()
      plane.set(new T.Vector3(0,1,0),-hit.point.y)
      previous=bearing(hit.point)
    },
    onDrag({ray,dx,dy}) {
      // Allow a little touch jitter without losing a one-turn tap.
      if(!moved && Math.hypot(dx,dy)<4) return
      const next=bearing(ray.intersectPlane(plane,point))
      if(next!=null && previous!=null) {
        const a=next-previous
        dragTo(turns+Math.atan2(Math.sin(a),Math.cos(a))/tau)
      }
      previous=next
    },
    onEnd:end
  }
  const slider={object:carriage,cursor:'ns-resize',
    onStart({hit,camera}) {
      begin()
      grabbed=hit.point.y
      const facing=camera.getWorldDirection(point).setY(0).normalize()
      plane.setFromNormalAndCoplanarPoint(facing,hit.point)
    },
    onDrag({ray,dx,dy}) {
      if(!moved && Math.hypot(dx,dy)<4) return
      const hit=ray.intersectPlane(plane,point)
      if(hit) dragTo(start+(hit.y-grabbed)*10/state.pitch)
    },onEnd:end}
  return {hud,action,fov:23,polarRange:[.72,1.38],
    portrait:[6.32,6.12,1.71,.14,.46],view:[6.42,5.5,1.71,.19,.45],
    getGrabbables:()=>[{object:wheels[state.radius],...wheel},slider],
    update(dt) {
      if(turns!==target) {
        const before=Math.floor(turns)
        const step=dt*1.05
        turns=Math.abs(target-turns)<=step?target:turns+Math.sign(target-turns)*step
        if(Math.floor(turns)!==before) click()
        if(turns===target) stop()
      }
      read()
    }}
}
