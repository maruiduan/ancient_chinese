import { t } from '../i18n.js'

// NASA Glenn, surface gravity on Earth and Moon, D = ρ Cd A v²/2, ρ ≈ 1.2 kg/m³.
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/falling-object-with-air-resistance/
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/properties-of-air-text-version/
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/moon/
// An idealized pair of specimens, not measurements of the Apollo hardware.
// Assume a common Cd·A of 0.01 m² and fixed orientation. Integrate dv/dt = g − k v²
// from rest. Inverting the height function avoids frame-dependent landing times.
export function fall(height, mass, air, moon) {
  const g = moon ? 1.62 : 9.8
  const k = air && !moon ? 1.2 * .01 / (2 * mass) : 0
  const rate = Math.sqrt(g * k)
  const duration = k ? Math.acosh(Math.exp(k * height)) / rate : Math.sqrt(2 * height / g)
  return {
    duration,
    distance(seconds) {
      if (seconds >= duration) return height
      return k ? Math.log(Math.cosh(rate * seconds)) / k : g * seconds * seconds / 2
    }
  }
}

const ink = '#263b3d', red = '#9f3825', jade = '#1f615b'
const tau = Math.PI * 2

function box(c,x,y,w,h,color,r=0) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fill()
}
function disc(c,x,y,r,color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
}
function line(c,x,y,u,v,color,width=1) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(u,v)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function shape(c,path,color) {
  c.fillStyle = color
  c.fill(new Path2D(path))
}
function label(c,x,y,text,size,color=ink) {
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = '600 '+size+'px system-ui, "Lucca Han", sans-serif'
  c.fillStyle = color
  c.fillText(text,x,y)
}

function feather(c) {
  // Split vanes, with each barb cut off by the outside edge.
  const vanes = new Path2D('M-36 -14 Q-47 -30 -29 -47 L-28 -39 Q-27 -51 -16 -56 L-17 -51 Q-12 -64 22 -68 Q41 -70 62 -86 Q56 -64 46 -52 L37 -50 L43 -49 Q33 -34 15 -29 L23 -36 Q8 -22 -6 -22 L-1 -28 Q-14 -15 -36 -14')
  c.fillStyle = '#195260'
  c.fill(vanes)
  c.save()
  c.clip(vanes)
  shape(c,'M-62 0 Q-9 -59 14 -52 L64 -85 V-90 H-65Z','#3a8d94')
  for (let i=0;i<50;i++) {
    const x = i*2-35
    const y = -14-(x+35)*.78+Math.sin((x+34)*.068)*-2
    line(c,x,y,x+9,y-42,i%4 ? '#174b594e' : '#f1ebe587',1)
    line(c,x,y,x+39,y-6,i%3 ? '#8ec7bd9c' : '#f0dda49c',1.1)
  }
  shape(c,'M-15 -45 L-2 -73 L11 -73 L-5 -49 L30 -52 L27 -46 L-12 -42Z','#f1d8a4b3')
  shape(c,'M22 -60 L35 -81 H42 L28 -61 L53 -67 L53 -63 L16 -53Z','#eff6dcb5')
  c.restore()
  shape(c,'M-59 0 Q-43 -4 -18 -27 C5 -49 36 -56 61 -85 C31 -57 1 -52 -21 -30 Q-47 -7 -61 -4Z','#8b6229')
  shape(c,'M-59 -1 Q-46 -6 -20 -29 C3 -49 36 -57 60 -84 C31 -57 1 -52 -21 -30 Q-47 -7 -61 -4Z','#fff1c8')
  for (let i=0;i<7;i++) {
    const x = -37 + i*2
    line(c,x,-15-i,x-9+i,-18-2*i,'#367581',1.5)
    line(c,x,-14-i,x+7,-10-i,'#1d515b',1.4)
  }
}

function hammer(c) {
  c.save()
  c.translate(-29,-60)
  c.rotate(.57)
  // Broad steel face, narrowed neck and chamfered peen.
  shape(c,'M-11 -32 H12 L13 -23 L8 -19 L11 -10 V16 L7 25 L10 31 V35 H-13 V30 L-10 25 L-13 16 V-10 L-8 -19 L-12 -23 Z','#24333c')
  shape(c,'M-10 -31 H8 V-23 L4 -19 L6 -9 V15 L4 24 H-9 L-12 15 V-9 L-7 -19 L-10 -23Z','#526471')
  shape(c,'M-11 -9 L-6 -17 H4 L6 -9 V12 H-11Z','#81949e')
  shape(c,'M-11 -30 H8 V-26 H-11Z M-11 -9 H6 V-6 H-11Z M-11 28 H5 V31 H-11Z','#d5e3de')
  box(c,-2,-8,97,16,'#773c24',4)
  box(c,-2,-7,95,11,'#c47939',4)
  box(c,-2,-6,94,4,'#e8b46a',2)
  for (let i=0;i<3;i++) line(c,19,-4+i*4,74,-3+i*3,'#8c49298a',.7)
  box(c,5,-11,16,22,'#2b3943',1)
  box(c,6,-9,12,15,'#61727c',1)
  box(c,6,-8,12,4,'#bdced1',1)
  disc(c,12,0,3,'#26333e')
  disc(c,11.5,-.5,2,'#c3d1d2')
  box(c,58,-9,39,19,'#692b23',5)
  box(c,60,-8,35,14,'#b53e25',4)
  for (let i=0;i<6;i++) box(c,62+5*i,-7,2.4,14,'#7d2b1e',1)
  box(c,61,-7,33,4,'#f08b51a0',2)
  c.restore()
}

function countryside(c,air) {
  box(c,0,0,600,420,air?'#dcebe8':'#edf0e9')
  for (const [x,y,r] of [[80,60,17],[485,142,14],[245,200,12],[426,48,11]]) {
    box(c,x-r*3,y,6*r,r*.6,'#fffdf5',r)
    disc(c,x-r,y,r,'#fffdf5')
    disc(c,x+r*.4,y,r*.8,'#fffdf5')
  }
  shape(c,'M0 295 Q46 300 102 322 T280 334 Q329 272 479 298 Q528 302 600 262 V420 H0Z','#b7d0c9')
  shape(c,'M0 335 Q138 299 279 349 Q423 358 600 304 V420 H0Z','#99b9ad')
  shape(c,'M0 382 Q65 359 248 352 Q440 307 600 343 V420 H0Z','#cbd0a4')
  // A distant Tuscan bell tower.
  c.save()
  c.translate(57,379)
  c.rotate(.085)
  box(c,-22,-110,44,113,'#e9dfc0')
  box(c,-15,-125,30,15,'#e9dfc0')
  box(c,-15,-125,10,15,'#c4b999')
  for (let i=0;i<7;i++) {
    const y = -110+14*i
    box(c,-24,y,48,3,'#f5ebcd')
    box(c,-23,y+3,46,1,'#a69d85')
    for (let j=-3;j<=3;j++) box(c,j*6-2,y+5,4,9,'#a69d85',[2,2,0,0])
  }
  c.restore()
  shape(c,'M0 369 Q196 357 345 381 Q514 357 600 360 V420 H0Z','#8bb29b')
  for (const [x,y,r] of [[95,370,39],[115,372,57],[525,370,48],[544,367,37],[558,370,66]]) {
    c.fillStyle = '#669384'
    c.beginPath()
    c.ellipse(x,y-r/2,r*.15,r/2,0,0,tau)
    c.fill()
  }
  shape(c,'M0 372 Q143 355 316 389 Q515 344 600 367 V420 H0Z','#afbe88')
}
function lunarSurface(c) {
  box(c,0,0,600,420,'#42576d')
  for (let i=0;i<43;i++) disc(c,i*143%600,i*i*17%300,i%4?.85:1.7,'#cfdae3')
  shape(c,'M0 297 L97 267 L179 317 L244 275 L331 312 L415 291 L466 308 L576 241 L600 260 V420 H0Z','#8895a3')
  shape(c,'M0 297 L97 267 L59 300 L74 294 L54 322Z M466 308 L576 241 L547 282 L555 272 L518 328Z','#c7cbd0')
  shape(c,'M0 329 Q313 285 600 316 V420 H0Z','#bdc3c8')
  for (const [x,y,r] of [[88,356,63],[199,330,31],[230,388,50],[427,351,44],[568,327,28],[532,396,58]]) {
    c.fillStyle = '#e0e0db'
    c.beginPath()
    c.ellipse(x,y,r,r*.18,0,0,tau)
    c.fill()
    c.fillStyle = '#909aa1'
    c.beginPath()
    c.ellipse(x,y+1,r*.86,r*.12,0,0,tau)
    c.fill()
  }
}

function earth(c,x,y,r) {
  c.save()
  c.translate(x,y)
  c.scale(r/32,r/32)
  disc(c,0,0,32,'#81c7dc')
  c.clip()
  shape(c,'M-32 -13 L-12 -25 L5 -25 L-6 -9 L8 4 L-5 22 L-14 -4Z','#c5d988')
  shape(c,'M-17 -27 Q19 -13 5 35 H33 V-34 H-17Z','#244053')
  c.restore()
}

function ruler(c,top,base,y,height,scale) {
  const wide = 22*scale
  box(c,-wide,top-16,2*wide,base-top+16,'#7b5a38',4)
  box(c,1-wide,top-15,2*wide-4,base-top+15,'#e5be76',3)
  box(c,4-wide,top-15,2*wide-10,base-top+15,'#fae5ae',2)
  for (let i=0;i<=20;i++) {
    const tick = base-i*(base-top)/20
    for (const side of [-1,1]) {
      line(c,side*(wide-1),tick,side*(wide-(i%5?5:9)),tick,'#67543a',1.5)
    }
    if (i && i%5 === 0 && Math.abs(tick-y)>24*scale) label(c,0,tick,i*10,14*scale)
  }
  box(c,-33*scale,y-15*scale,66*scale,31*scale,'#64291c',5)
  box(c,-32*scale,y-15*scale,64*scale,28*scale,red,4)
  label(c,0,y,height+' cm',14*scale,'#fff9e1')
}

function dial(c,x,y,scale,time,done) {
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  box(c,-61,-21,122,42,'#172c2d',6)
  box(c,-58,-19,116,37,'#fff6db',4)
  disc(c,-36,0,15,'#d6ccb5')
  disc(c,-36,0,13.5,'#fdf9ec')
  for (let i=0;i<10;i++) {
    const a = i*tau/10
    line(c,-36+10*Math.sin(a),-10*Math.cos(a),-36+12*Math.sin(a),-12*Math.cos(a),ink)
  }
  line(c,-36,0,-36+11*Math.sin(time*tau),-11*Math.cos(time*tau),red,2)
  disc(c,-36,0,2.5,red)
  label(c,17,0,time.toFixed(2)+' s',18,done?jade:ink)
  c.restore()
}

export default function create(state,onChange) {
  let elapsed, running, paths, layout, held

  function reset() {
    elapsed = 0
    running = false
    paths = [.001,1].map(mass=>fall(state.height/100,mass,state.air,state.moon))
  }
  function action(key) {
    if (key==='slow') {
      state.slow = !state.slow
      onChange('slow')
      return
    }
    const modes = ['air','vacuum','moon']
    if (modes.includes(key)) {
      for (const mode of modes) {
        state[mode] = key===mode
        onChange(mode)
      }
    }
    reset()
    running = key==='drop'
  }
  reset()

  function draw(c,w,h) {
    const scale = Math.min(1.4,w/340,h/350)
    const size = Math.min(w/395,h/412,1.8)
    const bar = 36*scale, base = h-59*scale, top = bar+size*94+6
    const start = base - (base-top)*state.height/200
    layout = {w,base,top,scale}
    const done = elapsed >= paths[0].duration
    c.save()
    c.translate(0,bar)
    c.scale(w/600,(base-bar)/420)
    if (state.moon) lunarSurface(c)
    else countryside(c,state.air)
    c.restore()
    if (state.moon) earth(c,w*.5,bar+36*size,21*size)

    // The specimen labels stay put so the objects can travel freely.
    box(c,0,0,w,bar,'#fff9e9')
    const place = state.air ? t('空气中','Air') : state.moon ? t('月球','Moon') : t('真空中','Vacuum')
    const result = state.air ? t('锤子先到','First →') : t('同时落地','A tie!')
    label(c,w/2,bar/2,done ? result : place,16*scale,done ? red : ink)
    label(c,w*.23,bar/2,t('羽毛','Feather')+' · 1 g',14*scale,jade)
    label(c,w*.77,bar/2,t('锤子','Hammer')+' · 1 kg',14*scale,red)

    c.save()
    c.translate(w/2,0)
    c.setLineDash([5,5])
    line(c,-w*.458,start,w*.458,start,state.moon?'#f4eed5':'#8b493a',1.5)
    c.setLineDash([])
    ruler(c,top,base,start,state.height,scale)
    c.restore()

    // Glass chamber edges and the two landing pads.
    for (const x of [0,w]) {
      const s = x ? -1 : 1
      box(c,x,bar,s*15*scale,base-bar,'#fcfffe5e')
      box(c,x+s*6*scale,bar,s*4*scale,base-bar,'#fcfffea1')
    }
    box(c,0,base,w,h-base,'#365457')
    box(c,0,base,w,6*scale,'#966037')
    box(c,0,base,w,3*scale,'#dca76b')
    for (const x of [10*scale,w-10*scale]) {
      for (const y of [base+16*scale,h-10*scale]) {
        disc(c,x,y,3.5*scale,'#b4b5a3')
        line(c,x-2,y+2,x+2,y-2,ink)
      }
    }

    paths.forEach(({duration,distance},i)=>{
      const x = w*(i ? .77 : .23)
      const yAt = time => start + (base-top)*distance(time)/2
      const time = Math.min(duration,elapsed)
      const y = yAt(time)
      box(c,x-w*.178,base,w*.356,5*scale,'#202f32',2)
      const trail = w * (i ? .607 : .393)
      for (let n=1;n*.1<time;n++) {
        const py = yAt(n*.1)
        disc(c,trail,py,3.5*scale,'#fffdf2')
        disc(c,trail,py,2.5*scale,i?red:jade)
      }
      c.save()
      c.translate(x,y)
      c.scale(size,size)
      if (i) hammer(c)
      else feather(c)
      c.restore()
      dial(c,x,base+32*scale,scale,time,time===duration)
    })
  }

  function move(x,y) {
    if (!held) return
    if (!held.dragging && Math.abs(y-held.y)<4) return
    const {base,top} = layout
    held.dragging = true
    const cm = held.ruler ? (base-y)*200/(base-top) : held.origin+(held.y-y)*200/(base-top)
    state.height = Math.max(40,Math.min(200,Math.round(cm)))
    onChange('height')
    reset()
  }
  return {
    draw,action,move,
    tick(dt) {
      if (!running || held) return false
      elapsed = Math.min(paths[0].duration,elapsed+dt*(state.slow ? .5 : 1))
      running = elapsed<paths[0].duration
      return running
    },
    hover(x,y) {
      if (!layout) return 'grab'
      return y>layout.base ? 'pointer' : Math.abs(x-layout.w/2)<33*layout.scale ? 'ns-resize' : 'grab'
    },
    down(x,y) {
      if (!layout) return
      const {w,base,top,scale} = layout
      const ruler = Math.abs(x-w/2)<33*scale && y>=top && y<base
      const dropped = paths[x<w/2?0:1].distance(elapsed)
      held = {height:state.height,origin:state.height-100*dropped,ruler,y,elapsed,running}
    },
    up(x,y,cancelled) {
      if (!held) return
      if (cancelled) {
        state.height = held.height
        onChange('height')
        reset()
        elapsed = held.elapsed
        running = held.running
      } else {
        move(x,y)
        action('drop')
      }
      held = null
    }
  }
}
