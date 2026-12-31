import {t} from '../i18n.js'

// OpenStax, University Physics vol. 3, §2.4, Thin Lenses (ray tracing,
// real images and signed magnification).
// https://openstax.org/books/university-physics-volume-3/pages/2-4-thin-lenses
// All axial distances are in mm. Vertical distances use a separate scale
// throughout the diagram so the two bundles are legible on a phone.
const focal = 100, aperture = 52, halfRocket = 31
export function projection(u,screen) {
  const v = focal*u/(u-focal)
  return {v, magnification:-v/u, sharp:Math.round(v)===screen,
    // Each point on the slide sends a cone through the lens. At a card
    // displaced from focus, its footprint is a disc, by similar triangles.
    radius:aperture*Math.abs(1-screen/v),
    heightAt:(point,lensHeight)=>lensHeight*(1-screen/v)-point*screen/u}
}

const ink='#283a3b', red='#af3523', blue='#156285', brass='#efbf62', bronze='#82512a'
function paint(c,fill,stroke,width=1) {
  if(fill) {c.fillStyle=fill;c.fill()}
  if(stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function rect(c,x,y,w,h,fill,r=0,stroke) {
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  paint(c,fill,stroke)
}
function disc(c,x,y,r,fill,stroke) {
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  paint(c,fill,stroke)
}
function line(c,x,y,X,Y,stroke,width=1) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(X,Y)
  paint(c,null,stroke,width)
}
function label(c,text,x,y,size,color=ink) {
  c.fillStyle=color
  c.font='600 '+size+'px "PingFang SC","Noto Sans CJK SC","Lucca Han",system-ui,sans-serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(text,x,y)
}

// A backlit slide. The two coloured ends are the ray origins.
function rocket(c) {
  c.beginPath()
  c.moveTo(-5,6)
  c.bezierCurveTo(-13,11,-13,20,-12,28)
  c.lineTo(-4,19)
  c.lineTo(4,19)
  c.lineTo(12,28)
  c.bezierCurveTo(13,20,13,11,5,6)
  paint(c,'#d45033','#692c20',1.2)
  rect(c,-4,19,8,9,ink,1)
  rect(c,-6,26,12,5,blue,1,'#1b4155')
  line(c,-4,27,4,27,'#8ac8d5')
  c.beginPath()
  c.moveTo(0,-31)
  c.bezierCurveTo(-10,-19,-11,4,-6,21)
  c.lineTo(6,21)
  c.bezierCurveTo(11,4,10,-19,0,-31)
  c.closePath()
  paint(c,'#fdf0d4',ink,1.2)
  c.save()
  c.clip()
  c.beginPath()
  c.moveTo(0,-31)
  c.bezierCurveTo(7,-14,6,7,1,22)
  c.lineTo(12,22)
  c.lineTo(12,-31)
  paint(c,'#c6c5b0')
  rect(c,-9,-32,18,17,'#cb3e23')
  rect(c,-9,13,18,4,'#28778a')
  line(c,-4,-18,-2,-23,'#ffc4a5',1.6)
  c.restore()
  disc(c,0,-5,5.6,brass,bronze)
  disc(c,0,-5,4,blue,ink)
  disc(c,-1.3,-6.3,1.4,'#ccf3f5')
}

// Integrate rays from a uniform circular pupil using an equal-area spiral.
// One cached slide, one compositing layer, no dependency on canvas filters.
function imageOnCard(layer,slide,magnification,radius) {
  const c=layer.getContext('2d')
  const samples=radius<.25?1:85
  c.save()
  c.clearRect(0,0,layer.width,layer.height)
  c.translate(layer.width/2,layer.height/2)
  c.scale(-2,-2)
  c.globalCompositeOperation='lighter'
  c.globalAlpha=1/samples
  for(let i=0;i<samples;i++) {
    const r=radius*Math.sqrt(i/samples), a=i*2.399963
    c.drawImage(slide,r*Math.cos(a)-16*magnification,r*Math.sin(a)-32*magnification,
      32*magnification,64*magnification)
  }
  c.restore()
  return layer
}

function rail(c,w,px) {
  const x=-w/2+8, length=w-16
  rect(c,x+3,137,length-6,11,'#bcb6a9',4)
  rect(c,x,116,length,27,'#633b28',4)
  rect(c,x,125,length,14,'#96583a',2)
  rect(c,x,117,length,5,'#c68751',2)
  for(let i=0;i<13;i++) {
    const xx=x+5+(i*63.1)%(length-41),y=128+i%9
    line(c,xx,y,xx+28,y-.5,'#613d2a61',.8)
  }
  rect(c,x+4,113,length-8,14,'#1f3036',2)
  rect(c,x+5,114,length-10,10,'#496268',1)
  line(c,x+7,115,-x-7,115,'#a7c1b9',1.4)
  line(c,x+7,122,-x-7,122,'#142124',2)
  for(let i=-30;i<=30;i++)
    line(c,i*10*px,132,i*10*px,i%5===0?139:135,'#f7d497',1)
  for(const side of [-1,1]) {
    disc(c,side*(w/2-19),133,3.3,brass,bronze)
    line(c,side*(w/2-19)-1,134,side*(w/2-19)+1,132,bronze)
  }
}
function mount(c,x,top,movable) {
  rect(c,x-4,top,8,110-top,bronze,1)
  rect(c,x-3,top,4,110-top,brass)
  line(c,x-2,top,x-2,109,'#fff2bb')
  rect(c,x-8,95,16,15,'#295b56',2,ink)
  rect(c,x-6,96,4,12,'#488579',1)
  rect(c,x-10,93,20,4,brass,1,bronze)
  rect(c,x-13,107,26,6,'#ba8445',2,bronze)
  rect(c,x-18,111,36,16,'#1e3a3d',3,'#19282d')
  rect(c,x-16,112,32,11,'#326d62',2)
  if(movable) {
    line(c,x-11,118,x+11,118,'#ffebba',1.6)
    for(const d of [-1,1]) for(const s of [-1,1])
      line(c,x+7*d,118+s*3,x+11*d,118,'#ffebba',1.6)
  } else disc(c,x,118,4,brass,bronze)
}
function lens(c) {
  mount(c,0,52,false)
  c.beginPath()
  c.moveTo(0,-55)
  c.bezierCurveTo(-21,-32,-21,32,0,55)
  c.bezierCurveTo(21,32,21,-32,0,-55)
  paint(c,'#b2dce0','#32677b',1.6)
  c.beginPath()
  c.moveTo(0,-53)
  c.bezierCurveTo(10,-27,10,27,0,53)
  c.bezierCurveTo(19,29,19,-29,0,-53)
  paint(c,'#83bbc6')
  c.beginPath()
  c.moveTo(-3,-40)
  c.quadraticCurveTo(-10,-26,-10,-9)
  paint(c,null,'#f7ffff',3.6)
  for(const y of [-57,51]) {
    rect(c,-7,y,14,6,brass,2,bronze)
    line(c,-4,y+1.5,1,y+1.5,'#fff3c6',1.6)
  }
}

function ray(c,x,end,point,through,hit,color) {
  line(c,x,point,0,through,color,1.65)
  line(c,0,through,end,hit,color,1.65)
  c.save()
  c.translate(.57*x,point*.57+through*.43)
  c.rotate(Math.atan2(through-point,-x))
  c.beginPath()
  c.moveTo(4,0)
  c.lineTo(-3,3.5)
  c.lineTo(-3,-3.5)
  paint(c,color)
  c.restore()
}

export default function create(state,onChange) {
  let layout, drag, animation, slide, layer, cached
  function set(key,value) {
    if(value===state[key]) return
    state[key]=value
    onChange(key)
  }
  function action(key) {
    if(key==='rays') return set('rays',!state.rays)
    animation=null
    if(key==='moveRocket') {
      const goal=state.object<200?300:state.object===200?150:200
      animation={key:'object',from:state.object,goal,time:0}
    }
    if(key==='focus') {
      const goal=Math.round(projection(state.object,state.screen).v)
      // If already sharp, show how the image blurs and clears on return.
      const sweep=goal!==state.screen?0:goal>210?-60:60
      animation={key:'screen',from:state.screen,goal,time:0,sweep}
    }
  }
  function tick(dt) {
    if(!animation) return false
    const {key,goal,from,sweep}=animation
    animation.time=Math.min(1,animation.time+dt/(sweep ? .9 : .48))
    const a=animation.time
    const shift=sweep?sweep*Math.sin(Math.PI*a)**2:(goal-from)*a*a*(3-2*a)
    set(key,Math.round(from+shift))
    if(a===1) animation=null
    return !!animation
  }
  function draw(c,width,height) {
    if(!slide) {
      slide=document.createElement('canvas')
      slide.width=128
      slide.height=256
      const art=slide.getContext('2d')
      art.translate(64,128)
      art.scale(4,4)
      rocket(art)
      layer=document.createElement('canvas')
      layer.width=132
      layer.height=360
    }
    const s=Math.min(width/360,height/360), w=width/s
    c.save()
    c.translate(width/2,height*.422)
    c.scale(s,s)
    const px=(w/2-75)/300
    const x=-state.object*px,end=state.screen*px
    const object=x-25,screen=end+31
    layout={s,px,object,screen,cx:width/2,cy:height*.422}
    const model=projection(state.object,state.screen)
    const size=state.object===200?t('等大','Same size'):state.object<200?t('放大','Larger'):t('缩小','Smaller')
    const status=model.sharp?t('看清了！倒像 · ','In focus · Inverted · ')+size:
      state.screen<model.v?t('白屏往右移 →','Slide the screen right →'):t('← 白屏往左移','← Slide the screen left')
    label(c,status,0,-123,16,model.sharp?'#23584b':'#8e3823')

    rail(c,w,px)
    mount(c,object,51,true)
    mount(c,screen,85,true)
    rect(c,x-50,-55,50,110,ink,5)
    rect(c,x-48,-53,46,106,'#40746e',4)
    rect(c,x-45,-48,40,96,'#fff5cc',2,bronze)
    c.drawImage(slide,object-16,-32,32,64)
    for(const y of [-51,51]) disc(c,object,y,1.8,brass)
    rect(c,end,-88,62,176,'#70523c',3)
    rect(c,end+1,-87,60,171,'#d9b77a',2)
    rect(c,end+3,-84,56,168,'#fffef8',2)
    rect(c,screen-13,-90,26,6,ink,1)
    rect(c,screen-11,-90,22,3,'#60847b',1)
    const key=state.object+'/'+state.screen
    if(key!==cached) {
      imageOnCard(layer,slide,state.screen/state.object,model.radius)
      cached=key
    }
    c.save()
    c.beginPath()
    c.rect(end+3,-84,56,168)
    c.clip()
    c.drawImage(layer,screen-33,-90,66,180)
    c.restore()
    lens(c)
    if(state.rays) {
      c.setLineDash([3,4])
      line(c,x,0,end,0,'#506361a8')
      c.setLineDash([])
      for(const [point,color] of [[-halfRocket,red],[halfRocket,blue]]) {
        line(c,object,point,x,point,color,1)
        for(const through of [point,0]) {
          const hit=model.heightAt(point,through)
          ray(c,x,end,point,through,hit,color)
          disc(c,end,hit,2.6,color)
        }
        disc(c,x,point,3,color)
      }
      disc(c,focal*px,0,3,brass,bronze)
    }
    label(c,t('火箭','Rocket'),object,164,14)
    label(c,t('凸透镜','Lens'),0,164,14)
    label(c,t('白屏','Screen'),screen,164,14)
    c.restore()
  }

  function target(x,y) {
    if(!layout) return
    const {s,cx,cy,object,screen}=layout
    const dx=(x-cx)/s,dy=(y-cy)/s
    if(dy>144) return
    if(dy>=-65 && Math.abs(dx-object)<35) return 'object'
    if(dy>=-96 && Math.abs(dx-screen)<40) return 'screen'
    if(Math.abs(dx)<22 && Math.abs(dy)<62) return 'rays'
  }
  function down(x,y) {
    const key=target(x,y)
    if(key==='rays') return action(key)
    if(key) {
      animation=null
      drag={key,x,from:state[key]}
    }
  }
  function move(x) {
    if(!drag) return
    const {key,from}=drag, dx=(x-drag.x)/(layout.px*layout.s)
    if(key==='object') set(key,Math.max(150,Math.min(300,Math.round(from-dx))))
    else {
      const goal=Math.round(projection(state.object,state.screen).v)
      const value=Math.max(120,Math.min(300,Math.round(from+dx)))
      set(key,Math.abs(value-goal)<=7?goal:value)
    }
  }
  function up(x,y,cancelled) {
    if(drag && cancelled) set(drag.key,drag.from)
    else move(x)
    drag=null
  }
  function hover(x,y) {
    const key=target(x,y)
    return key==='rays'?'pointer':key?'ew-resize':''
  }
  return {draw,action,tick,down,move,up,hover}
}
