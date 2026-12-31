// node tests/e2e/civics.cjs
'use strict'
const assert = require('node:assert/strict')
const { run, controls } = require('./browser.cjs')
const { inspectText } = require('./layout-overlaps.cjs')

function watch(fallback) {
  if (fallback) {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args)
    }
  }
  window.voices = []
  if (window.speechSynthesis) speechSynthesis.speak = line => voices.push(line.lang)
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective, e.blockedURI))
}

async function civics(send, site, www, mobile) {
  const {evaluate, wait, click, navigate} = controls(send)
  const watchId = await send('Page.addScriptToEvaluateOnNewDocument', {source: '('+watch+')('+mobile+')'})
  await send('Page.bringToFront')
  const resize = width => send('Emulation.setDeviceMetricsOverride', {width, height : mobile ? 844 : 890, mobile, deviceScaleFactor : 1})
  await resize(mobile ? 390 : 1240)
  await navigate(www+'/civics/index.html?lang=zh&renderer=webgl')
  await wait('document.querySelector("canvas[data-renderer]") && document.querySelector("#coins").textContent==="2"')
  const info = await evaluate(`(() => {
    const canvas = document.querySelector('#stage canvas')
    const {width, height, top, left} = canvas.getBoundingClientRect()
    return {width, height, top, left, renderer: canvas.dataset.renderer, open: document.querySelector('details').open}
  })()`)
  assert.equal(info.renderer, mobile ? '2d' : 'webgl')
  assert.ok(info.height >= (mobile ? 440 : 520))
  assert.equal(info.open, false)
  const press = async(x, y, dx = 0) => {
    const rect = await evaluate("document.querySelector('#stage canvas').getBoundingClientRect().toJSON()")
    const point = {x: rect.left+x*rect.width, y: rect.top+y*rect.height}
    if (mobile) {
      await send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [point]})
      if (dx) await send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{...point, x: point.x+dx}]})
      await send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    } else {
      await send('Input.dispatchMouseEvent', {...point, type: 'mousePressed', button: 'left', clickCount: 1})
      if (dx) await send('Input.dispatchMouseEvent', {...point, type: 'mouseMoved', x: point.x+dx, buttons: 1})
      await send('Input.dispatchMouseEvent', {...point, type: 'mouseReleased', x: point.x+dx, button: 'left', clickCount: 1})
    }
  }
  const field = id => 'document.querySelector("#'+id+'")'
  const set = async(id, value) => evaluate(`(() => {
    const el = ${field(id)}
    el.value = ${value}
    el.dispatchEvent(new Event('input', {bubbles: true}))
  })()`)
  const checkLayout = async() => {
    assert.ok(await evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth'))
    assert.deepEqual(await evaluate('('+inspectText+')()'), [])
    if (await evaluate('innerWidth===390')) {
      // Leave space for the model and every primary control on a phone.
      assert.ok(await evaluate("document.querySelector('#stage').clientHeight >= 390"))
      assert.ok(await evaluate("document.querySelector('#controls').getBoundingClientRect().bottom <= innerHeight"))
    }
    await wait('true')
  }
  const station = async id => {
    await click('[data-station='+id+']')
    await checkLayout()
  }
  const painted = () => send('Runtime.evaluate', {
    expression: 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))',
    awaitPromise: true,
  })
  await checkLayout()
  await click('#listen')
  await painted()
  await press(.405, .39, 68)
  assert.equal(await evaluate(field('coins')+'.textContent'), '2')
  await click('#camera')
  await press(.405, mobile ? .39 : .38) // The coral cross on the hospital.
  await wait(field('hospital')+'.value==="3"', 10)
  await set('park', 5)
  assert.equal(await evaluate(field('park')+'.value'), '3')
  await set('roads', 0)
  await set('hospital', 5)
  assert.equal(await evaluate(field('coins')+'.textContent'), '0')
  await painted()
  await press(.433, mobile ? .642 : .767) // Empty tray at the front of the island.
  await wait(field('coins')+'.textContent==="1"', 10)
  assert.equal(await evaluate(field('hospital')+'.value'), '4')
  await click('#test-event')
  await wait(field('reading')+'.textContent.includes("小火警")')
  await click('#test-event')
  await click('#test-event')
  await click('[data-lang=en]')
  await checkLayout()
  await wait('document.querySelector("#reading").textContent.includes("Holiday")')
  assert.deepEqual(await evaluate('window.speechSynthesis ? [voices[0],voices.at(-1)] : null'),
    await evaluate('window.speechSynthesis ? ["zh-CN","en-US"] : null'))
  await click('#mute')
  assert.equal(await evaluate('document.querySelector("#listen").disabled'), true)
  await click('#calm')
  await click('#reset')
  await wait(field('coins')+'.textContent==="2"')
  await station('decision')
  await painted()
  await press(.684, mobile ? .642 : .61) // Front row, to the right of the ballot box.
  await wait('document.querySelector("[data-decision=single]").ariaPressed==="true"', 10)
  // The selected citizen crosses the ballot box during the half-second tap pulse.
  await wait('!document.querySelector("#stage .pulse")')
  await painted()
  await press(.5, .49)
  await wait('document.querySelector("[data-decision=vote]").ariaPressed==="true"', 10)
  for (const mode of ['single', 'vote', 'reps', 'consensus']) await click('[data-decision='+mode+']')
  assert.equal(await evaluate(field('happiness')+'.value'), 100)
  await click('#shuffle')
  assert.equal(await evaluate('document.querySelector(".preferences b").textContent'), '2')
  await station('rules')
  await painted()
  for (const [i, role] of ['maker', 'executor', 'referee'].entries()) {
    await press(.518+(i-1)*(mobile ? .190 : .181), (mobile ? .403 : .37)+(i-1)*.012)
    await wait('document.querySelector("[data-rule='+role+']").ariaChecked==="false"', 10)
  }
  for (const scenario of ['chaos', 'biased', 'unchecked', 'balanced']) {
    await click('[data-scenario='+scenario+']')
    assert.equal(await evaluate('document.querySelector("[data-scenario='+scenario+']").ariaPressed'), 'true')
  }
  await click('[data-rule=executor]')
  await wait(field('reading')+'.textContent.includes("Lights stuck")')
  await station('trade')
  await painted()
  await press(.5, .48)
  assert.match(await evaluate(field('reading')+'.textContent'),/8 \/ 10/)
  await set('friction', 2)
  assert.match(await evaluate(field('reading')+'.textContent'),/4 \/ 10/)
  await click('[data-route=bridge]')
  await set('friction', 0)
  assert.match(await evaluate(field('reading')+'.textContent'),/10 \/ 10/)
  await click('summary')
  await checkLayout()
  if (!mobile) {
    await evaluate('document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()')
    await wait(`document.querySelector('canvas[data-renderer="2d"]')`)
    await painted()
    assert.match(await evaluate(field('reading')+'.textContent'), /10 \/ 10/)
    await click('[data-route=wall]')
    assert.match(await evaluate(field('reading')+'.textContent'), /2 \/ 10/)
  }
  if (mobile) {
    for (const width of [320, 390, 768]) {
      await resize(width)
      for (const lang of ['en', 'zh']) {
        await click('[data-lang='+lang+']')
        for (const name of ['budget', 'decision', 'rules', 'trade']) await station(name)
      }
    }
  }
  await navigate(www+'/?lang=en')
  const entry = 'a.card[href="/civics/index.html?lang=en"]'
  await wait('document.querySelector('+JSON.stringify(entry)+')')
  await click(entry)
  await wait('document.querySelector("#question")?.textContent==="How to share?"')
  await send('Page.removeScriptToEvaluateOnNewDocument', watchId)
  console.log('Civics', info.renderer, 'passed')
}
run(civics, 30000).catch(error => {console.error(error); process.exitCode = 1})
