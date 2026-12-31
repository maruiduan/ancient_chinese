// node tests/e2e/life.cjs [optional screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {run,controls}=require('./browser.cjs');
const {inspectText}=require('./layout-overlaps.cjs');

function inspect() {
  const issues=[];
  const canvas=document.querySelector('#stage > canvas');
  if (canvas.clientWidth<300 || canvas.clientHeight<260 || !canvas.ariaLabel) issues.push('missing scene');
  if (canvas.width>2*canvas.clientWidth+1) issues.push('uncapped pixel ratio');
  if (document.documentElement.scrollWidth>innerWidth) issues.push('page overflow');
  if (document.querySelector('details[data-field]:not([open])') && document.documentElement.scrollHeight>innerHeight+1)
    issues.push('folded page requires scrolling');
  if (document.documentElement.lang==='en' && /[一-鿿]/.test(document.body.innerText.replace('中文','')))
    issues.push('untranslated text');
  const labels=[];
  for (const node of document.querySelectorAll('button, input, h1, h2, #eyebrow, #result, #hint, .meter, #key span, .track span')) {
    if (!node.checkVisibility()) continue;
    const box=node.getBoundingClientRect(), name=node.id||node.innerText;
    if (box.left<0 || box.right>innerWidth+1 || node.scrollWidth>node.clientWidth+1 ||
        node.scrollHeight>node.clientHeight+1 || box.bottom>innerHeight+1) issues.push("clipped "+name+" "+[box.left,box.right,box.bottom,node.scrollWidth,node.clientWidth,node.scrollHeight,node.clientHeight]);
    if (node.matches('#controls button,#controls input') && box.height<43) issues.push('small target '+name);
    for (const [other,label] of labels) {
      if (Math.min(box.right,other.right)-Math.max(box.left,other.left)>1 &&
          Math.min(box.bottom,other.bottom)-Math.max(box.top,other.top)>1)
        issues.push(name+' overlaps '+label);
    }
    labels.push([box,name]);
  }
  if (canvas.id==='plate' || canvas.dataset.renderer==='2d') {
    const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    let painted=0;
    for (let i=0;i<data.length;i+=80) if (data[i+3]>80) painted++;
    if (painted<300) issues.push('empty scene');
  } else {
    const gl=canvas.getContext('webgl2');
    if (!gl || gl.isContextLost() || gl.getError()!==gl.NO_ERROR) issues.push('WebGL failure');
  }
  return issues;
}

async function life(send,site,www,mobile) {
  const {evaluate,wait,click,navigate}=controls(send);
  const width=mobile?390:1280, height=mobile?844:800;
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const row='.field-controls';
  const read=selector=>evaluate('document.querySelector('+JSON.stringify(selector)+').innerText');
  const result=()=>read('#result');
  const press=n=>click(row+' button:nth-of-type('+n+')');
  const select=id=>click('[data-lab="'+id+'"]');
  const scrub=value=>evaluate(`(()=>{
    const input=document.querySelector('.field-controls input');
    input.value=${value};
    input.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  async function paint(id) {
    const frame=await send('Runtime.evaluate',{awaitPromise:true,expression:
      'document.fonts.ready.then(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))'});
    assert.ok(!frame.exceptionDetails);
    const issues=await evaluate(`[...(${inspect})(), ...(${inspectText})()]`);
    assert.deepEqual(issues,[],width+' '+id+' '+issues.join(', '));
    await wait('true'); // The shared harness also checks network, console, CSP and runtime errors.
  }
  async function shot(id) {
    await paint(id);
    if (!process.argv[2]) return;
    const {data}=await send('Page.captureScreenshot',{format:'png'});
    fs.writeFileSync(path.join(process.argv[2],id+'-'+width+'.png'),Buffer.from(data,'base64'));
  }
  async function drag(...points) {
    const box=await evaluate("document.querySelector('#stage > canvas').getBoundingClientRect().toJSON()");
    for (const [i,[u,v]] of points.entries()) {
      const x=box.left+box.width*u, y=box.top+box.height*v;
      if (mobile) await send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
      else await send('Input.dispatchMouseEvent',{type:i?'mouseMoved':'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    }
    const [u,v]=points.at(-1);
    if (mobile) await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,
      x:box.left+box.width*u,y:box.top+box.height*v,clickCount:1});
  }
  async function open(hall,id,renderer='webgl') {
    await navigate(www+'/'+hall+'/index.html?lang=zh&renderer='+renderer+'#'+id);
    await wait('document.querySelector("#lab")?.dataset.active==="'+id+'" && document.readyState==="complete"',500);
    assert.equal(await evaluate("performance.getEntriesByType('navigation')[0].responseStatus"),200);
    assert.equal(await evaluate("document.querySelector('details').open"),false);
  }
  async function ready(id) {
    await wait('document.querySelector(".field-controls button") && document.querySelector(".field-note h3")',500);
    await paint(id);
  }
  async function translated(id) {
    await click('[data-lang=en]');
    await ready(id);
    await click('summary');
    assert.equal(await read('summary'),'For parents');
    assert.ok(await evaluate("document.querySelector('.field-note').checkVisibility()"));
    assert.ok((await read('.field-note')).length>100);
    await paint(id+' en');
    await click('summary');
    await click('[data-lang=zh]');
    await ready(id);
    console.log(id,width,'passed');
  }

  const stations={
    async scope() {
      await shot('scope');
      await press(2);
      await scrub(80);
      assert.match(await read('#title'),/水绵/);
      await press(1);
      assert.equal(await read(row+' button'),'缩小');
    },
    async seed() {
      await drag([.68,.45],[.29,.46]);
      assert.ok(await evaluate("document.querySelector('.field-controls input').valueAsNumber<62"));
      await scrub(100);
      await shot('seed');
      await press(1);
      assert.match(await read(row+' button'),/积水/);
    },
    async leaf() {
      await shot('leaf');
      await drag([.145,.17],[.145,.39]);
      assert.match(await result(),/天黑|呼吸/);
      await press(1);
      await press(4);
      assert.match(await result(),/根/);
    },
    async flower() {
      await drag([.5,.26],[.26,.515],[.5,.33],[.74,.515]);
      assert.match(await result(),/授粉/);
      await shot('flower');
      await press(3);
      await scrub(100);
      assert.match(await result(),/种子/);
    },
    async animals() {
      await shot('animals');
      await press(2);
      assert.match(await result(),/✓/);
      const first=await read('#title');
      await press(5);
      assert.notEqual(await read('#title'),first);
    },
    async cycles() {
      await shot('cycles');
      await press(2);
      assert.match(await read('#title'),/蛙/);
      const before=await result();
      await drag([.3,.89],[.7,.89]);
      assert.notEqual(await result(),before);
      await shot('cycles-frog');
    },
    async foodweb() {
      const [grass,rabbit,vole,fox]=mobile?[[.5,.802],[.175,.488],[.83,.484],[.5,.162]]:
        [[.14,.536],[.46,.243],[.46,.758],[.805,.495]];
      await drag(grass,vole);
      await drag(rabbit,fox);
      await drag(vole,fox);
      assert.match(await result(),/食物链/);
      await shot('foodweb');
      await press(2);
      assert.match(await result(),/田鼠/);
    },
    async fossil() {
      for (const n of [1,3,2,4]) await press(n);
      assert.match(await result(),/3 *\/ *3/);
      await shot('fossil');
    },
    async teeth() {
      await shot('teeth');
      await scrub(0);
      await click('[data-tooth=incisor]');
      assert.match(await read('#title'),/门牙/);
    },
    async digestion() {
      await scrub(330);
      assert.match(await result(),/小肠/);
      await shot('digestion');
      await press(2);
      assert.match(await result(),/大肠/);
    },
    async brain() {
      await wait("performance.getEntriesByType('resource').some(r=>r.name.endsWith('/brain.glb') && r.responseStatus===200)",500);
      await wait("document.querySelector('#stage canvas').dataset.model==='brain'",500);
      await shot('brain');
      await click('[data-route=hearing]');
      assert.match(await read('#title'),/听/);
      await wait('document.querySelector("#value").innerText==="颞叶"',500);
    },
    async hygiene() {
      await press(1);
      assert.match(await result(),/1 *\//);
      await shot('hygiene');
      await press(2);
      assert.match(await result(),/还有|再抹/);
      for (let i=1;i<14;i++) await press(1);
      await press(2);
      await press(3);
      assert.match(await result(),/20/);
    },
  };
  for (const [hall,ids] of Object.entries({
    biology:['scope','seed','leaf','flower','animals','cycles','foodweb','fossil'],
    body:['teeth','digestion','brain','hygiene'],
  })) {
    await open(hall,ids[0]);
    for (const id of ids) {
      if (id!==ids[0]) await select(id);
      await ready(id);
      if (id==='brain'||id==='teeth')
        assert.equal(await evaluate("document.querySelector('#stage canvas').dataset.renderer"),'webgl');
      await stations[id]();
      await paint(id+' changed');
      await translated(id);
      await click('#reset');
      await ready(id+' reset');
    }
    await select(hall==='biology'?'cell':'heart');
    await wait('!document.querySelector("#plate") && !!document.querySelector("#stage canvas").ariaLabel');
    await paint(hall+' original');
  }
  await open('body','brain','2d');
  for (const id of ['brain','teeth']) {
    await select(id);
    await ready(id+' fallback');
    assert.equal(await evaluate("document.querySelector('#stage canvas').dataset.renderer"),'2d');
  }
}
run(life,120000).catch(error=>{console.error(error);process.exitCode=1;});
