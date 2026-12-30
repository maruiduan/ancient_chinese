// node tests/e2e/subjects.cjs www
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

async function checkOrbit(send, evaluate, wait, hash) {
  // Let the model settle so its own animation cannot pass the drag check.
  const { x, y, step } = await evaluate(`(() => {
    savedCanvas.scrollIntoView({block:'center', behavior:'instant'});
    const rect = savedCanvas.getBoundingClientRect();
    let previous, stable = 0;
    window.stillFrame = null;
    requestAnimationFrame(function settle() {
      const frame = sample();
      stable = frame && frame === previous ? stable + 1 : 0;
      previous = frame;
      if (stable >= 4) window.stillFrame = frame;
      else requestAnimationFrame(settle);
    });
    return {x:rect.left+rect.width*.18, y:rect.top+rect.height*.17, step:rect.width*.04};
  })()`);
  await wait('window.stillFrame');
  const mouse = (type, i) => send('Input.dispatchMouseEvent', {
    type, x:x+i*step, y, button:'left', buttons:type === 'mouseReleased' ? 0 : 1,
    clickCount:type === 'mouseMoved' ? 0 : 1,
  });
  await mouse('mousePressed', 0);
  for (let i = 1; i <= 6; i++) await mouse('mouseMoved', i);
  await mouse('mouseReleased', 6);
  await evaluate(`window.afterDrag = null;
    requestAnimationFrame(() => requestAnimationFrame(() => window.afterDrag = sample()))`);
  await wait('window.afterDrag');
  assert.notEqual(await evaluate('afterDrag'), await evaluate('stillFrame'), 'OrbitControls drag ' + hash);
}

async function dragObject(send,evaluate,from,to,touch=false) {
  const rect=await evaluate(`(()=>{
    savedCanvas.scrollIntoView({block:'center',behavior:'instant'});
    const {x,y,width,height}=savedCanvas.getBoundingClientRect();
    return {x,y,width,height};
  })()`);
  for(const [type,f] of [['mousePressed',0],['mouseMoved',.5],['mouseMoved',1],['mouseReleased',1]]) {
    const x=rect.x+rect.width*(from[0]+(to[0]-from[0])*f);
    const y=rect.y+rect.height*(from[1]+(to[1]-from[1])*f);
    if(touch) {
      const phase={mousePressed:'touchStart',mouseMoved:'touchMove',mouseReleased:'touchEnd'};
      await send('Input.dispatchTouchEvent',{type:phase[type],touchPoints:type==='mouseReleased'?[]:[{x,y}]});
    } else await send('Input.dispatchMouseEvent',{
      type,button:'left',buttons:type==='mouseReleased'?0:1,x,y
    });
  }
}

async function subjects(send, guwen, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  // The stage caps simulation time per frame. Give software WebGL enough
  // frames for multi-second animations even on a busy CI runner.
  async function waitAnimation(condition) {
    const deadline=Date.now()+60000;
    while(Date.now()<deadline && !await evaluate(condition)) {
      await send('Runtime.evaluate',{expression:'new Promise(resolve=>requestAnimationFrame(resolve))',awaitPromise:true});
    }
    await wait(condition);
  }
  const resize = (width, height) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: true,
  });
  await resize(...(mobile ? [390, 844] : [1180, 820]));
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await navigate(www + '/subjects/index.html?lang=' + (mobile ? 'en' : 'zh'));
  await wait('document.querySelector("[data-hall]")');
  await evaluate(`window.addEventListener('securitypolicyviolation', e =>
    console.error('CSP', e.effectiveDirective, e.blockedURI))`);
  let stars = 0;
  const totalExhibits = 6;
  for(const route of ['physics/doppler_siren','physics/newton_cradle','physics/eye_lens_focus',
    'chemistry/density_rainbow','chemistry/lemon_battery']) {
    await evaluate('location.hash='+JSON.stringify(route));
    await wait('location.hash==="#'+route.split('/')[0]+'" && document.querySelector(".card")');
  }
  await evaluate("location.hash='tree'");
  await wait('document.querySelector("[data-hall]")');
  for (const [hall, room, roomCount, hallCount] of [['physics','optics',1,4], ['chemistry','reactions',2,2]]) {
    await click('[data-hall="' + hall + '"]');
    await wait('document.querySelectorAll(".card").length === ' + hallCount);
    await click('[data-room="' + room + '"]');
    assert.equal(await evaluate('document.querySelectorAll(".card").length'), roomCount);
    await click('[data-room=""]');
    if (!stars) assert.deepEqual(await evaluate(`performance.getEntriesByType('resource')
      .filter(r => /[.]glb|cannon-es|stage[.]js|three[.]module/.test(r.name)).map(r => r.name)`), []);

    const ids = await evaluate('Array.from(document.querySelectorAll(".card"), a => a.hash)');
    for (const hash of ids) {
      console.log('Checking',hash);
      await click('a[href="' + hash + '"]');
      await wait('document.querySelector("fieldset:enabled") && document.querySelector("canvas")');
      await evaluate(`(() => {
        window.savedCanvas = document.querySelector('canvas');
        const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
        window.sample = () => {
          ctx.drawImage(savedCanvas,0,0,96,72);
          const pixels = new Uint32Array(ctx.getImageData(0,0,96,72).data.buffer);
          return new Set(pixels).size > 10 && pixels.reduce((a,b)=>Math.imul(a^b,16777619),1);
        };
        window.beforeFrame = null;
        requestAnimationFrame(()=>window.beforeFrame = sample());
      })()`);
      await wait('beforeFrame && savedCanvas.getContext("webgl2")');
      if (/pulley_hoist|chem_lab/.test(hash)) {
        await checkOrbit(send, evaluate, wait, hash);
        await click('#reset');
        await evaluate('window.beforeFrame = null; requestAnimationFrame(() => window.beforeFrame = sample())');
        await wait('beforeFrame');
      }
      const cannon = 'performance.getEntriesByType("resource").filter(e=>e.name.endsWith("/cannon-es.js")).length';
      if (hash.endsWith('prism_rainbow')) {
        assert.equal(await evaluate(cannon),0);
        const angle=await evaluate('Number(savedCanvas.dataset.angle)');
        await dragObject(send,evaluate,[.5,.44],[.38,.44]);
        await wait('Number(savedCanvas.dataset.angle)<'+angle);
      }
      if (hash.endsWith('marble_coaster')) {
        assert.equal(await evaluate(cannon),1);
        const start=await evaluate('Number(savedCanvas.dataset.marbleX)');
        assert.ok(Math.abs(start+2.2)<.01);
        if(!mobile) {
          await dragObject(send,evaluate,[.54,.51],[.54,.6]);
          await wait('Number(savedCanvas.dataset.heights.split(",")[1])<1.2');
        }
        await click('[name=release]');
        await wait('Number(savedCanvas.dataset.marbleX)>'+ (start+.25));
      }
      const readout='document.querySelector(".readout").textContent';
      if (hash.endsWith('pulley_hoist')) {
        await dragObject(send,evaluate,mobile?[.617,.402]:[.595,.38],[.60,.70],mobile);
        await wait('/10 N.*1[.]00 m/.test('+readout+')');
        await click('[name=double]');
        await click('[name=pull]');
        await waitAnimation('/5 N.*1[.]00 m.*0[.]50 m/.test('+readout+')');
      }
      if (hash.endsWith('buoyancy_tank')) {
        await dragObject(send,evaluate,mobile?[.702,.643]:[.705,.721],[.36,.4],mobile);
        await wait('/0[.]24/.test('+readout+')');
        await click('[name=clay]');
        await wait('/沉|Sinks/.test('+readout+')');
        await click('[name=boat]');
        await click('[name=salt]');
        await wait('/1[.]25.*(浮|Floats)/.test('+readout+')');
      }
      if (hash.endsWith('flame_colors')) {
        const dish=mobile?[.339,.651]:[.349,.716];
        await dragObject(send,evaluate,mobile?[.301,.515]:[.315,.521],dish,mobile);
        await wait('/铜|Copper/.test('+readout+')');
        await dragObject(send,evaluate,dish,mobile?[.388,.447]:[.396,.426],mobile);
        await wait('/烟花|Fireworks/.test('+readout+')');
        await dragObject(send,evaluate,mobile?[.722,.362]:[.707,.305],[.71,.64],mobile);
        await waitAnimation('/火灭了|Out/.test(document.querySelector(".hint").textContent)');
        await click('[name=cover]');
        await wait('/罩住|Cover/.test(document.querySelector(".hint").textContent)');
        await click('[name=K]');
        await waitAnimation('/(烟花|Fireworks).*(钾|Potassium)/.test('+readout+')');
      }
      if (hash.endsWith('chem_lab')) {
        if(!mobile) {
          await dragObject(send,evaluate,[.27,.46],[.5,.59]);
          await wait('document.querySelector("[name=vinegar]").getAttribute("aria-pressed")==="true"');
          await click('[name=clear]');
        }
        await click('[name=vinegar]');
        await click('[name=baking_soda]');
        await waitAnimation('savedCanvas.dataset.reacting==="true"');
        await wait('/CO₂|二氧化碳/.test(document.querySelector(".reaction").textContent)');
      }
      const language = await evaluate('document.documentElement.lang');
      const values = await evaluate(`(() => {
        for (const el of document.querySelectorAll('fieldset input, select')) {
          if (el.type === 'checkbox') el.click();
          else {
            el.value = el.options ? el.options[el.options.length-1].value :
              el.value === el.max ? el.min : el.max;
            el.dispatchEvent(new Event('input', { bubbles:true }));
          }
        }
        return Array.from(document.querySelectorAll('fieldset input, select'), el => [el.value, el.checked]);
      })()`);
      await evaluate(`window.changed = false;
        requestAnimationFrame(function check(){
          const frame = sample();
          if (frame && frame !== beforeFrame) window.changed = true;
          else requestAnimationFrame(check);
        })`);
      await wait('window.changed');
      if(hash.endsWith('chem_lab')){
        await click('[name=molecules]');
        await wait('document.querySelector("[name=molecules]").getAttribute("aria-pressed")==="true"');
        await click('[name=molecules]');
        await click('[name=clear]');
        await click('[name=agno3]');
        assert.ok(await evaluate('document.querySelector(".warning")'));
      }
      await click('#lang');
      assert.notEqual(await evaluate('document.documentElement.lang'), language, hash);
      assert(await evaluate('savedCanvas === document.querySelector("canvas")'), hash);
      assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('fieldset input, select'),
        el => [el.value, el.checked])`), values, hash);
      await click('#reveal');
      assert.equal(await evaluate('document.querySelector(".score").textContent'), '★ ' + (++stars) + ' / ' + totalExhibits);
      await click('summary');
      await click('#reset');
      const fits = 'document.documentElement.scrollWidth <= innerWidth && document.querySelector(".viewport").offsetHeight >= ';
      assert(await evaluate(fits + 320), hash);
      if (!mobile) {
        await resize(820, 1180);
        assert(await evaluate(fits + 420), hash);
        await evaluate('window.portraitFrame=null;requestAnimationFrame(()=>requestAnimationFrame(()=>window.portraitFrame=sample()))');
        await wait('window.portraitFrame');
        await resize(1180, 820);
      }
      await click('.pager a');
      await wait('document.querySelector(".card") && !document.querySelector("canvas")');
    }
    await click('main a[href="#tree"]');
    await wait('document.querySelector("[data-hall]")');
    assert.equal(await evaluate(`document.querySelector("[data-hall=${hall}] strong").textContent`), `★ ${hallCount} / ${hallCount}`);
  }
  await evaluate("location.hash='chemistry/soda_volcano'");
  await wait('location.hash==="#chemistry/chem_lab" && document.querySelector("fieldset:enabled")');
  await evaluate("location.hash='chemistry/states_molecules'");
  await wait('location.hash==="#chemistry" && document.querySelector(".card")');
  await evaluate("location.hash='tree'");
  await wait('document.querySelector("[data-hall]")');
  await send('Page.reload');
  await wait('document.querySelector(".score")?.textContent === "★ ' + totalExhibits + ' / ' + totalExhibits + '"');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("[data-hall] strong"), e=>e.textContent)'), ['★ 4 / 4','★ 2 / 2']);
  console.log('Science Halls passed', mobile ? 'phone' : 'tablet');
}

run(subjects).catch(error => { console.error(error); process.exitCode = 1; });
