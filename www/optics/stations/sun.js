import { T, bench, group, box, flat, glass, drum, brass, oak, walnut, bronze, enamel, ring, ball,
  plane, rod, mesh, texture, sample, tube, contact, halo, screw, lathe, v, tau } from '../model.js'
import { sundial, pinhole, imageDistance, holes, gnomon, clamp, rad } from '../optics-core.js'

const dialZ = .15, dialY = .78, dialRadius = 2.92
function dialFace(c,w) {
  c.translate(w/2,w/2)
  c.scale(w/800,w/800)
  c.fillStyle = '#f1d8a5'
  c.fillRect(-400,-400,800,800)
  c.strokeStyle = '#986226'
  for (const r of [388,375,287,279,124,119]) {
    c.lineWidth = r===287 ? 5 : 2
    c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()
  }
  for (let i=0; i<120; i++) {
    c.rotate(tau/120)
    c.fillStyle = '#986226'
    c.fillRect(-1.5,376,3,i%5 ? 9 : 13)
  }
  c.fillStyle = '#bc9860'
  for (let i=0; i<16; i++) {
    c.rotate(tau/16)
    c.beginPath()
    c.moveTo(-13,16); c.lineTo(0,i%2 ? 58 : 91); c.lineTo(13,16)
    c.fill()
  }
  for (let i=0; i<=48; i++) {
    const {tip} = sundial(6+i/4)
    c.lineWidth = i%4 ? 2 : 4
    c.beginPath(); c.moveTo(...tip(i%4 ? 260 : 105)); c.lineTo(...tip(280)); c.stroke()
  }
  c.fillStyle = '#af7834'
  c.beginPath(); c.arc(0,-214,36,0,tau); c.fill()
  for (const sign of [-1,1]) {
    c.strokeStyle = '#b18444'
    c.beginPath()
    c.moveTo(64*sign,-214)
    c.lineTo(190*sign,-214)
    c.stroke()
  }
  for (let i=0; i<16; i++) {
    c.save()
    c.translate(0,-214)
    c.rotate(i*tau/16)
    c.fillRect(-2,41,4,i%2 ? 9 : 16)
    c.restore()
  }
}
// Raised, outlined numerals stay legible even when a long shadow crosses
// the hour ring. Use the same 24-hour times as the readout.
function hourLabels(c,w) {
  c.translate(w/2,w/2)
  c.scale(w/800,w/800)
  c.font = 'bold 52px Georgia,serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.lineWidth = 9
  c.strokeStyle = '#f1d8a5'
  c.fillStyle = '#492c10'
  for (let hour=6; hour<=18; hour++) {
    const [x,y] = sundial(hour).tip(329)
    c.strokeText(hour,x,y)
    c.fillText(hour,x,y)
  }
}
function skyPoint(time) {
  const [x,y,z] = sundial(time).sun
  return [4.49*x,dialY+4.49*y,dialZ+4.49*z]
}
function dial(ui,state) {
  const {t,studio,tools,element,reading,sync} = ui, {root} = studio
  ui.title(t('太阳的钟','A shadow clock'),t('沿着弧线拖动太阳','Drag the Sun across the sky'),'dial')
  bench(root,10.46,7.55)
  const face = group(root,[0,dialY,dialZ])
  const baseHeight = dialY-.16
  drum(root,walnut,[0,baseHeight/2,dialZ],3.14,baseHeight,3.28,96)
  drum(face,brass,[0,-.15,0],3.18,.09,3.16,96)
  drum(face,enamel,[0,-.07,0],3.04,.11,3.12,96)
  ring(face,brass,[0,-.015,0],2.98,.048,true)
  mesh(face,new T.CircleGeometry(dialRadius,112),flat(0xffffff,{map:texture(960,960,dialFace)}),[0,-.01,0]).rotation.x = -Math.PI/2
  const labels = mesh(face,new T.CircleGeometry(dialRadius,112),
    flat(0xffffff,{map:texture(960,960,hourLabels),transparent:true,depthWrite:false}),[0,.02,0])
  labels.rotation.x = -Math.PI/2
  labels.renderOrder = 1
  const pivot = group(face)
  const shade = glass(0x41290d,.75)
  const shadow = mesh(pivot,new T.CylinderGeometry(.025,.11,1,14),shade)
  shadow.rotation.x = Math.PI/2
  drum(pivot,bronze,[0,.038,0],.157,.075,.2)
  drum(pivot,brass,[0,gnomon/2,0],.037,gnomon,.096)
  ball(pivot,brass,[0,gnomon,0],.083)
  const arc = group(root)
  tube(arc,walnut,sample(80,f=>skyPoint(6+12*f)),.172)
  tube(arc,brass,sample(80,f=>{
    const [x,y,z] = skyPoint(6+12*f)
    return [x,y+.048,z+.145]
  }),.047)
  for (let hour=6; hour<=18; hour++) {
    const [x,y,z] = skyPoint(hour)
    ball(arc,brass,[x,y+.059,z+.16],.065)
  }
  for (const s of [-1,1]) {
    drum(root,walnut,[s*4.49,.23,dialZ],.4,.46,.52)
    drum(root,brass,[s*4.49,.59,dialZ],.24,.45,.32)
  }
  const sun = group(root)
  const golden = new T.MeshStandardMaterial({color:0xffc733,emissive:0xe47600,emissiveIntensity:.65})
  ball(sun,golden,[0,0,0],.544)
  ring(sun,brass,[0,0,0],.609,.04)
  for (let i=0; i<12; i++) {
    const a = tau*i/12
    const ray = r=>[r*Math.sin(a),r*Math.cos(a),0]
    rod(sun,golden,ray(.69),ray(i%2 ? .78 : .9),.061,.014)
  }
  halo(sun,0xffcd35,[0,0,.03],2.6,2.6,.54)
  halo(sun,0xfff2a4,[-.09,.12,.54],1.04,1.04,.77)
  const pitch = 49*rad
  sun.rotation.x = -pitch
  const set = time => {state.time = Math.round(clamp(time,6,18)*12)/12; sync()}
  const controls = ui.section(tools,t('太阳时','Solar time'))
  const output = element(controls.firstChild,'output')
  const slider = ui.range(controls,'time',t('太阳时','Solar time'),6,18,'any',state.time,set)
  const preset = ui.choose(controls,'time',[[8,t('早上','Morning')],[12,t('正午','Noon')],[16,t('下午','Afternoon')]],state.time,set)
  const seek = p=>{
    let best = Infinity, time
    for (let i=0; i<=144; i++) {
      const [x,y] = studio.project(skyPoint(6+i/12))
      const r = Math.hypot(p.x-x,p.y-y)
      if (r<best) { best=r; time=6+i/12 }
    }
    set(time)
  }
  sun.userData.drag = arc.userData.drag = {move:seek,tap:seek}
  return {
    view:()=>({width:11.36,height:9.36,center:[0,1.78,0],pitch}),
    sync() {
      const {time} = state, {length,angle} = sundial(time)
      sun.position.set(...skyPoint(time))
      pivot.rotation.y = angle*rad
      const visible = Math.min(dialRadius,length)
      shadow.scale.set(1,visible,.12)
      shadow.position.z = visible/2
      slider.value = time
      preset.mark(time)
      output.textContent = Math.floor(time)+':'+String(Math.round(time*60)%60).padStart(2,'0')
      slider.setAttribute('aria-valuetext',output.textContent)
      const cm = Number.isFinite(length) ? length.toFixed(2)+' cm' : '∞'
      reading.textContent = t('影长 ','Length ')+cm+'  ·  '+t('影角 ','Angle ')+Math.round(angle)+'°'
    },
  }
}

const axis = 2.05
function lantern(root) {
  const light = group(root)
  contact(light,0,.014,0,1.85,1.82)
  box(light,walnut,[0,.29,0],[1.03,.27,1.18],.065)
  drum(light,brass,[0,.47,0],.46,.1,.49)
  lathe(light,brass,[0,0,0],[[.39,.49],[.22,.56],[.11,.66],[.105,.77],[.45,.93],[.45,1.01],[.2,1.04]])
  drum(light,0xc2452b,[0,1.69,0],.289,1.36)
  ring(light,0xf2bc83,[0,2.32,0],.281,.021,true)
  drum(light,0xffda95,[0,2.376,0],.283,.015)
  rod(light,0x4e311d,[0,2.37,0],[0,2.55,0],.029)
  const flame = group(light,[0,2.45,0])
  lathe(flame,flat(0xff9c19),[0,0,0],[[.004,0],[.116,.04],[.168,.17],[.135,.34],[0,.68]])
  ball(flame,flat(0xffef8c),[0,.18,.043],.12,.18,.134)
  halo(flame,0xffac20,[0,.18,0],1.83,1.93,.52)
  return {light,flame}
}

function imagePlate(root) {
  const end = group(root,[imageDistance,axis,0])
  end.rotation.y = -Math.PI/2
  for (const s of [-1,1]) {
    box(end,walnut,[s*1.66,0,0],[.21,4.16,.27])
    box(end,walnut,[0,s*1.96,0],[3.52,.2,.27])
    box(end,brass,[s*1.52,0,.03],[.08,3.84,.09])
    for (const j of [-1,1]) screw(end,[s*1.64,j*1.94,.147],.069,true)
  }
  const width = 3.11, height = 3.83
  const map = texture(512,640)
  const panel = plane(end,flat(0xffffff,{map,transparent:true,opacity:.96,side:T.DoubleSide}),[0,0,0],width,height)
  panel.renderOrder = -1
  const c = map.image.getContext('2d')
  // A single source image in object coordinates, with the origin on the axis.
  // Positive object heights map down the canvas after passing through the hole.
  const source = document.createElement('canvas')
  source.width = 180
  source.height = 360
  const s = source.getContext('2d')
  s.translate(90,180)
  s.scale(150,150)
  s.fillStyle = '#da4115'
  s.fillRect(-.29,1.01-axis,.58,1.36)
  s.fillStyle = '#f6843e'
  s.fillRect(-.29,2.34-axis,.58,.03)
  s.fillStyle = '#bd772d'
  s.fillRect(-.45,.93-axis,.9,.11)
  s.fillRect(-.024,2.35-axis,.048,.21)
  s.fillStyle = '#ff9714'
  s.beginPath()
  s.moveTo(0,3.13-axis)
  s.bezierCurveTo(-.74,2.22-axis,.74,2.22-axis,0,3.13-axis)
  s.fill()
  s.fillStyle = '#ffe798'
  s.beginPath(); s.ellipse(0,2.63-axis,.12,.16,0,0,tau); s.fill()

  // Sample equal areas of the circular aperture. Each ray adds a shifted
  // image to the dark glass. A wider hole increases both flux and spread.
  const rays = sample(32,(_,i)=>{
    const a = i*Math.PI*(3-Math.sqrt(5)), r = Math.sqrt((i+.5)/32)/2
    return [r*Math.cos(a),r*Math.sin(a)]
  })
  return ({magnification,brightness,blur})=>{
    c.fillStyle = '#203639'
    c.fillRect(0,0,map.image.width,map.image.height)
    c.save()
    c.translate(map.image.width/2,map.image.height/2)
    c.scale(map.image.width/width,map.image.height/height)
    c.globalCompositeOperation = 'lighter'
    // Compress the physical irradiance range for a daylight display.
    c.globalAlpha = brightness**.35/rays.length
    const w = -1.2*magnification, h = -2.4*magnification
    for (const [x,y] of rays) c.drawImage(source,x*blur-w/2,y*blur-h/2,w,h)
    c.restore()
    map.needsUpdate = true
  }
}
function camera(ui,state) {
  const {t,studio,tools,reading,sync} = ui, {root} = studio
  ui.title(t('针孔暗箱','Pinhole camera'),t('拖动蜡烛或光圈，观察倒像','Drag the candle or the aperture'),'camera')
  const board = group(root,[-.93,0,0])
  bench(board,10.42,4.57)
  for (const s of [-1,1]) {
    rod(root,brass,[-5.79,.17,s*.37],[.01,.17,s*.37],.082)
    box(root,walnut,[1.64,.18,s*1.63],[3.39,.36,.24])
    box(root,oak,[1.65,.36,s*1.63],[3.31,.09,.29])
    box(root,walnut,[0,1.22,s*1.63],[.24,2.31,.22])
    if (s<0) {
      box(root,walnut,[0,3.15,s*1.63],[.24,1.63,.22])
      box(root,oak,[1.64,3.96,s*1.63],[3.44,.22,.25])
      plane(root,glass(0x864413,.22),[1.64,axis,s*1.63],3.35,3.66)
    }
  }
  box(root,enamel,[1.63,.092,0],[3.2,.18,3.1])
  for (let i=0; i<=35; i++) box(root,bronze,[-5.64+i*.155,.01,.88],[.027,.013,i%5 ? .12 : .28],0)
  const plate = group(root,[0,axis,0])
  plate.rotation.y = -Math.PI/2
  for (const s of [-1,1]) {
    box(plate,walnut,[s*1.16,0,0],[.96,.28,.135])
    box(plate,brass,[s*1.14,0,.077],[.95,.084,.046])
  }
  const disc = (mat,inner,outer,z)=>{
    const m = mesh(plate,new T.RingGeometry(inner,outer,64),mat,[0,0,z])
    return m
  }
  ring(plate,brass,[0,0,0],.76,.093)
  disc(flat(0x36554d,{side:T.DoubleSide}),.225,.737,.023)
  ring(plate,brass,[0,0,.077],.55,.045)
  for (let i=0; i<9; i++) {
    const piece = box(plate,bronze,[.414*Math.cos(i*tau/9),.414*Math.sin(i*tau/9),.06],[.28,.026,.037])
    piece.rotation.z = i*tau/9+.46
  }
  const iris = holes.map(r=>disc(flat(0x42291d,{side:T.DoubleSide}),r*.5,.283,.071))
  const rims = holes.map(r=>ring(plate,brass,[0,0,.082],r*.5+.019,.019))
  const lever = group(plate)
  ball(lever,brass,[0,.76,.12],.119)
  const {light,flame} = lantern(root)
  const project = imagePlate(root)
  const lines = [3.13,.93].map((y,i)=>{
    const color = flat(i ? 0x46938b : 0xf28419)
    const path = [0,1].map(()=>rod(root,color,[0,0,0],[0,1,0],.017))
    return (d,m)=>{
      const points = [v(-d,y,0),v(0,axis,0),v(imageDistance,axis+m*(y-axis),0)]
      path.forEach((ray,i)=>{
        const a = points[i], b = points[i+1]
        ray.scale.y = a.distanceTo(b)
        ray.position.copy(a).lerp(b,.5)
        ray.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize())
      })
    }
  })
  const set = d=>{state.distance = Math.round(clamp(d,2.18,5.1)*100)/100; sync()}
  let start
  light.userData.drag = {
    start:()=>{start=state.distance},
    move:p=>set(start-p.dx*studio.unit/Math.cos(.73)),
  }
  const distance = ui.section(tools,t('蜡烛到小孔','Candle distance'))
  const output = ui.element(distance.firstChild,'output')
  const slider = ui.range(distance,'distance',t('物距','Distance'),2.18,5.1,.01,state.distance,set)
  const sizes = ui.section(tools,t('孔径','Aperture'))
  const change = i=>{if (state.iris!==i) {state.iris=i; sync()}}
  const aperture = ui.range(sizes.firstChild,'aperture',t('孔径','Aperture'),0,holes.length-1,1,state.iris,change)
  const options = [[0,t('小孔','Small')],[1,t('中孔','Mid')],[2,t('大孔','Large')]]
  const pick = ui.choose(sizes,'iris',options,state.iris,change)
  let initialIris
  plate.userData.drag = {
    start:()=>{initialIris=state.iris},
    move:({dx,dy})=>change(clamp(initialIris+Math.round((dx-dy)*studio.unit/.68),0,holes.length-1)),
    tap:()=>change((state.iris+1)%holes.length),
  }
  return {
    view:()=>({width:11.3,height:7.88,center:[-.79,1.65,0],pitch:.32,yaw:-.73}),
    sync() {
      const {distance:d,iris:i} = state, result = pinhole(d,holes[i])
      light.position.x = -d
      output.textContent = d.toFixed(2)+' cm'
      slider.value = d
      pick.mark(i)
      aperture.value = i
      aperture.setAttribute('aria-valuetext',options[i][1])
      lever.rotation.z = (1-i)*.92
      iris.forEach((part,j)=>{part.visible = rims[j].visible = i===j})
      project(result)
      lines.forEach(update=>update(d,result.magnification))
      reading.textContent = t('倒像  ','Inverted  ')+Math.abs(result.magnification).toFixed(2)+'×'
    },
    tick(now) {
      flame.scale.y = 1+.035*Math.sin(.017*now)+.021*Math.cos(.029*now)
      flame.rotation.z = .056*Math.sin(.012*now)
    },
  }
}
function build(ui,state) {
  const {t} = ui
  ui.choose(ui.modes,'mode',[['dial',t('日晷','Sundial')],['camera',t('针孔暗箱','Pinhole')]],state.mode,id=>{
    state.mode = id
    ui.rebuild()
  })
  return (state.mode === 'dial' ? dial : camera)(ui,state)
}
export const sun = {
  build,
  initial(previous) {
    if (previous?.mode === 'camera') return {...previous,distance:3.14,iris:1}
    return {mode:'dial',distance:3.14,iris:1,...previous,time:9}
  },
}
