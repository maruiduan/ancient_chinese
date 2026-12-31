// node tests/e2e/earth.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

// Step detached models in Chrome without a second renderer or a dependence
// on frame rate. Software WebGL rarely draws the first 8 ms of an eruption.
async function simulate() {
  const { T }=await import('./craft.js');
  const { volcano }=await import('./stations/volcano.js');
  const { rain }=await import('./stations/rain.js');
  const controls=document.querySelector('article').cloneNode(true);
  const $=sel=>controls.querySelector(sel);
  let eruptions=0;
  const options={$,showText(){},t:zh=>zh,sound(kind) { if (kind==='eruption') eruptions++; }};
  const plates=volcano({...options,root:new T.Group()});
  // Jump straight to full compression. Even an 8 ms frame needs as much
  // room as the settled view, which reduced motion gives us immediately.
  plates.reset();
  $('#plates').value=100;
  $('#plates').dispatchEvent(new Event('input'));
  plates.update(1/120,false);
  const firstSpan=plates.span;
  plates.update(0,true);
  const fullSpan=plates.span;

  plates.reset();
  $('#collide').click();
  for (let i=0;i<300 && !eruptions;i++) plates.update(1/120,false);
  $('#pull').click();
  for (let i=0;i<720;i++) plates.update(1/120,false);

  const root=new T.Group();
  const weather=rain({...options,root});
  weather.reset();
  for (let i=0;i<300;i++) weather.update(1/60,false);
  // Sample one glint midway down each stream, away from the wrap point.
  const clouds=root.getObjectsByProperty('isInstancedMesh',true);
  function glint(capacity,axis,low,high) {
    const batch=clouds.find(o=>o.instanceMatrix.count===capacity);
    const matrix=new T.Matrix4();
    for (let i=0;i<batch.count;i++) {
      const read=()=>{
        batch.getMatrixAt(i,matrix);
        return new T.Vector3().setFromMatrixPosition(matrix)[axis];
      };
      const start=read();
      if (start>low && start<high) return ()=>read()-start;
    }
    throw new Error('No runoff in '+axis);
  }
  const stream=glint(9,'z',.4,1.45), channel=glint(45,'x',-.5,1.3);
  $('#breeze').value=0;
  $('#breeze').dispatchEvent(new Event('input'));
  weather.update(1/120,false);
  return {firstSpan,fullSpan,eruptions,compression:$('#plates').value,stream:stream(),channel:channel()};
}

async function workshop(send, site, www, mobile) {
  const { navigate, wait, evaluate, click } = controls(send);
  const width=mobile ? 390 : 1280, height=mobile ? 844 : 800;
  const resize=w=>send('Emulation.setDeviceMetricsOverride',{width:w,height,mobile,deviceScaleFactor:mobile?2:1});
  await resize(width);
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  const station=id=>click('[data-station="'+id+'"]');
  const oldCanvas='window.originalCanvas';
  const reading=id=>'document.getElementById("'+id+'").textContent';
  // Allow slow software renderers time to advance the capped simulation clock.
  const until=condition=>wait(condition,600);
  const find=name=>until(reading('find')+'.includes("'+name+'")');
  const rock=name=>until(reading('rock')+'==="'+name+'"');
  const value=id=>evaluate('Number(document.getElementById("'+id+'").value)');
  async function drag(x,y,toX=x,toY=y) {
    const bounds=await evaluate(oldCanvas+'.getBoundingClientRect().toJSON()');
    for (let i=0;i<=4;i++) {
      const u=Math.min(3,i)/3;
      const p={x:bounds.left+bounds.width*(x+(toX-x)*u),y:bounds.top+bounds.height*(y+(toY-y)*u)};
      if (mobile) await send('Input.dispatchTouchEvent',{
        type:i===0?'touchStart':i===4?'touchEnd':'touchMove',touchPoints:i===4?[]:[p],
      });
      else await send('Input.dispatchMouseEvent',{
        type:i===0?'mousePressed':i===4?'mouseReleased':'mouseMoved',...p,button:'left',buttons:i===4?0:1,clickCount:1,
      });
    }
  }
  async function inspect() {
    const issues=await evaluate(`(()=>{
      const problems=[];
      const canvas=document.querySelector('canvas');
      if (canvas!==originalCanvas || document.querySelectorAll('canvas').length!==1) problems.push('canvas replaced');
      if (canvas.clientHeight<innerHeight*.55 || !canvas.ariaLabel) problems.push('small or unnamed stage');
      if (document.documentElement.scrollWidth>innerWidth) problems.push('horizontal overflow');
      const gl=canvas.getContext('webgl2');
      if (gl!==originalGL || gl.isContextLost() || gl.getError()) problems.push('WebGL');
      const boxes=[...document.querySelectorAll('button, #home, h1, #hint, .readings > *, .slopes > *, label, input')]
        .filter(el=>el.checkVisibility());
      for (const el of boxes) {
        const box=el.getBoundingClientRect();
        if (box.left<0 || box.right>innerWidth+1 || el.scrollWidth>el.clientWidth+1) problems.push('clipped '+el.textContent);
        for (const other of boxes) {
          if (el===other || el.contains(other) || other.contains(el)) continue;
          const b=other.getBoundingClientRect();
          if (Math.min(box.right,b.right)-Math.max(box.left,b.left)>1 &&
              Math.min(box.bottom,b.bottom)-Math.max(box.top,b.top)>1) problems.push(el.textContent+' overlaps '+other.textContent);
        }
      }
      return problems;
    })()`);
    assert.deepEqual(issues,[]);
  }

  await navigate(www+'/earth/index.html?lang=zh#volcano');
  await wait('document.querySelector("canvas")?.dataset.renderer==="webgl" && document.fonts.status==="loaded"');
  await evaluate('window.originalCanvas=document.querySelector("canvas");window.originalGL=originalCanvas.getContext("webgl2");true');
  assert.ok(await evaluate('!document.querySelector("details").open'));
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'地质与气象');
  await inspect();
  // The Chrome profile is reused, so the desktop preference should
  // still be active at the beginning of the phone run.
  assert.equal(await evaluate('document.getElementById("mute").ariaPressed'),String(mobile));
  await click('#mute');
  if (mobile) await drag(.26,.54,.6,.54);
  else await drag(.36,.53,.7,.53);
  await wait('Number(document.getElementById("plates").value)>90');
  await until('parseFloat('+reading('pressure')+')>70');
  await until('parseFloat('+reading('pressure')+')<50');
  await click('#pull');
  await until('Number(document.getElementById("plates").value)===-35');
  await click('#reset');
  await wait(reading('height')+'==="1200 m"');

  await station('quake');
  await inspect();
  assert.ok(await evaluate('document.querySelector("#status[role=status][aria-live=polite]")!==null'));
  await click('[data-power="3"]');
  await until('parseFloat('+reading('fixed')+')>9');
  assert.ok(await evaluate('parseFloat('+reading('isolated')+')>0 && parseFloat('+reading('isolated')+')<3'));
  assert.ok(await evaluate('document.getElementById("line").getAttribute("d").length>60'));
  assert.equal(await evaluate(reading('status')),'');
  await until(reading('status')+'.includes("隔震楼")');
  for (const id of ['fixed','isolated']) {
    assert.ok(await evaluate(reading('status')+'.includes(parseFloat('+reading(id)+').toFixed(1))'));
  }
  await station('rain');
  await inspect();
  if (mobile) {
    await drag(.184,.334,.184,.424);
    assert.equal(await value('mountain'),70);
    assert.ok(await value('heat')<50);
    await drag(.246,.47,.246,.56);
    assert.equal(await value('mountain'),70);
    await drag(.246,.47,.15,.47);
    assert.ok(await value('breeze')<50);
    await click('#reset');
  }
  await drag(.52,.5,.52,.74);
  await wait('Number(document.getElementById("mountain").value)<40');
  await evaluate('const wind=document.getElementById("breeze");wind.value=0;wind.dispatchEvent(new Event("input"))');
  await until(reading('rainfall')+'==="0%"');
  await until('parseFloat('+reading('rpm')+')===0');
  await click('#reset');
  await wait('parseFloat('+reading('rpm')+')>10');

  await station('fossils');
  await rock('松散沉积物');
  await inspect();
  assert.ok(await evaluate('document.querySelector("#fire").disabled && document.querySelector("#cool").disabled'));
  if (mobile) {
    await drag(.88,.25,.18,.5);
    // Left edge of the tilted press, inside the old screen-space dig zone.
    await drag(.615,.556);
    await rock('沉积岩');
    await find('0 / 3');
    await click('#reset');
    await rock('松散沉积物');
  }
  await drag(.35,.52,.57,.52);
  await find('恐龙骨');
  const {width:w,height:h}=await evaluate(oldCanvas+'.getBoundingClientRect().toJSON()');
  const tapColumn=()=>drag(234/w,223/h);
  if (mobile) {
    // The left brass post shows through the space left by the top veneer.
    // Reuse the same canvas pixel after excavating all three layers.
    await drag(32/w,110/h,102/w,110/h);
    await tapColumn();
    await rock('沉积岩');
    assert.match(await evaluate(reading('find')),/恐龙骨/);
    await click('#compact');
    await rock('松散沉积物');
  }
  await click('#dig');
  await find('菊石');
  await click('#dig');
  await find('三叶虫');
  if (mobile) await tapColumn();
  else await click('#compact');
  await rock('沉积岩');
  assert.match(await evaluate(reading('find')),/三叶虫/);
  assert.match(await evaluate(reading('status')),/压实.*沉积岩/);
  assert.match(await evaluate(reading('compact')),/风化/);
  await click('#fire');
  await rock('变质岩');
  assert.match(await evaluate(reading('status')),/加热加压.*变质岩/);
  await click('#fire');
  await rock('岩浆');
  assert.ok(await evaluate('document.querySelector("#compact").disabled && document.querySelector("#fire").disabled'));
  await click('#cool');
  await rock('岩浆岩');
  await click('[data-lang=en]');
  assert.equal(await evaluate('document.querySelector("h1").textContent'),'Earth & Weather');
  await find('Trilobite');
  if (mobile) await resize(320);
  await inspect();
  await click('#compact');
  await rock('Loose sediment');
  assert.match(await evaluate(reading('status')),/weathered/);
  await inspect();
  await click('#compact');
  await rock('Sedimentary');
  await click('#fire');
  await rock('Metamorphic');
  await click('#compact');
  await rock('Loose sediment');
  for (const id of ['rain','quake','volcano']) {
    await station(id);
    await wait('document.querySelector("article").dataset.active==="'+id+'"');
    await inspect();
    assert.doesNotMatch(await evaluate('document.body.innerText.replace("中文","")'),/[一-鿿]/);
  }
  await station('fossils');
  await find('Trilobite');
  await click('#reset');
  await find('0 / 3');
  assert.equal(await evaluate('localStorage.getItem("earth-muted")'),String(!mobile));
  await click('summary');
  assert.equal(await evaluate('document.querySelectorAll("details[open] p:not([hidden])").length'),1);
  if (!mobile) {
    const {result,exceptionDetails}=await send('Runtime.evaluate',{
      expression:'('+simulate.toString()+')()',awaitPromise:true,returnByValue:true,
    });
    assert.ok(!exceptionDetails,exceptionDetails?.exception?.description);
    assert.equal(result.value.firstSpan,result.value.fullSpan,'Frame the plume from the first compressed frame');
    assert.equal(result.value.eruptions,1);
    assert.equal(result.value.compression,'-35');
    assert.ok(result.value.stream>0 && result.value.channel>0,'Runoff must keep flowing downhill');

    const script=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
      const context=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        return type==='webgl2'?null:context.call(this,type,...args);
      };`});
    await navigate(www+'/earth/index.html?lang=zh#rain');
    await wait('document.querySelector("#unavailable:not([hidden])")');
    await send('Page.removeScriptToEvaluateOnNewDocument',script);
    assert.match(await evaluate(reading('status')),/请开启 WebGL/);
    await click('[data-lang=en]');
    await station('fossils');
    assert.match(await evaluate(reading('status')),/Enable WebGL/);
    assert.ok(await evaluate(`[...document.querySelectorAll('#controls input,#controls button,#reset')].every(el=>el.matches(':disabled'))
      && !document.querySelector('#stage [data-for]:not([hidden])')`));
  }
  await navigate(www+'/?lang=en');
  await wait('document.querySelector(\'a[href="/earth/index.html?lang=en"] .name\')?.textContent==="Earth & Weather"');
  console.log('Earth & Weather',width,'WebGL, gestures, readouts, layout and language passed');
}

run(workshop,60000).catch(error=>{console.error(error); process.exitCode=1;});
