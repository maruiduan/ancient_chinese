import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { unlockAudio } from '../stars.js'
import { click } from './workshop-audio.js'
import { group,kit } from './hardware.js'

// HyperPhysics, Simple Machines (wedge), and OpenStax University Physics 1 §5.6.
// https://hyperphysics.phy-astr.gsu.edu/hbase/Mechanics/incline.html
// https://openstax.org/books/university-physics-volume-1/pages/5-6-common-forces
// Design dimensions in mm. Each spring (400 N/m) moves half the gap.
// Over a small displacement, push × d(travel) = 2 × sideForce × d(gap/2).
const width=60, mm=.018, blockWidth=1.12, top=2.86
export function wedgeReading({long,gap}) {
  const ratio=long?2:1
  const sideForce=400*gap/2000
  return {travel:gap*ratio, height:width*ratio, sideForce, push:sideForce/ratio}
}

function prism(points,depth) {
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
}

// The stop marks the starting height. As the carriage descends it exposes
// a strip of brass, one division per centimetre of handle travel.
function guide(root,grip,parts) {
  const {box,iron,teal,brass,steel,red}=parts
  const post=group(root,1.32,0,-.785)
  box(post,teal,.42,5.08,.174,0,3,0)
  box(post,brass,.446,.075,.201,0,5.54,0)
  box(post,iron,.118,2.29,.018,-.109,4.28,.096)
  for(let i=0;i<=12;i++) {
    box(post,0xffefcd,i%2?.092:.156,.024,.01,.055,top+.34+i*10*mm,.09,0)
  }
  const marker=box(post,brass,.108,1,.022,-.109,4.28,.112)
  const stop=box(post,brass,.36,.067,.049,0,5.36,.104)
  box(grip,steel,.755,.118,.096,.784,.34,-.623)
  box(grip,red,.434,.112,.082,1.32,.34,-.609)
  return ({travel,height})=>{
    stop.position.y=top+.34+height*mm
    marker.visible=travel>0
    marker.scale.y=travel*mm
    marker.position.y=stop.position.y-marker.scale.y/2
  }
}

function pressTool(root,parts) {
  const {mesh,box,disk,steel,brass,iron,red,teal}=parts
  const tool=group(root)
  tool.name='Wedge'
  const blade=group(tool)
  mesh(blade,prism([[0,0],[.54,1],[-.54,1]],1.1),steel,0,0,-.55)
  mesh(blade,prism([[0,.15],[.443,.97],[-.443,.97]],.012),teal,0,0,.551)
  const ticks=[]
  for(let i=2;i<12;i++) {
    ticks.push(box(tool,0xffe2a3,i%2?.086:.153,.024,.012,0,i*10*mm,.563,0))
  }
  const grip=group(tool)
  grip.name='RedGrip'
  box(grip,iron,1.11,.083,1.11,0,.042,0)
  box(grip,brass,1.26,.085,1.19,0,.12,0)
  box(grip,red,1.51,.425,1.31,0,.354,0,.092)
  for(const x of [-.52,.52]) {
    disk(grip,brass,.075,.025,x,.35,.659)
    box(grip,iron,.08,.018,.009,x,.35,.673,0).rotation.z=.7
  }
  const chevron=prism([[-.21,.13],[0,0],[.21,.13],[.21,.032],[0,-.103],[-.21,.032]],.009)
  mesh(grip,chevron,0xffefd5,0,.34,.656)
  const setGuide=guide(root,grip,parts)
  return {tool,place({travel,height}) {
    setGuide({travel,height})
    tool.position.y=top-travel*mm
    blade.scale.y=grip.position.y=height*mm
    ticks.forEach((tick,index)=>{
      const y=(index+2)*10
      tick.visible=y<height && y>height*.15+8
    })
  }}
}

function stand(root,parts) {
  const {box,cyl,disk,mesh,rod,brass,gold,iron,walnut,steel,teal}=parts
  const floor=mesh(root,new T.PlaneGeometry(16,16),new T.ShadowMaterial({opacity:.16}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  box(root,walnut,6.2,.27,2,0,.225,0,.061)
  box(root,brass,6.11,.04,1.93,0,.365,0)
  box(root,teal,6.07,.094,1.9,0,.426,0)
  for(const z of [-.36,.36]) {
    rod(root,steel,.07,[-2.67,.534,z],[2.67,.534,z])
  }
  for(const side of [-1,1]) {
    const x=2.8*side
    for(const z of [-.7,.7]) cyl(root,iron,.164,.104,x,.052,z)
    box(root,teal,.46,.145,1.5,x,.54,0)
    box(root,teal,.34,1.39,.86,x,1.29,0,.072)
    box(root,brass,.35,.056,.85,x,1.945,0)
    for(const z of [-.59,.59]) cyl(root,gold,.089,.069,x,.627,z,6)
    for(const y of [.82,1.63]) {
      disk(root,brass,.101,.045,x,y,.436)
      disk(root,iron,.065,.043,x,y,.453,6)
    }
  }
  box(root,gold,1.6,.204,.028,0,.22,1.004)
  for(let i=-6;i<=6;i++) {
    const h=i%2?.062:.122
    box(root,iron,.017,h,.01,i*5*mm,.321-h/2,1.021,0)
  }
  for(const x of [-.7,.7]) disk(root,iron,.037,.014,x,.221,1.024)
}

// A mirrored pair of sliding jaws. A brass shoe keeps the contact corner
// square while the wood has eased edges. Each spring has a guide pin.
function carriage(root,parts,side) {
  const {box,cyl,mesh,rod,oak,brass,steel,teal,red,iron}=parts
  const mount=group(root)
  mount.scale.x=side
  const block=group(mount)
  block.name=side>0?'RightBlock':'LeftBlock'
  box(block,oak,blockWidth,2.14,1.2,blockWidth/2,1.75,0,.041)
  box(block,brass,blockWidth,.057,1.2,blockWidth/2,top-.0285,0,0)
  box(block,teal,blockWidth,.102,1.23,blockWidth/2,.654,0)
  const arrow=prism([[-.31,.078],[.048,.078],[.048,.22],[.33,0],
    [.048,-.22],[.048,-.078],[-.31,-.078]],.008)
  mesh(block,arrow,teal,blockWidth/2,1.73,.601)
  box(block,brass,.086,.072,.47,.044,.641,.807)
  mesh(block,prism([[0,.64],[.117,.64],[0,.335]],.043),red,0,0,1.015)
  const y=1.63
  rod(mount,steel,.075,[1.15,y,0],[2.65,y,0])
  for(const [frame,x] of [[block,blockWidth+.035],[mount,2.594]]) {
    cyl(frame,iron,.262,.081,x,y,0).rotation.z=Math.PI/2
    cyl(frame,brass,.22,.102,x,y,0).rotation.z=Math.PI/2
  }
  const turns=Array.from({length:97},(_,i)=>{
    const a=i*Math.PI/8
    return new T.Vector3(i/96,.208*Math.cos(a),.208*Math.sin(a))
  })
  const spring=mesh(mount,new T.TubeGeometry(new T.CatmullRomCurve3(turns),96,.035,8),brass,0,y,0)
  spring.name=side>0?'RightSpring':'LeftSpring'
  return {block,side,place(gap) {
    block.position.x=gap*mm/2
    spring.position.x=block.position.x+blockWidth+.077
    spring.scale.x=2.55-spring.position.x
  }}
}

export default function create(root,state,onChange) {
  const parts=kit()
  parts.teal=parts.material(0x1e605e,{roughness:.33,metalness:.18})
  parts.red=parts.material(0xb22819,{roughness:.32,metalness:.16})
  const {tool,place}=pressTool(root,parts)
  stand(root,parts)
  const blocks=[-1,1].map(side=>carriage(root,parts,side))
  const hud={}
  let motion,reading
  function read() {
    const {travel,push,sideForce}=reading
    hud.text=t('下压 ','Travel ')+travel+' mm · '+t('用力 ','Push ')+Number(push.toFixed(1))+' N'
    hud.hint=t('每边推力 ','Each side ')+Number(sideForce.toFixed(1))+' N'
  }
  function pose() {
    reading=wedgeReading(state)
    place(reading)
    for(const item of blocks) item.place(state.gap)
    root.updateMatrixWorld()
    read()
  }
  function setGap(value) {
    const gap=T.MathUtils.clamp(Math.round(value),0,width)
    if(state.gap===gap) return
    state.gap=gap
    onChange('gap')
    pose()
  }
  function action(key) {
    motion=null
    if(key==='press'||key==='lift') {
      const to=key==='press'?width:0
      if(to!==state.gap) motion={from:state.gap,to,elapsed:0}
    }
    if(key==='long'||key==='short') {
      for(const k of ['long','short']) {
        state[k]=key===k
        onChange(k)
      }
    }
    if(key!=='gap') click()
    pose()
  }
  // Project onto the plane through the hit that contains the travel axis
  // and faces the eye. A drag works even after orbiting behind the bench.
  function handle(object,side=0) {
    const axis=side?new T.Vector3(side,0,0):new T.Vector3(0,-1,0)
    const plane=new T.Plane(),point=new T.Vector3()
    let start,gap,dragged
    return {object,cursor:side?'ew-resize':'ns-resize',
      onStart({ray,hit}) {
        unlockAudio()
        motion=null
        dragged=false
        gap=state.gap
        start=hit.point.dot(axis)
        const normal=ray.direction.clone().addScaledVector(axis,-ray.direction.dot(axis))
        plane.setFromNormalAndCoplanarPoint(normal.normalize(),hit.point)
      },
      onDrag({ray,dx,dy}) {
        if(Math.hypot(dx,dy)<4 && !dragged) return
        dragged=true
        if(!ray.intersectPlane(plane,point)) return
        const delta=(point.dot(axis)-start)/mm
        setGap(gap+delta*(side?2:width/reading.height))
      },
      onEnd({cancelled}) {
        if(cancelled) setGap(gap)
        else if(!dragged) action(gap===width?'lift':'press')
        else click()
      }}
  }
  const items=[handle(tool),...blocks.map(({block,side})=>handle(block,side))]
  pose()
  return {hud,action,getGrabbables:()=>items,fov:22,polarRange:[.69,1.52],
    view:[7.16,7.08,2.57,.22,.213],portrait:[7.25,8.18,2.57,.144,.18],
    update(dt) {
      if(!motion) return read()
      motion.elapsed+=dt
      const progress=T.MathUtils.smoothstep(motion.elapsed,0,1.2)
      setGap(T.MathUtils.lerp(motion.from,motion.to,progress))
      if(progress===1) {
        motion=null
        click('switch')
      }
    }}
}
