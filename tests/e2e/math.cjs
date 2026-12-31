// node tests/e2e/math.cjs www
'use strict';
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// The DOM overlap detector cannot see Canvas text. Record the actual glyph
// bounds of the current frame, excluding offscreen textures used by Three.js.
function watchLabels() {
  // Headless Chrome has no installed voices. Keep the browser's utterance
  // implementation and intercept just the platform queue.
  window.spoken = [];
  window.speechCalls = [];
  Object.defineProperty(window,'speechSynthesis',{ configurable:true, value:{
    speak(u) { speechCalls.push('speak'); spoken.push(u); },
    cancel() { speechCalls.push('cancel'); },
  } });
  window.tones = [];
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    window.audioContext = this.context;
    tones.push(this.type);
    return start.apply(this, args);
  };
  const proto = CanvasRenderingContext2D.prototype;
  const clear = proto.clearRect, fill = proto.fillText, round = proto.roundRect;
  proto.clearRect = function (...args) {
    if (this.canvas.isConnected) {
      this.canvas.labels = [];
      this.canvas.squares = [];
      this.canvas.tags = [];
      this.canvas.frog = null;
    }
    return clear.apply(this, args);
  };
  proto.roundRect = function (x, y, w, h, ...args) {
    if (this.canvas.squares) {
      const { a, d, e, f } = this.getTransform();
      if (w === h) this.canvas.squares.push({ x: x*a+e, y: y*d+f, side: w*a });
      if (h === 20 && w > h) this.canvas.tags.push({ left:x*a+e, right:(x+w)*a+e, top:y*d+f, bottom:(y+h)*d+f });
      // The frog body is drawn around the translation at the frog's feet.
      if (w === 40 && h === 31) this.canvas.frog = { x:e, y:f };
    }
    return round.call(this, x, y, w, h, ...args);
  };
  proto.fillText = function (text, x, y, ...args) {
    if (this.canvas.isConnected) {
      const m = this.measureText(text), matrix = this.getTransform();
      const { a, d, e, f } = matrix;
      this.canvas.labels.push({
        text, left: (x-m.actualBoundingBoxLeft)*a+e, right: (x+m.actualBoundingBoxRight)*a+e,
        top: (y-m.actualBoundingBoxAscent)*d+f, bottom: (y+m.actualBoundingBoxDescent)*d+f,
      });
    }
    return fill.call(this, text, x, y, ...args);
  };
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective, e.blockedURI));
  document.addEventListener('webglcontextlost', e => {
    if (e.target.isConnected && !e.target.testingLoss) console.error('Lost active WebGL context');
  }, true);
}

function canvasIssues() {
  const issues = [];
  const c = document.querySelector('#stage canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  if (gl && (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)) issues.push('WebGL error');
  if (document.querySelectorAll('canvas').length !== 1) issues.push('multiple canvases');
  if (!c.matches('[role=img][aria-label]') || !c.ariaLabel) issues.push('unnamed canvas');
  if (c.width < c.clientWidth * Math.min(2,devicePixelRatio) - 1 || c.height < 185) issues.push('canvas too small');
  if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal page overflow');
  const stage = document.querySelector('#stage').getBoundingClientRect();
  const figure = document.querySelector('figure').getBoundingClientRect();
  if (stage.bottom > figure.bottom || stage.top < figure.top || c.clientHeight < stage.height - 1)
    issues.push('stage clipped');
  if (innerWidth === 390 && innerHeight === 844) {
    // Keep the model and its first controls together without scrolling.
    const first = document.querySelector('#controls > :first-child').getBoundingClientRect();
    if (stage.height < 320 || stage.bottom > first.top || first.bottom + scrollY > innerHeight)
      issues.push('stage size or placement ' + JSON.stringify(stage));
  }
  if (document.querySelector('main [style],style,script:not([src])')) issues.push('inline style or script');
  const nav = document.querySelector('#labs');
  const tabs = [...nav.children];
  if (tabs.length !== 7 || tabs.some(b => b.offsetTop !== tabs[0].offsetTop)) issues.push('lab switcher wrapped');
  if (innerWidth >= 1180 && nav.scrollWidth > nav.clientWidth) issues.push('desktop tabs require scrolling');
  const selected = nav.querySelector('[aria-pressed=true]').getBoundingClientRect();
  if (selected.left < nav.getBoundingClientRect().left || selected.right > nav.getBoundingClientRect().right)
    issues.push('selected lab clipped');
  for (const item of document.querySelectorAll('button, input, a, summary')) {
    if (item.offsetWidth < 44 || item.offsetHeight < 44) issues.push('touch target ' + (item.id || item.textContent));
  }
  for (const heading of document.querySelectorAll('#lab[data-mode=blocks] .range-heading, #lab[data-active=integral] .range-heading')) {
    const output = heading.querySelector('output');
    if (heading.clientHeight > 1.5 * parseFloat(getComputedStyle(heading).lineHeight) ||
        heading.scrollWidth > heading.clientWidth + 1 || output.scrollWidth > output.clientWidth + 1)
      issues.push('wrapped or overflowing slider heading ' + heading.textContent);
  }
  const boxes = c.labels || [];
  if (document.querySelector('#position')) {
    const [run, rise] = c.tags;
    if (!run || !rise || c.tags.some(t => t.left < 0 || t.top < 0 || t.right > c.width || t.bottom > c.height * .57))
      issues.push('slope tag outside upper plot');
    else if (run.left < rise.right && rise.left < run.right && run.top < rise.bottom && rise.top < run.bottom)
      issues.push('slope tags overlap');
  }
  for (const [i, a] of boxes.entries()) {
    if (a.left < -1 || a.top < -1 || a.right > c.width + 1 || a.bottom > c.height+1) issues.push('clipped ' + a.text);
    for (const b of boxes.slice(i+1)) {
      if (Math.min(a.right,b.right) - Math.max(a.left,b.left) > 2 &&
          Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top) > 2)
        issues.push('canvas labels overlap ' + a.text + ' / ' + b.text);
    }
  }
  return issues;
}

// Exercise a real stage even when capture is unavailable. End events can
// arrive outside the canvas and in addition to lostpointercapture.
async function pointerLifecycle() {
  const { createStage } = await import('/math/ui.js');
  const { balance } = await import('/math/labs/balance.js');
  const host = document.body.appendChild(document.createElement('figure'));
  const stage = createStage(host, 'test'), events = [];
  const canvas = stage.canvas;
  canvas.setPointerCapture = () => { throw new DOMException('No active pointer', 'NotFoundError'); };
  stage.drag(() => events.push('start'), () => events.push('move'), cancelled => events.push(cancelled ? 'cancel' : 'up'));
  const fire = (type, pointerId, target = canvas) => target.dispatchEvent(new PointerEvent(type, { pointerId, bubbles:true }));
  fire('pointerdown', 1);
  fire('pointerdown', 2);
  fire('pointerup', 2);
  fire('pointermove', 1, document.body);
  fire('pointerup', 1, document.body);
  fire('lostpointercapture', 1);
  fire('pointerdown', 3);
  fire('pointercancel', 3);
  fire('lostpointercapture', 3);
  fire('pointerdown', 4);
  fire('lostpointercapture', 4);
  fire('pointerup', 4);
  stage.dispose();
  // Mount and press in the same task, before the first layout frame.
  const early = createStage(host, 'balance');
  early.canvas.getContext('2d');
  balance({ stage:early, controls:document.createElement('div'), state:{}, read() {}, hint() {}, insight() {} });
  if (!early.width || !early.height) throw Error('Expected a sized stage before the first frame');
  fire('pointerdown', 5, early.canvas);
  fire('pointermove', 5, early.canvas);
  if (early.dragging) throw Error('Balance captured a pointer before its first frame');
  fire('pointerup', 5, early.canvas);
  early.dispose();
  host.remove();
  return events;
}

// Find full-sized tiles independently of the colours of badges, rulers and
// drag handles. Sample actual pixels between the bevel and the portrait.
function blockGrid(rows, cols) {
  const canvas = document.querySelector('canvas');
  const { squares, width, height } = canvas;
  const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
  const side = Math.max(...squares.map(b => b.side));
  // Existing and newly added tiles can finish a slide a few ulps apart.
  const tiles = squares.filter(b => side - b.side < .01);
  const xs = tiles.map(b => b.x), ys = tiles.map(b => b.y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const dx = Math.max(...xs)-left || 1, dy = Math.max(...ys)-top || 1;
  const palette = { r:'a94835', o:'db955e', y:'dfbf70', g:'437460', b:'3f677d', i:'434d70',
    v:'745779', m:'934863', l:'adb5bd', s:'8d969f', d:'6d757d', w:'fffdf8' };
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'));
  for (const { x, y } of tiles) {
    const row = Math.round((y-top)*(rows-1)/dy), col = Math.round((x-left)*(cols-1)/dx);
    const at = (u,v) => 4 * (Math.floor(y+v*side)*width + Math.floor(x+u*side));
    const pixel = at(side < 20 ? .35 : .2, .22);
    const matches = (i, rgb) => data[i+3] === 255 && rgb.every((v, j) => Math.abs(data[i+j]-v) < 3);
    grid[row][col] = '?';
    for (const [key, hex] of Object.entries(palette)) {
      const rgb = hex.match(/../g).map(c => parseInt(c, 16));
      if (matches(pixel, rgb)) grid[row][col] = key;
      // Uppercase marks a lighter, rotated copy of the same staircase.
      else if (matches(pixel, rgb.map((v, j) => v*.63 + [255,253,248][j]*.37))) grid[row][col] = key.toUpperCase();
    }
    if (grid[row][col] === 'w' && side >= 40 && !matches(at(.03,.5), [169,72,53]))
      throw Error('Missing red trim on a ten');
  }
  return grid.map(row => row.join(''));
}

// Sample the composited screenshot. This works with WebGL's default discarded
// drawing buffer and does not require changing renderer flags in the app.
async function pixels(data) {
  const img = new Image();
  img.src = 'data:image/png;base64,' + data;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 100;
  const ctx = c.getContext('2d');
  const box = document.querySelector('canvas').getBoundingClientRect();
  const scale = img.width / innerWidth;
  ctx.drawImage(img, box.x*scale, box.y*scale, box.width*scale, box.height*scale, 0, 0, c.width, c.height);
  const bytes = ctx.getImageData(0,0,c.width,c.height).data;
  let dark = 0, colored = 0, checksum = 0;
  for (let i=0; i<bytes.length; i+=4) {
    const [r,g,b] = [bytes[i],bytes[i+1],bytes[i+2]];
    if (r+g+b < 590) dark++;
    if (Math.max(r,g,b)-Math.min(r,g,b) > 38) colored++;
    checksum += (i+1)*(r + 3*g + 7*b);
  }
  return { dark, colored, checksum };
}

async function math(send, site, www, mobile) {
  const { evaluate, navigate, wait, click } = controls(send);
  const width = mobile ? 390 : 1440, height = mobile ? 844 : 900;
  const metrics = (w,h) => send('Emulation.setDeviceMetricsOverride', {
    width:w, height:h, mobile, deviceScaleFactor: mobile ? 2 : 1,
  });
  await metrics(width, height);
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + watchLabels + ')()' });
  await navigate(www + '/math/index.html?lang=zh');
  const reading = () => evaluate('document.querySelector("#reading").textContent.replace(/\\s/g,"")');
  const painted = () => send('Runtime.evaluate', {
    expression:'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
    awaitPromise:true,
  });
  const check = async name => {
    await wait('document.fonts.status === "loaded" && document.querySelector("#reading")?.textContent && document.querySelector("canvas")?.width > 300');
    await painted();
    const issues = await evaluate('[...(' + inspectText + ')(), ...(' + canvasIssues + ')()]');
    assert.deepEqual(issues, [], width + ' ' + name + ' ' + issues.join(', '));
    assert.ok(await evaluate('["#idea","#use"].every(id=>document.querySelector(id).textContent.length>5)'));
  };
  const sample = async name => {
    await check(name);
    await evaluate('document.querySelector("canvas").scrollIntoView({block:"center",behavior:"instant"})');
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const result = await send('Runtime.evaluate', {
      expression: '(' + pixels + ')(' + JSON.stringify(data) + ')', returnByValue:true, awaitPromise:true,
    });
    assert.ok(!result.exceptionDetails, result.exceptionDetails?.exception?.description);
    const { dark, colored, checksum } = result.result.value;
    assert.ok(dark > 40 && colored > 40, name + ' blank canvas ' + JSON.stringify({dark,colored}));
    return checksum;
  };
  const tab = async id => {
    await click('[data-lab="' + id + '"]');
    await wait('document.querySelector("#lab").dataset.active === "' + id + '"');
    console.log(width, id);
  };
  const slider = (id,value) => evaluate(`(() => {
    const input = document.getElementById(${JSON.stringify(id)});
    input.value = ${value};
    input.dispatchEvent(new Event("input", { bubbles:true }));
  })()`);
  const focus = id => evaluate(`document.getElementById("${id}").focus()`);
  async function key(key) {
    const windowsVirtualKeyCode = { Enter:13, ArrowLeft:37, ArrowRight:39 }[key];
    for (const type of ['keyDown','keyUp']) {
      const text = key === 'Enter' && type === 'keyDown' ? '\r' : '';
      await send('Input.dispatchKeyEvent', { type, key, code:key, windowsVirtualKeyCode, text });
    }
  }
  const monitorReadings = () => evaluate(`(() => {
    window.monitor?.disconnect();
    window.readings = [];
    const live = document.querySelector('#announcement[aria-live="polite"]');
    window.monitor = new MutationObserver(() => readings.push(live.textContent.replace(/\\s/g,'')));
    monitor.observe(live, { childList:true, subtree:true, characterData:true });
  })()`);
  async function finalReading() {
    await wait('readings.length');
    assert.deepEqual(await evaluate('readings'), [await reading()]);
    await evaluate('monitor.disconnect()');
  }
  async function drag(from, to, selector = 'canvas', checkStep) {
    const { x, y, w, h } = await evaluate(`(() => {
      const c=document.querySelector(${JSON.stringify(selector)});
      c.scrollIntoView({block:'center',behavior:'instant'});
      const {x,y,width:w,height:h}=c.getBoundingClientRect();
      return {x,y,w,h};
    })()`);
    for (let i=0; i<=6; i++) {
      const p = { x:x+w*(from[0]+(to[0]-from[0])*i/6), y:y+h*(from[1]+(to[1]-from[1])*i/6) };
      if (mobile) await send('Input.dispatchTouchEvent', { type: i?'touchMove':'touchStart', touchPoints:[p] });
      else await send('Input.dispatchMouseEvent', { type:i?'mouseMoved':'mousePressed', ...p, buttons:1, button:'left', clickCount:1 });
      if (checkStep) await checkStep();
    }
    if (mobile) await send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
    else await send('Input.dispatchMouseEvent', { type:'mouseReleased', x:x+w*to[0], y:y+h*to[1], button:'left', clickCount:1 });
    await delay(80);
  }
  async function dragSlider(id) {
    let initial;
    const values = new Set();
    await drag([.03,.5], [.97,.5], '#' + id, async () => {
      const { value, boxes } = await evaluate(`(() => {
        const input = document.getElementById("${id}");
        const heading = input.previousElementSibling;
        const boxes = [input, heading, heading.querySelector('output')].map(el => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x, y, width, height];
        });
        return { value: input.value, boxes };
      })()`);
      initial ??= boxes;
      assert.deepEqual(boxes, initial, id + ' shifted at ' + value);
      values.add(value);
    });
    assert.ok(values.size >= 3, id + ' should pass through intermediate values');
  }

  await wait('document.querySelector("#unit")');
  assert.equal(await evaluate('document.querySelector("h1").textContent'), '数学实验');
  const pressed = id => evaluate('document.getElementById("' + id + '").ariaPressed');
  const speechCalls = () => evaluate('speechCalls.splice(0)');
  const stopped = async () => {
    assert.equal(await pressed('speak'), 'false');
    assert.deepEqual(await speechCalls(), ['cancel']);
  };
  const listen = async lang => {
    await click('#speak');
    assert.equal(await pressed('speak'), 'true');
    assert.deepEqual(await speechCalls(), ['cancel', 'speak']);
    assert.deepEqual(await evaluate(`(() => {
      const {text,lang,rate,pitch} = spoken.at(-1);
      const idea = document.querySelector('#idea').textContent;
      return [lang, Number(rate.toFixed(2)), Number(pitch.toFixed(2)), text.includes(idea), text.length < 190];
    })()`), [lang,.96,1.08,true,true]);
  };
  assert.ok(await evaluate('!!document.querySelector("details#guide-drawer.guide-drawer:not([open]) > aside")'));
  await click('#guide-drawer summary');
  assert.ok(await evaluate('document.querySelector("aside").checkVisibility()'));
  await check('open guide');
  await click('#guide-drawer summary');
  await listen('zh-CN');
  await click('#speak');
  await stopped();
  await listen('zh-CN');
  await evaluate('spoken[0].dispatchEvent(new Event("end"))');
  assert.equal(await pressed('speak'), 'true', 'late end of cancelled utterance');
  await evaluate('spoken.at(-1).dispatchEvent(new Event("end"))');
  assert.equal(await pressed('speak'), 'false');
  const pointer = await send('Runtime.evaluate', {
    expression:'(' + pointerLifecycle + ')()', returnByValue:true, awaitPromise:true,
  });
  assert.ok(!pointer.exceptionDetails, pointer.exceptionDetails?.exception?.description);
  assert.deepEqual(pointer.result.value, ['start', 'move', 'up', 'start', 'cancel', 'start', 'cancel']);
  assert.equal(await reading(), 'x+3=7');
  const loaded = await sample('balance');
  assert.ok(await evaluate('!!document.querySelector("canvas").getContext("webgl2")'));
  if (mobile) {
    await evaluate(`(() => {
      const c = document.querySelector('canvas');
      const ext = c.getContext('webgl2').getExtension('WEBGL_lose_context');
      c.testingLoss = true;
      c.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 100), { once:true });
      c.addEventListener('webglcontextrestored', () => { c.testingLoss = false; }, { once:true });
      ext.loseContext();
    })()`);
    await wait('document.querySelector("canvas").testingLoss === false');
    await sample('balance after context restore');
  }
  // The visible drawer supplies real draggable meshes, even from a puzzle.
  const leftPan = mobile ? [.196,.49] : [.269,.45];
  const rightPan = [1-leftPan[0],leftPan[1]];
  const five = mobile ? [.814,.86] : [.738,.847];
  await focus('mute');
  await key('Enter');
  assert.equal(await pressed('mute'),'true');
  const silent = await evaluate('tones.length');
  await drag(five,rightPan);
  assert.equal(await reading(),'x+3<12');
  assert.equal(await evaluate('tones.length'),silent);
  await click('#mute');
  assert.equal(await pressed('mute'),'false');
  const clack = await evaluate('tones.length');
  assert.ok(clack > silent);
  await drag(five,leftPan);
  assert.equal(await reading(),'x+8=12');
  assert.ok(await evaluate('tones.length') >= clack+7, 'brass impact and harmonic chime');
  await click('#puzzles-4');
  await painted();
  await drag(leftPan,[.5,.91]);
  assert.equal(await reading(),'0<3','drag off to remove');
  await drag(mobile ? [.186,.86] : [.261,.84],leftPan);
  assert.equal(await reading(),'x=3','drag the mystery box');
  await click('#puzzles-0');
  await focus('unit');
  async function enterAndCheck(next) {
    await key('Enter');
    assert.equal(await evaluate('document.activeElement.id'), next, 'after Enter on balance ' + await reading());
  }
  for (const next of ['unit','unit','open']) await enterAndCheck(next);
  assert.equal(await reading(), 'x=4');
  await enterAndCheck('next');
  await wait('document.querySelector("figcaption").textContent.includes("4")');
  assert.notEqual(await sample('open'), loaded);
  for (const next of ['unit','unit','split','open']) await enterAndCheck(next);
  assert.equal(await reading(), 'x=4');
  await click('#puzzles-3');
  await focus('box');
  await enterAndCheck('unit');
  assert.equal(await reading(), 'x+3=8');
  for (const next of ['unit','unit','open','next','pan-0']) await enterAndCheck(next);
  await click('#tool-3');
  await click('#pan-0');
  assert.equal(await reading(), 'x+5>3');
  await click('#operation-1');
  await click('#tool-0');
  await click('#pan-0');
  assert.equal(await reading(), '5>3');
  await check('free play');

  await click('#puzzles-0');
  await listen('zh-CN');
  await evaluate(`Object.defineProperty(document, 'hidden', { configurable:true, value:true });
    document.dispatchEvent(new Event('visibilitychange'))`);
  await stopped();
  await wait('audioContext.state === "suspended"');
  const hiddenTones = await evaluate('tones.length');
  await click('#unit');
  assert.equal(await evaluate('tones.length'), hiddenTones);
  await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))");
  await focus('unit');
  await key('Enter');
  await wait('audioContext.state === "running" && tones.length > ' + hiddenTones);

  // Simulate WebKit's interrupted state until the resume microtask. Two
  // impacts during the interruption should produce just one brass cue.
  await click('#puzzles-0');
  const beforeInterrupt = await evaluate('tones.length');
  await evaluate(`Object.defineProperty(audioContext, 'state', { configurable:true, value:'interrupted' });
    document.querySelector('#unit').click();
    document.querySelector('#unit').click();
    delete audioContext.state;`);
  // Count the two brass harmonics independently of any beam tilt.
  const harmonics = `tones.slice(${beforeInterrupt}).filter(t => t === "sine").length`;
  await wait(harmonics);
  assert.equal(await evaluate(harmonics), 2, 'one brass cue on resuming interrupted audio');

  const settled = () => wait('document.querySelector("canvas[aria-busy=false]")');
  const grid = (rows, cols) => evaluate('(' + blockGrid + ')(' + rows + ',' + cols + ')');
  // Two ruler labels precede the counting numerals. The total badge follows.
  const numerals = () => evaluate('document.querySelector("canvas").labels.slice(2,-1)');
  await listen('zh-CN');
  await tab('number-theory');
  await stopped();
  await settled();
  assert.equal(await reading(), '10+2=12');
  await sample('twelve as a ten and two');
  assert.deepEqual(await grid(5,3), ['ww.', 'ww.', 'ww.', 'wwo', 'wwo']);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".factor-pairs button")].map(b=>b.textContent)'),
    ['1 × 12','2 × 6','3 × 4','4 × 3','6 × 2','12 × 1']);
  assert.match(await evaluate('document.querySelector(".factor-list").textContent'), /12 的因数.*1, 2, 3, 4, 6, 12.*合数/);
  await click('#next-shape');
  await settled();
  assert.equal(await reading(), '3×4=12');
  await sample('three fours');
  assert.deepEqual(await grid(3,4), ['gggg','gggg','gggg']);
  assert.deepEqual((await numerals()).map(b => b.text), Array.from({ length: 12 }, (_, i) => i + 1));
  await click('#rows-2');
  await settled();
  assert.equal(await reading(), '2×6=12');
  assert.deepEqual(await grid(2,6), ['vvvvvv','vvvvvv']);
  await check('two sixes');
  await click('#rows-1');
  await settled();
  assert.equal(await reading(), '1×12=12');
  assert.deepEqual(await grid(1,12), ['w'.repeat(10)+'oo']);
  await drag([.92,.56],[.1,.56]);
  await settled();
  assert.equal(await reading(), '12×1=12');
  await click('#next-shape');
  assert.equal(await reading(), '1×12=12');
  await click('#build-number');
  assert.equal(await reading(), '10+2=12');
  await slider('block-count', 1);
  await settled();
  assert.match(await evaluate('document.querySelector(".factor-list").textContent'), /既不是质数.*也不是合数/);
  assert.equal(await evaluate('document.querySelector(".factor-list span").className'), '');
  assert.deepEqual(await grid(1,1), ['r']);
  await check('single red square');
  await click('#blocks-7');
  await settled();
  assert.deepEqual(await grid(7,1), [...'roygbiv']);
  assert.match(await evaluate('document.querySelector(".prime-badge").textContent'), /质数.*直线/);
  assert.match(await evaluate('document.querySelector(".factor-list").textContent'), /1, 7.*质数/);
  const bar = await sample('seven');
  await click('#try-2');
  assert.equal(await reading(), '2×3+1=7');
  await settled();
  assert.notEqual(await sample('one spare block'), bar);
  const seven = await numerals();
  assert.equal(seven.length, 7);
  assert.ok(seven[6].left > seven[5].right && seven[6].top > seven[2].bottom);
  await click('#try-3');
  await settled();
  assert.equal(await reading(), '3×2+1=7');
  await check('three-row test');
  await slider('block-count', 11);
  await click('#try-3');
  assert.equal(await reading(), '3×3+2=11');
  await click('#blocks-16');
  assert.equal(await reading(), '10+6=16');
  await click('#try-3');
  await evaluate(`(() => {
    const c = document.querySelector('canvas');
    for (const [type, clientX] of [['pointerdown',110],['pointermove',111],['pointerup',111]])
      c.dispatchEvent(new PointerEvent(type, { pointerId:33, clientX, bubbles:true }));
  })()`);
  assert.equal(await reading(), '3×5+1=16');
  await click('#build-number');
  await click('#next-shape');
  assert.equal(await reading(), '4×4=16');
  await click('#blocks-24');
  assert.equal(await reading(), '10+10+4=24');
  await click('#next-shape');
  assert.equal(await reading(), '4×6=24');
  if (mobile) {
    await metrics(320, 640);
    await settled();
    await check('narrow block controls');
    assert.ok(await evaluate('document.querySelector("#block-count").clientWidth >= 280'));
    assert.ok(await evaluate('[...document.querySelectorAll(".factor-pairs button")].every(b => b.scrollWidth <= b.clientWidth && b.offsetHeight === 44)'));
    await metrics(width, height);
  }
  await slider('block-count', 23);
  await settled();
  assert.deepEqual(await grid(5,5), ['wwww.', 'wwww.', 'wwwwy', 'wwwwy', 'wwwwy']);
  await slider('block-count', 36);
  await settled();
  assert.equal(await evaluate('document.querySelectorAll(".factor-pairs button").length'), 9);
  await check('all nine orientations');
  await click('#rows-1');
  await settled();
  assert.deepEqual(await grid(1,36), ['w'.repeat(30)+'vvvvvv']);
  await check('longest bar');

  await listen('zh-CN');
  const rectangleVoice = await evaluate('spoken.at(-1).text');
  await click('#mode-1');
  await stopped();
  await listen('zh-CN');
  assert.notEqual(await evaluate('spoken.at(-1).text'),rectangleVoice);
  await click('#speak');
  await stopped();
  await click('#numbers-0');
  assert.equal(await evaluate('document.querySelector("canvas").classList.contains("interactive")'), false);
  await slider('count-a', 15);
  await settled();
  assert.equal(await reading(), '15=7×2+1奇');
  assert.deepEqual(await grid(8,2), ['.b','bb','bb','ww','ww','ww','ww','ww']);
  await check('single odd number');
  await click('#numbers-1');
  assert.equal(await evaluate('document.querySelector("canvas").classList.contains("interactive")'), true);
  await click('#friends-0');
  await settled();
  const apart = await sample('two odd numbers');
  await click('#combine');
  assert.ok(await evaluate('!!document.querySelector("canvas[aria-busy=true]")'));
  await settled();
  assert.equal(await reading(), '5+3=8奇+奇=偶');
  assert.notEqual(await sample('paired up'), apart);
  assert.deepEqual(await grid(4,2), ['by','yy','bb','bb']);
  await click('#combine');
  await settled();
  await check('separate again');
  assert.deepEqual(await grid(3,5), ['.b...', 'bb.y.', 'bb.yy']);
  for (const [i, expected] of [[1,'5+4=9奇+偶=奇'], [2,'6+4=10偶+偶=偶']]) {
    await click('#friends-' + i);
    await click('#combine');
    await settled();
    assert.equal(await reading(), expected);
    await check(expected);
  }
  await slider('count-b', 15);
  await slider('count-a', 15);
  await settled();
  assert.equal(await reading(), '15+15=30奇+奇=偶');
  await check('thirty blocks');

  await click('#mode-2');
  await click('#animate-layers');
  // Check each layer in order before waiting for the final tiles to land.
  for (const side of [2, 3, 4]) {
    await wait(`document.querySelector("#reading").textContent.includes("${side}²")`);
  }
  await settled();
  assert.equal(await reading(), '1+3+5+7=4²=16');
  await sample('square layers');
  assert.deepEqual(await grid(4,4), ['rybr','yybo','bbby','vibg']);
  await slider('shape-size', 6);
  await settled();
  assert.equal(await reading(), '1+3+5+7+9+11=6²=36');
  assert.deepEqual(await grid(6,6), ['rybrlw','yybolw','bbbylw','vibgsw','dddssw','wwwwww']);
  await check('six layers');
  await click('#shape-1');
  await slider('shape-size', 7);
  await settled();
  assert.equal(await reading(), '1+2+3+4+5+6+7=28');
  const stairs = await sample('stairs');
  await click('#mirror');
  await settled();
  assert.equal(await reading(), '28+28=7×8');
  assert.match(await evaluate('document.querySelector("figcaption").textContent'), /7 × 8 ÷ 2 = 28/);
  assert.notEqual(await sample('mirror copy'), stairs);
  assert.deepEqual(await grid(7,8), ['rVIBGYOR','ooVVVVVV','yyyBBBBB','ggggGGGG','bbbbbYYY','vvvvvvOO','roygbivR']);
  await click('#mirror');
  await settled();
  await check('remove mirror');
  assert.deepEqual(await grid(7,7), ['r......','oo.....','yyy....','gggg...','bbbbb..','vvvvvv.','roygbiv']);

  await tab('number-line');
  assert.equal(await evaluate('getComputedStyle(document.querySelector("canvas")).touchAction'), 'pan-y');
  await click('#hop--5');
  assert.equal(await reading(), '−3');
  await sample('temperature');
  await click('#mode-1');
  await slider('zoom',2);
  assert.equal(await reading(), '1/4=0.25');
  await delay(400);
  await sample('quarters');
  await slider('zoom',3);
  await delay(400);
  await check('tenths');
  assert.equal(await evaluate('document.querySelector("#zoom-10").ariaPressed'), 'true');
  if (mobile) assert.ok(!await evaluate('document.querySelector("canvas").labels.some(b => b.text === "0.1")'));
  await focus('fraction-position');
  await key('ArrowRight');
  assert.equal(await reading(), '1/5=0.2');
  await click('#zoom-4');
  assert.equal(await evaluate('document.querySelector("#zoom-10").ariaPressed'), 'false');
  assert.equal(await evaluate('document.querySelector("#fraction-position").max'), '4');
  await focus('fraction-position');
  await key('ArrowLeft');
  assert.equal(await reading(), '0=0');
  await click('#mode-2');
  // Read the actual painted frog position against the ruler, independent of
  // the equation. A completed forward jump must stay at the landing.
  const frogAt = n => wait(`(() => {
    const c = document.querySelector("canvas"), f = c.frog;
    const pad = (c.clientWidth < 500 ? 28 : 46) * devicePixelRatio;
    return f && Math.abs(f.x - (c.width/2 + ${n} * (c.width - 2*pad)/20)) < 1 &&
      Math.abs(f.y - (c.height*.71 - 8*devicePixelRatio)) < 1;
  })()`);
  await frogAt(0);
  await click('#forward');
  await frogAt(3);
  await check('landed forward jump');
  await frogAt(3);
  await drag([.65,.65],[.5,.65]);
  assert.equal(await evaluate('document.querySelector("#jump-start").value'), '0');
  await frogAt(3);
  await click('#jump-2');
  await click('#reverse');
  assert.equal(await reading(), '−3+5=2');
  await frogAt(-3);
  await sample('jump back');

  await tab('integral');
  if (mobile) await metrics(320,640);
  const before = await sample('circle');
  await drag([.25,.5],[.45,.5]);
  assert.ok(await evaluate('document.querySelector("#unfold").value > 20 && document.querySelector("#unfold").value < 40'));
  await click('#unroll');
  await wait('document.querySelector("#unfold").value === "100"');
  assert.notEqual(await sample('unrolled'), before);
  await dragSlider('unfold');
  await dragSlider('slices');
  assert.match(await reading(), /128/);
  await click('#mode-1');
  await dragSlider('columns');
  assert.match(await reading(), /99\.9|100\.00/);
  if (mobile) await metrics(width,height);
  await sample('rectangles');

  // A page entering the back/forward cache can hide without a visibility event.
  await listen('zh-CN');
  await evaluate('window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted:true }))');
  await stopped();
  await wait('audioContext.state === "suspended" && !document.querySelector("#stage canvas")');
  const beforeRestore = await evaluate('tones.length');
  await evaluate('window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted:true }))');
  await focus('columns');
  await key('ArrowLeft');
  await wait('audioContext.state === "running" && tones.length > ' + beforeRestore);
  assert.equal(await evaluate('tones.length'), beforeRestore + 1, 'one slice on the first gesture after restore');

  await tab('derivative');
  await drag([.2,.37],[.43,.42]);
  assert.match(await reading(), /下坡/);
  await sample('cart');
  const position = () => evaluate('Number(document.querySelector("#position").value)');
  if (mobile) await metrics(320,640);
  for (const [i, valley] of [5,9,2.5].entries()) {
    await click('#track-' + i);
    for (const stop of ['flat','valley','steep']) {
      if (stop === 'valley') await slider('position',valley);
      else await click('#' + stop);
      await check('track ' + i + ' ' + stop);
      assert.match(await reading(), stop === 'steep' ? /最陡下坡/ : /平了/);
      const x = await position();
      await focus('position');
      await key('ArrowRight');
      await painted();
      assert.equal(await position(), +(x + .01).toFixed(2));
      await key('ArrowLeft');
      await key('ArrowLeft');
      await painted();
      assert.equal(await position(), +(x - .01).toFixed(2));
    }
    for (const x of [0, 5.3, 10]) {
      await slider('position', x);
      await check('track ' + i + ' at ' + x);
      if (x === 5.3) {
        const { tags, width } = await evaluate('(({tags,width}) => ({tags,width}))(document.querySelector("canvas"))');
        assert.ok(tags[0].left + tags[0].right > width, 'step should be on the right ' + JSON.stringify({ i, tags, width }));
      }
    }
  }
  await click('#track-1');
  await slider('position', 4.7);
  await wait('document.querySelector("#reading").textContent.includes("−0.82")');
  assert.doesNotMatch(await reading(), /最陡/);
  await click('#steep');
  await wait('document.querySelector("#reading").textContent.includes("最陡")');
  assert.match(await reading(), /−0.82/);
  await slider('position', 9);
  const valleyTones = await evaluate('tones.length');
  await click('#play');
  await wait('document.querySelector("#play").ariaPressed === "false"', 60);
  assert.equal(await position(), 9);
  assert.ok(await evaluate('tones.length') <= valleyTones + 1, 'quiet at the bottom of the slide');
  if (mobile) await metrics(width,height);
  await click('#track-0');
  await click('#flat');
  // The previous valley also reads level and its x = 9 already passes the
  // rolling threshold below. Wait for the new peak to be painted first.
  await wait('Number(document.querySelector("#position").value) === 2.5 && document.querySelector("#reading").textContent.includes("平了")');
  await wait('document.querySelector("#announcement").textContent.includes("平了")');
  await monitorReadings();
  const beforeRoll = await evaluate('tones.length');
  await click('#play');
  assert.equal(await pressed('play'), 'true');
  await wait('Number(document.querySelector("#position").value)>3');
  assert.deepEqual(await evaluate('readings'), []);
  assert.ok(await evaluate('tones.length') > beforeRoll);
  await click('#play');
  assert.equal(await pressed('play'),'false');
  await finalReading();
  await slider('position',1.1);
  await click('#play');
  await wait('Number(document.querySelector("#position").value) < 1');
  await click('#play');

  await tab('geometry');
  const original = await sample('blocks');
  assert.ok(await evaluate('!!document.querySelector("canvas").getContext("webgl2")'));
  await drag([.4,.36],[.6,.53]);
  assert.notEqual(await sample('orbit'), original);
  await click('#view-2');
  assert.equal(await pressed('view-2'),'true');
  await click('#view-1');
  await click('#layers');
  await slider('c',5);
  assert.match(await reading(), /60$/);
  await slider('layer-slice',2);
  assert.equal(await reading(),'4×3×2=24');
  assert.equal(await evaluate('document.querySelector("#c").value'), '5');
  await slider('layer-slice',1);
  assert.equal(await reading(),'4×3×1=12');
  await sample('peeled layers');
  for (const id of 'abc') await slider(id, 1);
  assert.equal(await reading(), '1×1×1=1³=1');
  await click('#mode-1');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("input")].map(b=>b.max)'), ['12','12']);
  const squares = await sample('Pythagoras');
  await click('#pour');
  await delay(1500);
  assert.notEqual(await sample('dissected'), squares);
  await click('#triple-2');
  assert.match(await reading(), /169/);
  await click('#mode-2');
  await check('triangle');
  const angles = await reading();
  await drag([.48,.17],[.28,.46]);
  const result = await reading();
  assert.notEqual(result, angles);
  const values = result.match(/\d+/g).map(Number);
  assert.equal(values[0]+values[1]+values[2], 180);
  await sample('dragged triangle');
  await click('#fold');
  await delay(1500);
  await sample('folded');
  await drag([.28,.46],[.48,.17]);
  assert.equal(await reading(), result, 'unfolding cannot also grab a hidden vertex');

  await tab('galton');
  await wait('document.querySelector("#announcement").textContent.includes("弹珠")');
  assert.ok(await evaluate('!!document.querySelector("canvas").getContext("webgl2")'));
  const empty = await sample('wood and glass Galton board');
  const knob = mobile ? [.786,.143] : [.70,.12];
  await drag(knob,knob);
  assert.match(await reading(),/弹珠1中央/);
  await drag(knob,[knob[0],knob[1]+.073]);
  assert.match(await reading(),/弹珠11中央/);
  // Wait for a fresh clear announcement. The text may still be identical
  // to the initial reading when the first batch is interrupted in flight.
  await monitorReadings();
  await click('#clear');
  await wait('readings.at(-1)?.startsWith("弹珠0")');
  await monitorReadings();
  const beforeDrop = await evaluate('tones.length');
  await drag(knob,[knob[0],knob[1]+.17]);
  assert.match(await reading(),/弹珠50中央/);
  await click('#drop-50');
  await wait('document.querySelector("figcaption").textContent.includes("100 / 100")', 900);
  assert.match(await reading(), /100.*%/);
  assert.ok(await evaluate('tones.length') > beforeDrop+10, 'release, peg and landing sounds');
  await finalReading();
  assert.notEqual(await sample('100 marbles'),empty);
  await click('#theory');
  await sample('Pascal');
  await click('#clear');
  assert.match(await reading(), /0/);
  await send('Emulation.setEmulatedMedia',{ features:[{name:'prefers-reduced-motion',value:'reduce'}] });
  await click('[data-lang=en]');
  assert.equal(await evaluate('localStorage.getItem("lucca-lang")'), 'en');
  assert.equal(await evaluate('document.querySelector("h1").textContent'), 'Math Labs');
  await listen('en-US');
  await evaluate('spoken.at(-1).dispatchEvent(new Event("error"))');
  assert.equal(await pressed('speak'),'false');
  if (!mobile) await metrics(1180,820);
  for (const id of ['galton','geometry','derivative','integral','number-line','number-theory','balance']) {
    await tab(id);
    await check('EN ' + id);
    assert.doesNotMatch(await evaluate('document.querySelector("main").innerText'), /\p{Script=Han}|undefined/u);
    if (id === 'galton') {
      await evaluate('for (let i=0; i<12; i++) document.querySelector("#drop-50").click()');
      await wait('document.querySelector("figcaption").textContent.includes("300 / 300")');
      assert.equal(await evaluate('document.querySelector("#drop-50").disabled'), false);
    }
    if (id === 'derivative') {
      for (const [track, valley] of [[0,10],[1,9],[2,2.5]]) {
        await click('#track-' + track);
        await slider('position', valley);
        const tones = await evaluate('tones.length');
        await click('#play');
        await painted();
        assert.equal(await pressed('play'), 'false', 'reduced motion at valley ' + valley);
        assert.equal(await position(), valley);
        assert.equal(await evaluate('tones.length'), tones, 'no extra tone at rest');
      }
    }
    if (id === 'number-line') {
      await frogAt(-3);
      await click('#forward');
      await frogAt(2);
      await check('reduced motion landing');
      await frogAt(2);
      await focus('jump-start');
      await key('ArrowRight');
      await frogAt(-2);
      await click('#forward');
      await frogAt(3);
    }
    if (id === 'integral' || id === 'number-line' || id === 'geometry') {
      await click('#mode-0');
      if (id === 'geometry') {
        await slider('c', 6);
        await dragSlider('layer-slice');
      }
      await check('EN ' + id + ' first mode');
    }
    if (id === 'geometry' || id === 'number-line') {
      await click('#mode-1');
      await check('EN ' + id + ' second mode');
    }
    if (id === 'number-theory') {
      await click('#mirror');
      await check('EN mirrored staircase');
      await click('#shape-0');
      await click('#animate-layers');
      await check('EN reduced motion layers');
      assert.equal(await reading(), '1+3+5+7+9+11=6²=36');
      await click('#mode-1');
      await check('EN combined pairs');
      assert.equal(await reading(), '15+15=30Odd+Odd=Even');
      await click('#mode-0');
      await check('EN 36 factors');
      await slider('block-count', 2);
      await click('#try-2');
      assert.equal(await reading(), '2×1=2');
      await check('EN smallest prime');
      await click('#reset');
      assert.equal(await reading(), '10+2=12');
      await check('EN tens and units');
      await click('#rows-3');
      assert.equal(await reading(), '3×4=12');
      await check('EN three fours');
    }
  }
  assert.ok(await evaluate('performance.getEntriesByType("resource").every(r=>new URL(r.name).origin===location.origin)'));
  await click('#puzzles-2');
  await click('#unit');
  await click('#split');
  assert.equal(await reading(),'x=4');
  await check('reduced motion');
  if (mobile) {
    const noHardware = await send('Page.addScriptToEvaluateOnNewDocument', { source:`
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        return type.includes('webgl') ? null : get.call(this,type,...args);
      };
      for (const name of ['speechSynthesis','AudioContext','webkitAudioContext'])
        Object.defineProperty(window,name,{value:undefined});
    ` });
    await navigate(www + '/math/index.html?lang=zh&fallback=1');
    await wait('document.querySelector("#unit") && document.querySelector("#speak").disabled');
    assert.ok(await evaluate('document.querySelector("#mute").disabled'));
    assert.equal(await evaluate('document.querySelector("#mute").title'), '此设备不支持音效');
    await sample('2D balance');
    await drag(five,rightPan);
    assert.equal(await reading(),'x+3<12');
    await tab('geometry');
    await slider('layer-slice',1);
    await sample('2D blocks');
    await tab('galton');
    await click('#drop-10');
    await wait('document.querySelector("figcaption").textContent.includes("10 / 10")');
    await sample('2D Galton');
    await send('Page.removeScriptToEvaluateOnNewDocument', noHardware);
  }
  await send('Emulation.setEmulatedMedia',{ features:[] });
  await send('Page.removeScriptToEvaluateOnNewDocument',{ identifier });
  await wait('document.readyState === "complete"');
  console.log(width, 'Math Labs passed');
}

// SwiftShader can spend more than 15 seconds compiling its first program on a shared runner.
run(math, 60000).catch(error => { console.error(error); process.exitCode = 1; });
