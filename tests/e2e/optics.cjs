// node tests/e2e/optics.cjs
'use strict'
const assert = require('node:assert/strict')
const {run, controls} = require('./browser.cjs')
const {inspectText} = require('./layout-overlaps.cjs')

function watch(blockWebGL) {
  const get = HTMLCanvasElement.prototype.getContext
  window.webglRequests = 0
  HTMLCanvasElement.prototype.getContext = function(name,options,...args) {
    if (name.startsWith('webgl')) {
      window.webglRequests++
      if (blockWebGL) return null
      // Allow a pixel check after the compositor has presented the frame.
      options = {...options,preserveDrawingBuffer:true}
    }
    return get.call(this,name,options,...args)
  }
  window.notes = 0
  // Hold the first strike at 100 ms so we capture the bell mid-swing.
  const frame = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = fn=>frame(t=>fn(window.bellTime ?? t))
  const start = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function(...args) {
    if (!window.notes) window.bellTime = performance.now()+100
    window.sound = this.context
    window.notes++
    return start.apply(this,args)
  }
  document.addEventListener('securitypolicyviolation',e=>console.error(e.effectiveDirective,e.blockedURI))
}

// Read actual pixels from both renderers. None of these colors are on the
// wooden frame, so a blank or stale screen cannot pass the lamp tests.
function pixels() {
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  ctx.drawImage(document.querySelector('#scene canvas'),0,0,160,96)
  const {data} = ctx.getImageData(0,0,160,96)
  let cyan=0, magenta=0, yellow=0, white=0, ink=0, sum=0
  for (let i=0; i<data.length; i+=4) {
    const r=data[i], g=data[i+1], b=data[i+2], a=data[i+3]
    if (a<180) continue
    if (r<90 && g>180 && b>180) cyan++
    if (r>180 && g<90 && b>180) magenta++
    if (r>180 && g>180 && b<90) yellow++
    if (r>240 && g>240 && b>240) white++
    ink++
    sum=(Math.imul(sum,31)+r+g+b)|0
  }
  return {cyan,magenta,yellow,white,ink,sum}
}

// Probe the composited scene in projected centimetres, independent of viewport
// size and drawing buffer resolution. Only examine the instrument under test.
function inspectScene(w,h,inspect) {
  const scene = document.querySelector('#scene canvas')
  const copy = document.createElement('canvas')
  const width = copy.width = scene.width, height = copy.height = scene.height
  const c = copy.getContext('2d')
  c.drawImage(scene,0,0)
  const {data} = c.getImageData(0,0,width,height)
  const scale = Math.min(width/w,height/h)
  return inspect((x,y)=>{
    const i = 4*(Math.floor(height/2+y*scale)*width+Math.floor(width/2+x*scale))
    return [data[i],data[i+1],data[i+2]]
  })
}

function lampScreen(at) {
  const channels = (x,y)=>at(x,y).reduce((mask,n,i)=>mask+(n>150 ? 1<<i : 0),0)
  return [channels(0,-3.2),channels(3,-.95),channels(.48,-.95),channels(-1.5,-.95)]
}

function bellFrame(at) {
  // A positive swing moves the clapper left. Measure the centroid of dark
  // brass below the centre, excluding the static frame.
  let weight = 0, moment = 0
  for (let i=-25; i<=25; i++) for (let j=0; j<12; j++) {
    const x = i*.02, y = .26+j*.022
    if (Math.hypot(x,y)>.61) continue
    if (at(3.78+x,-1.38+y)[0]<165) { weight++; moment+=x }
  }
  const beam = (x,y)=> {
    const [r,g,b] = at(x,y)
    return r>160 && g<90 && b<85
  }
  return {
    centre:moment/weight,
    // The two reflections are exact right angles in the solved plan.
    square:beam(-2.36,1.38) && beam(-1.65,.58) && beam(2,-1.38),
    ringing:at(3.78+.96*Math.cos(.73),-1.38-.96*Math.sin(.73))[0]<180,
  }
}

function hourShadow(at) {
  // Points on the engraved 6, 8, 12, 16 and 18 hour lines. Probe inside
  // the noon tip as that is the shortest shadow on this dial.
  const marks = [[1.52,.769],[1.4,1.12],[0,1.20],[-1.4,1.12],[-1.52,.769]]
  return marks.map(([x,y])=>[-.024,0,.024].some(dx=>
    [-.024,0,.024].some(dy=>at(x+dx,y+dy)[0]<120)))
}

function candleImage(at) {
  // Read across the slanted glass through the middle of the projected wax.
  // Normalize each profile so the edge test is independent of exposure.
  const body = z=>at(3.048+.667*z,-1.68+.234*z)
  const profile = Array.from({length:141},(_,i)=>body((i-70)/100)[0])
  const dark = profile[0], contrast = Math.max(...profile)-dark
  const values = profile.map(r=>(r-dark)/contrast)
  const [r,g,b] = body(0)
  return {
    width:values.filter(v=>v>.5).length/100,
    softEdge:values.filter(v=>v>.12 && v<.88).length/100,
    luminance:.21*r+.72*g+.07*b,
    flameBelow:at(3.048,-.68)[1]>g+20,
  }
}

async function optics(send,site,www,mobile) {
  const {evaluate,wait,click,navigate} = controls(send)
  const watchId = await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+watch+')('+mobile+')'})
  await send('Page.bringToFront')
  const resize = width=>send('Emulation.setDeviceMetricsOverride',{width,height:mobile?844:800,mobile,deviceScaleFactor:1})
  await resize(mobile ? 390 : 1280)
  const entry = www+'/optics/index.html'
  await send('Storage.clearDataForOrigin',{origin:www,storageTypes:'local_storage'})
  await navigate(entry+'?renderer=webgl#mirrors')
  const el = selector=>'document.querySelector('+JSON.stringify(selector)+')'
  const text = selector=>evaluate(el(selector)+'.textContent')
  const value = id=>evaluate(el('#'+id)+'.valueAsNumber')
  const pressed = selector=>evaluate(el(selector)+'.ariaPressed==="true"')
  const hit = ()=>evaluate(el('#reading')+'.dataset.hit==="true"')
  const set = (id,n)=>evaluate('(()=>{const node='+el('#'+id)+';node.value='+n+';node.dispatchEvent(new Event("input",{bubbles:true}))})()')
  const painted = async()=>{
    await send('Runtime.evaluate',{expression:'new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))',awaitPromise:true})
    await wait('true')
  }
  const sample = async()=>{
    await painted()
    const stats = await evaluate('('+pixels+')()')
    assert.ok(stats.ink>1100,JSON.stringify(stats))
    return stats
  }
  const inspect = async(w,h,fn)=>{
    await painted()
    return evaluate('('+inspectScene+')('+w+','+h+','+fn+')')
  }
  const layout = async()=>{
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'))
    assert.deepEqual(await evaluate('('+inspectText+')()'),[])
    if (await evaluate('innerWidth===390 || innerWidth===1280')) {
      const bottom = await evaluate(el('#reading')+'.getBoundingClientRect().bottom+scrollY')
      assert.ok(bottom<=(mobile?844:800),await text('#title')+' readout ends at '+bottom)
    }
    assert.equal(await evaluate('document.querySelectorAll("#stage #hint").length'),1)
    assert.equal(await evaluate('document.querySelectorAll("style,[style],script:not([src])").length'),0)
  }
  const station = async key=>{
    const selector = '[data-station='+key+']'
    await click(selector)
    assert.ok(await pressed(selector))
    await layout()
  }
  // Hit the physical object in projected scene units. Exercise real pointer
  // capture on desktop and a touch pan with no synthetic DOM pointer events.
  const gesture = async(w,h,x,y,dx=0,dy=0)=>{
    await painted()
    const rect = await evaluate(el('canvas')+'.getBoundingClientRect().toJSON()')
    const scale = Math.min(rect.width/w,rect.height/h)
    const point = {x:rect.left+rect.width/2+x*scale,y:rect.top+rect.height/2+y*scale}
    const next = {x:point.x+dx*scale,y:point.y+dy*scale}
    if (mobile) {
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
      if (dx||dy) await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[next]})
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    } else {
      await send('Input.dispatchMouseEvent',{...point,type:'mousePressed',buttons:1,button:'left',clickCount:1})
      if (dx||dy) await send('Input.dispatchMouseEvent',{...next,type:'mouseMoved',button:'left',buttons:1})
      await send('Input.dispatchMouseEvent',{...next,type:'mouseReleased',button:'left',clickCount:1})
    }
    await painted()
  }
  const renderer = mobile ? '2d' : 'webgl'
  await wait(el('canvas[data-renderer="2d"]')+' && '+el('#title')+'?.textContent')
  assert.ok(await pressed('[data-station=mirrors]'))
  assert.equal(await evaluate('window.webglRequests'),0)
  await sample()
  await click('[data-station=lights]')
  await wait(el('canvas[data-renderer]')+' && '+el('#title')+'?.textContent')
  assert.equal(await evaluate(el('canvas')+'.dataset.renderer'),renderer)
  assert.equal(await evaluate('document.documentElement.lang'),'zh-CN')
  assert.equal(await text('h1'),'光影与视觉')
  assert.equal(await evaluate(el('details')+'.open'),false)
  assert.ok(await evaluate(el('#stage')+'.clientHeight') >= (mobile ? 360 : 520))
  await layout()
  const initial = await sample()
  for (const color of ['cyan','magenta','yellow','white']) assert.ok(initial[color]>35,JSON.stringify(initial))
  const shadows = ()=>inspect(11.05,8.68,lampScreen)
  assert.deepEqual(await shadows(),[7,6,5,3])
  await gesture(11.05,8.68,0,2.41)
  assert.equal(await pressed('[data-lamp="1"]'),false)
  assert.match(await text('#reading'),/品红/)
  assert.equal((await sample()).cyan,0)
  await click('[data-lamp="1"]')
  await gesture(11.05,8.68,-2.69,2.27,.76,0)
  assert.ok(await value('lamp-0')>-2.25)
  await gesture(11.05,8.68,0,2.41,.54,0)
  assert.ok(await value('lamp-1')>.4)
  await set('lamp-2',3.28)
  assert.deepEqual(await shadows(),[7,7,7,7])
  for (const [filter,name,mask] of [['red','红色',1],['blue','蓝色',4],['green','绿色',2],['yellow','黄色',3]]) {
    await click('[data-filter='+filter+']')
    assert.ok((await text('#reading')).includes(name))
    assert.equal((await shadows())[0],mask)
  }
  await click('[data-lang=en]')
  assert.equal(await text('h1'),'Light & Vision')
  assert.ok(await pressed('[data-filter=yellow]'))
  assert.match(await text('#reading'),/Yellow/)
  await layout()
  await click('#reset')
  assert.equal(await value('lamp-0'),-2.69)
  assert.match(await text('#reading'),/White/)

  await station('mirrors')
  assert.ok(await evaluate(el('canvas')+'.getContext("2d") instanceof CanvasRenderingContext2D'))
  assert.ok(!await hit())
  await gesture(10.8,7.3,-1.65,1.38,.54,0)
  assert.equal(await value('mirror-0'),45)
  assert.ok(await hit())
  const sound = await evaluate('notes')
  assert.equal(sound,5)
  await wait('sound.state==="running"')
  const swing = await inspect(10.8,7.3,bellFrame)
  await evaluate('window.bellTime+=1600')
  const rest = await inspect(10.8,7.3,bellFrame)
  await evaluate('delete window.bellTime')
  assert.ok(swing.ringing && !rest.ringing && swing.centre<rest.centre-.08,JSON.stringify({swing,rest}))
  assert.ok(swing.square && rest.square,JSON.stringify({swing,rest}))
  await click('#mute')
  // Rotate the rim a quarter turn as well as swiping the pivot.
  await gesture(10.8,7.3,-.8,1.38,-.85,-.85)
  assert.equal(await value('mirror-0'),135)
  await set('mirror-0',25)
  assert.match(await text('#reading'),/65°.*65°/)
  await click('#assist')
  assert.ok(await hit())
  assert.equal(await evaluate('notes'),sound)
  await click('#mute')
  for (const [i,angles] of [[1,[45,135]],[2,[45,45,135]]]) {
    await click('[data-level="'+i+'"]')
    assert.ok(!await hit())
    for (const [k,a] of angles.entries()) await set('mirror-'+k,a)
    assert.ok(await hit())
    await layout()
  }
  assert.ok(await evaluate('notes')>sound)
  await click('[data-level="3"]')
  await click('[data-move=true]')
  const free = await sample()
  await gesture(10.8,7.3,-.98,1.36,1.2,0)
  assert.notEqual((await sample()).sum,free.sum)
  await click('[data-move=false]')
  await gesture(10.8,7.3,.22,1.36)
  assert.equal(await value('mirror-0'),65)
  await click('#reset')
  assert.ok(await pressed('[data-level="3"]'))
  assert.equal(await value('mirror-0'),60)
  await set('mirror-0',45)
  await set('mirror-1',45)
  assert.ok(await hit())
  await layout()

  await station('sun')
  assert.equal(await evaluate(el('canvas')+'.dataset.renderer'),renderer)
  assert.equal(await value('time'),9)
  await gesture(11.36,9.36,-3.17,-2.31,3.17,-1.28)
  assert.ok(Math.abs(await value('time')-12)<.15)
  await click('[data-time="12"]')
  assert.match(await text('#reading'),/0.78 cm.* 0°/)
  const hours = [6,8,12,16,18]
  for (const hour of hours) {
    await set('time',hour)
    if (hour===6 || hour===18) assert.match(await text('#reading'),/∞.*90°/)
    assert.deepEqual(await inspect(11.36,9.36,hourShadow),hours.map(h=>hour===h))
  }
  await click('[data-mode=camera]')
  await gesture(11.3,7.88,-1.75,.45,.6,0)
  assert.ok(await value('distance')<2.6)
  await set('distance',3.3)
  assert.match(await text('#reading'),/1.00×/)
  const glass = ()=>inspect(11.3,7.88,candleImage)
  await click('[data-iris="0"]')
  const small = await glass()
  assert.ok(small.flameBelow && Math.abs(small.width-.58)<.06,JSON.stringify(small))
  await gesture(11.3,7.88,.59,-.94,1.5,0)
  assert.ok(await pressed('[data-iris="2"]'))
  assert.equal(await value('aperture'),2)
  const large = await glass()
  assert.ok(large.softEdge>small.softEdge+.08,JSON.stringify({small,large}))
  assert.ok(large.luminance>small.luminance+25,JSON.stringify({small,large}))
  await set('aperture',1)
  assert.ok(await pressed('[data-iris="1"]'))
  await set('distance',5.1)
  const far = await glass()
  await gesture(11.3,7.88,-3.21,.86,2.3,0)
  const near = await glass()
  assert.ok(near.width>2*far.width,JSON.stringify({far,near}))
  await click('#reset')
  assert.ok(await pressed('[data-mode=camera]'))
  assert.equal(await value('distance'),3.14)
  await layout()

  await station('illusions')
  for (const model of ['triangle','arrow','room']) {
    await click('[data-model='+model+']')
    const magic = await sample()
    if (model==='arrow') {
      await click('#turn')
      await wait('!'+el('#turn')+'.disabled')
    }
    const aligned = el('#reading')+'.dataset.aligned'
    assert.equal(await evaluate(aligned),'true')
    await click('#reveal')
    await wait(aligned+'==="false"')
    await wait('!'+el('#reveal')+'.disabled')
    assert.notEqual((await sample()).sum,magic.sum)
    await click('#align')
    await wait(aligned+'==="true"')
    await gesture(10,8,0,0,1.6,.5)
    assert.equal(await evaluate(aligned),'false')
    await layout()
  }
  await click('summary')
  for (const lang of ['zh','en']) {
    await click('[data-lang='+lang+']')
    for (const key of ['lights','mirrors','sun','illusions']) {
      await station(key)
      if (key==='mirrors') {
        for (let i=0; i<4; i++) { await click('[data-level="'+i+'"]'); await layout() }
      }
      if (key==='sun') for (const mode of ['dial','camera']) { await click('[data-mode='+mode+']'); await layout() }
      if (key==='illusions') for (const model of ['triangle','arrow','room']) {
        await click('[data-model='+model+']')
        await layout()
      }
    }
  }
  await click('summary')
  if (!mobile) {
    await evaluate(el('canvas')+'.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()')
    await wait(el('canvas[data-renderer="2d"]'))
    await sample()
    await gesture(10,8,0,0,2,0)
    assert.equal(await text('#reading'),'Free view')
    await station('lights')
    assert.ok((await sample()).cyan>35)
  } else {
    for (const width of [320,768,390]) {
      await resize(width)
      for (const lang of ['zh','en']) {
        await click('[data-lang='+lang+']')
        for (const key of ['lights','mirrors','sun','illusions']) await station(key)
      }
    }
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',watchId)
  await navigate(www+'/?lang=en')
  const link = 'a[href="/optics/index.html?lang=en"]'
  await wait(el(link))
  await click(link)
  await wait(el('#title')+'?.textContent==="Color shadows"')
  assert.equal(await evaluate(el('#home')+'.getAttribute("href")'),'/?lang=en')
  await layout()
  console.log('Optics',renderer,mobile?'touch':'mouse','passed')
}
run(optics,45000).catch(error=>{ console.error(error); process.exitCode=1 })
