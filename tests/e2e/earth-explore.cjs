// node tests/e2e/earth-explore.cjs  (set EARTH_SHOTS to save each starting view)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Retain WebGL pixels after presentation so both renderers can be sampled
// between frames. Only the scene is sampled, excluding the CSS background.
function retainBuffer() {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, options) {
    return get.call(this,type,type==='webgl2' ? {...options,preserveDrawingBuffer:true} : options);
  };
}

function sample() {
  const scene = document.querySelector('#stage canvas');
  const copy = document.createElement('canvas');
  copy.width = 128;
  copy.height = 80;
  const c = copy.getContext('2d');
  c.drawImage(scene,0,0,128,80);
  const pixels = new Uint32Array(c.getImageData(0,0,128,80).data.buffer);
  return {
    colors: new Set(pixels).size,
    sum: pixels.reduce((sum,pixel)=>(Math.imul(sum,31)+pixel)>>>0,0),
  };
}

function inspect() {
  const issues = [];
  const canvas = document.querySelector('#stage canvas');
  if (!canvas.ariaLabel || !canvas.checkVisibility() || canvas.clientHeight<innerHeight*.55)
    issues.push('Small, hidden or unnamed canvas');
  if (canvas.width>canvas.clientWidth*2+1) issues.push('Uncapped resolution');
  if (canvas.dataset.renderer==='webgl') {
    const gl = canvas.getContext('webgl2');
    if (!gl || gl.isContextLost() || gl.getError()) issues.push('WebGL');
  }
  if (document.querySelector('#controls').getBoundingClientRect().bottom>innerHeight)
    issues.push('Controls below fold');
  for (const el of document.querySelectorAll('html, nav, #stage, #controls, button, label, input, .readings')) {
    if (el.checkVisibility() && el.scrollWidth>el.clientWidth+1)
      issues.push('Overflow ' + (el.id || el.dataset.station || el.tagName));
  }
  return issues;
}

async function explore(send, site, www, mobile) {
  const {navigate,wait,evaluate,click} = controls(send);
  const width=mobile ? 390 : 1280, height=mobile ? 844 : 800, deviceScaleFactor=mobile ? 2 : 1;
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  const script = await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+retainBuffer+')()'});
  await navigate(www+'/earth/index.html?lang=zh#volcano');
  await wait('document.querySelector("canvas[data-renderer=webgl]") && document.fonts.status==="loaded"');
  await send('Page.removeScriptToEvaluateOnNewDocument',script);
  assert.equal(await evaluate('performance.getEntriesByType("navigation")[0].responseStatus'),200);

  async function drag(x,y,endX,endY) {
    const box = await evaluate('document.querySelector("#stage").getBoundingClientRect().toJSON()');
    for (let i=0;i<=5;i++) {
      const t = Math.min(1,i/4);
      const p = {x:box.x+box.width*(x+t*(endX-x)),y:box.y+box.height*(y+t*(endY-y))};
      if (mobile) await send('Input.dispatchTouchEvent',{
        type:i===0?'touchStart':i===5?'touchEnd':'touchMove',touchPoints:i===5?[]:[p],
      });
      else await send('Input.dispatchMouseEvent',{
        type:i===0?'mousePressed':i===5?'mouseReleased':'mouseMoved',...p,button:'left',buttons:i===5?0:1,clickCount:1,
      });
    }
  }

  const shots = process.env.EARTH_SHOTS;
  if (shots) fs.mkdirSync(shots,{recursive:true});
  const checkLayout = async () => {
    await wait('document.fonts.status==="loaded"');
    assert.deepEqual(await evaluate('('+inspect+')()'),[]);
    assert.deepEqual(await evaluate('('+inspectText+')()'),[]);
  };
  const reading = id => 'document.getElementById("'+id+'").textContent';
  const pixels = '('+sample+')()';
  // Each drag must change its own reading or control and the rendered scene.
  for (const [id,field,gesture] of [
    ['layers','depth',mobile ? [.55,.445,.30,.445] : [.523,.37,.30,.37]],
    ['minerals','result',mobile ? [.78,.48,.22,.48] : [.72,.48,.36,.48]],
    ['air','height',[.5,.77,.5,.30]],
    ['clouds','state',[.5,.5,.5,.80]],
    ['climate','lat',mobile ? [.55,.34,.55,.13] : [.24,.5,.24,.16]],
    ['maps','bearing',[.32,.4,.6,.64]],
    ['river','bend',[.5,.38,.5,.57]],
    ['water','depth',mobile ? [.666,.616,.666,.48] : [.584,.641,.584,.475]],
    ['tides','kind',mobile ? [.83,.33,.615,.5] : [.41,.5,.295,.78]],
    ['depths','range',[.35,.43,.35,.73]],
  ]) {
    const renderer = ['layers','minerals','water'].includes(id) ? 'webgl' : '2d';
    const node = 'document.getElementById("'+id+'-'+field+'")';
    const state = '('+node+'.value ?? '+node+'.textContent)';
    if (mobile && id==='air') await click('#topics button:nth-child(2)');
    if (mobile && id==='maps') await click('#topics button:last-child');
    const tab = '[data-station='+id+']';
    assert.ok(await evaluate('document.querySelector("'+tab+'").checkVisibility()'),tab);
    await click(tab);
    await wait(`document.querySelector("article").dataset.active==="${id}" &&
      document.querySelector("canvas").dataset.renderer==="${renderer}" &&
      document.querySelector(".readings:not([hidden]) b[id]")?.textContent &&
      ${node}?.checkVisibility() && ${pixels}.colors>40`);
    assert.equal(await evaluate('document.querySelector("#guide").open'),false);
    await checkLayout();
    const initial = JSON.stringify(await evaluate(state));
    if (shots) {
      // Let the globe's local texture and any just-loaded font slices paint.
      if (id==='layers') await wait('performance.getEntriesByType("resource").some(e=>e.name.endsWith("/earth.webp"))');
      await send('Runtime.evaluate',{
        expression:'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))',
        awaitPromise:true,
      });
      const clip = {x:0,y:0,width,height,scale:1/deviceScaleFactor};
      const {data} = await send('Page.captureScreenshot',{format:'png',clip});
      fs.writeFileSync(path.join(shots,id+'-'+width+'.png'),Buffer.from(data,'base64'));
    }
    const before = await evaluate(pixels);
    await drag(...gesture);
    await wait(state+'!=='+initial+' && '+pixels+'.sum!=='+before.sum);
    if (id==='layers') await wait(reading('layers-name')+'==="内核"');
    if (id==='tides') await wait(reading('tides-range')+'==="37%"');
    if (id==='water') await wait('document.querySelector("#water-pump:disabled")');
    if (id==='clouds') await wait(reading('clouds-state')+'==="水汽"');
    if (id==='depths') await wait('parseFloat('+reading('depths-depth')+')>100');
    if (id==='air') {
      await click('#air-thermo');
      await wait(reading('air-result')+'.includes("°C")');
    }
    if (id==='minerals') {
      await wait(reading('minerals-result')+'.includes("有划痕")');
      await click('#minerals-swap');
      await wait(reading('minerals-result')+'.includes("无划痕")');
    }
    if (id==='climate') {
      await click('#climate-dec');
      await wait(reading('climate-sun')+'.includes("极夜")');
    }
    await checkLayout();
    await click('#reset');
    await wait(state+'==='+initial);
    if (id==='water') {
      await wait('document.querySelector("#water-pump:enabled")');
      const table = 'parseFloat('+reading('water-table')+')';
      const depth = await evaluate(table);
      await click('#water-pump');
      await wait(table+'>'+depth);
      await click('#reset');
    }
    await click('#guide summary');
    const guide = 'document.querySelector("#guide p[data-for='+id+']:not([hidden])")';
    assert.match(await evaluate(guide+'.innerText'),/[一-鿿]/);
    await click('[data-lang=en]');
    await wait('!/[一-鿿]/.test(document.body.innerText.replace("中文",""))');
    assert.match(await evaluate(guide+'.innerText'),/[A-Za-z]/);
    await checkLayout();
    await click('[data-lang=zh]');
    await wait('/[一-鿿]/.test('+reading('hint')+')');
    console.log('Earth',width,id,renderer,'passed');
  }
}

run(explore,60000).catch(error=>{console.error(error); process.exitCode=1;});
