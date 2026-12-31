// Standalone or as part of chemistry.cjs. Set CHEMISTRY_SHOTS to save the ten scenes.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {controls,run}=require('./browser.cjs');

const ids=['elements','reaction','solution','ink','rust','rubber','kitchen','safety','crystal','candle'];
const solids=['crystal','candle'];

async function experiments(send,site,www,mobile,inspect) {
  const {wait,evaluate,click,navigate}=controls(send);
  const width=mobile?390:1280,height=mobile?844:800;
  const shots=process.env.CHEMISTRY_SHOTS;
  const canvas='document.querySelector("#stage canvas")';
  const read=value=>wait('document.querySelector("#reading").innerText.includes('+JSON.stringify(value)+')');
  const active=id=>wait('document.querySelector("#lab")?.dataset.active==="'+id+'" && document.fonts.status==="loaded"');
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:mobile?2:1});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const watch=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.drawn={};
    const proto=WebGL2RenderingContext.prototype,draw=proto.drawElements;
    proto.drawElements=function(...args) {
      if (args[1]>0) drawn[document.querySelector('#lab').dataset.active]=true;
      return draw.apply(this,args);
    };
    document.addEventListener('securitypolicyviolation',e=>console.error(e.effectiveDirective,e.blockedURI));
  `});
  const url=www+'/chemistry/index.html?lang=zh&width='+width;
  await navigate(url+'#elements');
  await active('elements');
  assert.equal(await evaluate('performance.getEntriesByType("navigation")[0].responseStatus'),200);

  async function frame() {
    const result=await send('Runtime.evaluate',{expression:'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))',awaitPromise:true});
    assert.ok(!result.exceptionDetails);
    await wait('true'); // browser.cjs collects console, page and network errors.
  }
  async function check(label) {
    await frame();
    const issues=await evaluate('('+inspect+')(document.documentElement.lang==="en"?18:14)');
    assert.deepEqual(issues,[],width+' '+label+' '+JSON.stringify(issues));
    assert.ok(await evaluate(canvas+'.width <= 2*'+canvas+'.clientWidth+1'));
  }
  async function shot(id) {
    await check(id+' interaction');
    if (!shots) return;
    fs.mkdirSync(shots,{recursive:true});
    const result=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
    fs.writeFileSync(path.join(shots,id+'-'+width+'.png'),Buffer.from(result.data,'base64'));
  }
  // Drive the actual mouse/touch hit tests, including the mobile directory.
  async function gesture(from,to) {
    async function point(p) {
      const [selector,x,y]=Array.isArray(p)?['#stage',...p]:[p,.5,.5];
      const box=await evaluate('document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect().toJSON()');
      assert.ok(box.width && box.height,selector);
      return {x:box.x+x*box.width,y:box.y+y*box.height};
    }
    const a=await point(from),b=to?await point(to):a;
    const steps=to?[a,b,null]:[a,null];
    for (const [i,p] of steps.entries()) {
      if (mobile) await send('Input.dispatchTouchEvent',{
        type:p?(i?'touchMove':'touchStart'):'touchEnd',touchPoints:p?[p]:[]});
      else await send('Input.dispatchMouseEvent',{
        type:p?(i?'mouseMoved':'mousePressed'):'mouseReleased',
        button:'left',buttons:p?1:0,clickCount:1,...(p||b)});
    }
  }
  async function open(id) {
    if (mobile) {
      await gesture('#all');
      await wait('document.querySelector("#experiments").open');
      assert.ok(await evaluate('Array.from(document.querySelectorAll("[data-choice]")).every(b=>b.clientWidth>=44&&b.clientHeight>=44&&b.scrollWidth<=b.clientWidth)'));
      await gesture('[data-choice='+id+']');
    } else await gesture('[data-station='+id+']');
    await active(id);
    await check(id);
    assert.equal(await evaluate(canvas+'.dataset.renderer'),solids.includes(id)?'webgl':'2d');
    assert.equal(await evaluate('document.querySelector("#guide").open'),false);
    await click('#guide summary');
    assert.ok(await evaluate('document.querySelector("#guide aside:not([hidden]) p").innerText.length>30'));
    await click('#guide summary');
  }

  await open('elements');
  await read('8 · O');
  await shot('elements');
  await gesture('[data-element=group]');await read('16 · S');
  await gesture('[data-element=find]');
  await gesture(mobile?[.739,.549]:[.818,.296]);await read('6 · C');
  await wait('document.querySelector("#hint").innerText.includes("找到了")');
  await click('#reset');await read('8 · O');

  await open('reaction');
  await gesture('[data-bead="0"]');
  await wait('document.querySelector("[data-bead]").getAttribute("aria-pressed")==="true"');
  await gesture('[data-reaction=scrub]',[.81,.88]);await read('生成水');
  await shot('reaction');
  await click('[data-reaction=h2]');await read('3 H₂');
  await click('[data-reaction=play]');await read('2 H₂O');
  await wait('document.querySelector("#hint").innerText.includes("1 H₂")');

  await open('solution');
  await gesture(mobile?[.305,.33]:[.395,.18]);await read('21.3%');
  await click('[data-solution=salt]');await read('饱和盐水');
  await click('[data-solution=salt]');await click('[data-solution=lens]');
  await read('26.5%');await shot('solution');
  await click('[data-solution=water]');await click('[data-solution=water]');await read('23.1%');

  await open('ink');
  await gesture('[data-pen=A]');await read('1 / 3');
  await click('[data-ink=run]');await read('找搭档');
  await gesture('[data-pen=C]');await read('再比一比');
  await gesture('[data-pen=B]');await read('配对成功');await shot('ink');
  await click('[data-ink=next]');await read('0 / 3');

  await open('rust');
  await gesture('[data-jar="2"]');await read('大片锈斑');await shot('rust');
  await click('[data-rust=paint]');await read('没生锈');
  await click('#reset');await read('刚放入');
  await gesture('[data-rust=play]');await read('第 7 天');

  await open('rubber');
  await gesture([.5,.78]);await read('2.00×');
  await click('[data-rubber=many]');await read('1.39×');await shot('rubber');
  await click('[data-rubber=release]');await read('1.00×');

  await open('kitchen');
  await gesture(mobile?[.265,.61]:[.38,.5],[.5,.55]);await read('油变成小滴');
  await click('[data-kitchen=later]');await read('右边还有小油滴');await shot('kitchen');
  await gesture('[data-kitchen=time]');await read('左边油滴合并');

  await open('safety');await shot('safety');
  await click('[data-safety=shades]');await read('0 / 3');
  await gesture(mobile?[.267,.88]:[.597,.83],mobile?[.33,.43]:[.36,.35]);await read('1 / 3');
  await click('[data-safety=tie]');await click('[data-safety=apple]');await read('3 / 3');
  await click('[data-safety=enter]');await read('液体洒了');
  await click('[data-safety=report]');await read('老师知道了');await check('spill');

  await open('crystal');
  await click('[data-crystal=evaporate]');await read('大晶体');await shot('crystal');
  await gesture([.63,.42],[.48,.58]);
  await click('[data-crystal=count]');await frame();
  for (let i=0;i<8;i++) { await click('[data-crystal=turn]');await frame(); }
  await read('8 / 8');
  await click('[data-crystal=water]');await read('小晶种');

  await open('candle');
  await gesture('[data-bell=small]',[.34,.87]);await read('氧气变少');
  await click('#reset');await read('谁先灭');
  await click('[data-candle=both]');await read('一起盖');
  await wait('document.querySelector("#reading").innerText.includes("左边灭了")',500);
  await click('[data-candle=pause]');await shot('candle');
  assert.deepEqual(await evaluate('drawn'),{crystal:true,candle:true});

  await click('[data-lang=en]');await wait('document.documentElement.lang==="en"');
  for (const id of ids) {
    await open(id);
    await click('#reset');await check('English '+id);
    assert.doesNotMatch(await evaluate('document.querySelector("#lab").innerText'),/[一-鿿]/);
  }
  await navigate(url+'&renderer=2d#crystal');await active('crystal');
  for (const id of solids) {
    await click('[data-station='+id+']');await active(id);await check('fallback '+id);
    assert.equal(await evaluate(canvas+'.dataset.renderer'),'2d');
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',watch);
  console.log('Chemistry experiments',width,height,'HTTP 200, all ten interactive, WebGL and Canvas passed');
}
module.exports=experiments;
if (require.main===module)
  run((...args)=>experiments(...args,require('./chemistry.cjs')),60000,['--disable-gpu-compositing'])
    .catch(error=>{console.error(error);process.exitCode=1});
