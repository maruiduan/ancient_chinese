import { t } from '../i18n.js'

// OpenStax Physics, Tables 11.2 and 11.3, Fig. 11.10. Heat in kJ for
// 0.100 kg, starting at −20 °C. End at saturated vapour, not superheated steam.
// https://openstax.org/books/physics/pages/11-2-heat-specific-heat-and-heat-transfer
// https://openstax.org/books/physics/pages/11-3-phase-change-and-latent-heat
const melting = .1 * 2.09 * 20
const melted = melting + .1 * 334
const boiling = melted + .1 * 4.186 * 100
export const totalHeat = boiling + .1 * 2256
const initial = melting + (melted - melting) * .28
const clamp = (v,max=1) => Math.min(max,Math.max(0,v))

export function sample(heat) {
  const ice = clamp((melted-heat)/(melted-melting))
  const gas = clamp((heat-boiling)/(totalHeat-boiling))
  const temperature = heat < melting ? -20*(1-heat/melting) :
    100 * clamp((heat-melted)/(boiling-melted))
  return {temperature,ice,water:1-ice-gas,gas}
}

function phase({ice,gas},direction) {
  if (ice===1) return t('冰','Ice')
  if (gas===1) return t('水蒸气','Water vapour')
  if (!ice && !gas) return t('水','Water')
  if (!direction) return ice ? t('冰和水','Ice + water') : t('水和水蒸气','Water + vapour')
  if (ice) return direction>0 ? t('冰在融化','Melting') : t('水在结冰','Freezing')
  return direction>0 ? t('水在沸腾','Boiling') : t('水蒸气在凝结','Condensing')
}

const ink='#2d3938', white='#fffdf0', brass='#c58b39'
const tau = Math.PI*2
function paint(c,fill,stroke,width=1) {
  if (fill) {
    c.fillStyle=fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle=stroke
    c.lineWidth=width
    c.stroke()
  }
}
function box(c,x,y,w,h,r,...style) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  paint(c,...style)
}
function oval(c,x,y,rx,ry,...style) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,tau)
  paint(c,...style)
}
function line(c,x,y,u,v,color,width=1) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(u,v)
  paint(c,null,color,width)
}
function label(c,x,y,text,size,color=ink) {
  c.fillStyle=color
  c.font='600 '+size+'px "Noto Sans CJK SC", "Lucca Han", sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(text,x,y)
}

// A faceted block shrinks into the water. Keep its upper face just above
// the surface, and keep that surface level while the floating ice melts.
function block(c,ice,surface,bottom) {
  const size = Math.cbrt(ice)
  c.save()
  c.translate(128,surface-6*size)
  c.scale(size,size*(bottom-surface+6)/100)
  const facet=(path,fill,stroke,width)=>{
    c.beginPath()
    for (const [x,y] of path) c.lineTo(x,y)
    c.closePath()
    paint(c,fill,stroke,width)
  }
  const outer=[[-85,12],[-75,-2],[53,-4],[85,5],[86,81],[68,96],[-61,99],[-82,89]]
  facet(outer,'#c7edf1','#467889',1.3)
  facet([[-85,12],[-75,-2],[53,-4],[85,5],[58,12],[-55,16]],'#effefa')
  facet([[-85,12],[-55,16],[-61,99],[-82,89]],'#70b0c7')
  facet([[85,5],[86,81],[68,96],[58,12]],'#69a8bf')
  facet([[-82,89],[-55,70],[-9,85],[38,70],[86,81],[68,96],[-61,99]],'#518fa9')
  facet([[-72,20],[-55,16],[-1,21],[-24,56],[-54,74]],'#a9deee')
  facet([[-60,97],[33,49],[67,94]],'#87c9dc')
  facet([[-49,18],[-11,14],[4,13],[-30,28]],'#fffdf4c9')
  facet([[15,13],[57,12],[61,45],[42,24]],'#e9ffff')
  facet([[62,14],[81,9],[73,54]],'#a6dfe9')
  facet([[-41,84],[5,75],[31,52],[52,66],[63,95]],'#cbeef299')
  for (const [x,y,endX,endY] of [[-77,14,-74,53],[-55,16,16,13],[40,12,58,12],[58,12,63,54],[-55,16,-58,51],[-55,16,-82,12],[-39,6,2,4]]) {
    line(c,x,y,endX,endY,'#fffef9dc',2.5)
  }
  for (let i=0;i<22;i++) {
    const r=i%6===2 ? 2.4 : 1.3
    oval(c,Math.sin(i*2.34)*42-10,25+(i*53)%55,r,r*1.25,'#fcffffd9','#5c9aba83',.7)
  }
  c.restore()
}

// https://www.usgs.gov/water-science-school/science/water-density
// Magnified cutaway. An open network vibrates in place in ice. Liquid
// neighbours change, and gas molecules cross much larger gaps. The number
// of symbols in the window does not measure mass.
function molecules(c,top,bottom,{ice,water,gas},time,flow) {
  function drawWater(x,y,angle) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    oval(c,0,0,5.1,5.1,'#bb4937','#81352a')
    oval(c,-1.6,-1.6,1.9,1.6,'#e98768')
    for (const sign of [-1,1]) oval(c,sign*5.2,4,3,3,white,'#62685c',.8)
    c.restore()
  }
  const h=bottom-top
  const iceEnd=top+h*ice
  const liquidTop=top+h*gas
  box(c,32,top,192,h,0,'#f2eddc')
  if (ice) {
    box(c,32,top,192,h*ice,0,'#cfe8ed')
    for (let j=0;j*27<h*ice;j++) {
      for (let i=0;i<12;i++) {
        const n=i+19*j
        const y=top+10+j*27+9*((i+j)%2)
        if (y+7>=iceEnd) continue
        drawWater(41+i*15.8+Math.sin(time*17+n),y+Math.cos(time*21+n),n*5.9)
      }
    }
  }
  if (water) {
    const start=bottom-h*water
    box(c,32,start,192,h*water,0,'#a1d4e0')
    // Adjacent rows slide past one another. Wrap just outside the window.
    for (let j=0;j*17+14<h*water;j++) {
      const shift=(j%2 ? 1 : -1)*flow*(14+j%4*3)
      for (let i=0;i<12;i++) {
        const n=i+11*j
        const path=flow*3+n*2.13
        const x=14+((i*19+shift)%228+228)%228
        drawWater(x+2*Math.cos(path),bottom-10-j*17+2*Math.sin(path),n*3+Math.cos(path))
      }
    }
  }
  if (gas) {
    const bounce=v=>Math.abs(v%2-1)
    for (let i=0;i<Math.round(11*gas);i++) {
      const x=43+170*bounce(i*.86+time*(.33+i*.05))
      const y=top+8+(liquidTop-top-16)*bounce(i*.3+time*(1+i*.09))
      drawWater(x,y,time*3+i*4)
    }
  }
}

function sampleWindow(c,h,mix,time,flow,direction,zoom) {
  const {ice,water,gas}=mix
  const top=55, bottom=h-91, surface=bottom-(bottom-top)*.69*(1-gas)
  // Enamel and brushed metal around the viewing window
  box(c,24,42,208,h-119,9,'#49615e',ink,1.5)
  box(c,28,46,200,h-125,6,'#aaafa3',ink)
  box(c,32,top,192,bottom-top,6,'#eff3ed','#3c5556',1.8)
  c.save()
  c.clip()
  if (zoom) molecules(c,top,bottom,mix,time,flow)
  else {
    box(c,32,top,192,bottom-top,0,'#e4eae3')
    if (water) {
      box(c,32,surface,192,bottom-surface,0,'#6ab4c9')
      oval(c,128,surface,100,5*(1-gas),'#9fdfdf','#edffff',1.6)
    }
    if (ice) block(c,ice,surface,bottom)
    if (water) {
      box(c,32,surface,192,bottom-surface,0,'#347da633')
      c.beginPath()
      c.moveTo(32,surface)
      c.bezierCurveTo(84,surface+5,162,surface+6,225,surface)
      paint(c,null,'#f6fffed6',1.5)
    }
    if (gas && water && direction>0) {
      for (let i=0;i<28;i++) {
        const p=(time*(.52+i%7*.09)+i*.31)%1
        const x=46+(i*59)%162+Math.cos(i+time*8)*3
        const y=bottom-p*(bottom-surface)
        const r=(2+i%5)*(.45+.7*p)*Math.min(1,(1-gas)*5)
        oval(c,x,y,r,r,'#d5f7f295','#dbfdfb',.9)
        oval(c,x-.28*r,y-.4*r,r*.33,r*.22,white)
      }
    }
    if (gas && water && direction<0) {
      for (let i=0;i<16;i++) {
        const p=(time*(.35+i%7*.07)+i*.31)%1
        const x=45+(i*59)%165, y=top+p*(surface-top)
        oval(c,x,y,2.5,3.3,'#75b6c6','#387381')
        oval(c,x-.7,y-.9,.8,1.6,white)
      }
    }
    box(c,35,top,9,bottom-top,0,'#325c6729')
    box(c,46,top,8,bottom-top,0,'#ffffff5e')
    box(c,58,top,2,bottom-top,0,'#ffffffb3')
    box(c,206,top,6,bottom-top,0,'#ffffff66')
    box(c,216,top,9,bottom-top,0,'#2c576241')
  }
  c.restore()
  for (const y of [44,bottom+1]) {
    box(c,19,y,218,11,3,'#9e6534','#69492d',1.2)
    box(c,21,y+1,214,7,2,'#d3a05e')
    box(c,37,y+1,32,7,0,'#edc682')
    box(c,44,y+1,7,7,0,'#fff1bb')
    box(c,198,y+1,13,7,0,'#bf8545')
    line(c,23,y+1,233,y+1,'#f9dda5',1.3)
    for (const x of [28,228]) {
      oval(c,x,y+5,3.1,3.1,'#8e572c','#6c4829')
      line(c,x-1.6,y+6.2,x+1.6,y+3.8,'#f4c97d',1.2)
    }
  }
}

function thermometer(c,h,temp) {
  const top=55,base=h-98, step=(base-top)/13
  const at=degrees=>base-step*(degrees+20)/10
  const red='#b43b2c'
  box(c,250,44,87,h-123,9,'#c9c2b0')
  box(c,250,42,87,h-125,9,'#fcf7e6','#877a61',1.3)
  box(c,255,46,77,h-134,6,null,'#e0d6bf')
  for (let v=-20;v<=100;v+=10) {
    const y=at(v), major=v%50===0
    line(c,major ? 290:296,y,301,y,major ? ink : '#787364',major?1.7:1)
    if(major) label(c,272,y,v,14)
  }
  const bulb=base-1
  line(c,314,top,314,bulb,'#52655e',14)
  line(c,314,top,314,bulb,'#d8ded1',11)
  oval(c,314,bulb,11,11,'#d8ded1','#52655e',1.5)
  line(c,314,at(temp),314,bulb,red,6)
  oval(c,314,bulb,7.6,7.6,red)
  oval(c,311,bulb-2.4,2,2,'#ffb89b')
  line(c,312,top,312,bulb-10,'#ffffff60',1.5)
  label(c,293,21,Math.round(temp)+' °C',19,red)
}

const startX=67, endX=293
function consolePanel(c,h,heat,direction) {
  c.save()
  c.translate(0,h-78)
  oval(c,184,64,173,9,'#68583a23')
  for (const x of [27,292]) box(c,x,55,41,12,4,'#30322e')
  box(c,12,-1,336,62,9,'#23463e',ink,1.6)
  box(c,12,-1,336,57,9,'#31685d',ink,1.4)
  line(c,20,1,340,1,'#8ea899',1.3)
  box(c,60,14,240,10,4,'#96a694')
  box(c,60,13,240,9,4,'#1b322e')
  for (let i=0;i<=24;i++) {
    const x=startX+(endX-startX)*i/24
    line(c,x,10,x,i%4 ? 8:5,'#f5ecd7',1)
  }
  // Snowflake and flame are also large touch targets.
  oval(c,35,28,18,18,direction<0?'#285485':'#294c47','#aebead')
  for (let i=0;i<6;i++) {
    c.save()
    c.translate(35,28)
    c.rotate(i*tau/6)
    line(c,0,0,0,-12,'#b9f2ff',2)
    for (const x of [-4,4]) line(c,0,-6,x,-9,'#b9f2ff',1.7)
    c.restore()
  }
  oval(c,325,28,18,18,direction>0?'#9d3727':'#294c47','#aebead')
  c.fillStyle='#ff9b51'
  c.fill(new Path2D('M325 41C316 41 310 32 320 20Q319 26 322 26Q328 23 325 14C342 29 336 40 325 41'))
  c.fillStyle='#ffdf8c'
  c.fill(new Path2D('M325 41C318 41 320 33 326 27C325 32 334 38 325 41'))
  const x=startX+(endX-startX)*heat/totalHeat
  box(c,x-12,6,26,29,5,'#1a3634')
  box(c,x-12,4,24,28,5,brass,'#624a27',1.5)
  box(c,x-11,5,22,23,4,'#efbd54')
  line(c,x-8,6,x+8,6,'#fff2ac',2)
  for (const dx of [-5,0,5]) line(c,x+dx,11,x+dx,23,'#946728',1.7)
  label(c,180,43,t('净吸热 ','Net heat ')+heat.toFixed(1)+' kJ',14,white)
  c.restore()
}

export default function create(state,onChange) {
  let heat=initial, direction=0, time=0, flow=0, scale=1, left=0, height=360
  let dragging=false
  function set(key,value) {
    if (value!==state[key]) {
      state[key]=value
      onChange(key)
    }
  }
  function run(sign) {
    direction=sign>0 && heat<totalHeat ? 1 : sign<0 && heat>0 ? -1 : 0
    set('heat',direction>0)
    set('cool',direction<0)
  }
  function transfer(value) {
    heat=clamp(value,totalHeat)
    if (heat===0 || heat===totalHeat) {
      run(0)
      // Reveal a microscopic view rather than an apparently empty vessel.
      if (heat===totalHeat) set('molecules',true)
    }
  }
  function action(key) {
    if (key==='molecules') set(key,!state[key])
    if (key==='heat') run(state.heat ? 0 : 1)
    if (key==='cool') run(state.cool ? 0 : -1)
    if (key==='reset') {
      run(0)
      heat=initial
      time=flow=0
      set('molecules',false)
    }
  }
  function target(x,y) {
    x=(x-left)/scale
    y/=scale
    if (y>=height-84 && y<height-9 && x>=8 && x<=352) return x<53?'cool':x>307?'heat':'slide'
    if (x>=23 && x<=234 && y>=42 && y<height-84) return 'molecules'
  }
  function move(x) {
    if (dragging) transfer(((x-left)/scale-startX)/(endX-startX)*totalHeat)
  }
  return {
    get heat() { return heat },
    tick(dt) {
      time+=dt
      flow+=dt*(.7+sample(heat).temperature*.012)
      if (direction) transfer(heat+direction*dt*15)
      return !!direction || state.molecules
    },
    action,
    hover(x,y) {
      const key=target(x,y)
      return key==='slide'?'ew-resize':key?'pointer':'default'
    },
    down(x,y) {
      const key=target(x,y)
      dragging=key==='slide'
      if (dragging) {
        run(0)
        move(x)
      } else action(key)
    },
    move,
    up() { dragging=false },
    draw(c,w,h) {
      scale=Math.min(w/360,h/290)
      left=(w-360*scale)/2
      height=h/scale
      const mix=sample(heat)
      c.save()
      c.translate(left,0)
      c.scale(scale,scale)
      label(c,128,21,phase(mix,direction),19)
      sampleWindow(c,height,mix,time,flow,direction,state.molecules)
      thermometer(c,height,mix.temperature)
      consolePanel(c,height,heat,direction)
      c.restore()
    }
  }
}
