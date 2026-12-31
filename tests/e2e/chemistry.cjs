// node tests/e2e/chemistry.cjs
'use strict';
const assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
const {run,controls}=require('./browser.cjs');

function inspect(hintLimit=14) {
  const canvas=document.querySelector('#stage canvas'),issues=[];
  if (document.documentElement.scrollWidth>innerWidth) issues.push('page overflow');
  if (!canvas.ariaLabel || canvas.clientHeight<innerHeight*.59) issues.push('small or unnamed stage');
  if (document.querySelectorAll('nav button[aria-pressed=true]').length!==1) issues.push('station selection');
  const hint=document.querySelector('#hint').innerText.trim();
  if (!hint || [...hint].length>hintLimit) issues.push('hint length '+hint);
  const text=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const intersects=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
    Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
  const within=(a,b)=>a.left>=b.left-1 && a.top>=b.top-1 && a.right<=b.right+1 && a.bottom<=b.bottom+1;
  while (walker.nextNode()) {
    const node=walker.currentNode,label=node.textContent.trim();
    if (!label || !node.parentElement.checkVisibility()) continue;
    const range=document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (!rect.width || !rect.height) continue;
      const button=node.parentElement.closest('button');
      if (button && !within(rect,button.getBoundingClientRect())) issues.push('clipped '+label);
      for (const other of text) if (intersects(rect,other.rect)) issues.push(label+' overlaps '+other.label);
      text.push({rect,label});
    }
  }
  const closed=!document.querySelector('details').open;
  for (const el of document.querySelectorAll('header,nav,#controls,button,input,summary,.caption,#actions')) {
    if (!el.checkVisibility()) continue;
    const box=el.getBoundingClientRect(),label=el.id||el.innerText||el.ariaLabel;
    if (box.left<-.5 || box.right>innerWidth+.5 || el.scrollWidth>el.clientWidth+1 ||
        (closed && box.bottom>innerHeight+1)) issues.push('out of bounds '+label);
    if (el.matches('button,input') && (box.height<43 || box.width<36)) issues.push('small hit area '+label);
    if (el.matches('#targets button') && !within(box,canvas.getBoundingClientRect())) issues.push('off-stage '+label);
    if (el.matches('[data-salt]')) {
      const b=el.querySelector('span').getBoundingClientRect();
      for (const u of [.15,.5,.85]) {
        const hit=document.elementFromPoint(b.left+u*b.width,b.top+b.height/2)?.closest('button');
        if (hit!==el) issues.push(label+' selects '+hit?.value);
      }
    }
  }
  if (intersects(document.querySelector('.caption').getBoundingClientRect(),
    document.querySelector('#actions').getBoundingClientRect())) issues.push('caption meets tools');
  if (canvas.dataset.renderer==='webgl') {
    const gl=canvas.getContext('webgl2');
    if (!gl || gl.isContextLost() || gl.getError()!==gl.NO_ERROR) issues.push('WebGL error');
  } else {
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    let colored=0;
    for (let i=0;i<pixels.length;i+=100) if (pixels[i+3]>120 && Math.abs(pixels[i]-pixels[i+2])>28) colored++;
    if (colored<450) issues.push('empty Canvas scene');
  }
  return issues;
}

async function chemistry(send,site,www,mobile) {
  const {wait,evaluate,click,navigate}=controls(send);
  const width=mobile?390:1280,height=mobile?844:800;
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:mobile?2:1});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  const watch=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    document.addEventListener('securitypolicyviolation',e=>console.error(e.effectiveDirective,e.blockedURI));
    window.notes=0;
    const create=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){notes++;return create.call(this)};
    window.gpu={Buffer:0,Texture:0};
    for (const kind of Object.keys(gpu)) for (const op of ['create','delete']) {
      const gl=WebGL2RenderingContext.prototype,original=gl[op+kind];
      gl[op+kind]=function(...args){
        const value=original.apply(this,args);
        if (op==='create' && value) gpu[kind]++;
        if (op==='delete' && args[0]) gpu[kind]--;
        return value;
      };
    }
  `});
  const canvas='document.querySelector("#stage canvas")';
  const read=expected=>wait('document.querySelector("#reading").innerText.includes('+JSON.stringify(expected)+')');
  const tab=id=>click('[data-station="'+id+'"]');
  const center=selector=>evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
  const frame=async()=>{
    const result=await send('Runtime.evaluate',{expression:'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))',awaitPromise:true});
    assert.ok(!result.exceptionDetails);
    await wait('true'); // The shared harness rejects console, page, CSP and network errors.
  };
  async function layout(label) {
    await frame();
    const issues=await evaluate('('+inspect+')()');
    assert.deepEqual(issues,[],width+' '+label+' '+JSON.stringify(issues));
  }
  // Drive real mouse/touch input. The rack buttons sit over the rendered
  // atoms and bottles, the piston and lamp are picked by the scene raycaster.
  async function gesture(from,to) {
    const b=(Array.isArray(from) || Array.isArray(to)) && await evaluate(canvas+'.getBoundingClientRect().toJSON()');
    const point=p=>Array.isArray(p)?{x:b.x+b.width*p[0],y:b.y+b.height*p[1]}:center(p);
    const a=await point(from),end=to?await point(to):a;
    const points=to?[a,end,null]:[a,null];
    for (const [i,point] of points.entries()) {
      const release=point===null,p=point??end;
      if (mobile) await send('Input.dispatchTouchEvent',{
        type:release?'touchEnd':i?'touchMove':'touchStart',touchPoints:release?[]:[p]});
      else await send('Input.dispatchMouseEvent',{
        type:release?'mouseReleased':i?'mouseMoved':'mousePressed',button:'left',buttons:release?0:1,clickCount:1,...p});
    }
  }
  // Rotation moves the oxygen's centre but can preserve the exact area
  // of its projection. Inflation changes the balloon's projected area.
  const redPixels=right=>`(()=>{const c=${canvas},d=c.getContext('2d').getImageData(
    c.width*${right?.6:0},0,c.width*${right?.4:1},c.height*.5).data;
    let n=0,y=0;
    for(let i=0;i<d.length;i+=16) if(d[i]>140 && d[i+1]<110 && d[i+3]>128) {
      n++;y+=Math.floor(i/4/c.width);
    }
    return ${right?'n':'y/n'};
  })()`;
  for (const renderer of ['webgl','2d']) {
    const fallback=renderer==='2d';
    await send('Storage.clearDataForOrigin',{origin:www,storageTypes:'all'});
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:mobile && fallback?'no-preference':'reduce'}]});
    let disabled;
    if (fallback) {
      disabled=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args) {
          return type.startsWith('webgl')?null:get.call(this,type,...args);
        };
      `});
      await navigate(www+'/chemistry/index.html?lang=zh&pass='+renderer);
    } else {
      await navigate(www+'/?lang=zh');
      const card='a.card.live[href="/chemistry/index.html"]';
      await wait('document.querySelector('+JSON.stringify(card)+') && document.readyState==="complete" && document.fonts.status==="loaded"');
      assert.ok(await evaluate(`!document.querySelector('script[src^="https://hm.baidu.com/hm.js?"]') &&
        _hmt.some(([key,path])=>key==="_trackPageview" && path==="/")`));
      await evaluate('document.querySelector('+JSON.stringify(card)+').scrollIntoView({block:"center"})');
      await frame();
      await gesture(card);
    }
    await wait(canvas+'?.dataset.renderer==="'+renderer+'" && document.querySelector("[data-atom]") && document.fonts.status==="loaded"',500);
    await read('104.5°');
    assert.equal(await evaluate('document.querySelector("h1").textContent'),'分子与化学');
    assert.equal(await evaluate('document.title'),'分子与化学 · lucca');
    assert.equal(await evaluate('document.querySelector("details").open'),false);
    assert.equal(await evaluate('document.querySelectorAll("nav [data-station]").length'),14);
    assert.equal(await evaluate('document.querySelectorAll("[data-atom]").length'),6);
    await layout('water');
    const hdr='performance.getEntriesByType("resource").some(e=>e.name.endsWith("studio_small_09_256.hdr"))';
    const hardware=!fallback && await evaluate(`(()=>{
      const gl=${canvas}.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
      return !!gl.getExtension('EXT_color_buffer_float') &&
        !/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER));
    })()`);
    if (hardware) await wait(hdr);
    else assert.equal(await evaluate(hdr),false,'software rendering skips HDR prefiltering');
    const before=fallback && await evaluate(redPixels(false));
    await gesture([.5,.32],[.72,.52]);
    await frame();
    if (fallback) assert.ok(Math.abs(await evaluate(redPixels(false))-before)>5,'water rotated');
    await gesture('#reset');
    await read('0 / 3');
    await gesture('[data-atom=H]',[.5,.42]);await read('1 / 3');
    await gesture('[data-atom=C]');await read('1 / 3');
    await gesture('[data-atom=O]');await read('2 / 3');
    await gesture('[data-atom=H]');await read('104.5°');
    assert.ok(await evaluate('notes>0'));
    await click('#mute');
    const silent=await evaluate('notes');
    await click('[data-recipe=CO2]');
    await click('#assemble');await read('180°');
    assert.equal(await evaluate('notes'),silent);
    await click('#mute');await layout('CO₂');
    for (const [id,value] of [['CH4','109.5°'],['NaCl','立方晶格']]) {
      await click('[data-recipe='+id+']');await click('#assemble');
      await read(value);await layout(id);
    }
    await click('[data-recipe=free]');
    await gesture('[data-atom=N]');await gesture('[data-atom=N]');await read('N₂');
    await tab('thermal');
    assert.ok(await evaluate('document.querySelector("#assemble").onclick===null'),'released build handler');
    await read('液态水');await layout('chamber');
    const pistonX=mobile?.383:.454;
    await gesture([pistonX,mobile?.275:.098],[pistonX,.49]);
    assert.ok(await evaluate('document.querySelector("#compression").valueAsNumber>45'),'piston drag');
    await gesture([pistonX,.835],[pistonX,.55]);
    await read('气态水蒸气');
    await click('[data-temp="-20"]');await read('固态冰');await layout('ice');
    await click('[data-temp="25"]');await read('25°C');
    await click('[data-temp="120"]');await read('120°C');await layout('steam');
    for (const [key,n] of [['temperature',63],['compression',32]]) {
      await evaluate(`(()=>{const b=document.getElementById('${key}');b.value=${n};b.dispatchEvent(new Event('input'))})()`);
    }
    await read('63°C');
    await click('#reset');await read('25°C');
    assert.equal(await evaluate('document.querySelector("#compression").value'), '0');

    await tab('acid');await layout('beaker');
    const empty=fallback && await evaluate(redPixels(true));
    for (const [key,ph] of [['lemon','2.2'],['soap','10.5'],['water','7.0'],['vinegar','3.0'],['soda','8.5']]) {
      await gesture('[data-drop='+key+']',key==='lemon'?[mobile?.2:.34,.4]:null);
      await read('pH '+ph);
    }
    await layout('fizz');
    assert.ok(await evaluate('document.querySelector("#hint").innerText.includes("CO₂")'));
    if (fallback) await wait(redPixels(true)+'>'+(empty+300));
    await click('#reset');await read('pH 7.0');await frame();
    if (fallback) assert.ok(await evaluate(redPixels(true))<=empty+5);
    const flask=mobile?[.79,.6]:[.66,.43];
    await gesture('[data-drop=soda]',flask);await read('pH 8.5');
    assert.ok(await evaluate('!document.querySelector("#hint").innerText.includes("CO₂")'));
    await gesture('[data-drop=vinegar]',flask);await read('pH 3.0');
    assert.ok(await evaluate('document.querySelector("#hint").innerText.includes("CO₂")'));
    if (fallback) await wait(redPixels(true)+'>'+(empty+300));
    await click('#reset');await read('pH 7.0');await frame();
    await gesture('#fizz');
    if (fallback) await wait(redPixels(true)+'>'+(empty+300));

    await tab('flame');await layout('burner');
    // Compare fresh burners. The flying loop is uploaded lazily on first use.
    const resources=await evaluate('gpu');
    for (const [key,color,wavelength] of [['Na','金黄色','589'],['K','淡紫色','404 / 766'],
      ['Cu','翠绿色','510–530'],['Sr','洋红色','650–680'],['Ca','砖红色','622']]) {
      // On the initial tray the potassium nameplate used to activate calcium.
      await gesture('[data-salt='+key+']'+(key==='K'?' span':''),key==='Na'?[mobile?.5:.31,.34]:null);
      await read(color);
      assert.equal(await evaluate('document.querySelector("#wavelength").innerText'),wavelength+' nm');
      // In the animated run let the carousel finish moving before aiming
      // at the next loop's new screen coordinates.
      if (mobile && fallback) await delay(470);
      await layout('spectrum '+key);
    }
    await click('#reset');await read('蓝焰');
    await click('[data-lang=en]');await read('Blue');await layout('English');
    assert.equal(await evaluate('document.querySelector("h1").textContent'),'Molecules & Chemistry');
    assert.equal(await evaluate('document.title'),'Molecules & Chemistry · lucca');
    for (const id of ['build','thermal','acid','flame']) {
      await tab(id);await layout('English '+id);
    }
    if (!fallback) {
      assert.ok(resources.Buffer>0 && resources.Texture>0);
      assert.deepEqual(await evaluate('gpu'),resources,'WebGL resources after remounting all stations');
    }
    await click('summary');
    assert.equal(await evaluate('document.querySelectorAll("details[open] section").length'),4);
    await layout('parent guide');
    await click('summary');
    if (!fallback) {
      await evaluate(canvas+'.getContext("webgl2").getExtension("WEBGL_lose_context")?.loseContext()');
      await wait(canvas+'.dataset.renderer==="2d"');
      await gesture('[data-salt=Na]');await read('Gold');await layout('live WebGL context loss');
      await gesture('#home');
      await wait(`document.querySelector('a.card.live[href="/chemistry/index.html?lang=en"] .name')
        ?.textContent==="Molecules & Chemistry"`);
    }
    if (disabled) await send('Page.removeScriptToEvaluateOnNewDocument',disabled);
    console.log('Chemistry',width,height,renderer,'passed');
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',watch);
  await require('./chemistry-experiments.cjs')(send,site,www,mobile,inspect);
}
// Keep the page compositor off SwiftShader. WebGL still uses SwiftShader,
// verified above, while the Canvas fallback can run entirely in software.
module.exports=inspect;
if (require.main===module)
  run(chemistry,60000,['--disable-gpu-compositing']).catch(error=>{console.error(error);process.exitCode=1});
