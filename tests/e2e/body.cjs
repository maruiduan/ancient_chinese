// node tests/e2e/body.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

function inspect() {
  const problems=[];
  const canvas=document.querySelector('#stage > canvas');
  if (document.documentElement.scrollWidth>innerWidth) problems.push('horizontal overflow');
  if (canvas.clientHeight<innerHeight*.54 || !canvas.ariaLabel) problems.push('stage size or label');
  const labels=[];
  for (const el of document.querySelectorAll('h1, h2, button, #hint, .meter, #key span, .track span, input')) {
    if (!el.checkVisibility()) continue;
    const b=el.getBoundingClientRect();
    const name=el.id || el.ariaLabel || el.innerText;
    if (b.left<0 || b.right>innerWidth+1 || el.scrollWidth>el.clientWidth+1 ||
        el.scrollHeight>el.clientHeight+1 || b.bottom>innerHeight+1) problems.push('clipped '+name);
    if (el.matches('button,input') && b.height<42) problems.push('small target '+name);
    for (const [rect,label] of labels) {
      const dx=Math.min(b.right,rect.right)-Math.max(b.left,rect.left);
      const dy=Math.min(b.bottom,rect.bottom)-Math.max(b.top,rect.top);
      if (dx>1 && dy>1) problems.push(name+' overlaps '+label);
    }
    labels.push([b,name]);
  }
  if (document.documentElement.lang==='en' && /[一-鿿]/.test(document.body.innerText.replace('中文','')))
    problems.push('untranslated labels');
  if (canvas.dataset.renderer==='2d') {
    const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    let n=0;
    for (let i=0;i<rgba.length;i+=80) if (rgba[i+3]>150 && Math.abs(rgba[i]-rgba[i+2])>25) n++;
    if (n<250) problems.push('missing model');
  } else {
    const gl=canvas.getContext('webgl2');
    if (gl.isContextLost() || gl.getError()!==gl.NO_ERROR) problems.push('WebGL error');
  }
  return problems;
}

async function body(send,site,www,mobile) {
  const {evaluate,click,wait,navigate}=controls(send);
  const width=mobile?390:1280, height=mobile?844:800;
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:mobile?2:1});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  const monitor=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    document.addEventListener('securitypolicyviolation',e=>console.error(e.effectiveDirective,e.blockedURI));
  `});
  const text=selector=>evaluate('document.querySelector('+JSON.stringify(selector)+').innerText');
  const value=id=>evaluate('Number(document.getElementById("'+id+'").value)');
  const read=()=>text('#value');
  const input=(id,v)=>evaluate(`(()=>{
    const el=document.getElementById("${id}");
    el.value=${v};
    el.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  const lab=name=>click('[data-lab="'+name+'"]');
  async function paint(context) {
    const frame=await send('Runtime.evaluate',{expression:
      'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))',awaitPromise:true});
    assert.ok(!frame.exceptionDetails);
    assert.deepEqual(await evaluate('('+inspect+')()'),[],context+' '+width);
    await wait('true');
  }

  async function specimen(name,show) {
    await wait('!document.querySelector("#specimen").hidden',400);
    const active=()=>evaluate('document.querySelector("#lab").hasAttribute("data-anatomy")');
    if (await active()!==show) await click('#specimen');
    assert.equal(await active(),show);
    const path='/body/assets/models/'+name+'.glb';
    const loads=await evaluate('performance.getEntriesByType("resource").filter(r=>new URL(r.name).pathname==='+JSON.stringify(path)+').length');
    assert.equal(loads,1);
    await paint(name+(show?' anatomy':' mechanism'));
  }

  // Send real input at the visible hardware, with no scene test hooks.
  async function gesture(from,to,held,selector='#stage > canvas') {
    const b=await evaluate('document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect().toJSON()');
    const point=([x,y])=>({x:b.x+b.width*x,y:b.y+b.height*y});
    if (mobile) {
      const touch=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[point(p)]:[]});
      await touch('touchStart',from);
      if (to) await touch('touchMove',to);
      if (held) await held();
      await touch('touchEnd');
    } else {
      const mouse=(type,p)=>send('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,...point(p)});
      await mouse('mousePressed',from);
      if (to) await mouse('mouseMoved',to);
      if (held) await held();
      await mouse('mouseReleased',to||from);
    }
  }
  for (const renderer of ['webgl','2d']) {
    const fallback=renderer==='2d';
    await send('Storage.clearDataForOrigin',{origin:www,storageTypes:'all'});
    await send('Emulation.setEmulatedMedia',{features:[{
      name:'prefers-reduced-motion',value:fallback?'no-preference':'reduce',
    }]});
    let disabled;
    if (fallback) disabled=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        return type.startsWith('webgl')?null:get.call(this,type,...args);
      };`});
    await navigate(www+'/body/index.html?lang=zh&case='+renderer);
    await wait('document.querySelector("#value")?.innerText==="85" && document.fonts.status==="loaded"',400);
    assert.equal(await evaluate('document.querySelector("#stage canvas").dataset.renderer'),renderer);
    assert.equal(await evaluate('document.querySelector("details").open'),false);
    assert.equal(await evaluate('document.querySelector("#mute").ariaPressed'),'true');
    if (fallback) {
      assert.equal(await evaluate('document.querySelector("#specimen").hidden'),true);
      await paint('heart');
    } else {
      await wait('document.querySelector("#lab[data-anatomy]")',400);
      await specimen('heart',true);
      await specimen('heart',false);
      await specimen('heart',true);
    }
    await gesture([.12,.5],[.88,.5],null,'#activity');
    assert.equal(await read(),'175');
    const position=await evaluate('document.querySelector("#trace circle").getAttribute("cx")');
    await click('#pulse');
    await wait('document.querySelector("#trace circle").getAttribute("cx")!=='+JSON.stringify(position));
    await click('[data-lang=en]');
    assert.equal(await read(),'175');
    assert.equal(await evaluate('document.querySelector("#home").getAttribute("href")'),'/?lang=en');
    await paint('sprint');
    await click('#mute');
    assert.equal(await evaluate('document.querySelector("#mute").ariaPressed'),'false');
    await click('#mute');
    await click('#reset');
    assert.equal(await read(),'85');

    await lab('lungs');
    await paint('lungs');
    const ringX=mobile?.378:.448;
    await gesture([ringX,.731],[ringX,.86],()=>wait('Number(document.querySelector("#pull").value)>80'));
    await wait('Number(document.querySelector("#pull").value)===0');
    await click('#auto');
    await wait('Number(document.querySelector("#pull").value)>15');
    await input('pull',93);
    assert.equal(await evaluate('document.querySelector("#auto").ariaPressed'),'false');
    await paint('lungs full');
    if (!fallback) {
      await specimen('lungs',true);
      await input('pull',10);
      await wait('document.getElementById("pull").value==="10"');
    }

    await lab('eye');
    await paint('eye');
    assert.equal(await read(),'In focus');
    await gesture(mobile?[.09,.44]:[.183,.44],mobile?[.37,.44]:[.42,.44]);
    await wait('document.querySelector("#value").innerText==="Behind"');
    assert.equal(await value('distance'),100);
    await input('curvature',100);
    await wait('document.querySelector("#value").innerText==="In focus"');
    await click('#myopia');
    await wait('document.querySelector("#value").innerText==="In front"');
    await click('[data-glass=concave]');
    await wait('document.querySelector("#value").innerText==="In focus"');
    await paint('minus lens');
    await click('[data-glass=convex]');
    await wait('document.querySelector("#value").innerText==="In front"');
    await click('[data-lang=zh]');
    await paint('eye in Chinese');
    if (!fallback) {
      await specimen('eye',true);
      await click('[data-angle=front]');
      await paint('eye front');
      await specimen('eye',false);
      assert.equal(await evaluate('document.querySelector("[data-glass=convex]").ariaPressed'),'true');
    } else {
      assert.equal(await evaluate('performance.getEntriesByType("resource").some(r=>r.name.endsWith(".glb"))'),false);
    }

    await lab('motion');
    await paint('arm');
    await gesture(mobile?[.774,.454]:[.627,.415],[.6,.18]);
    assert.ok(await value('contraction')>85);
    await click('button[data-mode=reflex]');
    await paint('reflex');
    await gesture(mobile?[.83,.54]:[.68,.55]);
    await wait('document.querySelector("#value").innerText==="22 ms"',300);
    await click('#hammer');
    await wait('document.querySelector("#value").innerText==="0 ms"');
    await click('#reset');
    assert.equal(await text('#title'),'膝跳反射');
    await gesture([.1,.38],[.39,.35]);
    await paint('orbit');
    if (!fallback) {
      const lost=await evaluate(`(()=>{
        const ext=document.querySelector('#stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
        ext?.loseContext();
        return !!ext;
      })()`);
      if (lost) {
        await wait('document.querySelector("#stage canvas").dataset.renderer==="2d"');
        await paint('context loss');
      }
    }
    await click('summary');
    assert.equal(await evaluate('document.querySelector("details").open'),true);
    if (disabled) await send('Page.removeScriptToEvaluateOnNewDocument',disabled);
    console.log(width,renderer,'body passed');
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',monitor);
  await navigate(www+'/?lang=en');
  const card='a[href="/body/index.html?lang=en"]';
  await wait('document.querySelector('+JSON.stringify(card)+')');
  assert.equal(await text(card+' .name'),'Human Body & Senses');
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
}
run(body,60000).catch(error=>{console.error(error);process.exitCode=1;});
