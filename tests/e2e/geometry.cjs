// node tests/e2e/geometry.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Measure the text that actually gets painted, and use the centres of the
// drawn pieces for pointer tests. No test-only coordinates in the labs.
function watchCanvas() {
  const proto = CanvasRenderingContext2D.prototype;
  const { clearRect, fillText, beginPath, lineTo, fill, arc } = proto;
  proto.clearRect = function (...args) {
    this.canvas.labels = [];
    this.canvas.polys = [];
    this.canvas.handles = [];
    return clearRect.apply(this,args);
  };
  proto.fillText = function (text,x,y,...args) {
    const m = this.measureText(text);
    this.canvas.labels?.push({
      text, left:x-m.actualBoundingBoxLeft, right:x+m.actualBoundingBoxRight,
      top:y-m.actualBoundingBoxAscent, bottom:y+m.actualBoundingBoxDescent,
    });
    return fillText.call(this,text,x,y,...args);
  };
  proto.beginPath = function () {
    this.points = [];
    return beginPath.call(this);
  };
  proto.lineTo = function (x,y) {
    this.points?.push([x,y]);
    return lineTo.call(this,x,y);
  };
  proto.fill = function (...args) {
    if (this.points?.length >= 3)
      this.canvas.polys?.push({ color:this.fillStyle, points:this.points, shadow:this.shadowBlur });
    return fill.apply(this,args);
  };
  proto.arc = function (x,y,r,...args) {
    if (r===9) this.canvas.handles?.push({ x,y });
    return arc.call(this,x,y,r,...args);
  };
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective,e.blockedURI));
}

function inspectControls() {
  const issues = [], range = document.createRange();
  if (document.documentElement.scrollWidth > innerWidth) issues.push('page too wide');
  for (const group of document.querySelectorAll('#labs, #controls'))
    if (group.scrollWidth > group.clientWidth+1) issues.push('overflow ' + group.id);
  for (const item of document.querySelectorAll('button, input, a, summary')) {
    if (!item.checkVisibility()) continue;
    const name = item.id || item.dataset.lab || item.textContent.trim();
    if (item.offsetWidth < 44 || item.offsetHeight < 44) issues.push('small target ' + name);
    if (item.scrollWidth > item.clientWidth+1) issues.push('button overflow ' + name);
    // A button can fit its box by splitting a word. Allow breaks between words.
    if (!item.matches('#labs button, #modes button, #controls button')) continue;
    const text = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    for (let node; (node = text.nextNode());) {
      for (const word of node.data.matchAll(/[A-Za-z]+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        if (range.getClientRects().length > 1) issues.push('split word ' + word[0] + ' in ' + name);
      }
    }
  }
  return issues;
}

function inspectLab() {
  const issues = [], canvas = document.querySelector('#stage canvas');
  const box = selector => document.querySelector(selector).getBoundingClientRect();
  const stage = box('#stage'), rail = box('.rail'), cue = box('#hint');
  if (stage.height < (innerWidth < 780 ? 340 : 480)) issues.push('small canvas');
  if (stage.bottom > rail.top && stage.right > rail.left) issues.push('canvas overlaps controls');
  if (rail.bottom + scrollY > innerHeight) issues.push('controls below fold');
  if (box('summary').top < rail.bottom) issues.push('notes overlap controls');
  if (cue.height > 30 || cue.right > box('#reset').left) issues.push('crowded cue');
  for (const node of document.querySelectorAll('#idea, #use, #reading, #hint'))
    if (!node.textContent.trim()) issues.push('empty ' + node.id);
  if (document.documentElement.lang === 'en' &&
      /[一-鿿]/.test(document.body.innerText.replace('中文',''))) issues.push('Chinese text in English');
  if (canvas.width < canvas.clientWidth*devicePixelRatio-1 || !canvas.ariaLabel) issues.push('canvas resolution or label');
  if (canvas.dataset.renderer === 'webgl') {
    const gl = canvas.getContext('webgl2');
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) issues.push('WebGL error');
  } else {
    const c = canvas.getContext('2d');
    const rgba = c.getImageData(0,0,canvas.width,canvas.height).data;
    let colored = 0;
    for (let i=0; i<rgba.length; i+=64) if (rgba[i+3] && Math.abs(rgba[i]-rgba[i+2])>40) colored++;
    if (colored<12) issues.push('blank canvas');
  }
  for (const [i,a] of (canvas.labels||[]).entries()) {
    if (a.left<0 || a.top<0 || a.right>canvas.clientWidth || a.bottom>canvas.clientHeight)
      issues.push('clipped ' + a.text);
    for (const b of canvas.labels.slice(i+1)) {
      if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>2 &&
          Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2) issues.push('canvas overlap '+a.text+' / '+b.text);
    }
  }
  return issues;
}

async function geometry(send, site, www, mobile) {
  const { navigate, evaluate, wait, click } = controls(send);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument',{ source:'('+watchCanvas+')()' });
  const viewports = mobile ? [[390,844]] : [[1440,900],[1180,820]];
  const page = www + '/geometry/index.html';
  const layout = `...(${inspectText})(),...(${inspectControls})()`;
  const wideFont = 'document.documentElement.style.setProperty("--sans", "DejaVu Sans, monospace")';
  async function paint() {
    const result = await send('Runtime.evaluate',{
      expression:'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))',
      awaitPromise:true,
    });
    assert.ok(!result.exceptionDetails);
  }
  const value = id => evaluate('document.getElementById("'+id+'").value');
  const content = id => evaluate('document.getElementById("'+id+'").innerText');
  const slide = (id,n) => evaluate('(()=>{const e=document.getElementById("'+id+'");e.value='+n+';e.dispatchEvent(new Event("input"))})()');
  const lab = name => click('[data-lab="'+name+'"]');
  const reduced = reduce => send('Emulation.setEmulatedMedia',{
    features:[{ name:'prefers-reduced-motion', value:reduce?'reduce':'no-preference' }],
  });
  await reduced(true);
  for (const [width,height] of viewports) {
    const touch = width !== 1440, fallback = width === 1180;
    await send('Emulation.setDeviceMetricsOverride',{ width,height,mobile,deviceScaleFactor:mobile?2:1 });
    await send('Emulation.setTouchEmulationEnabled',{ enabled:touch,maxTouchPoints:5 });
    await send('Storage.clearDataForOrigin',{ origin:www,storageTypes:'all' });
    // Also exercise automatic fallback, independent of the URL override.
    let disabled;
    if (fallback) disabled = (await send('Page.addScriptToEvaluateOnNewDocument',{ source:`
      const context = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type.startsWith('webgl') ? null : context.call(this,type,...args);
      };` })).identifier;
    await navigate(page+'?lang=zh');
    await wait('document.querySelector("#shape-square") && document.documentElement.lang==="zh-CN"');
    await wait('document.fonts.status==="loaded"');
    const check = async name => {
      await paint();
      const issues = await evaluate(`[${layout},...(${inspectLab})()]`);
      assert.deepEqual(issues,[],width+' '+name+' '+issues.join(', '));
      await wait('true'); // Includes CDP errors, network failures and CSP violations.
    };
    // Navigation and controls both use --sans, even when the local system font is narrow.
    async function checkWideControls(name) {
      await evaluate(wideFont);
      await check(name+' with wide controls');
      await evaluate('document.documentElement.style.removeProperty("--sans")');
    }
    async function notes(open,lang) {
      const state = await evaluate(`(() => {
        const notes = document.querySelector('details.notes-toggle');
        const cards = [...notes.querySelectorAll('section')];
        return {
          open: notes.open, label: notes.querySelector('summary').innerText.trim(),
          headings: cards.map(card => card.querySelector('h3').textContent),
          visible: cards.map(card => card.querySelector('p').innerText.trim().length > 0),
        };
      })()`);
      assert.deepEqual(state, {
        open, label:lang==='en'?'For Parents · Notes & Uses':'给爸爸看 · 原理与用途',
        headings:lang==='en'?['Geometry Discovery','What Is This For?']:['几何小发现','这能用来干嘛？'],
        visible:[open,open],
      });
      await check(lang+' notes '+(open?'open':'closed'));
    }
    async function drag(from,to,whileDown) {
      const offset = await evaluate(`(()=>{const c=document.querySelector('canvas');
        c.scrollIntoView({block:'center',behavior:'instant'});const {x,y}=c.getBoundingClientRect();return {x,y}})()`);
      const at = t => ({ x:offset.x+from.x+(to.x-from.x)*t,y:offset.y+from.y+(to.y-from.y)*t });
      if (touch) {
        await send('Input.dispatchTouchEvent',{ type:'touchStart',touchPoints:[at(0)] });
        for (const t of [.5,1]) await send('Input.dispatchTouchEvent',{ type:'touchMove',touchPoints:[at(t)] });
        await whileDown?.();
        await send('Input.dispatchTouchEvent',{ type:'touchEnd',touchPoints:[] });
      } else {
        await send('Input.dispatchMouseEvent',{ type:'mousePressed',button:'left',buttons:1,clickCount:1,...at(0) });
        for (const t of [.5,1]) await send('Input.dispatchMouseEvent',{ type:'mouseMoved',button:'left',buttons:1,...at(t) });
        await whileDown?.();
        await send('Input.dispatchMouseEvent',{ type:'mouseReleased',button:'left',...at(1) });
      }
      await paint();
    }
    await notes(false,'zh');
    const firstIdea = await evaluate('document.querySelector("#idea").textContent');
    const tip = await evaluate('document.querySelector("canvas").handles[0]');
    await drag(tip,{ x:tip.x+52,y:tip.y+15 });
    assert.match(await content('reading'),/对称轴\s*0/);
    await click('.notes-toggle summary');
    await notes(true,'zh');
    assert.notEqual(await content('idea'),firstIdea);
    const firstUse = await content('use');
    await click('#mirror');
    await click('#fold');
    await wait('document.querySelector("#idea").innerText.includes("露出来")');
    for (const kind of ['rectangle','square','parallelogram','trapezoid','polygon']) {
      await click('#shape-'+kind);
      await check(kind);
      if (kind==='square') {
        assert.match(await content('reading'),/直角\s*4/);
        assert.notEqual(await content('use'),firstUse);
      }
    }
    for (const n of [3,7,12]) {
      await slide('sides',n);
      await check('polygon '+n);
      assert.equal(await evaluate('document.querySelector("canvas").labels.length'),2*n);
    }
    await click('#fold');
    await wait('document.querySelector("#idea").innerText.includes("重合")');
    await click('[data-lang=en]');
    assert.equal(await value('sides'),'12');
    assert.equal(await evaluate('localStorage.getItem("lucca-lang")'),'en');
    assert.equal(await evaluate('document.querySelector("#home").getAttribute("href")'),'/?lang=en');
    await notes(true,'en');
    await click('.notes-toggle summary');
    await notes(false,'en');
    await checkWideControls('English shapes');

    await lab('area');
    await checkWideControls('English area');
    for (const proof of ['parallelogram','triangle','trapezoid']) {
      await click('#proof-'+proof);
      await slide('base',7);
      await slide('height',5);
      if (proof==='trapezoid') await slide('top',3);
      const start = await content('reading');
      assert.match(start,proof==='trapezoid'?/25 square/:proof==='triangle'?/17.5 square/:/35 square/);
      for (const p of [0,47,100]) {
        await slide('slide',p);
        assert.equal(await content('reading'),start);
        await check(proof+' '+p);
      }
    }
    await click('#reset');
    assert.equal(await value('slide'),'0');
    await click('#play');
    await wait('document.querySelector("#slide").value==="100"');
    await click('[data-lang=zh]');
    await check('Chinese area');
    await checkWideControls('Chinese area');

    await lab('polyhedra');
    await wait('document.querySelector("canvas[data-renderer]")');
    const driver = await evaluate('document.querySelector("canvas").dataset.renderer');
    assert.equal(driver,fallback?'2d':'webgl');
    assert.equal(await value('unfold'),'25');
    assert.equal(await evaluate(`performance.getEntriesByType('resource')
      .some(r => /three-loader|GLTFLoader|meshopt/i.test(r.name))`),false);
    await check('cube '+driver);
    const screenshot = async () => (await send('Page.captureScreenshot',{ format:'png' })).data;
    await evaluate('document.querySelector("canvas").scrollIntoView({block:"center",behavior:"instant"})');
    const before = await screenshot();
    await drag({x:160,y:150},{x:220,y:180});
    assert.notEqual((await screenshot())===before,true,'orbit did not move');
    for (const net of ['cross','tee','zigzag','step']) {
      await click('#net-'+net);
      assert.equal(await value('unfold'),'100');
      await check('net '+net);
      await slide('unfold',54);
      await check('hinges');
    }
    await slide('unfold',0);
    await reduced(false);
    await click('#play');
    await wait('+document.querySelector("#unfold").value>0');
    await click('#play');
    const paused = await value('unfold');
    await paint();
    assert.equal(await value('unfold'),paused);
    assert.ok(+paused<100);
    await reduced(true);
    await click('[data-lang=en]');
    await wait('document.querySelector("canvas[data-renderer]")');
    await checkWideControls('English solids');
    await click('#slice');
    assert.match(await content('section'),/Square/);
    await click('#direction-corner');
    assert.match(await content('section'),/Regular hexagon/);
    await check('hexagon cut');
    await slide('slice-height',80);
    assert.match(await content('section'),/Triangle/);
    for (const [solid,cut] of [['cuboid','Rectangle'],['pyramid','Square'],['tetrahedron','Triangle'],
      ['cylinder','Circle'],['cone','Circle']]) {
      await click('#solid-'+solid);
      assert.ok((await content('section')).includes(cut));
      await slide('tilt',25);
      await check(solid+' slice');
      if (['cylinder','cone'].includes(solid)) assert.match(await content('section'),/Ellipse/);
      if (solid==='cylinder' || solid==='cone') {
        await slide('tilt',solid==='cylinder'?89:80);
        await slide('slice-height',solid==='cylinder'?43:81);
        assert.match(await content('section'),/Clipped curve/);
        await check(solid+' grazing slice');
      }
      await click('#slice');
      assert.equal(await value('unfold'),'0');
      await slide('unfold',100);
      await check(solid+' net');
      await click('#slice');
    }
    if (!fallback) {
      // Simulate a lost GPU on an idle frame, then a fresh renderer whose
      // constructor fails after Chrome has committed the canvas to WebGL.
      await evaluate(`document.querySelector('canvas').getContext('webgl2')
        .getExtension('WEBGL_lose_context').loseContext()`);
      await wait(`document.querySelector('canvas[data-renderer="2d"]')`);
      await check('context lost');
      await evaluate(`(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type,...args) {
          const context = original.call(this,type,...args);
          if (type === 'webgl2') {
            HTMLCanvasElement.prototype.getContext = original;
            window.lockedCanvas = this;
            context.getContextAttributes = () => { throw new Error('renderer init failed'); };
          }
          return context;
        };
      })()`);
      await click('#reset');
      await wait(`window.lockedCanvas && document.querySelector('canvas[data-renderer="2d"]')`);
      assert.ok(await evaluate(`!lockedCanvas.isConnected && lockedCanvas.getContext('2d') === null`));
      await check('renderer initialization failure');
      const panels = () => evaluate('document.querySelector("canvas").polys.map(p=>p.points)');
      const flatBefore = await panels();
      await drag({x:160,y:150},{x:220,y:180});
      assert.notDeepEqual(await panels(),flatBefore,'replacement canvas lost orbit');
    }
    await lab('tessellation');
    for (const n of [3,4,6,5]) {
      await click('#tile-'+n);
      await check('tiling '+n);
      assert.match(await content('reading'),n===5?/324° < 360°[\s\S]*36° gap/:/= 360°/);
    }
    await click('#mode-tangram');
    await click('#rotate');
    assert.match(await content('reading'),/45°/);
    await click('#flip');
    await check('free tangram');
    await checkWideControls('English tangram');
    for (const puzzle of ['rocket','sailboat','house','cat']) {
      await click('#puzzle-'+puzzle);
      await check(puzzle);
    }
    // Use the exact polygons on the paper, with a small drop error.
    const moves = await evaluate(`(()=>{
      const polys=document.querySelector('canvas').polys;
      const middle=({points:p})=>({x:p.reduce((a,v)=>a+v[0],0)/p.length,y:p.reduce((a,v)=>a+v[1],0)/p.length});
      const tray=polys.slice(-7);
      tray.unshift(tray.pop());
      return tray.map((p,i)=>[middle(p),middle(polys[i])]);
    })()`);
    const lifted = () => evaluate('document.querySelector("canvas").polys.filter(p=>p.shadow>0).length');
    for (const [i,[from,to]] of moves.entries()) {
      await drag(from,{x:to.x+3,y:to.y-3},async () => {
        await paint();
        assert.equal(await lifted(),1);
      });
      assert.equal(await lifted(),0);
      assert.ok((await content('reading')).includes((i+1)+' / 7'),'missed piece '+i);
    }
    await check('completed tangram');
    await click('.notes-toggle summary');
    await notes(true,'en');
    assert.match(await content('idea'),/You did it/);
    await click('.notes-toggle summary');
    await click('#clear');
    await click('[data-lang=zh]');
    await check('Chinese tangram');
    await click('#mode-tessellation');
    await check('Chinese tiles');
    await lab('circle-pi');
    for (const d of ['1','1.5','2.0']) {
      await click('[id="diameter-'+d+'"]');
      await slide('roll',45);
      await check('wheel '+d);
      await slide('roll',100);
      assert.ok((await content('reading')).includes((Number(d)*Math.PI).toFixed(2)));
      await check('circumference');
    }
    await click('#mode-pizza');
    for (const n of [4,8,16,32]) {
      await click('#wedges-'+n);
      await slide('interleave',0);
      await check('pizza '+n);
      await slide('interleave',100);
      await check('interleaved '+n);
    }
    await click('[data-lang=en]');
    await check('English pizza');
    await click('#mode-roll');
    await check('English wheel');
    await wait('location.search.includes("lang=en") && location.hash==="#circle-pi"');
    if (disabled) {
      await send('Page.removeScriptToEvaluateOnNewDocument',{ identifier:disabled });
      await navigate(page+'?lang=zh#polyhedra');
      await wait(`document.querySelector('canvas[data-renderer="webgl"]')`);
      await check('tablet WebGL cube');
      await click('#slice');
      await check('tablet WebGL slice');
    }
    console.log('Geometry Hall',width,height,fallback?'2d + webgl':driver,'passed');
  }
  if (mobile) {
    const block = await send('Page.addScriptToEvaluateOnNewDocument',{
      source:'Object.defineProperty(window,"localStorage",{get(){throw new Error("storage disabled")}})',
    });
    await navigate(www+'/?lang=en');
    const card = 'a[href="/geometry/index.html?lang=en"]';
    await wait('document.querySelector('+JSON.stringify(card)+')');
    await click(card);
    await wait('document.querySelector("#title")?.innerText==="Shapes & Mirrors"');
    await send('Page.removeScriptToEvaluateOnNewDocument',block);

    // On smaller phones, enlarged controls can scroll vertically but must still fit horizontally.
    await send('Emulation.setDeviceMetricsOverride',{ width:320,height:844,mobile,deviceScaleFactor:2 });
    await evaluate(wideFont);
    const screens = ['#shape-polygon','[data-lab=area]','#proof-trapezoid','[data-lab=polyhedra]',
      '[data-lab=tessellation]','#mode-tangram','[data-lab=circle-pi]','#mode-pizza'];
    for (const selector of screens) {
      await click(selector);
      for (const scale of [100,125,150,200]) {
        await evaluate(`document.documentElement.style.fontSize = "${scale}%"`);
        await paint();
        const issues = await evaluate(`[${layout}]`);
        assert.deepEqual(issues,[],`320 ${selector} at ${scale}%: ${issues.join(', ')}`);
      }
    }
    await wait('true');
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',{ identifier });
}
run(geometry,30000).catch(error => { console.error(error); process.exitCode=1; });
