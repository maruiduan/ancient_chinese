// node tests/e2e/physics.cjs www [screenshots-directory]
// Exercise the apparatus itself on a touch screen and with a mouse.
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {run,controls} = require('./browser.cjs')

async function interact(send,id,mobile) {
  const {dragObject}=require('./subjects.cjs')
  const {evaluate,wait,click}=controls(send)
  const drag=(from,to=from)=>dragObject(send,evaluate,from,to,mobile)
  const center=part=>evaluate('projected('+JSON.stringify(part)+').center')
  const range=key=>'document.querySelector("[name='+key+']").valueAsNumber'
  const pressed=key=>wait('document.querySelector("[name='+key+']").ariaPressed==="true"')
  switch(id) {
    case 'force_cart':
      await drag([.5,.52],[.82,.52])
      await wait(range('strength')+'===4')
      break
    case 'falling_race':
      await drag([.23,.32],[.23,.5])
      await wait(range('height')+'<160')
      break
    case 'wedge_split':
      await drag(await center('RedGrip'),[.5,.4])
      await wait(range('gap')+'>30')
      break
    case 'screw_jack': {
      const [x,y]=await center('Crosshead')
      await drag([x,y],[x,y-.16])
      await wait('!document.querySelector(".readout").textContent.endsWith(" 0.0 cm")')
      break
    }
    case 'water_pressure':
      await drag([.23,.46],[.23,.65])
      await wait(range('height')+'<60')
      break
    case 'ice_steam':
      await drag([.21,.82],[.48,.82])
      await drag([.36,.46])
      await pressed('molecules')
      break
    case 'lens_focus':
      await drag([.25,.42],[.13,.42])
      await wait(range('object')+'>240')
      break
    case 'coil_crane': {
      await drag(await center('Switch'))
      await pressed('power')
      const [x,y]=await center('Winding')
      await drag([x,y],[x,y-.22])
      await pressed('lift')
      await wait('part("Crate").position.y>.6')
      break
    }
    case 'motor_dynamo':
      await drag(await center('Flywheel'))
      await wait('!document.querySelector(".readout").textContent.startsWith("0 ")')
      break
    case 'rail_brake':
      await drag([.29,.71],[.18,.71])
      await wait(range('target')+'===50')
      await drag([.5,.48])
      break
    default: assert.fail('Missing apparatus gesture for '+id)
  }
  if (id==='lens_focus') {
    await click('[name=focus]')
    await wait(range('screen')+'<175')
  }
}

// Capture a checksum inside a rendering frame, before WebGL swaps buffers.
async function sample(send) {
  const {result,exceptionDetails}=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,
    expression:`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const c=document.createElement('canvas').getContext('2d')
      c.drawImage(savedCanvas,0,0,120,100)
      const pixels=new Uint32Array(c.getImageData(0,0,120,100).data.buffer)
      resolve([new Set(pixels).size,pixels.reduce((a,b)=>Math.imul(a^b,16777619),1)])
    })))`})
  assert(!exceptionDetails)
  assert.ok(result.value[0]>120,'Detailed rendered frame')
  return result.value[1]
}

async function verify(send,_,www,mobile) {
  const {layoutIssues,watchStage}=require('./subjects.cjs')
  const {PHYSICS}=await import('../../www/subjects/data/physics.js')
  const experiments=PHYSICS.filter(e=>e.renderer)
  const {navigate,evaluate,click,wait}=controls(send)
  const width=mobile?390:1280,height=mobile?844:800
  const shots=process.argv[3]
  if (shots) fs.mkdirSync(shots,{recursive:true})
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await navigate('about:blank')
  await wait('location.href==="about:blank"')
  await send('Storage.clearDataForOrigin',{origin:www,storageTypes:'all'})
  await navigate(www+'/subjects/index.html?lang=zh#physics/'+experiments[0].id)
  await wait('document.querySelector("fieldset:enabled")')
  assert.equal(await evaluate('performance.getEntriesByType("navigation")[0].responseStatus'),200)
  assert.equal(await evaluate('performance.getEntriesByType("resource").some(e=>/three.module|[.]glb/.test(e.name))'),false)
  const trace=await send('Runtime.evaluate',{expression:'('+watchStage+')()',awaitPromise:true})
  assert(!trace.exceptionDetails)
  for(const {id,renderer} of experiments) {
    const flat=renderer==='flat'
    await evaluate('location.hash="#physics/'+id+'"')
    await wait('document.querySelector(".viewport[data-model='+id+'] canvas") && document.querySelector("fieldset:enabled")')
    await evaluate('window.savedCanvas=document.querySelector("canvas")')
    await wait('document.fonts.status==="loaded" && savedCanvas.width>300 && document.querySelector(".status").hidden')
    assert(await evaluate('!!savedCanvas.getContext("'+(flat?'2d':'webgl2')+'")'))
    if(!flat) await wait('window.projected && stageSized() && stageIsWarm')
    assert(await evaluate('!document.querySelector(".why").open'))
    const audit=async lang=>{
      await wait('document.fonts.status==="loaded"')
      const issues=await evaluate('('+layoutIssues+')('+width+','+height+',"'+lang+'")')
      assert.deepEqual(issues,[],id+' '+lang+' '+width+' '+issues)
    }
    await audit('zh-CN')
    const before=await sample(send)
    if (shots) {
      const {data}=await send('Page.captureScreenshot',{format:'png'})
      fs.writeFileSync(path.join(shots,id+'-'+width+'x'+height+'.png'),Buffer.from(data,'base64'))
    }
    await interact(send,id,mobile)
    assert.notEqual(await sample(send),before,id+' responded to input')
    await audit('zh-CN')
    await click('#lang')
    await audit('en')
    await click('.why summary')
    await click('#reveal')
    await audit('en')
    await click('#lang')
    await audit('zh-CN')
    await click('.why summary')
    const status=await evaluate('performance.getEntriesByType("resource").filter(e=>e.responseStatus!==200).map(e=>e.name)')
    assert.deepEqual(status,[])
    console.log(width,id,renderer,'render, gesture, layout, languages and HTTP 200 passed')
  }
}
module.exports={interact}
if(require.main===module) run(verify,120000)
  .catch(error=>{console.error(error);process.exitCode=1})
