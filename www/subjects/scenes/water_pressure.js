import { t } from '../i18n.js'

// OpenStax University Physics Vol. 1 §§14.1, 14.6 (gauge pressure, Torricelli).
// https://openstax.org/books/university-physics-volume-1/pages/14-1-fluids-density-and-pressure
// https://openstax.org/books/university-physics-volume-1/pages/14-6-bernoullis-equation
// Purdue Physics demonstration 2B-07 (horizontal jets from a tank).
// https://www-veritas.physics.purdue.edu/demos/display_page.php?item=2B-07
// The probe sits in still water away from the small horizontal outlet.
// Heights are cm. SI calculation uses fresh water ≈ 1000 kg/m³ and g ≈ 9.8 m/s².
const gravity=9.8, density=1000
export function readings(water,height,open=true) {
  const depth=Math.max(0,water-height)
  const head=gravity*depth/100
  const speed=open ? Math.sqrt(2*head) : 0
  const duration=Math.sqrt(2*height/100/gravity)
  return {depth, pressure:density*head/1000, speed, duration, reach:speed*duration*100}
}

// Use the same scale for both axes, even on narrow phones.
function bench(width,height) {
  const scale=Math.min(width/360,height/390,1.6)
  const w=width/scale, h=height/scale
  const wall=Math.min(w*.38,w-235)
  const span=Math.min(h-180,w-wall-58)
  const base=(h+span+66)/2
  return {w,scale,wall,base,cm:span/100,tip:wall+20,left:Math.max(35,wall*.17),
    probe:wall*.63, meterX:wall+14, meterY:base-span-117}
}

const ink='#243f44', cream='#fffaf0', brass='#ce8d35', red='#a13829'
const aqua='#19728d', sky='#90d5e2'
const circle=Math.PI*2

function box(c,x,y,w,h,r,fill,stroke,width=1) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fillStyle=fill
  c.fill()
  if(stroke) {
    c.strokeStyle=stroke
    c.lineWidth=width
    c.stroke()
  }
}

function disc(c,x,y,r,color) {
  c.beginPath()
  c.arc(x,y,r,0,circle)
  c.fillStyle=color
  c.fill()
}

function line(c,x,y,x2,y2,color,width=1) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(x2,y2)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function label(c,text,x,y,size,color=ink,align='center') {
  c.font='600 '+size+'px "PingFang SC","Noto Sans CJK SC","Lucca Han",sans-serif'
  c.textBaseline='middle'
  c.textAlign=align
  c.fillStyle=color
  c.fillText(text,x,y)
}

function bolt(c,x,y) {
  disc(c,x,y,3.6,ink)
  disc(c,x,y-.4,2.8,'#d5c6ae')
  line(c,x-1.2,y+1,x+1.2,y-1,ink)
}

function meter(c,{meterX,meterY,w},data) {
  c.save()
  c.translate(meterX,meterY)
  const width=Math.min(260,w-meterX-15)
  box(c,0,4,width,94,11,ink)
  box(c,0,0,width,94,11,'#507871',ink,1.6)
  box(c,88,8,width-96,78,5,'#e5eee1',ink,1.5)
  line(c,100,47,width-17,47,'#9bafa5')
  for (const x of [8,width-8]) for(const y of [8,86]) bolt(c,x,y)
  label(c,t('水深','Depth'),98,27,14,ink,'left')
  label(c,data.depth+' cm',width-16,27,15,ink,'right')
  label(c,t('喷速','Jet'),98,66,14,ink,'left')
  label(c,data.speed.toFixed(1)+' m/s',width-16,66,15,ink,'right')

  // Analogue dial. The hub sits above the number so the needle never masks it.
  c.translate(47,47)
  disc(c,0,0,44,ink)
  disc(c,0,0,42.5,'#d6b36e')
  disc(c,0,0,40,ink)
  disc(c,0,0,38.5,cream)
  c.save()
  c.translate(0,-5)
  for(let i=0;i<=20;i++) {
    c.save()
    c.rotate((i/20-.5)*Math.PI)
    line(c,0,-31,0,i%5===0?-23:-27,ink,i%5===0?2:1)
    c.restore()
  }
  c.save()
  c.rotate((data.pressure/10-.5)*Math.PI)
  line(c,0,-26,0,3,red,2.6)
  c.restore()
  disc(c,0,0,4,ink)
  c.restore()
  label(c,t('水压','Pressure'),0,7,13)
  label(c,data.pressure.toFixed(1)+' kPa',0,23.5,13,red)
  c.restore()
}

function tank(c,b,surface,flow,time) {
  const {wall,left,base,cm}=b
  const top=base-100*cm-12
  box(c,left,top,wall-left,base-top,4,'#f8fbf6','#669396',2)
  c.fillStyle='#93d8e5'
  c.fillRect(left+1,surface,wall-left-2,base-surface)
  c.fillStyle='#5fb5c33d'
  c.fillRect(left+3,surface+5,wall-left-6,base-surface-5)
  for(let i=0;i<14;i++) {
    const x=left+12+(i*61)%(wall-left-24)
    const y=base-7-((i*.417+time*.12)%1)*(base-surface-13)
    disc(c,x,y,1+i%3,'#e5ffffb0')
    disc(c,x+.5,y+.45,i%3,'#96d3dc')
  }
  // Meniscus, reflected highlights and a fixed height scale.
  for(let j=0;j<2;j++) {
    c.beginPath()
    for(let x=left+2;x<wall;x+=2) {
      const y=surface+j*3+(flow?1:0)*Math.sin(x*.12+time*4+j*.4)
      c.lineTo(x,y)
    }
    c.lineWidth=2
    c.strokeStyle=j?'#d4fcfa':aqua
    c.stroke()
  }
  line(c,left+5,top+2,left+5,base-2,'#ffffff9c',4)
  line(c,wall-5,top+2,wall-5,base-2,'#ffffff6c',2)
  for(let i=0;i<=100;i+=5) {
    const y=base-i*cm
    line(c,left,y,left+(i%25?5:11),y,ink,i%25?1:1.6)
    if(i && !(i%25)) label(c,i,left-5,y,14,ink,'right')
  }
  box(c,left-5,top-3,wall-left+10,6,3,'#d7efeb','#668e93',1.5)
  box(c,wall-3,top+4,6,base-top-4,1,'#8fa9a7',ink)
  line(c,wall-1,top+6,wall-1,base-3,cream,1.5)
}

function probe(c,b,y,depth,open) {
  const {wall,probe,meterX,meterY}=b
  c.beginPath()
  c.moveTo(probe,y)
  c.lineTo(probe,meterY+79)
  c.quadraticCurveTo(probe,meterY+47,probe+30,meterY+47)
  c.lineTo(meterX,meterY+47)
  c.strokeStyle=ink
  c.lineWidth=5
  c.stroke()
  c.strokeStyle='#709290'
  c.lineWidth=1.4
  c.stroke()
  // Mark only the submerged length of the probe cable.
  if(depth>0) {
    const surface=y-depth*b.cm
    line(c,probe,surface,probe,y,'#f8b53a',2.5)
    line(c,probe-6,surface,probe+6,surface,ink,2)
  }
  box(c,meterX-9,meterY+41,10,12,2,brass,ink)
  line(c,probe,y,wall,y,'#354d4f',6)
  line(c,probe,y-1,wall,y-1,'#b9cac6',2)
  box(c,wall-6,y-12,13,24,2,brass,ink,1.4)
  box(c,wall+7,y-6,13,12,2,'#d7ad63',ink,1.5)
  line(c,wall+9,y-3,wall+18,y-3,'#ffe7ae',2)
  box(c,wall+17,y-7,4,14,1,open?ink:red,ink)
  disc(c,probe,y,17.5,ink)
  disc(c,probe,y,16,'#bd701c')
  disc(c,probe,y-1.5,14.5,'#ffdf8b')
  disc(c,probe,y-1,13,'#f9c04e')
  for(const dir of [-1,1]) for(const side of [-1,1]) {
    line(c,probe+side*5,y+dir*4,probe,y+dir*9,'#5b3922',2.4)
  }
}

// An exact quadratic Bézier with a horizontal tangent at the nozzle.
// White flecks follow equal intervals of flight time, falling faster as they go.
function stream(c,b,height,data,time,guide=false) {
  const {tip,base,cm}=b
  const y=base-height*cm, end=tip+data.reach*cm
  c.beginPath()
  c.moveTo(tip,y)
  c.quadraticCurveTo((tip+end)/2,y,end,base)
  if(guide) {
    c.setLineDash([6,6])
    c.lineWidth=2
    c.strokeStyle=red
    c.stroke()
    c.setLineDash([])
    disc(c,tip,y,4,red)
    disc(c,end,base,4,red)
    return
  }
  c.lineWidth=6
  c.strokeStyle=aqua
  c.stroke()
  c.lineWidth=3.6
  c.strokeStyle=sky
  c.stroke()
  for(let age=time%.055;age<data.duration;age+=.055) {
    const f=age/data.duration
    disc(c,tip+f*(end-tip),y+f*f*(base-y),1.45,'#f3ffff')
  }
  for(let i=0;i<9;i++) {
    const f=(time*3+i/9)%1
    disc(c,end+f*(i%2?-1:1)*(10+i),base-4*f*(1-f)*(6+i),1.7,i%3?aqua:sky)
  }
}

function tray(c,{w,base,tip,left,cm},data) {
  box(c,left-5,base+29,w-left-9,8,4,'#51422b29')
  box(c,left+8,base+25,23,10,3,ink)
  box(c,w-51,base+25,23,10,3,ink)
  box(c,left-7,base,w-left-5,29,5,'#96623b','#583e2e',1.5)
  box(c,left-7,base,w-left-5,25,4,'#ddb680')
  for(let i=0;i<6;i++) {
    const x=left+21+61*i
    if(x+49<w-18) line(c,x,base+22,x+48,base+21,'#b6773b40',1.3)
  }
  line(c,left-3,base+1,w-17,base+1,'#f8e7b4',2)
  bolt(c,left+3,base+13)
  bolt(c,w-19,base+7)
  label(c,t('距离','Reach')+' · cm',tip-21,base+13,14,ink,'right')
  for(let i=0;i<=100;i+=5) {
    const x=tip+i*cm
    line(c,x,base,x,base+(i%25?3:7),ink)
    if(!(i%25)) label(c,i,x,base+16.5,14)
  }
  if(data.speed) {
    const x=tip+data.reach*cm
    line(c,x,base-2,x,base+6,red,3)
  }
}

export default function create(state,onChange) {
  let b,time=0,held
  const read=()=>readings(state.water,state.height,state.gate)
  function target(x,y) {
    const {scale,tip,wall,left,base,cm}=b
    if(x/scale<left-8 || x/scale>tip+12) return
    const height=(base-y/scale)/cm
    if(height<0 || height>110) return
    if(x/scale>=wall-8 && Math.abs(height-state.height)*cm<20) return 'gate'
    return 'height'
  }
  function change(key) {
    state[key]=!state[key]
    onChange(key)
  }
  function move(x,y) {
    if(held!=='height') return
    const h=Math.round((b.base-y/b.scale)/b.cm)
    state.height=Math.min(90,Math.max(10,h))
    onChange('height')
  }
  return {
    action(key) {
      if(key==='guide' || key==='gate') change(key)
    },
    hover(x,y) {
      const part=target(x,y)
      return part==='gate'?'pointer':part?'ns-resize':''
    },
    down(x,y) {
      held=target(x,y)
      move(x,y)
    },
    move,
    up(x,y,cancelled) {
      if(!cancelled && held==='gate' && target(x,y)==='gate') change('gate')
      held=null
    },
    tick(dt) {
      const running=read().speed>0
      if(running) time+=dt
      return running
    },
    draw(c,w,h) {
      b=bench(w,h)
      const data=read()
      c.save()
      c.scale(b.scale,b.scale)
      tank(c,b,b.base-b.cm*state.water,data.speed,time)
      tray(c,b,data)
      if(state.guide) stream(c,b,state.water/2,readings(state.water,state.water/2),time,true)
      if(data.speed) stream(c,b,state.height,data,time)
      probe(c,b,b.base-b.cm*state.height,data.depth,state.gate)
      meter(c,b,data)
      c.restore()
    }
  }
}
