// node tests/e2e/flight.cjs
'use strict'
const assert = require('node:assert/strict')
const { run, controls } = require('./browser.cjs')

function layout() {
  const ids = [...document.querySelectorAll('[id]')].map(el => el.id)
  if (new Set(ids).size !== ids.length) return ['duplicate element ID']
  const errors = [], boxes = []
  const stage = document.querySelector('#stage canvas')
  const rect = stage.getBoundingClientRect()
  if (document.documentElement.scrollWidth > innerWidth) errors.push('page width')
  if (rect.height < innerHeight / 2 || rect.bottom > innerHeight) errors.push('stage fit')
  if (!stage.ariaLabel || !document.querySelector('#hint').textContent) errors.push('missing label or hint')
  for (const el of document.querySelectorAll('header button, nav button, #reset, #actions button, input')) {
    const box = el.getBoundingClientRect()
    if (!box.width) continue
    if (box.height < 43 || box.width < 43 || box.bottom > innerHeight) errors.push('control fit ' + el.outerHTML.slice(0, 70))
    if (el.scrollWidth > el.clientWidth + 1) errors.push('overflow ' + el.outerHTML.slice(0, 70))
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.data.trim() || node.parentElement.closest('details:not([open]) section')) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const r of range.getClientRects()) {
      if (!r.height || !r.width) continue
      if (r.left < -1 || r.right > innerWidth + 1) errors.push('outside ' + node.data)
      for (const other of boxes) {
        if (Math.min(r.right, other.r.right) - Math.max(r.left, other.r.left) > 1 &&
            Math.min(r.bottom, other.r.bottom) - Math.max(r.top, other.r.top) > 1)
          errors.push('overlap ' + node.data + ' with ' + other.label)
      }
      boxes.push({ r, label:node.data })
    }
  }
  return errors
}

async function workshop(send, site, www, mobile) {
  const { navigate, evaluate, click, wait } = controls(send)
  const page = www + '/flight/index.html'
  const viewport = { width:mobile ? 390 : 1280, height:mobile ? 844 : 800, mobile, deviceScaleFactor:mobile ? 2 : 1 }
  await send('Emulation.setDeviceMetricsOverride', viewport)
  await send('Emulation.setTouchEmulationEnabled', { enabled:mobile, maxTouchPoints:5 })
  await send('Emulation.setEmulatedMedia', { features:[{name:'prefers-reduced-motion',value:'reduce'}] })
  const injection = await send('Page.addScriptToEvaluateOnNewDocument', { source:
    'document.addEventListener("securitypolicyviolation", e=>console.error(e.effectiveDirective,e.blockedURI));' })
  const canvas = 'document.querySelector("#stage canvas")'
  const read = id => 'document.getElementById("' + id + '").textContent'
  const choose = id => click('nav [data-station="' + id + '"]')
  const adjust = (id, value) => evaluate('(()=>{const input=document.getElementById("' + id +
    '");input.value=' + value + ';input.dispatchEvent(new Event("input"))})()')
  const verify = async () => {
    await wait('document.fonts.status === "loaded" && !document.querySelector("details").open')
    assert.deepEqual(await evaluate('(' + layout + ')()'), [])
  }
  async function pointer(phase, selector, x = .5, y = .5) {
    const r = await evaluate('document.querySelector(' + JSON.stringify(selector) + ').getBoundingClientRect().toJSON()')
    const point = { x:r.x + x * r.width, y:r.y + y * r.height }
    if (mobile) await send('Input.dispatchTouchEvent', {
      type:{down:'touchStart', move:'touchMove', up:'touchEnd'}[phase], touchPoints:phase === 'up' ? [] : [point],
    })
    else await send('Input.dispatchMouseEvent', {
      type:{down:'mousePressed', move:'mouseMoved', up:'mouseReleased'}[phase], ...point,
      button:'left', buttons:phase === 'up' ? 0 : 1, clickCount:1,
    })
  }
  await navigate(page + '?lang=zh')
  await wait('document.documentElement?.lang==="zh-CN" && ' + canvas + '?.dataset.renderer==="webgl" && document.querySelector("#lift span")?.textContent')
  await verify()
  await adjust('speed', 20)
  await wait(read('status') + '==="起飞"')
  await pointer('down', 'canvas', .51, .5)
  await pointer('move', 'canvas', .51, .25)
  await pointer('up', 'canvas', .51, .25)
  await wait(read('status') + '==="失速"')
  await click('[data-camber="2"]')
  await wait('document.querySelector("[data-camber=\\"2\\"]").ariaPressed==="true"')
  await click('[data-lang=en]')
  await wait('document.documentElement?.lang==="en" && ' + read('status') + '==="Stall"')
  assert.equal(await evaluate('document.querySelector("#speed").value'), '20')
  await verify()
  await click('#mute')
  assert.equal(await evaluate('localStorage.getItem("flight-muted")'), 'true')
  await click('#reset')
  await wait('document.querySelector("#angle").value==="8"')
  await click('summary')
  assert.equal(await evaluate('document.querySelectorAll("details section:not([hidden])").length'), 1)
  assert.doesNotMatch(await evaluate('document.querySelector("details").innerText'), /[一-鿿]/)
  await click('summary')
  for (const id of ['boat', 'sub', 'balloon']) {
    await choose(id)
    console.log(viewport.width, id, await evaluate(canvas + '.dataset.renderer'))
    await verify()
    await click('[data-lang=zh]')
    await verify()
    if (id === 'boat') {
      // Tap the flags in the perspective view, including the raised numbers.
      const flags = mobile ? [[.57,.52], [.43,.39], [.62,.31]] : [[.56,.48], [.44,.35], [.61,.27]]
      for (const [i, [x, y]] of flags.entries()) {
        await pointer('down', 'canvas', x, y)
        await pointer('up', 'canvas', x, y)
        const next = ['1 / 3', '2 / 3', '到达终点'][i]
        await wait(read('status') + '===' + JSON.stringify(next), 400)
      }
      await click('#reset')
      await adjust('heading', 0)
      await wait(read('status') + '==="顶风"')
      await click('#tack')
      await wait('document.querySelector("#heading").value==="48"')
      await adjust('trim', 0)
      await wait('parseFloat(' + read('drive') + ')===0')
    } else if (id === 'sub') {
      await click('[data-target=wreck]')
      await pointer('down', '#flood')
      await wait('parseInt(' + read('fill') + ')>50')
      await pointer('up', '#flood')
      await wait('parseInt(' + read('fill') + ')===50')
      await click('#blow')
      await wait('parseInt(' + read('fill') + ')<50')
    } else {
      await pointer('down', '#burner')
      await wait('parseInt(' + read('temperature') + ')>20')
      await pointer('up', '#burner')
      await click('#vent')
      await click('#reset')
      await wait('parseInt(' + read('temperature') + ')===20')
    }
    assert.equal(await evaluate(canvas + '.getContext("webgl2").getError()'), 0)
    await click('[data-lang=en]')
  }

  // Run complete missions with a deterministic animation clock. Only the
  // Canvas page gets this clock. The WebGL exercises above run in real time.
  const clock = await send('Page.addScriptToEvaluateOnNewDocument', { source:`
    let time = 1000, frames = []
    window.requestAnimationFrame = fn => frames.push(fn)
    window.advance = ticks => {
      for (let i = 0; i < ticks; i++) {
        time += 100
        const next = frames
        frames = []
        for (const fn of next) fn(time)
      }
    }
  ` })
  const advance = ticks => evaluate('advance(' + ticks + ')')
  const hold = async (selector, ticks) => {
    await pointer('down', selector)
    await advance(ticks)
    await pointer('up', selector)
  }
  await navigate(page + '?renderer=2d&lang=en#wing')
  await wait(canvas + '?.dataset.renderer==="2d" && document.querySelector("#angle")')
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier:clock.identifier })
  assert.equal(await evaluate('document.getElementById("mute").ariaPressed'), 'true')
  await click('#mute')
  for (const id of ['wing', 'boat', 'sub', 'balloon']) {
    await choose(id)
    console.log(viewport.width, id, await evaluate(canvas + '.dataset.renderer'))
    await verify()
    await advance(1)
    await wait('(()=>{const c=' + canvas + ',p=c.getContext("2d").getImageData(0,0,c.width,c.height).data;' +
      'let n=0;for(let i=3;i<p.length;i+=240)if(p[i])n++;return n>200})()')
    if (id === 'wing') {
      await adjust('angle', -8)
      await advance(1)
      assert.ok(await evaluate('parseFloat(' + read('lift') + ') < 0'))
      assert.match(await evaluate('document.querySelector("#instruments .name").textContent'), /↓/)
      await adjust('angle', 26)
      await adjust('speed', 30)
      await advance(1)
      assert.equal(await evaluate(read('status')), 'Stall')
      await verify()
    } else if (id === 'boat') {
      for (const result of ['1 / 3', '2 / 3', 'Finish!']) {
        await click('#tack')
        await advance(40)
        assert.equal(await evaluate(read('status')), result)
      }
    } else if (id === 'sub') {
      for (const [target, ticks] of [['reef', 23], ['wreck', 28]]) {
        await click('[data-target=' + target + ']')
        await hold('#flood', ticks)
        await advance(10)
        assert.match(await evaluate(read('hint')), /Hover/)
        await advance(30)
        assert.equal(await evaluate('document.getElementById("status").dataset.tone'), 'win')
      }
    } else {
      await hold('#burner', 128)
      assert.match(await evaluate(read('hint')), /Vent/)
      await pointer('down', '#vent')
      await evaluate('for(let i=0;i<150 && parseInt(' + read('altitude') + ')>22;i++) advance(1)')
      await pointer('up', '#vent')
      await advance(60)
      assert.equal(await evaluate(read('status')), 'Landed!')
    }
  }
  await navigate(www + '/?lang=en')
  await wait('document.querySelector(\'a[href="/flight/index.html?lang=en"]\')')
  await click('.card.flight')
  await wait('document.documentElement?.lang==="en" && document.querySelector("#angle")')
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier:injection.identifier })
  console.log(viewport.width + '×' + viewport.height, 'Flight controls, languages, layout, WebGL and Canvas passed')
}

run(workshop, 60000).catch(error => { console.error(error); process.exitCode = 1 })
