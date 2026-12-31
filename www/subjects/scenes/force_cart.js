import { t } from '../i18n.js'

// NASA Glenn, Newton’s Laws of Motion, F_net = ma for a constant mass.
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/newtons-laws-of-motion/
// OpenStax, University Physics I §6.2, static limit and kinetic friction.
// https://openstax.org/books/university-physics-volume-1/pages/6-2-friction
// In this experiment μs g = μk g = 1 N/kg when enabled. This is a teaching
// parameter, not a measured coefficient for a particular runner and ice.
function resistance(push,v,limit) {
  if(!limit) return 0
  if(v) return -Math.sign(v)*limit
  return -Math.sign(push)*Math.min(Math.abs(push),limit)
}

export default function create(state,onChange) {
  let x=0, v=0, direction=0, remaining=0, drag, width, height
  function readings() {
    const m=state.load?2:1
    const push=(drag?.direction ?? direction)*state.strength
    const friction=resistance(push,v,state.friction?m:0)
    return {x,v,m,push,friction,net:push+friction}
  }
  function tick(dt) {
    if(drag) return false
    // Integrate each interval of constant acceleration exactly. Both the
    // end of a push and the instant of rest can fall inside a frame.
    while(dt>0 && (v || remaining)) {
      const {net,m}=readings()
      const a=net/m
      const stop=a*v<0?-v/a:Infinity
      const h=Math.min(dt,stop,remaining || Infinity)
      x+=h*(v+a*h/2)
      v=h===stop?0:v+a*h
      if(Math.abs(v)<1e-10) v=0 // Equal and opposite impulses can leave roundoff.
      if(remaining) {
        remaining-=h
        if(remaining<1e-10) remaining=direction=0
      }
      dt-=h
    }
    return !!(v || remaining)
  }
  function action(key) {
    drag=null
    if(key==='load' || key==='friction') {
      state[key]=!state[key]
      onChange(key)
    }
    if(key==='load' || key==='reset') x=v=remaining=direction=0
    if(key==='left' || key==='right') {
      direction=key==='left'?-1:1
      remaining=1
    }
  }
  function down(px,py) {
    if(py<height*.2) return
    drag={start:px,direction:0,strength:state.strength}
  }
  function move(px) {
    if(!drag) return
    const dx=px-drag.start
    drag.direction=Math.abs(dx)<5?0:Math.sign(dx)
    state.strength=drag.direction?Math.min(4,Math.ceil(Math.abs(dx)/(.09*width))):drag.strength
    onChange('strength')
  }
  function up(px,py,cancelled) {
    if(!drag) return
    if(cancelled) {
      state.strength=drag.strength
      drag=null
      onChange('strength')
      return
    }
    move(px)
    const sign=drag.direction || Math.sign(px-width/2)
    action(sign<0?'left':'right')
  }
  function draw(c,w,h) {
    width=w
    height=h
    const r=readings(), scale=Math.min(w/430,h/445)
    const shift=w*.115*Math.tanh(x/1.6)
    const sledX=w*.5+shift
    // Let the sled travel from the centre, then track it at a fixed offset.
    backdrop(c,w,h,x*scale*134-shift,scale*268)
    sled(c,sledX,h*.665,scale,r.m)
    if(!remaining && !drag) {
      for(const side of [-1,1]) {
        c.save()
        c.translate(sledX+side*scale*146,h*.548)
        c.scale(side*scale,scale)
        path(c,[[-6,-12],[6,0],[-6,12]],null,'#f6faf9',10)
        path(c,[[-6,-12],[6,0],[-6,12]],null,red,5)
        c.restore()
      }
    }
    instruments(c,w,h,r,drag?.direction)
  }
  return {draw,tick,action,down,move,up,readings,hover:(x,y)=>y>=height*.2?'ew-resize':''}
}

const ink='#252a2c', red='#a02f1f', teal='#145957', brass='#ecb453', leather='#6a3925'
const paper='#fbf8f0'
function path(c,points,fill,stroke,line=1) {
  c.beginPath()
  for(const [x,y] of points) c.lineTo(x,y)
  if(fill) {
    c.closePath()
    c.fillStyle=fill
    c.fill()
  }
  if(stroke) {
    c.lineWidth=line
    c.strokeStyle=stroke
    c.stroke()
  }
}
function box(c,x,y,w,h,color,r=0) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fillStyle=color
  c.fill()
}
function dot(c,x,y,r,color) {
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  c.fillStyle=color
  c.fill()
}
function label(c,str,x,y,size,color=ink) {
  c.font='600 '+size+'px "PingFang SC","Noto Sans CJK SC","Lucca Han",sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillStyle=color
  c.fillText(str,x,y)
}

function backdrop(c,w,h,scroll,interval) {
  box(c,0,0,w,h,'#e5eeed')
  const hill=w*.95
  // Three depths scroll at different speeds. The mountain profile is
  // periodic so that even a long frictionless run needs no artificial end.
  for(let i=-1;i<=2;i++) {
    c.save()
    c.translate(i*hill-(scroll*.028%hill),h*.55)
    c.scale(hill,h*.31)
    path(c,[[0,0],[0,-.35],[.14,-.73],[.2,-.6],[.31,-.91],[.48,-.5],[.74,-.77],[1,-.35],[1,0]],'#c4d6d9')
    path(c,[[0,0],[0,-.38],[.1,-.53],[.21,-.29],[.38,-.61],[.52,-.37],[.61,-.45],[.81,-1],[1,-.38],[1,0]],'#a2bec8')
    path(c,[[.68,-.64],[.81,-1],[.93,-.61],[.84,-.75],[.82,-.67],[.785,-.78],[.74,-.68],[.74,-.74]],'#f7faf7')
    path(c,[[.81,-1],[.93,-.61],[.84,-.75],[.82,-.67],[.785,-.78]],'#d6e3e4')
    path(c,[[.21,-.29],[.38,-.61],[.45,-.47],[.39,-.52],[.36,-.45],[.34,-.49]],'#eef4f4')
    c.restore()
  }
  const pitch=w*.092
  for(let n=-2;n<14;n++) {
    const seed=n+Math.trunc(scroll*.15/pitch)
    const size=h*(.08+.088*(1+Math.cos(seed*7.7)))
    const x=n*pitch-scroll*.15%pitch
    c.save()
    c.translate(x,h*.57)
    c.scale(size,size)
    const color=seed%3?'#759d9a':'#507d7a'
    for(let j=0;j<3;j++) {
      const a=.132+j*.055, y=j*.25-1
      path(c,[[0,y],[-a,y+.45],[0,y+.418],[a,y+.45]],color)
      path(c,[[0,y],[-a*.75,y+.345],[-a*.38,y+.27],[0,y+.32]],'#c4d9d5')
    }
    c.restore()
  }
  path(c,[[0,h*.513],[w*.43,h*.555],[w,h*.518],[w,h],[0,h]],'#f6faf9')
  box(c,0,h*.635,w,h*.045,'#d6e5e9')
  box(c,0,h*.655,w,h*.009,'#a6c2c9')
  for(let i=-1;i<=6;i++) {
    const step=w*.234
    const x=i*step-scroll%step
    box(c,x,h*.629,step*.34,2,'#aec8ce',1)
    box(c,x+step*.46,h*.681,step*.24,2,'#d6e5e9',1)
    box(c,x+step*.61,h*.708,step*.06,2,'#d6e5e9',1)
  }
  // Snow markers at regular intervals, behind the runners.
  for(let i=-1;i<w/interval+2;i++) {
    const x=i*interval-scroll%interval+w*.052
    box(c,x-2,h*.468,4,h*.14,'#7b5a40',1.5)
    box(c,x-4,h*.455,8,h*.071,'#ad3927',2)
    box(c,x-4,h*.48,8,h*.018,paper)
  }
}

function sled(c,x,y,scale,mass) {
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.beginPath()
  c.ellipse(0,0,116,6,0,0,2*Math.PI)
  c.fillStyle='#6f909b80'
  c.fill()
  for(const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    path(c,[[25,-39],[57,-5],[73,-5],[83,-39]],null,'#653a22',9)
    path(c,[[25,-39],[57,-5],[73,-5],[83,-39]],null,'#d2883f',5)
    path(c,[[0,-4],[87,-4],[99,-7],[110,-16],[116,-27],[116,-33]],null,'#533a2b',9)
    path(c,[[0,-6],[87,-6],[99,-9],[109,-17],[115,-28],[115,-33]],null,'#e09d50',5)
    path(c,[[0,-1],[88,-1],[101,-5],[112,-14],[119,-27]],null,'#3e525b',3)
    path(c,[[0,-1],[88,-1],[101,-5],[112,-14],[119,-27]],null,'#d1e1e4',1.2)
    dot(c,115,-33,6,'#6a3925')
    dot(c,115,-33,4,brass)
    dot(c,115,-34,2,paper)
    c.restore()
  }
  path(c,[[-6,-6],[6,-6]],null,'#e09d50',5)
  box(c,-101,-46,202,14,'#633b27',5)
  box(c,-100,-45,200,9,'#c2783d',4)
  box(c,-97,-44,194,3,'#edb668',1.5)
  for(const x of [-82,-27,27,82]) dot(c,x,-39,2,'#5b3d2b')
  if(mass===2) {
    box(c,-88,-70,176,24,'#193c41',5)
    box(c,-86,-68,172,19,'#3f7f78',4)
    box(c,-73,-62,146,6,'#265b5a',3)
    c.translate(0,-24)
  }
  // Pressed steel cargo case with leather straps and a brass weight tag.
  path(c,[[-20,-103],[-20,-110],[-17,-114],[17,-114],[20,-110],[20,-103]],null,'#462d20',6)
  box(c,-20,-116,40,3,'#ae7344',1.5)
  box(c,-82,-105,164,59,'#642920',8)
  box(c,-80,-103,160,53,'#b53b2c',6)
  box(c,-80,-102,160,13,'#ce4936',6)
  box(c,-76,-102,152,3,'#f07e53',2)
  box(c,-80,-91,160,3,'#792b20')
  box(c,-76,-87,152,2,'#d65736')
  for(const x of [-50,50]) {
    box(c,x-7,-105,14,59,'#492e23',3)
    box(c,x-5,-104,10,56,leather,2)
    box(c,x-3,-103,2,54,'#97552d',1)
    box(c,x-8,-89,16,16,brass,2)
    box(c,x-5,-86,10,10,leather,2)
    box(c,x-1,-88,2,10,'#fee8b1',1)
    for(const y of [-64,-58]) dot(c,x,y,1.5,'#33190f')
  }
  box(c,-33,-86,66,31,'#552819',5)
  box(c,-32,-85,64,28,'#efca8b',4)
  label(c,mass+' kg',0,-72,20)
  c.restore()
}

function vector(c,x,y,length,color,h) {
  if(!length) return
  c.save()
  c.translate(x,y)
  c.scale(Math.sign(length),1)
  const l=Math.abs(length), a=Math.min(l*.55,h*1.4)
  path(c,[[0,-h*.43],[l-a,-h*.43],[l-a,-h],[l,0],[l-a,h],[l-a,h*.43],[0,h*.43]],color)
  c.restore()
}

function instruments(c,w,h,{v,push,friction,net},aim) {
  const text=Math.max(14,Math.min(20,w/24,h/21))
  function signed(n,unit) {
    const value=Math.abs(n)
    const display=unit==='N'?value:value && value<.1?'<0.1':value.toFixed(1)
    return (n>0?'→ ':n<0?'← ':'')+display+' '+unit
  }
  const amber='#844508'
  for(const [cx,title,value,color] of [
    [w*.16,t('推力','Push'),signed(push,'N'),red],
    [w*.5,t('速度','Velocity'),signed(v,'m/s'),teal],
    [w*.84,t('摩擦力','Friction'),signed(friction,'N'),amber]
  ]) {
    label(c,title,cx,h*.066,text,color)
    label(c,value,cx,h*.14,text*1.22,color)
  }
  const y=h*.775
  path(c,[[w*.1,y],[w*.9,y]],null,'#b3c4c6',2)
  for(let i=-4;i<=4;i++) dot(c,w*(.5+.1*i),y,text*.17,'#789298')
  const both=push*friction>0?text*.5:0
  vector(c,w*.5,y-both,w*.1*push,red,text*.74)
  vector(c,w*.5,y+both,w*.1*friction,amber,text*.74)
  dot(c,w*.5,y,text*.4,ink)
  dot(c,w*.5,y,text*.18,paper)
  const status=aim?t('松手推','Release'):!net?(v?t('匀速','Coasting'):t('静止','At rest')):
    net*v<0?t('减速','Slowing'):t('加速','Speeding up')
  label(c,t('合力 ','Net force ')+signed(net,'N')+'  ·  '+status,w*.5,h*.909,text*1.1)
}
