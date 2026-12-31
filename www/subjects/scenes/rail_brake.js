import { t } from '../i18n.js'

// OpenStax, College Physics 2e §2.5, motion at constant acceleration.
// https://openstax.org/books/college-physics-2e/pages/2-5-motion-equations-for-constant-acceleration-in-one-dimension
// UK Rail Accident Investigation Branch, report 10/2010, §34: example
// passenger train brake rates span 0.3–1.2 m/s². These two rates are
// illustrative settings, not the performance of any particular train.
// https://assets.publishing.service.gov.uk/media/66c4b1e02e8f04b086cdf4d5/R102010_100621_Exeter_St_Davids.pdf
export function braking(speed, rate, seconds) {
  const time = Math.min(speed / rate, seconds)
  const velocity = speed - rate * time
  return {velocity, distance:(speed + velocity) * time / 2, stopped:velocity === 0}
}

const jade = '#1c5851', brick = '#9b3325', ink = '#243637', paper = '#fffdf2'
const limit = (x, min, max) => Math.max(min, Math.min(max, x))

function shape(c, path, fill, stroke, width = 1) {
  const p = new Path2D(path)
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p) }
}
function box(c, x, y, w, h, fill, radius = 0) {
  c.fillStyle = fill
  if (!radius) return c.fillRect(x, y, w, h)
  c.beginPath()
  c.roundRect(x, y, w, h, radius)
  c.fill()
}
function circle(c, x, y, r, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI*2)
  c.fill()
}
function text(c, words, x, y, size, fill = ink, weight = 600) {
  c.font = weight + ' ' + size + 'px "PingFang SC", "Noto Sans CJK SC", "Lucca Han", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = fill
  c.fillText(words, x, y)
}

// The camera follows the nose. In this close-up only, 20 drawing units = 1 m.
function train(c, distance) {
  // Wheelsets, axle boxes, springs and underfloor equipment
  box(c,-780,-29,757,18,'#223537')
  for (const center of [-470,-358,-78]) {
    for (const x of [center-24, center+24]) {
      circle(c,x,-8,8,'#313939')
      circle(c,x,-8,7,'#a09e8d')
      circle(c,x,-8,5.8,'#425050')
      const angle = distance * 20 / 8
      circle(c,x+4.6*Math.cos(angle),-8+4.6*Math.sin(angle),1,'#ddcfaf')
      box(c,x-6,-16,12,11,'#253539',2)
      box(c,x-4,-11,8,6,'#596563',1.4)
      circle(c,x,-8,2,'#bdc2ad')
    }
    box(c,center-20,-15,40,6,'#596563',2)
    for (let i=-14;i<=14;i+=4) box(c,center+i,-13,1.5,4,'#293c3f')
  }
  box(c,-304,-26,168,19,'#596563',2)
  for (let x=-286;x<-160;x+=5) box(c,x,-15,3,6,'#394749')
  // Roof equipment and articulated pantograph under the contact wire
  box(c,-313,-82,86,9,'#899591',2)
  for (let i=0;i<14;i++) box(c,-307+i*5,-80,3,4,'#445759')
  box(c,-202,-81,46,7,'#47585b',2)
  shape(c,'M-199 -81L-157 -99L-190 -112M-188 -81L-153 -99L-179 -112',null,'#673d2e',2.4)
  shape(c,'M-205 -110L-201 -113H-171L-167 -110',null,ink,2.2)
  // Ivory enamel with a deep teal band wrapping around the driver’s cab
  shape(c,'M-760 -77H-71Q-50 -77 -34 -62L-6 -37Q-1 -32 0 -24L-8 -15H-760Z','#faf6e6','#475b5a',1.3)
  shape(c,'M-760 -77H-71Q-50 -77 -34 -62Q-51 -71 -76 -71H-760Z','#c4c9bc')
  box(c,-760,-70,693,1.3,'#d6d4be')
  shape(c,'M-760 -37H-88Q-37 -37 -11 -29L-1 -26L-9 -16H-760Z','#247166')
  shape(c,'M-760 -33H-85Q-36 -33 -3 -25L-5 -22Q-31 -30 -84 -30H-760Z','#f1b23c')
  shape(c,'M-760 -21H-21L-8 -16H-760Z',jade)
  shape(c,'M-50 -68Q-36 -66 -8 -38L-39 -42Z','#244147')
  shape(c,'M-44 -63L-34 -59L-17 -42L-34 -45Z','#68979c')
  shape(c,'M-39 -44L-31 -54M-35 -56L-27 -49',null,'#172b30',1.3)
  shape(c,'M-16 -23L-1 -25L-5 -17L-23 -11H-37L-34 -17Z','#526260')
  shape(c,'M-23 -35L-6 -33L-3 -29L-15 -30Z',paper,ink)
  box(c,-70,-64,18,22,'#233f46',3)
  box(c,-68,-62,14,15,'#638e94',2)
  // Window reflections and seats
  for (let x=-338; x<=-200; x+=41) {
    box(c,x,-64,35,23,'#182e32',3)
    box(c,x+1.7,-62,31.6,19,'#4c757d',2)
    shape(c,'M'+(x+2)+' -62h24l-15 15h-9Z','#7ea0a3')
    for (const u of [4,20]) box(c,x+u,-50,9,8,'#294950',2)
    box(c,x+17,-63,1.5,21,'#19373b')
    box(c,x+2,-62,31,1,'#b8d1cb')
  }
  for (const x of [-393,-124,-108,-87]) {
    box(c,x,-67,16,49,ink,2)
    box(c,x+1,-66,14,47,'#f4f0de',1)
    box(c,x+2.5,-62,11,20,'#27474e',2)
    box(c,x+1,-37,14,18,'#1e665a')
    box(c,x+1,-33,14,3,'#efb33f')
    box(c,x+11,-41,2,3,'#536361')
    box(c,x+1,-21,14,2,'#6c8a7b')
  }
  // A swallow on the lead car
  shape(c,'M-171 -62Q-157 -62 -150 -54Q-142 -59 -133 -57L-144 -52L-138 -46Q-151 -51 -165 -43L-158 -52Z',jade)
  for (let i=0;i<7;i++) box(c,-417+i*3,-75,3,60,i%2?'#343e3c':'#57605a')
}

function landscape(c, width, height, x, remaining) {
  // Slower scrolling at greater distances keeps distant ridges nearly still.
  function repeat(period, speed, offset, draw) {
    const shift = (offset - x*speed) % period
    for (let i = shift-period; i < width + period; i += period) {
      c.save()
      c.translate(i,0)
      draw()
      c.restore()
    }
  }
  repeat(430,.017,0,()=>{
    c.translate(0,-Math.max(119,height*.62))
    shape(c,'M-38 0q19 -5 35 -4q17 -25 39 -12q18 -3 26 9q44 0 57 7ZM262 -4q10 -5 30 -6q18 -18 32 -6q20 -3 31 8l47 4Z','#fcf9ec')
  })
  repeat(510,.025,0,()=>{
    shape(c,'M0 -71Q29 -74 57 -103L78 -88L114 -114L139 -95L148 -98L202 -69L239 -85L287 -65L362 -95L396 -82L438 -101L510 -71V0H0Z','#a0b7ac')
    shape(c,'M0 -67L57 -103L49 -86L60 -90L34 -63ZM71 -72L114 -114L106 -91L119 -94L100 -76ZM362 -95L351 -73L332 -71Z','#849f97')
    shape(c,'M0 -62L36 -79L65 -72L109 -91L124 -82L152 -86L196 -61L232 -70L273 -62L327 -72L361 -79L391 -68L434 -87L469 -73L510 -62V0H0Z','#8da99d')
    shape(c,'M0 -56Q58 -84 92 -66T187 -59Q219 -88 261 -74T354 -54T431 -73L510 -56V0H0Z','#709488')
  })
  box(c,0,-45,width,45,'#dfbc63')
  repeat(290,.084,54,()=>{
    for (const u of [0,42,69,112,150,155,204]) {
      const y = -50-(u%17)
      box(c,u-1,y,2,-y-36,'#4a6255')
      circle(c,u,y,6+u%6,u%2?'#3f7261':'#527e61')
      circle(c,u-2,y-3,5,'#789857')
    }
    for (const u of [11,35,87,179]) {
      box(c,u,-56,23,17,'#f6e7c9')
      box(c,u,-56,6,17,'#c4b796')
      box(c,u+13,-51,4,5,'#557371')
      box(c,u+7,-51,4,5,'#557371')
      c.save()
      c.translate(u,-56)
      shape(c,'M-3 0L4 -7H18L26 0Z','#604a40')
      shape(c,'M-3 0L4 -7H11L6 0Z','#775d53')
      box(c,0,0,23,2,'#b9ad96')
      c.restore()
    }
    shape(c,'M0 -27L198 -42H290V-27L109 -32L0 -20Z','#9ea956')
    shape(c,'M0 -22L97 -30L137 -20L209 -22L290 -22V-14H0Z','#afba62')
    shape(c,'M0 -13L109 -30M6 -13L111 -28M22 -13L111 -26M46 -13L116 -23M76 -13L118 -21',null,'#848a46',1.4)
  })
  box(c,0,-14,width,17,'#687c4d')
  // A short platform and a stopping post aligned with the ruler below.
  const post = width*.79 + remaining*20
  if (post > -28 && post < width+388) {
    c.save()
    c.translate(post,0)
    box(c,-385,-13,410,15,'#9d9688')
    for (const u of [-325,-213,-101]) box(c,u,-95,5,84,'#495853')
    shape(c,'M-380 -99H-42L-31 -90H-380Z','#844436')
    box(c,-380,-91,349,4,'#46413a')
    box(c,-2,-87,4,85,'#454f4c')
    box(c,-14,-91,28,26,jade,2)
    box(c,-9,-81,18,5,paper)
    c.restore()
  }
  repeat(900,1,width*.94,()=>{
    box(c,0,-127,4,128,'#5f706b')
    box(c,1,-127,1,128,'#bac5b9')
    shape(c,'M2 -123L-35 -116H3M-32 -116V-113',null,'#596965',1.8)
  })
  box(c,0,-114,width,1,'#536464')
  box(c,0,0,width,20,'#a49d88')
  repeat(13,1,0,()=>{
    box(c,0,4,9,8,'#65574a',1)
    box(c,0,6,9,2,'#897962')
    box(c,4,14,6,2,'#8b8677')
    box(c,2,5,3,2,'#3a4340')
    box(c,1,12,1.5,1.5,'#bcb29a')
  })
  box(c,0,0,width,5,'#384444')
  box(c,0,0,width,1.7,'#cdd2c8')
}

function readings(c,w,size,motion,state) {
  const {distance,velocity,stopped} = motion
  const delta = state.target-distance
  const label = stopped && !delta ? t('到站','Arrived')
    : delta < 0 ? t('超过','Past sign') : t('还差','To sign')
  const speed = velocity*3.6
  const values = [
    [t('车速','Speed'),(speed>0 && speed<1 ? '<1' : Math.round(speed))+' km/h'],
    [t('刹车距离','Braking'),Math.round(distance)+' m'],
    [label,stopped && !delta ? t('刚刚好！','Spot on!') : Math.round(Math.abs(delta))+' m']
  ]
  for(let i=0;i<3;i++) {
    const x=w*(i+.5)/3
    text(c,values[i][0],x,size*1.38,size)
    text(c,values[i][1],x,size*3.02,size*1.34,i===1 || delta<0 && i===2 ? brick : jade,700)
  }
}

function ruler(c,view,distance,target,previous) {
  const {w,h,edge,top,size,rail,sign,mpp,center,half} = view
  const x = m=>edge+m/mpp
  const width = w-2*edge
  box(c,0,top,w,h-top,'#f7f2e5')
  box(c,0,top,w,2,'#a4977b')
  box(c,edge,rail-4,width,8,'#cbc6b4',3)
  for(let i=0;i<=400;i+=10) {
    const major = !(i%100)
    box(c,x(i)-.6,rail+6,1.2,major?10:i%50?4:7,major?ink:'#978c75')
    if (major) text(c,i+(i===400?' m':''),x(i),rail+size*2.1,size)
  }
  if (previous) {
    box(c,edge,rail-12,previous/mpp,3,'#ab7429',1)
    circle(c,x(previous),rail-11,3.5,'#ab7429')
    const room = Math.max(center,w-center)-half
    if (room>size*6) text(c,t('上次 ','Last ')+previous+' m',center<=w/2?w-room/2:room/2,sign,size,'#855414')
  }
  box(c,edge,rail-4,distance/mpp,8,brick,3)
  circle(c,x(distance),rail,7,brick)
  circle(c,x(distance),rail,3,paper)

  const px=x(target)
  box(c,px-1.5,sign,3,rail-sign-7,jade)
  box(c,center-half,sign-size*1.16,half*2,size*2.32,jade,4)
  text(c,t('站牌 ','Stop ')+target+' m',center,sign,size,paper)
  for (const dir of [-1,1]) {
    c.save()
    c.translate(center+dir*(half-13),sign)
    c.scale(dir,1)
    shape(c,'M-2 -4L2 0L-2 4',null,'#f5cf81',2)
    c.restore()
  }
}

export default function create(state,onChange) {
  let time=0, view, gesture, previous
  const motion=()=>braking(state.fast ? 20 : 10, state.gentle ? .5 : 1,time)
  function update(key,value) {
    if (state[key]===value) return
    state[key]=value
    onChange(key)
  }
  function reset() {
    const result=motion()
    if (result.stopped) previous=result.distance
    time=0
    update('run',false)
  }
  function action(key) {
    if (key==='run') {
      if (motion().stopped) reset()
      update('run',!state.run)
    } else {
      reset()
      if (key!=='target') {
        const options=key==='slow'||key==='fast'?['slow','fast']:['gentle','firm']
        for (const option of options) update(option,option===key)
      }
    }
  }
  function tick(dt) {
    if (state.run) {
      time+=dt*5
      if (motion().stopped) update('run',false)
    }
    return state.run
  }
  function draw(c,w,h) {
    const size=limit(w/30,14,19)
    const base=h*.57
    const scale=Math.min(w/420,(base-3.9*size)/130)
    const top=base+19*scale
    const edge=2*size
    const sign=top+(h-top)*.25
    const rail=top+(h-top)*.61
    const current=motion()
    // Keep the full sign within reach even at the ends of the track.
    const mpp=400/(w-2*edge), half=size*5.1
    const center=limit(edge+state.target/mpp,half+8,w-half-8)
    view={w,h,size,edge,top,sign,rail,mpp,half,center}
    box(c,0,0,w,top,'#dcebe7')
    c.save()
    c.translate(0,base)
    c.scale(scale,scale)
    landscape(c,w/scale,base/scale,current.distance*20,state.target-current.distance)
    c.translate(w*.79/scale,0)
    train(c,current.distance)
    c.restore()
    readings(c,w,size,current,state)
    ruler(c,view,current.distance,state.target,previous)
  }
  function move(x) {
    if (gesture?.mode!=='target') return
    const metres=(x-view.edge)*view.mpp + gesture.offset
    const target=limit(Math.round(metres/10)*10,0,400)
    if (target!==state.target) {
      reset()
      update('target',target)
    }
  }
  function down(x,y) {
    if (!view) return
    if (y<view.top) gesture={mode:'train',x,y}
    else {
      const draggingSign=Math.abs(y-view.sign)<view.size*1.5 && Math.abs(x-view.center)<=view.half
      const offset=state.target-(x-view.edge)*view.mpp
      gesture={mode:'target',target:state.target,offset:draggingSign?offset:0}
      if (!draggingSign) move(x)
    }
  }
  function up(x,y,cancelled) {
    if (!gesture) return
    if (gesture.mode==='train') {
      if (!cancelled && Math.hypot(x-gesture.x,y-gesture.y)<12) action('run')
    } else if(cancelled) update('target',gesture.target)
    else move(x)
    gesture=null
  }
  return {draw,action,tick,down,move,up,motion,hover:(x,y)=>y<view?.top?'pointer':'ew-resize'}
}
