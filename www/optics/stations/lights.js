import { box, group, flat, glass, drum, brass, oak, walnut, maple, bronze, ring,
  plane, bench, screw, contact, texture, sample, tube, rod, halo } from '../model.js'
import { clamp, rgb, shadowHull, trackZ, lampCenter, screenZ, mix, rad } from '../optics-core.js'

const paint = [0xcb3824,0x148558,0x2858b4]
const light = [0xff4432,0x50fa81,0x488bff]
const slideColors = {red:0xe63124,green:0x15b467,blue:0x2876e9,yellow:0xffcf14}
// End stops leave enough space for even the widest pair of lamp bases.
const limits = [[-3.65,-1.96],[-.55,.55],[1.96,3.65]]
const width = 9.22, height = 4.78, top = 5.14

function tower(parent) {
  const root = group(parent,[0,0,-.08])
  root.scale.set(.81,.95,.68)
  const blocks = []
  function brick(finish,x,y,z,w,h,d) {
    const center = [x,y,z], size = [w,h,d]
    const block = box(root,finish,center,size,.026)
    const scale = root.scale.toArray()
    blocks.push({center:root.localToWorld(block.position.clone()).toArray(),size:size.map((n,i)=>n*scale[i])})
  }
  contact(root,0,.004,-.23,2.18,1.25)
  brick(walnut,0,.12,-.25,1.5,.24,.91)
  brick(maple,0,.32,-.25,1.31,.16,.79)
  brick(oak,0,.86,-.25,.97,.93,.67)
  brick(walnut,0,1.37,-.25,1.12,.11,.74)
  brick(maple,0,1.78,-.25,.94,.73,.62)
  brick(walnut,0,2.18,-.25,1.28,.14,.78)
  brick(oak,0,2.32,-.25,1.25,.16,.76)
  for (const x of [-.47,0,.47]) brick(maple,x,2.56,-.25,.31,.34,.68)
  box(root,walnut,[0,.7,.098],[.42,.62,.057])
  drum(root,walnut,[0,1,.1],.21,.055).rotation.x = Math.PI/2
  screw(root,[.105,.77,.145],.04,true)
  box(root,bronze,[0,1.79,.081],[.25,.25,.035]).rotation.z = Math.PI/4
  box(root,brass,[0,1.79,.105],[.17,.17,.031]).rotation.z = Math.PI/4
  return blocks
}

function screen(root,blocks) {
  const faceOffset = .026
  const frame = group(root,[0,top-height/2,screenZ-faceOffset])
  box(frame,walnut,[0,0,-.19],[width+.55,height+.54,.36],.08)
  box(frame,brass,[0,0,-.045],[width+.19,height+.19,.11])
  box(frame,bronze,[0,0,.004],[width+.07,height+.07,.04])
  for (const s of [-1,1]) {
    box(root,walnut,[s*4.41,.17,screenZ+.1],[.68,.34,1.05],.05)
    for (const j of [-1,1]) screw(frame,[s*(width/2+.15),j*(height/2+.14),.01],.078,true)
  }
  const map = texture(1200,624)
  plane(frame,flat(0xffffff,{map}),[0,0,faceOffset],width,height)
  const canvas = map.image, ctx = canvas.getContext('2d')
  const layer = canvas.cloneNode(false), c = layer.getContext('2d')
  const w = canvas.width, h = canvas.height
  // Composite independent point-source projections. A channel is subtracted
  // once even when several blocks occlude the same part of the screen.
  return (channels,positions) => {
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#262428'
    ctx.fillRect(0,0,w,h)
    ctx.globalCompositeOperation = 'lighter'
    for (let i=0; i<3; i++) {
      if (!channels[i]) continue
      const source = lampCenter(positions[i])
      c.globalCompositeOperation = 'source-over'
      c.clearRect(0,0,w,h)
      const glow = c.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,w*.58)
      const tint = ['#da0000','#00db00','#0000d7'][i]
      glow.addColorStop(0,tint)
      glow.addColorStop(.6,tint+'f8')
      glow.addColorStop(1,tint+'c8')
      c.fillStyle = glow
      c.fillRect(0,0,w,h)
      c.globalCompositeOperation = 'destination-out'
      c.fillStyle = '#000'
      for (const block of blocks) {
        c.beginPath()
        for (const [x,y] of shadowHull(block,source)) c.lineTo(w*(.5+x/width),h*(top-y)/height)
        c.fill()
      }
      ctx.drawImage(layer,0,0)
    }
    map.needsUpdate = true
  }
}

function spotlight(root,i) {
  const lamp = group(root)
  contact(lamp,0,.008,0,1.8,1.22)
  drum(lamp,walnut,[0,.14,0],.63,.21,.67)
  drum(lamp,brass,[0,.26,0],.59,.09,.63)
  drum(lamp,bronze,[0,.36,0],.29,.16,.36)
  const mount = group(lamp,[0,.92,0])
  box(mount,brass,[0,-.58,0],[1.12,.09,.21])
  for (const s of [-1,1]) {
    box(mount,brass,[s*.54,-.29,0],[.105,.69,.21])
    drum(mount,bronze,[s*.56,0,0],.14,.14).rotation.z = Math.PI/2
    drum(mount,brass,[s*.64,0,0],.09,.04).rotation.z = Math.PI/2
  }
  const shell = group(mount)
  const cylinder = (mat,z,r,h,base=r) => {
    const part = drum(shell,mat,[0,0,z],r,h,base)
    part.rotation.x = Math.PI/2
    return part
  }
  cylinder(paint[i],.03,.446,.81,.49)
  cylinder(bronze,-.41,.514,.2,.59)
  cylinder(brass,-.53,.584,.12)
  cylinder(brass,.43,.46,.14,.485)
  cylinder(paint[i],.51,.4,.072)
  cylinder(bronze,.56,.31,.051)
  ring(shell,brass,[0,0,.588],.284,.038)
  for (let j=0; j<4; j++) ring(shell,brass,[0,0,.03+j*.084],.47-j*.005,.014)
  for (const z of [-.32,-.24]) ring(shell,paint[i],[0,0,z],.49,.026)
  const glassFace = flat(light[i])
  cylinder(glassFace,.593,.248,.026)
  cylinder(glassFace,-.6,.53,.023)
  const glint = halo(shell,0xfffdd5,[0,0,.61],.5,.5,.86)
  const beam = rod(shell,glass(light[i],.063),[0,0,-.59],[0,0,-3.48],.49,.92)
  const flare = halo(shell,light[i],[0,0,-.64],1.75,1.75,.54)
  // Only the physical housing and stand respond to taps.
  beam.raycast = flare.raycast = ()=>{}
  const update = (x,on) => {
    lamp.position.set(...lampCenter(x))
    lamp.position.y = 0
    mount.rotation.y = Math.atan2(x,trackZ(x)+.25)
    shell.rotation.x = Math.atan2(.67,Math.hypot(x,trackZ(x)+.25))
    glassFace.color.set(on ? light[i] : 0x382b27)
    beam.visible = glint.visible = flare.visible = on
  }
  return {lamp,update}
}

function build(ui,state) {
  const {t,studio,section,tools,element,reading,sync} = ui
  const {root} = studio
  ui.title(t('三原色灯台','Color shadows'),t('拖动小灯，看看影子怎么跑','Drag a lamp to move its shadow'))
  bench(root,10.42,7.4)
  const illuminate = screen(root,tower(root))
  const lamps = section(tools,t('灯光开关与位置','Lights & positions'),'lamps')
  const names = [t('红灯','Red'),t('绿灯','Green'),t('蓝灯','Blue')]
  const controls = names.map((name,i)=>{
    const [lo,hi] = limits[i]
    const row = element(lamps,'div','lamp'), button = element(row,'button','',name)
    button.dataset.lamp = i
    const lever = element(button,'span','switch')
    lever.setAttribute('aria-hidden','true')
    const set = x => {state.x[i] = Math.round(clamp(x,lo,hi)*100)/100; sync()}
    const toggle = () => {state.on[i] = !state.on[i]; sync()}
    button.onclick = toggle
    const slider = ui.range(row,'lamp-'+i,name+t('位置',' position'),lo,hi,.01,state.x[i],set)
    const {lamp,update} = spotlight(root,i)
    const rail = group(root)
    for (const [offset,material,r] of [[0,walnut,.125],[-.14,brass,.046],[.14,brass,.046]]) {
      tube(rail,material,sample(32,f=>{
        const x = mix(lo-.33,hi+.33,f)
        return [x,.036,trackZ(x)+offset]
      }),r)
    }
    for (const x of [lo-.31,hi+.31]) drum(rail,brass,[x,.103,trackZ(x)],.16,.18)
    for (let j=0; j<=10; j++) {
      const x = mix(lo,hi,j/10)
      box(rail,bronze,[x,.009,trackZ(x)+.36],[.024,.016,j%5 ? .1 : .21],0).rotation.y = Math.asin(x/11)
    }
    let origin
    lamp.userData.drag = {tap:toggle,start:()=>{origin=state.x[i]},move:p=>set(origin+p.dx*studio.unit)}
    rail.userData.drag = {move:p=>set(p.onTable(.08).x),tap:p=>set(p.onTable(.08).x)}
    return ()=>{
      ui.press(button,state.on[i])
      slider.value = state.x[i]
      update(state.x[i],state.on[i])
    }
  })
  const slide = group(root,[0,0,.47])
  const filter = glass(0xffffff,.31)
  plane(slide,filter,[0,1.55,0],2.72,2.97)
  for (const sign of [-1,1]) {
    box(slide,brass,[sign*1.38,1.55,0],[.055,3.06,.074])
    box(slide,brass,[0,1.55+sign*1.5,0],[2.8,.068,.086])
  }
  box(slide,walnut,[1.52,1.57,0],[.29,.76,.13])
  screw(slide,[1.54,1.57,.068],.071,true)
  slide.visible = state.filter !== 'none'
  const options = [['none',t('无','Off')],['red',t('红','Red')],['green',t('绿','Green')],['blue',t('蓝','Blue')],['yellow',t('黄','Yellow')]]
  const filters = section(tools,t('透光滤色片','Color filter'),'filters')
  const {buttons} = ui.choose(filters,'filter',options,state.filter,id=>{
    if (id === state.filter) return
    const out = id === 'none'
    const from = slide.visible ? slide.position.x : 4.7
    state.filter = id
    slide.visible = true
    studio.animate('slide',350,(t,ease)=>{
      slide.position.x = mix(from,out ? 4.7 : 0,ease)
      slide.visible = !out || t<1
    })
    sync()
  })
  buttons.forEach((b,i)=>{
    const chip = element(b,'i')
    if (i) chip.dataset.color = [0,1,2,4,3][i]
    b.prepend(chip)
  })
  element(reading,'span','',t('混合光','Mixed light'))
  const dot = element(reading,'i'), output = element(reading,'b')
  const colors = t(['无光','红色','绿色','黄色','蓝色','品红','青色','白色'],
    ['Off','Red','Green','Yellow','Blue','Magenta','Cyan','White'])
  return {
    view:()=>({width:11.05,height:8.68,pitch:23*rad,center:[0,2.37,0]}),
    sync() {
      controls.forEach(update=>update())
      if (state.filter !== 'none') filter.color.set(slideColors[state.filter])
      const channels = rgb(state.on,state.filter)
      illuminate(channels,state.x)
      const index = channels.reduce((mask,n,i)=>mask+(n ? 1<<i : 0),0)
      dot.dataset.color = index
      output.textContent = colors[index]
    },
  }
}
export const lights = {build,initial:()=>({on:[true,true,true],x:[-2.69,0,2.69],filter:'none'})}
