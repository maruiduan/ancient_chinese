// node tests/e2e/geometry.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Observe the real WebGL scene without adding test coordinates to the app.
// Read the buffer at the end of rendering, before the browser swaps it.
function watchPage() {
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective,e.blockedURI));
  const context = HTMLCanvasElement.prototype.getContext;
  window.contexts = new Set();
  HTMLCanvasElement.prototype.getContext = function(type,...args) {
    const gl = context.call(this,type,...args);
    if (gl && type.startsWith('webgl')) contexts.add(gl);
    return gl;
  };
  const start = OscillatorNode.prototype.start;
  window.strikes = 0;
  OscillatorNode.prototype.start = function(...args) {
    window.strikes++;
    return start.apply(this,args);
  };
}

// Measure the text that actually gets painted, and use the centres of the
// drawn pieces for pointer tests. No test-only coordinates in the labs.
function watchCanvas() {
  const proto = CanvasRenderingContext2D.prototype;
  const { clearRect, fillText, beginPath, lineTo, fill, stroke, arc } = proto;
  proto.clearRect = function (...args) {
    if (this.canvas.dataset.renderer!=="2d") return clearRect.apply(this,args);
    this.canvas.labels = [];
    this.canvas.polys = [];
    this.canvas.handles = [];
    this.canvas.dashes = [];
    this.canvas.arcs = [];
    return clearRect.apply(this,args);
  };
  proto.fillText = function (text,x,y,...args) {
    if (!this.canvas.labels) return fillText.call(this,text,x,y,...args);
    const m = this.measureText(text);
    this.canvas.labels?.push({
      text, left:x-m.actualBoundingBoxLeft, right:x+m.actualBoundingBoxRight,
      top:y-m.actualBoundingBoxAscent, bottom:y+m.actualBoundingBoxDescent,
    });
    return fillText.call(this,text,x,y,...args);
  };
  proto.beginPath = function () {
    if (this.canvas.polys) this.points = [];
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
  proto.stroke = function (...args) {
    if (this.canvas.dashes && this.getLineDash().length) this.canvas.dashes.push(this.points);
    return stroke.apply(this,args);
  };
  proto.arc = function (x,y,r,...args) {
    this.canvas.arcs?.push({ x,y,r,angle:args[0],end:args[1] });
    if (r>=7 && args[0]===0) this.canvas.handles?.push({ x,y,r });
    return arc.call(this,x,y,r,...args);
  };
}

async function watchScene() {
  const T = await import('/shared/three/three.module.js');
  const sample = document.createElement('canvas');
  sample.width = 96;
  sample.height = 72;
  const c = sample.getContext('2d',{ willReadFrequently:true });
  window.renderers = new Set();
  window.paints = 0;
  T.Scene.prototype.onAfterRender = function(renderer,scene,camera) {
    if (!renderer.domElement.closest('#stage') || renderer.getRenderTarget()) return;
    renderers.add(renderer);
    const canvas = renderer.domElement;
    c.drawImage(canvas,0,0,96,72);
    const data = c.getImageData(0,0,96,72).data;
    let color = 0, dark = 0, checksum = 0;
    for (let i=0; i<data.length; i+=4) {
      if (Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])>42) color++;
      if (data[i]+data[i+1]+data[i+2]<490) dark++;
      checksum = (Math.imul(checksum,31)+data[i]+data[i+1]*7+data[i+2]*13)>>>0;
    }
    const obj = name => scene.getObjectByName(name);
    function point(name,offset=[0,0,0]) {
      const p = obj(name).localToWorld(new T.Vector3(...offset)).project(camera);
      return [(p.x+1)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2];
    }
    window.view = { obj,point,color,dark,checksum,renderer,canvas,scene,camera,
      mode:document.getElementById('lab').dataset.mode,
      lit:scene.children.some(o=>o.isHemisphereLight) && scene.children.some(o=>o.isDirectionalLight && o.castShadow),
      film:renderer.toneMapping===T.ACESFilmicToneMapping,
      shadows:renderer.shadowMap.enabled && renderer.shadowMap.type===T.PCFSoftShadowMap };
    window.paints++;
  };
  dispatchEvent(new Event('resize'));
}

function inspectControls() {
  const issues = [], range = document.createRange();
  if (document.documentElement.scrollWidth > innerWidth) issues.push('page too wide');
  for (const group of document.querySelectorAll('#labs, #reading, #section, #controls, #controls .solids'))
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

function inspectLab(paper) {
  const issues = [];
  const box = selector => document.querySelector(selector).getBoundingClientRect();
  const stage = box('#stage'), rail = box('.rail'), cue = box('#hint');
  if (stage.height < (innerWidth<780 ? 340 : 480)) issues.push('small stage');
  if (stage.bottom > rail.top && stage.right > rail.left) issues.push('canvas overlaps controls');
  if (box('summary').top < rail.bottom) issues.push('notes overlap controls');
  if (cue.height > 30 || cue.right > box('#reset').left) issues.push('crowded cue');
  for (const node of document.querySelectorAll('#idea, #use, #reading, #hint')) {
    if (!node.textContent.trim()) issues.push('empty '+node.id);
  }
  if (document.querySelector('[data-lang=zh]').lang!==document.documentElement.lang) issues.push('wrong language on ZH button');
  if (document.documentElement.lang==='en') {
    const strings = [document.body.innerText,document.title,...Array.from(document.querySelectorAll('[aria-label]'),e=>e.ariaLabel), ...Array.from(document.querySelectorAll('[aria-description]'),e=>e.ariaDescription)];
    if (strings.some(s=>/\p{Script=Han}/u.test(s))) issues.push('Chinese text in English');
  }
  if (performance.getEntriesByType('resource').some(r => new URL(r.name).origin!==location.origin)) issues.push('external asset');
  if (paper || document.getElementById('lab').dataset.mode!=='polyhedra') {
    const canvas = document.querySelector('#stage canvas[data-renderer="2d"]');
    if (!canvas || document.querySelectorAll('#stage canvas').length!==1) return [...issues,'missing paper canvas'];
    if (getComputedStyle(canvas).touchAction!=='none') issues.push('canvas cannot drag');
    const ratio = Math.min(2,devicePixelRatio);
    if (!canvas.ariaLabel || canvas.width!==Math.round(canvas.clientWidth*ratio) ||
        canvas.height!==Math.round(canvas.clientHeight*ratio)) issues.push('canvas resolution or label');
    const c = canvas.getContext('2d');
    const rgba = c.getImageData(0,0,canvas.width,canvas.height).data;
    let ink = 0;
    for (let i=0; i<rgba.length; i+=64) if (rgba[i+3]>100 && rgba[i]+rgba[i+1]+rgba[i+2]<535) ink++;
    if (ink<12) issues.push('blank canvas');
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
  const canvas = document.querySelector('#stage canvas[data-renderer=webgl]');
  if (contexts.size!==1 || renderers.size!==1 || !canvas || canvas!==view.canvas ||
      document.querySelectorAll('#stage canvas').length!==1) issues.push('WebGL renderer changed');
  if (canvas) {
    if (getComputedStyle(canvas).touchAction!=='none') issues.push('wrong touch action');
    const gl = canvas.getContext('webgl2');
    if (gl.isContextLost() || gl.getError()!==gl.NO_ERROR) issues.push('WebGL error');
    const ratio = Math.min(2,devicePixelRatio);
    if (canvas.width!==Math.floor(canvas.clientWidth*ratio) || canvas.height!==Math.floor(canvas.clientHeight*ratio) ||
        !canvas.ariaLabel) issues.push('canvas resolution or label');
  }
  if (view.mode==='polyhedra' && view.obj('section-handle')) {
    const glass = view.obj('section-handle').parent;
    const fill = glass.children.find(o=>o.renderOrder===4)?.geometry.attributes.position;
    if (fill) for (const order of [5,6]) {
      const rim = glass.children.find(o=>o.renderOrder===order);
      if (!rim?.isInstancedMesh || rim.count!==fill.count) {
        issues.push('section edge count differs from the fill');
        continue;
      }
      // Compare both endpoints of every rendered stroke with the actual
      // intersection. In particular, a cap chord must stay straight.
      const matrix = rim.matrix.clone(), p = rim.position.clone(), q = p.clone();
      for (let i=0; i<rim.count; i++) {
        rim.getMatrixAt(i,matrix);
        for (const end of [0,1]) {
          p.set(0,end-.5,0).applyMatrix4(matrix);
          q.fromBufferAttribute(fill,(i+end-1+fill.count)%fill.count);
          if (p.distanceTo(q)>1e-6) issues.push('section outline missed edge '+i);
        }
      }
    }
  }
  if (view.mode!==document.querySelector('#lab').dataset.mode) issues.push('stale scene');
  if (!view.film || !view.lit || !view.shadows) issues.push('missing studio lights or shadows');
  if (view.color<100 || view.dark<5 || view.renderer.info.render.triangles<100)
    issues.push('blank canvas '+[view.color,view.dark,view.renderer.info.render.triangles]);
  return issues;
}

async function geometry(send, site, www, mobile) {
  const { navigate, evaluate, wait, click } = controls(send);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument',{ source:'('+watchPage+')();('+watchCanvas+')()' });
  const page = www+'/geometry/index.html';
  const width = mobile?390:1280, height = mobile?844:800;
  const reduced = value => send('Emulation.setEmulatedMedia',{
    features:[{ name:'prefers-reduced-motion', value:value?'reduce':'no-preference' }],
  });
  const resize = (width,height,dpr=mobile?2:1) =>
    send('Emulation.setDeviceMetricsOverride',{ width,height,mobile,deviceScaleFactor:dpr });
  const asyncEval = async expression => {
    const result = await send('Runtime.evaluate',{ expression,awaitPromise:true,returnByValue:true });
    assert(!result.exceptionDetails,result.exceptionDetails?.exception?.description);
  };
  const paint = () => asyncEval('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
  const value = id => evaluate('document.getElementById("'+id+'").value');
  const content = id => evaluate('document.getElementById("'+id+'").innerText');
  const slide = (id,n) => evaluate('(()=>{const e=document.getElementById("'+id+'");e.value='+n+';e.dispatchEvent(new Event("input"))})()');
  const lab = name => click('[data-lab="'+name+'"]');
  const language = lang => click('[data-lang='+lang+']');
  async function keyboard(key,code) {
    for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{ type,key,code });
  }
  const point = (name,offset=[0,0,0]) => evaluate('view.point("'+name+'",'+JSON.stringify(offset)+')');
  const check = async (name,fold=false,paper=false) => {
    await paint();
    const issues = await evaluate('[...('+inspectText+')(),...('+inspectControls+')(),...('+inspectLab+')('+paper+')]');
    assert.deepEqual(issues,[],width+' '+name+' '+issues.join(', '));
    if (fold) {
      const bottom = await evaluate('document.querySelector(".rail").getBoundingClientRect().bottom+scrollY');
      assert.ok(bottom<=height+1,name+' controls below fold '+bottom);
    }
    await wait('true'); // Includes CDP exceptions, console errors, network and CSP failures.
  };
  async function drag(from,to,whileDown) {
    const offset = await evaluate('(()=>{const c=document.querySelector("#stage canvas");c.scrollIntoView({block:"center",behavior:"instant"});const {x,y}=c.getBoundingClientRect();return {x,y}})()');
    const at = t => ({ x:offset.x+from[0]+(to[0]-from[0])*t,y:offset.y+from[1]+(to[1]-from[1])*t });
    if (mobile) {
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
  async function checkTap(read) {
    const before = await read(), start = [140,180];
    await drag(start,[140,120]);
    assert.equal(await read(),before,'swipe triggered a tap');
    await drag(start,start,async () => {
      await paint();
      assert.equal(await read(),before,'tap fired before release');
    });
    assert.notEqual(await read(),before,'tap did not fire on release');
  }
  const focusCanvas = () => evaluate('document.querySelector("#stage canvas").focus()');
  async function accessible(selector) {
    const { root } = await send('DOM.getDocument');
    const { nodeId } = await send('DOM.querySelector',{ nodeId:root.nodeId,selector });
    const { nodes } = await send('Accessibility.getPartialAXTree',{ nodeId });
    return nodes[0];
  }
  async function instructions(pattern) {
    const node = await accessible('#stage canvas');
    assert.ok(node.description?.value.includes(await content('hint')),node.description?.value);
    assert.match(node.description.value,pattern);
  }
  async function liveReading() {
    const status = await accessible('#reading');
    assert.equal(status.role.value,'status');
    assert.equal(status.properties.find(p=>p.name==='live').value.value,'polite');
    assert.equal(status.properties.find(p=>p.name==='atomic').value.value,true);
  }
  async function asymmetricFold() {
    await click('#shape-square');
    await paint();
    const axes = await evaluate('document.querySelector("#stage canvas").dashes.length');
    assert.equal(axes,4,'show all four mirrors');
    await click('#shape-triangle');
    await focusCanvas();
    await liveReading();
    await instructions(/Corner 1 of 3.*2 up.*Side\s*5.*Angle\s*74°/);
    // Reach [[-4,-2],[4,2],[-4,2]] with keys alone. Its right vertex
    // folds past the left edge of the original nine-column board.
    for (let i=0; i<4; i++) await keyboard('ArrowLeft','ArrowLeft');
    await instructions(/Corner 1 of 3.*4 left, 2 up.*Side\s*8.06.*Angle\s*46°/);
    await keyboard(' ','Space');
    await instructions(/Corner 2 of 3.*3 right, 2 down/);
    await keyboard('ArrowRight','ArrowRight');
    await keyboard(' ','Space');
    await keyboard('ArrowLeft','ArrowLeft');
    await instructions(/Corner 3 of 3.*4 left, 2 down.*Angle\s*90°/);
    await click('#fold');
    await check('asymmetric trial fold');
    const flap = (await panels())[1];
    assert.ok(flap.every(([x,y])=>x>0 && y>0));
    await click('#shape-triangle');
    await paint();
  }
  const paper = name => check(name,false,true);
  const handles = () => evaluate('document.querySelector("#stage canvas").handles');
  const panels = () => evaluate('document.querySelector("#stage canvas").polys.map(p=>p.points)');
  const xy = ({x,y})=>[x,y];
  const arcs = () => evaluate('document.querySelector("#stage canvas").arcs');
  const grip = async () => xy((await handles())[0]);
  const middle = p => [0,1].map(k=>p.reduce((sum,q)=>sum+q[k],0)/p.length);
  async function paperPeg() {
    const [{x,y}] = await handles();
    await drag([x,y],[x+60,y]);
    assert.match(await content('reading'),/(Mirrors|对称轴)\s*0/);
  }
  async function paperWheel(whileDown) {
    const [{x,y,r}] = await handles();
    await drag([x,y],[x+Math.PI*r,y],whileDown);
    assert.ok(Math.abs(+await value('roll')-50)<=1,'dragging paper wheel');
  }
  async function solveByReading() {
    await click('#puzzle-cat');
    await paint();
    await focusCanvas();
    await liveReading();
    // Read the accessibility tree, without consulting any piece coordinates.
    for (let i=0; i<7; i++) {
      if (i) await keyboard(' ','Space');
      const text = (await accessible('#stage canvas')).description.value;
      assert.match(text,/From centre, .*To reach the target, press/);
      const moves = [...text.matchAll(/(Left|Right|Up|Down) (\d+)/g)];
      assert.ok(moves.length>0 && moves.length<=2,text);
      for (const [,dir,count] of moves) {
        await evaluate(`for (let j=0; j<${+count}; j++) document.activeElement.dispatchEvent(
          new KeyboardEvent("keydown",{key:"Arrow${dir}",bubbles:true,cancelable:true}))`);
      }
      await instructions(/On target. Press Enter to snap/);
      await keyboard('Enter','Enter');
      await instructions(/In place/);
      assert.ok((await content('reading')).includes((i+1)+' / 7'));
    }
  }
  async function enlargedText() {
    await resize(320,844);
    await evaluate('document.documentElement.style.setProperty("--sans","DejaVu Sans, monospace")');
    for (const selector of ['[data-lab=shapes]','#shape-polygon','[data-lab=area]','#proof-trapezoid',
      '[data-lab=polyhedra]','#slice','#solid-tetrahedron','[data-lab=tessellation]','#mode-tessellation','[data-lab=circle-pi]','#mode-pizza']) {
      await click(selector);
      if (selector==='#solid-tetrahedron') {
        await slide('tilt',45);
        assert.match(await content('reading'),/Tetrahedron[\s\S]*Quadrilateral/);
      }
      for (const scale of [100,125,150,200]) {
        await evaluate('document.documentElement.style.fontSize="'+scale+'%"');
        await paint();
        const issues = await evaluate('[...('+inspectText+')(),...('+inspectControls+')()]');
        assert.deepEqual(issues,[],'320 '+selector+' at '+scale+'% '+issues.join(', '));
      }
    }
    await wait('true');
    await resize(width,height);
  }
  async function noWebGL() {
    const disabled = await send('Page.addScriptToEvaluateOnNewDocument',{ source:`
      const context = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        if (type.startsWith('webgl')) { window.noGL = true; return null; }
        return context.call(this,type,...args);
      };` });
    await navigate(page+'?lang=zh');
    await wait('document.querySelector("canvas[data-renderer=\'2d\']") && document.fonts.status==="loaded"');
    assert.ok(await evaluate('!window.noGL'));
    await paper('Chinese paper shapes');
    await instructions(/空格键.*方向键/);
    await paperPeg();
    await language('en');
    await click('#shape-polygon');
    for (let i=0; i<12; i++) {
      await slide('sides',12);
      await paint();
      const vertices = await handles();
      assert.equal(vertices.length,12);
      const {x,y} = vertices[i], opposite = vertices[(i+6)%12];
      await drag([x,y],[x+2,y+1]);
      assert.deepEqual(xy((await handles())[i]),xy(vertices[i]),'tap moved corner '+i);
      await drag([x,y],[x+(x-opposite.x)*.1,y+(y-opposite.y)*.1]);
      const moved = (await handles())[i];
      assert.ok(Math.hypot(moved.x-x,moved.y-y)>7,'stuck corner '+i);
    }
    await paper('paper dodecagon');
    await click('#shape-parallelogram');
    await click('#mirror');
    await paint();
    const unfolded = await panels();
    assert.equal(unfolded.length,1,'split an asymmetric polygon along a false mirror');
    await click('#fold');
    await paper('trial fold');
    assert.notDeepEqual(await panels(),unfolded);
    await asymmetricFold();
    await lab('area');
    await paper('paper offcut');
    const [{x,y}] = await handles();
    await drag([x,y],middle((await panels())[0]));
    assert.equal(await value('slide'),'100');
    for (const kind of ['triangle','trapezoid']) {
      await click('#proof-'+kind);
      await slide('slide',55);
      await paper('half turn '+kind);
      await click('#play');
      await wait('document.querySelector("#slide").value==="100"');
    }
    await lab('polyhedra');
    await wait('window.noGL');
    await paper('paper solids');
    await instructions(/arrow keys to orbit/);
    const before = await panels();
    await drag([120,110],[170,138]);
    assert.notDeepEqual(await panels(),before);
    await click('#slice');
    assert.match(await content('hint'),/Slide to slice/);
    await click('#direction-corner');
    assert.match(await content('section'),/Regular hexagon/);
    await slide('slice-height',80);
    assert.match(await content('section'),/Triangle/);
    await paper('paper section');
    await language('zh');
    assert.match(await content('hint'),/滑块切割/);
    await click('#solid-cylinder');
    await slide('tilt',25);
    await paper('paper cylinder');
    await lab('tessellation');
    await paper('paper tangram');
    await instructions(/空格键.*R 键.*回车键/);
    await focusCanvas();
    await keyboard(' ','Space');
    assert.match(await content('reading'),/绿色大三角形/);
    await instructions(/绿色大三角形.*从中心.*移向目标/);
    await keyboard('f','KeyF');
    await instructions(/橙色平行四边形.*已翻面/);
    await click('#clear');
    await paint();
    const polys = await panels();
    const pieces = polys.slice(-7);
    pieces.unshift(pieces.pop()); // selected tan is painted last
    for (let i=0; i<7; i++) {
      await drag(middle(pieces[i]),middle(polys[i]));
      assert.ok((await content('reading')).includes((i+1)+' / 7'),'missed paper piece '+i);
    }
    await language('en');
    await solveByReading();
    await click('#mode-tessellation');
    for (const n of [3,4,5,6]) {
      await click('#tile-'+n);
      await paper('paper tiles '+n);
      assert.match(await content('reading'),n===5?/36° gap/:/360°/);
    }
    await checkTap(() => evaluate('window.strikes'));
    await lab('circle-pi');
    await paper('paper wheel');
    await paperWheel();
    await click('#mode-pizza');
    await checkTap(() => value('interleave'));
    for (const n of [4,8,12,16,24]) {
      await click('#wedges-'+n);
      await paper('paper sectors '+n);
    }
    await click('#mode-roll');
    await lab('tessellation');
    await click('#mode-tangram');
    await lab('polyhedra');
    await click('#slice');
    if (mobile) await enlargedText();
    await send('Page.removeScriptToEvaluateOnNewDocument',disabled);
    console.log(width,'interactive paper labs passed');
  }
  async function failedRenderer() {
    // Chrome has already committed this canvas to WebGL when Three fails.
    const broken = await send('Page.addScriptToEvaluateOnNewDocument',{ source:`
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        const gl = original.call(this,type,...args);
        if (type==='webgl2') {
          HTMLCanvasElement.prototype.getContext = original;
          window.lockedCanvas = this;
          gl.getContextAttributes = () => { throw new Error('renderer init failed'); };
        }
        return gl;
      };` });
    await navigate(page+'?lang=en#polyhedra');
    await wait('window.lockedCanvas && document.querySelector(\'canvas[data-renderer="2d"]\')');
    assert.ok(await evaluate('!lockedCanvas.isConnected && lockedCanvas.getContext("2d")===null'));
    await paper('renderer initialization failure');
    const flat = await panels();
    await drag([160,150],[220,180]);
    assert.notDeepEqual(await panels(),flat,'replacement canvas lost orbit');
    await click('#reset');
    await wait('document.querySelector("canvas[data-renderer=webgl]")');
    await send('Page.removeScriptToEvaluateOnNewDocument',broken);
  }
  async function contextLoss() {
    const listeners = () => evaluate(`(()=>{
      const scene = view.scene, ground = scene.children.find(o=>o.isMesh);
      const shadow = scene.children.find(o=>o.isDirectionalLight && o.castShadow).shadow;
      return [ground.geometry,ground.material,scene.environment,shadow.map].filter(Boolean)
        .map(o=>o._listeners?.dispose?.length || 0);
    })()`);
    const initial = await listeners();
    assert.ok(initial.length>=3 && initial.every(n=>n>0));
    await focusCanvas();
    await evaluate(`window.gpu = view.canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      gpu.loseContext()`);
    await wait('document.querySelector(\'canvas[data-renderer="2d"]\')');
    await paper('idle context loss');
    assert.ok(await evaluate('document.activeElement===document.querySelector("#stage canvas")'));
    await instructions(/方向键/);
    await lab('area');
    await lab('shapes');
    await paperPeg();
    await lab('circle-pi');
    await paperWheel(async () => {
      // Restore the offscreen solid while dragging a planar object.
      await evaluate('gpu.restoreContext()');
      await wait('!view.canvas.getContext("webgl2").isContextLost()');
    });
    await check('wheel after context restoration');
    assert.ok(Math.abs(+await value('roll')-50)<=1,'restoration reset the wheel');
    await lab('polyhedra');
    await check('restored solid');
    assert.deepEqual(await listeners(),initial,'shared resources retained listeners after context loss');
    for (let i=0; i<2; i++) {
      await evaluate('gpu.loseContext()');
      await wait('document.querySelector(\'canvas[data-renderer="2d"]\')');
      await evaluate('gpu.restoreContext()');
      await wait('document.querySelector("canvas[data-renderer=webgl]")');
      await check('repeat restore '+i);
      assert.deepEqual(await listeners(),initial,'shared disposal listeners accumulated');
    }
  }
  await reduced(true);
  await resize(width,height);
  await send('Emulation.setTouchEmulationEnabled',{ enabled:mobile,maxTouchPoints:5 });
  await send('Storage.clearDataForOrigin',{ origin:www,storageTypes:'all' });
  if (!mobile) await failedRenderer();
  await noWebGL();
  await navigate(page+'?lang=zh');
  await wait('document.querySelector("canvas[data-renderer=\'2d\']") && document.fonts.status==="loaded" && document.documentElement.lang==="zh-CN"');
  assert.equal(await evaluate('document.querySelector("details").open'),false);
  await check('Chinese shapes',true);
  await instructions(/空格键.*方向键/);
  assert.match(await content('reading'),/面积 = 6 × 4 ÷ 2 = 12/);
  const tip = await grip();
  const unit = ((await handles())[1].y-tip[1])/4;
  // A touch drag need not grant transient media activation. Tap first.
  if (mobile) {
    const tap = await evaluate('(()=>{const r=document.querySelector("#stage canvas").getBoundingClientRect();const {x,y}=document.querySelector("canvas").handles[0];return {x:x+r.left,y:y+r.top}})()');
    await send('Input.dispatchTouchEvent',{ type:'touchStart',touchPoints:[tap] });
    await send('Input.dispatchTouchEvent',{ type:'touchEnd',touchPoints:[] });
    await paint();
  }
  await drag(tip,[tip[0]+unit,tip[1]+unit]);
  assert.match(await content('reading'),/面积 = 6 × 3 ÷ 2 = 9/);
  assert.match(await content('reading'),/对称轴\s*0/);
  assert.ok(await evaluate('window.strikes>0'),'rubber snap');
  await click('#mirror');
  await click('#fold');
  await click('summary');
  await wait('document.querySelector("#idea").innerText.includes("露出来")');
  await language('en');
  await check('English shapes + notes');
  assert.equal(await evaluate('localStorage.getItem("lucca-lang")'),'en');
  assert.equal(await evaluate('document.querySelector("#home").getAttribute("href")'),'/?lang=en');
  await click('summary');
  for (const kind of ['square','rectangle','parallelogram','trapezoid','pentagon','triangle']) {
    await click('#shape-'+kind);
    await check(kind);
    if (kind==='square') assert.match(await content('reading'),/Right\s*4/);
    if (kind==='pentagon') assert.equal((await handles()).length,5);
  }
  await asymmetricFold();
  const [a,b] = (await handles()).map(xy);
  await drag(a,[a[0]+4*unit,a[1]]);
  await drag(b,[b[0],b[1]+unit]);
  assert.match(await content('reading'),/Angle\s*92°[\s\S]*Right\s*0/);
  await click('#shape-polygon');
  await paint();
  const vertex = xy((await handles())[1]);
  await drag(vertex,[vertex[0]+2,vertex[1]+1]);
  assert.deepEqual(xy((await handles())[1]),vertex,'tap snapped a regular vertex');
  assert.match(await content('reading'),/Mirrors\s*6/);
  const unfolded = await panels();
  await click('#fold');
  await paint();
  assert.notDeepEqual(await panels(),unfolded,'reduced-motion fold invisible');
  await click('#fold');
  await paint();
  assert.deepEqual(await panels(),unfolded,'second tap should unfold');
  await slide('sides',12);
  await check('12 sides');
  const corner = xy((await handles())[1]);
  await drag(corner,[corner[0]+10,corner[1]-17]);
  const moved = xy((await handles())[1]);
  assert.ok(Math.hypot(moved[0]-corner[0],moved[1]-corner[1])>8,'stuck planar corner');
  assert.doesNotMatch(await content('reading'),/Mirrors\s*12/);
  await click('#reset');
  await check('Reset shapes',true);

  await evaluate('document.querySelector("#stage canvas").focus()');
  await keyboard('ArrowRight','ArrowRight');
  assert.match(await content('reading'),/Mirrors\s*0/);
  await keyboard('ArrowLeft','ArrowLeft');
  assert.match(await content('reading'),/Mirrors\s*1/);
  console.log(width,'geoboard passed');
  await lab('area');
  await check('English area',true);
  const [start,base] = (await handles()).map(xy);
  await slide('slide',100);
  await paint();
  const slot = await grip(), step = (slot[0]-start[0])/6;
  await slide('slide',0);
  await paint();
  const midway = [start[0]+1.8*step,start[1]];
  await drag(start,midway);
  const halfGrip = await grip();
  assert.ok(Math.abs(halfGrip[0]-midway[0])<2,'offcut did not follow the pointer');
  await drag(halfGrip,slot);
  assert.equal(await value('slide'),'100','direct offcut snap');
  await drag(base,[base[0]+step,base[1]]);
  assert.equal(await value('base'),'7');
  assert.match(await content('reading'),/28 square/);
  const h = xy((await handles())[2]);
  await drag(h,[h[0],h[1]+step]);
  assert.equal(await value('height'),'5');
  for (const proof of ['parallelogram','triangle','trapezoid']) {
    await click('#proof-'+proof);
    await slide('base',7);
    await slide('height',5);
    if (proof==='trapezoid') await slide('top',3);
    const reading = await content('reading');
    assert.match(reading,proof==='trapezoid'?/25 square/:proof==='triangle'?/17.5 square/:/35 square/);
    await slide('slide',61);
    await check(proof);
    const mid = await panels();
    await slide('slide',100);
    await paint();
    assert.equal(await content('reading'),reading);
    assert.notDeepEqual(await panels(),mid);
    if (proof!=='parallelogram') {
      const target = await grip();
      await slide('slide',0);
      await paint();
      await drag(await grip(),target);
      assert.equal(await value('slide'),'100',proof+' grip dragged to target');
    }
  }
  await click('#proof-triangle');
  await slide('base',4);
  await slide('height',6);
  await slide('slide',34);
  await check('tall triangle');
  await click('#proof-trapezoid');
  await slide('base',9);
  await slide('top',1);
  await slide('slide',61);
  await check('long trapezoid');
  await click('#reset');
  assert.equal(await value('slide'),'0');
  await click('#play');
  await wait('document.querySelector("#slide").value==="100"');
  await language('zh');
  await check('Chinese trapezoid',true);

  // No renderer, decoder or WebGL context needed for any planar lab.
  for (const name of ['tessellation','circle-pi']) {
    await lab(name);
    await check(name+' before solids');
  }
  assert.ok(await evaluate('contexts.size===0 && !performance.getEntriesByType("resource").some(r=>r.name.includes("/three/"))'));
  console.log(width,'area passed');
  await lab('polyhedra');
  await wait('document.querySelector("canvas[data-renderer=webgl]")');
  await asyncEval('('+watchScene+')()');
  await wait('window.paints && document.fonts.status==="loaded"');
  await check('Chinese cube',true);
  const initial = await evaluate('[view.renderer.info.memory.geometries,view.renderer.info.memory.textures]');
  if (!mobile) {
    await contextLoss();
    await lab('circle-pi');
    await click('#reset');
    await lab('polyhedra');
  }
  const before = await evaluate('view.checksum');
  await drag([130,150],[196,189]);
  assert.notEqual(await evaluate('view.checksum'),before,'orbit did not move');
  for (const net of ['cross','tee','zigzag','step']) {
    await click('#net-'+net);
    assert.equal(await value('unfold'),'0');
    await check(net+' net');
    await slide('unfold',54);
    assert.match(await evaluate('document.getElementById("idea").textContent'),/折起了一部分/);
    await paint();
    assert.ok(await evaluate('!!view.obj("panel-5")'));
  }
  await click('#play');
  await wait('document.querySelector("#unfold").value==="100"');
  await language('en');
  await check('English cube',true);
  if (mobile) {
    for (const w of [360,373]) {
      await resize(w,height);
      await check('solids at '+w+'px');
    }
    await resize(width,height);
  }
  assert.match(await content('reading'),/8 − 12 \+ 6 = 2/);
  await click('#slice');
  await check('cube glass');
  const handle = await point('section-handle');
  await drag(handle,[handle[0],handle[1]-32]);
  assert.ok(+await value('slice-height')>0,'drag glass');
  await click('#direction-corner');
  assert.match(await content('section'),/Regular hexagon/);
  await slide('slice-height',80);
  assert.match(await content('section'),/Triangle/);
  for (const [kind,shape] of [['prism','Rectangle'],['pyramid','Square'],['cuboid','Rectangle'],
    ['tetrahedron','Triangle'],['cylinder','Circle'],['cone','Circle']]) {
    await click('#solid-'+kind);
    assert.ok((await content('section')).includes(shape),kind+' section');
    await slide('tilt',25);
    await check(kind+' slice');
    if (kind==='cuboid') {
      const target = await point('section-handle',[0,.4,0]);
      await drag(await point('section-handle'),target);
      assert.ok(Math.abs(+await value('slice-height')-50)<=2,'cuboid glass should move half its height scale');
      const [x,y] = await point('section-handle');
      assert.ok(Math.hypot(x-target[0],y-target[1])<2,'cuboid handle lagged behind the pointer');
      await click('#direction-corner');
      await paint();
      const halfway = await point('section-handle',[0,.4,0]);
      await drag(await point('section-handle'),halfway);
      assert.ok(Math.abs(+await value('slice-height')-50)<10,'short diagonal projection');
    }
    if (['cylinder','cone'].includes(kind)) {
      assert.match(await content('section'),/Ellipse/);
      await slide('tilt',89);
      await check(kind+' near-vertical cap chord');
      await slide('tilt',kind==='cylinder'?89:80);
      await slide('slice-height',kind==='cylinder'?43:81);
      assert.match(await content('section'),/Clipped curve/);
    }
    await click('#slice');
    await slide('unfold',0);
    await check(kind+' net');
    assert.ok((await content('reading')).includes(kind==='prism' ? 'Triangular prism' :
      kind==='pyramid' ? 'Square pyramid' : kind[0].toUpperCase()+kind.slice(1)),'missing solid name');
    await click('#slice');
  }

  console.log(width,'nets and sections passed');
  await lab('tessellation');
  await check('English tangram',true);
  await click('#rotate');
  assert.match(await content('reading'),/45°/);
  await instructions(/Space.*arrows.*R.*Enter/);
  await liveReading();
  await evaluate('document.getElementById("rotate").focus()');
  await keyboard('r','KeyR');
  assert.match(await content('reading'),/Large orange triangle[\s\S]*45°/);
  await focusCanvas();
  await keyboard('r','KeyR');
  assert.match(await content('reading'),/90°/);
  await click('#flip');
  assert.match(await content('reading'),/Orange parallelogram/);
  await instructions(/Orange parallelogram.*Flipped\./);
  await click('#flip');
  await instructions(/Orange parallelogram.*Face up\./);
  await evaluate('document.querySelector("#stage canvas").focus()');
  await keyboard(' ','Space');
  await paint();
  assert.match(await content('reading'),/Large orange triangle/);
  const position = middle((await panels()).at(-1));
  const beforeMove = (await accessible('#stage canvas')).description.value;
  await keyboard('ArrowLeft','ArrowLeft');
  assert.notEqual((await accessible('#stage canvas')).description.value,beforeMove);
  await instructions(/From centre, .*To reach the target/);
  await paint();
  assert.ok((middle((await panels()).at(-1)))[0]<position[0]);
  for (const puzzle of ['free','square','house','boat','swan','cat']) {
    await click('#puzzle-'+puzzle);
    await check(puzzle);
  }
  const drawing = await panels(), pieces = drawing.slice(-7);
  pieces.unshift(pieces.pop());
  for (let i=0; i<7; i++) {
    const from = middle(pieces[i]), [x,y] = middle(drawing[i]);
    const raised = () => evaluate('document.querySelector("canvas").polys.at(-1).shadow>0');
    await drag(from,[x+3,y-2],async()=>{
      await paint();
      assert.ok(await raised(),'piece was not lifted');
    });
    assert.equal(await raised(),false);
    assert.ok((await content('reading')).includes((i+1)+' / 7'),'missed piece '+i);
  }
  await click('summary');
  await check('solved');
  assert.match(await content('idea'),/You did it/);
  await click('summary');
  await click('#clear');
  await language('zh');
  await check('Chinese tangram',true);
  await click('#mode-tessellation');
  await check('Chinese tiles',true);
  await checkTap(() => evaluate('window.strikes'));
  await language('en');
  for (const n of [3,4,6,5]) {
    await click('#tile-'+n);
    await check('tiles '+n);
    assert.match(await content('reading'),n===5?/324° < 360°[\s\S]*36° gap/:/= 360°/);
    if (n===6) {
      const [x,y] = middle((await panels()).at(-3));
      await drag([x,y],[x+65,y-35]);
      assert.match(await content('reading'),/2 × 120° = 240°[\s\S]*120° gap/);
      await click('#fill');
      await paint();
      assert.match(await content('reading'),/3 × 120° = 360°/);
    }
  }

  console.log(width,'tangram and tiles passed');
  await lab('circle-pi');
  await check('English wheel',true);
  const [axle] = await handles();
  await drag(xy(axle),[axle.x+1.2*Math.PI*axle.r,axle.y]);
  assert.ok(Math.abs(+await value('roll')-60)<2);
  for (const d of ['1','1.5','2.0']) {
    await click('[id="diameter-'+d+'"]');
    await slide('roll',45);
    await check('wheel '+d);
    const rim = (await arcs()).at(-2);
    assert.ok(Math.abs(rim.angle-Math.PI*1.4)<1e-7);
    assert.ok((await content('reading')).includes((Number(d)*Math.PI*.45).toFixed(2)));
    await slide('roll',100);
    assert.ok((await content('reading')).includes((Number(d)*Math.PI).toFixed(2)));
  }
  await language('zh');
  await check('Chinese wheel',true);
  await click('#mode-pizza');
  await check('Chinese sectors',true);
  const handleR = await grip();
  const r = (await arcs())[0].r;
  await drag(handleR,[handleR[0],handleR[1]+r/2]);
  assert.equal(await value('radius'),'2');
  assert.match(await content('reading'),/π × 2² ≈ 12.57/);
  await slide('radius',4);
  await paint();
  await drag([130,180],[280,180]);
  assert.ok(+await value('interleave')>30);
  await slide('interleave',0);
  await paint();
  await checkTap(() => value('interleave'));
  await language('en');
  for (const n of [4,8,12,16,24]) {
    await click('#wedges-'+n);
    await slide('interleave',0);
    await paint();
    const pie = await arcs();
    await slide('interleave',100);
    await check('interlocked '+n);
    assert.notDeepEqual(await arcs(),pie);
    assert.equal((await arcs()).length,2*n);
  }
  await wait('location.search.includes("lang=en") && location.hash==="#circle-pi"');
  await click('#mode-roll');
  await reduced(false);
  await slide('roll',0);
  await click('#play');
  await wait('+document.querySelector("#roll").value>0');
  await click('#play');
  const paused = await value('roll');
  await paint();
  assert.equal(await value('roll'),paused);
  assert.ok(+paused<100);
  await reduced(true);
  await lab('shapes');
  await check('return to first bench');
  await lab('polyhedra');
  await click('#reset');
  await check('solid remount');
  assert.deepEqual(await evaluate('[view.renderer.info.memory.geometries,view.renderer.info.memory.textures]'),initial);
  await resize(mobile?320:1180,820,mobile?3:1.25);
  await evaluate('document.documentElement.style.setProperty("--sans","DejaVu Sans, monospace")');
  for (const id of ['shapes','area','polyhedra','tessellation','circle-pi']) {
    await lab(id);
    await check('resized '+id);
  }
  await send('Page.removeScriptToEvaluateOnNewDocument',{ identifier });
  if (mobile) {
    const block = await send('Page.addScriptToEvaluateOnNewDocument',{ source:`
      Object.defineProperty(window,'localStorage',{get(){throw new Error('storage disabled')}});
      window.AudioContext=class {constructor(){throw new Error('audio blocked')}};
    ` });
    await resize(width,height);
    await navigate(www+'/?lang=en');
    const card = 'a[href="/geometry/index.html?lang=en"]';
    await wait('document.querySelector('+JSON.stringify(card)+')');
    await click(card);
    await wait('document.querySelector("#title")?.innerText==="Shapes & Mirrors" && document.querySelector("canvas[data-renderer=\'2d\']")');
    await navigate(page+'?lang=en#polyhedra');
    await wait('document.querySelector("#solid-prism") && document.querySelector("canvas[data-renderer=webgl]")');
    await drag([120,120],[170,155]);
    await wait('document.querySelector("#unfold").value==="75"');
    await send('Page.removeScriptToEvaluateOnNewDocument',block);
  }
  console.log('Geometry',width,height,'4 planar labs + WebGL solids · zh + en passed');
}
run(geometry,30000).catch(error => { console.error(error); process.exitCode=1; });
