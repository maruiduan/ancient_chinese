// node tests/e2e/cs.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

// Run before the workshop loads. Verify actual WebGL work, cleanup and
// sound generation without a renderer-specific test API in the app.
function monitor() {
  const stats = window.stats = { audio: 0, closed: 0, tones: 0, draws: 0, created: 0, buffers: 0, textures: 0, wins: 0, labels: [] };
  const wrap = (prototype, method, count) => {
    const original = prototype[method];
    prototype[method] = function (...args) {
      stats[count]++;
      return original.apply(this, args);
    };
  };
  wrap(WebGL2RenderingContext.prototype, 'drawElements', 'draws');
  wrap(WebGL2RenderingContext.prototype, 'createBuffer', 'created');
  wrap(WebGL2RenderingContext.prototype, 'deleteTexture', 'textures');
  wrap(WebGL2RenderingContext.prototype, 'deleteBuffer', 'buffers');
  wrap(AudioContext.prototype, 'createOscillator', 'tones');
  wrap(AudioContext.prototype, 'close', 'closed');
  window.AudioContext = class extends AudioContext {
    constructor(...args) { super(...args); stats.audio++; }
  };
  document.addEventListener('pointerdown', event => {
    stats.pointer = event.pointerId;
    stats.end = null;
  });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, event => {
    if (event.pointerId !== stats.pointer) return;
    stats.end = type;
    const canvas = document.querySelector('#stage[data-machine=pixels] #access, #stage:not([data-machine=pixels]) #workbench');
    stats.capturedAtEnd = canvas?.hasPointerCapture(event.pointerId);
    stats.cursorAtEnd = canvas?.style.cursor;
  });
  const print = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
    if (['本位', '进位', 'Sum', 'Carry'].includes(text)) stats.labels.push(text);
    return print.call(this, text, ...args);
  };
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    if (this.id === 'stage' && options?.pseudoElement === '::after') stats.wins++;
    return animate.call(this, frames, options);
  };
}

function layout(width, height, screen) {
  const issues = [];
  const stage = document.querySelector('#stage');
  const canvas = stage.querySelector('canvas');
  const grid = screen === 'pixels';
  const r = stage.getBoundingClientRect();
  if (width !== innerWidth || height !== innerHeight) issues.push('unexpected viewport');
  if (stage.dataset.machine !== screen || stage.dataset.view !== '3d') issues.push('wrong scene');
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) issues.push('horizontal overflow');
  if (r.height < .6 * height - .5 || r.width < width * .93 || r.top < 0 || r.bottom > height)
    issues.push('stage size ' + JSON.stringify(r));
  if (grid) {
    const editor = stage.querySelector('#access');
    const box = editor.getBoundingClientRect();
    if (canvas.checkVisibility() || Math.abs(box.height - box.width) > 1 ||
        getComputedStyle(editor).touchAction !== 'none') issues.push('pixel editor not flat and square');
    if (editor.querySelectorAll('.current-row').length !== 8) issues.push('wrong row highlight');
  }
  if (getComputedStyle(canvas).touchAction !== 'none') issues.push('canvas can scroll');
  if (canvas.width > r.width * 2 + 2 || canvas.height > r.height * 2 + 2 || canvas.width < 200)
    issues.push('wrong pixel ratio');
  if (Math.abs(canvas.width / r.width - canvas.height / r.height) > .01) issues.push('stretched canvas');
  if (document.querySelector('main p, main article, dialog[open]')) issues.push('reading clutter');
  const boxes = [];
  for (const el of document.querySelectorAll('.mast button, #home, #tools button, #dock button, #guide, #hint, output:not(#tape)')) {
    const rect = el.getBoundingClientRect();
    const name = el.dataset.act || el.id || el.textContent;
    if (rect.left < -.5 || rect.right > width + .5 || rect.top < 0 || rect.bottom > height + 1)
      issues.push(name + ' offscreen');
    if (el.clientWidth + 1 < el.scrollWidth || el.clientHeight + 1 < el.scrollHeight)
      issues.push(name + ' clipped');
    if (el.matches('button,a') && (rect.width < 31 || rect.height < 31)) issues.push(name + ' too small');
    for (const other of boxes) {
      if (Math.min(rect.right, other.rect.right) - Math.max(rect.left, other.rect.left) > 1 &&
          Math.min(rect.bottom, other.rect.bottom) - Math.max(rect.top, other.rect.top) > 1)
        issues.push(name + ' overlaps ' + other.name);
    }
    boxes.push({ name, rect });
  }
  for (const el of document.querySelectorAll('[data-hit]:enabled')) {
    const box = el.getBoundingClientRect();
    const min = grid ? 39 : 20;
    if (box.width < min || box.height < min || box.top < r.top || box.bottom > r.bottom ||
        box.left < r.left || box.right > r.right ||
        document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) !== (grid ? el : canvas))
      issues.push(el.dataset.hit + ' unreachable');
  }
  return issues;
}

// Sample the composited result, including the studio floor. An idle renderer
// doesn't retain its drawing buffer after the browser composites the frame.
async function sampleImage(encoded) {
  const image = new Image();
  image.src = 'data:image/png;base64,' + encoded;
  await image.decode();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, 100, 100);
  const pixels = ctx.getImageData(0, 0, 100, 100).data;
  let wood = 0, paper = 0, starts = 100, ends = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = pixels.subarray(i, i + 3);
    if (r > 232 && g > 222 && b > 201) paper++;
    if (r - b > 48 && r > g && g < 204) {
      wood++;
      starts = Math.min(starts, i / 4 % 100);
      ends = Math.max(ends, i / 4 % 100);
    }
  }
  return { wood, paper, extent: ends - starts };
}

// Advance real models between frames without depending on the GPU's speed.
async function checkMotions(portrait) {
  const { Bench } = await import('/cs/bench.js');
  const { gates } = await import('/cs/circuits.js');
  const { search } = await import('/cs/cabinet.js');
  const { abacus, card, turing } = await import('/cs/origins.js');
  const { transistor, signal } = await import('/cs/silicon.js');
  const { chip } = await import('/cs/chip.js');
  const { boot, race } = await import('/cs/machine.js');
  const dispose = bench => {
    const live = new Set();
    bench.root.traverse(obj => {
      const { geometry, material } = obj;
      if (obj.isInstancedMesh) live.add(obj);
      for (const asset of [geometry, material, material?.map]) if (asset) live.add(asset);
    });
    for (const asset of live) asset.addEventListener('dispose', () => live.delete(asset));
    bench.dispose();
    if (live.size) throw Error('Undisposed assets: ' + [...live].map(asset => asset.type));
    if (bench.cache.size) throw Error('Retained geometry cache');
  };

  const logic = new Bench(portrait, { gate: 'and', inputs: [0, 0], outputs: [0] });
  gates(logic);
  const gears = [];
  logic.root.traverse(mesh => {
    if (mesh.geometry?.type === 'ExtrudeGeometry') gears.push(mesh.parent);
  });
  logic.state.inputs[0] = 1;
  logic.sync('input');
  logic.motions.get('relay').move(.45);
  const angle = gears[0].rotation.z;
  logic.state.inputs[0] = 0;
  logic.sync('input');
  logic.motions.get('relay').move(0);
  if (!angle || gears[0].rotation.z !== angle) throw Error('Interrupted relay snapped back');
  dispose(logic);

  const frame = new Bench(portrait, { digits: [0, 0, 0, 0] });
  abacus(frame);
  const bead = frame.handles[0].parent.children.find(mesh => mesh.geometry?.type === 'LatheGeometry').geometry;
  bead.computeBoundingBox();
  if (Math.abs(bead.boundingBox.max.x - (portrait ? .636 : 1)) > .001) throw Error('Wrong bead width');
  dispose(frame);

  const cabinet = new Bench(portrait, { hunt: CSCore.search(16) });
  search(cabinet);
  const tokens = cabinet.root.children.filter(obj => obj.geometry?.type === 'ExtrudeGeometry');
  cabinet.state.hunt = CSCore.narrow(cabinet.state.hunt, 15, 1);
  cabinet.sync('guess');
  cabinet.update(performance.now() + 200);
  if (tokens.length !== 2 || !tokens.every(obj => obj.visible)) throw Error('Missing last miss or prize');
  cabinet.state.hunt = CSCore.search(16);
  cabinet.sync('restart');
  if (cabinet.update(performance.now() + 400) || tokens.some(obj => obj.visible))
    throw Error('Cabinet motion survived restart');
  dispose(cabinet);

  const reader = new Bench(portrait, { card: [31, 0, 0, 0], feed: 0 });
  card(reader);
  reader.state.feed = 1;
  reader.sync('feed');
  reader.update(performance.now() + 200);
  reader.state.feed = 0;
  reader.sync('pattern');
  if (reader.update(performance.now() + 300)) throw Error('Lever motion survived card change');
  dispose(reader);

  const state = { tape: CSCore.machine('inc', '11111') };
  const machine = new Bench(portrait, state, () => {
    state.tape = CSCore.step(state.tape);
    machine.sync('step');
  });
  const labels = [], counterFaces = [];
  const label = machine.label.bind(machine);
  machine.label = (parent, text, ...args) => {
    const mesh = label(parent, text, ...args);
    if (text === '0' || text === '1') labels.push({ mesh, text });
    if (typeof text === 'number') counterFaces.push({ mesh, text });
    return mesh;
  };
  const visibleText = faces => faces.filter(({ mesh }) => mesh.visible).map(({ text }) => text).join('');
  turing(machine);
  machine.dispatch('step');
  machine.dispatch('step');
  if (visibleText(labels) !== '11110') throw Error('Skipped write on rapid step');
  const { position, userData } = machine.handles.find(handle => handle.userData.action === 'step');
  const grip = angle => ({ moved: true, local: { x: position.x + Math.cos(angle), y: position.y + Math.sin(angle) } });
  const crank = [...machine.motions.keys()].find(obj => obj.rotation.z);
  const origin = crank.rotation.z;
  userData.start(grip(0));
  userData.drag(grip(1));
  machine.update(performance.now() + 700);
  userData.drag(grip(1.1));
  if (Math.abs(crank.rotation.z - origin - .1) > .001) throw Error('Crank jumped after a moving grab');
  userData.end({}, true);
  userData.start(grip(0));
  for (let i = 1; i <= 5; i++) userData.drag(grip(i * Math.PI / 2));
  userData.end({}, false);
  const from = crank.rotation.z;
  machine.update(performance.now() + 300);
  if (crank.rotation.z <= from) throw Error('Crank reversed after winding past a full turn');
  while (!state.tape.halted) machine.dispatch('step');
  machine.update(performance.now() + 700);
  if (visibleText(labels) !== '100000') throw Error('Missing carry beyond the five input cells');
  state.tape = { ...state.tape, steps: 100 };
  machine.sync('step');
  machine.update(performance.now() + 700);
  if (visibleText(counterFaces) !== '99') throw Error('Counter overflow');
  dispose(machine);

  for (const [build, state] of [
    [transistor, { voltage: 1 }], [signal, { signal: 8, received: '1000' }],
    [chip, { zoom: 'whole', sum: CSCore.chipTrace(3, 5) }],
    [boot, { screen: 'smiley' }], [race, { task: 'paint', race: CSCore.race('paint', 300) }],
  ]) {
    const bench = new Bench(portrait, state);
    build(bench);
    bench.update(performance.now());
    if (build === chip) {
      state.zoom = 'array';
      bench.sync('zoom');
      bench.update(performance.now() + 900);
      if (bench.focus.zoom <= 4) throw Error('Missing macro focus');
      state.zoom = 'whole';
      bench.sync('zoom');
      bench.update(performance.now() + 900);
      if (bench.focus.zoom !== 1) throw Error('Chip did not close');
    }
    dispose(bench);
  }
}

async function exercise(send, unused, base, mobile) {
  const { click, evaluate, navigate, wait } = controls(send);
  const [width, height] = mobile ? [390, 844] : [1366, 900];
  const act = id => click('[data-act="' + id + '"]');
  const count = selector => evaluate(`document.querySelectorAll('${selector}').length`);
  const text = selector => evaluate(`document.querySelector('${selector}').textContent.trim()`);
  const view = async (screen, w = width, h = height) => {
    // wait also checks all captured console, page, network and HTTP errors.
    await wait('document.fonts.status === "loaded" && document.readyState === "complete"');
    const issues = await evaluate(`(${layout})(${w},${h},'${screen}')`);
    assert.deepEqual(issues, [], w + 'px ' + screen + ': ' + issues.join(', '));
    if (await evaluate('document.documentElement.lang === "en"'))
      assert.doesNotMatch(await evaluate('document.querySelector("main").innerText'), /[一-鿿]/);
  };
  const resize = (width, height, deviceScaleFactor = 1) =>
    send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor });
  const center = action => evaluate(`(() => {
    const el = document.querySelector('${action === 'gate' ? '#workbench' : `[data-hit="${action}"]`}');
    const r = el.getBoundingClientRect();
    const x = r.left + r.width/2, y = r.top + r.height/2;
    if (document.elementFromPoint(x,y) !== (el.dataset.hit?.startsWith('draw:') ? el : document.querySelector('#workbench'))) throw Error('Missed target');
    return {x,y};
  })()`);
  async function gesture(action, destination, { cancel = false, beforeRelease } = {}) {
    const start = await center(action);
    const points = [start];
    if (typeof destination === 'string') points.push(await center(destination));
    else if (destination) points.push({ x: start.x, y: start.y + destination });
    for (let i = 0; i <= points.length; i++) {
      const up = i === points.length;
      if (up && beforeRelease) await beforeRelease();
      if (mobile) {
        await send('Input.dispatchTouchEvent', {
          type: up ? (cancel ? 'touchCancel' : 'touchEnd') : i ? 'touchMove' : 'touchStart',
          touchPoints: up ? [] : [points[i]],
        });
      } else {
        if (up && cancel) await evaluate('document.querySelector("canvas").releasePointerCapture(stats.pointer)');
        await send('Input.dispatchMouseEvent', {
          type: up ? 'mouseReleased' : i ? 'mouseMoved' : 'mousePressed',
          ...(points[i] || points.at(-1)), button: 'left', buttons: up ? 0 : 1, clickCount: 1,
        });
      }
      if (!i) await wait(`stats.end === null && document.querySelector("${action.startsWith('draw:') ? '#access' : '#workbench'}").hasPointerCapture(stats.pointer)`);
    }
    // DevTools can acknowledge touchCancel before the DOM receives it.
    // Inspect capture as the same event bubbles past the canvas handler.
    await wait(`stats.end === "${mobile && cancel ? 'pointercancel' : 'pointerup'}"`);
    assert.equal(await evaluate('stats.capturedAtEnd'), false);
    assert.notEqual(await evaluate('stats.cursorAtEnd'), 'grabbing');
    assert.equal(await evaluate('scrollY'), 0);
  }
  async function key(key, code, windowsVirtualKeyCode) {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode });
  }
  const focus = selector => evaluate(`document.querySelector('${selector}').focus()`);
  const space = () => key(' ', 'Space', 32);
  const screenPixels = async () => {
    const clip = await evaluate(`(() => {
      const { x, y, width, height } = document.querySelector('canvas').getBoundingClientRect();
      return { x, y, width, height, scale: .25 };
    })()`);
    const { data } = await send('Page.captureScreenshot', { format: 'png', clip });
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression: `(${sampleImage})('${data}')`, returnByValue: true, awaitPromise: true,
    });
    assert(!exceptionDetails, exceptionDetails?.exception?.description);
    return result.value;
  };
  const init = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + monitor + ')()' });
  await send('Storage.clearDataForOrigin', { origin: base, storageTypes: 'all' });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-color-scheme', value: 'dark' },
    { name: 'prefers-reduced-motion', value: 'no-preference' },
  ] });
  await resize(width, height);
  const url = base + '/cs/index.html';
  if (mobile) {
    await navigate(base + '/?lang=en');
    await wait('document.querySelector(\'a.card[href="/cs/index.html?lang=en"]\') && document.documentElement.lang === "en"');
    await click('a.card[href="/cs/index.html?lang=en"]');
  } else await navigate(url + '?lang=zh');
  await wait('document.querySelector("#stage")?.dataset.view === "3d" && stats.draws > 0', 350);
  assert.equal(await evaluate('document.documentElement.lang'), mobile ? 'en' : 'zh-CN');
  assert.equal(await count('[data-lab]'), 7);
  assert.equal(await count('[data-mode]'), 2);
  assert.equal(await count('a#home[href="' + (mobile ? '/?lang=en' : '/') + '"]'), 1);
  assert.equal(await text('h1'), mobile ? 'Computing' : '计算机原理');
  assert.equal(await count('#guide[aria-expanded=false]'), 1);
  assert.equal(await count('#library[open]'), 0);
  assert.equal(await count('#library details'), 8);
  assert.equal(await count('#library details[open]'), 0);
  assert.equal(await evaluate('document.querySelector("#library").checkVisibility()'), false);
  assert.equal(await count('#live-status[aria-live=polite][aria-atomic=true]'), 1);
  assert.equal(await evaluate('getComputedStyle(document.body).backgroundColor'), 'rgb(251, 248, 240)');
  assert.equal(await evaluate('stats.audio'), 0);
  assert.equal(await text('#decimal'), '21');
  assert.equal(await text('#binary'), '010101');
  assert.equal(await count('[data-bit]'), 6);
  assert(await evaluate('!!document.querySelector("canvas").getContext("webgl2")'));
  assert(await evaluate('performance.getEntriesByType("resource").some(x => new URL(x.name).pathname === "/shared/three/three.module.js")'));
  await view('lamps');
  const pixels = await screenPixels();
  assert(pixels.wood > 1550 && pixels.paper > 1400 && pixels.extent > (mobile ? 76 : 58), JSON.stringify(pixels));

  await gesture('bit:16', 35);
  await wait('document.querySelector("#decimal").textContent === "5"');
  assert.equal(await evaluate('stats.audio'), 1);
  await wait('stats.tones > 0');
  const clickTones = await evaluate('stats.tones');
  await gesture('bit:8');
  await wait('document.querySelector(".target").dataset.solved === "true"');
  assert.equal(await text('#decimal'), '13');
  assert.equal(await text('#binary'), '001101');
  assert.match(await text('#live-status'), /答对|matched/);
  assert.equal(await evaluate('stats.wins'), 1);
  assert(await evaluate('stats.tones') > 2 * clickTones, 'win adds a chord to the switch sound');
  await act('next');
  assert.equal(await text('.target'), '42');
  assert.equal(await text('#decimal'), '0');
  await click('#sound');
  assert.equal(await count('#sound[aria-pressed=false]'), 1);
  const muted = await evaluate('stats.tones');
  await focus('[data-bit="32"]');
  await space();
  assert.equal(await evaluate('document.activeElement.dataset.bit'), '32');
  await act('bit:8');
  await act('bit:2');
  assert.equal(await text('#decimal'), '42');
  assert.equal(await evaluate('stats.tones'), muted);
  await click('#sound');
  assert.equal(await count('#sound[aria-pressed=true]'), 1);
  await act('reset');
  assert.equal(await text('#binary'), '000000');

  const { textures, buffers } = await evaluate('stats');
  await act('mode:pixels');
  await view('pixels');
  assert(await evaluate(`stats.textures > ${textures} && stats.buffers > ${buffers}`));
  const idleDraws = await evaluate('stats.draws');
  assert.equal(await count('[data-hit^="draw:"]'), 64);
  assert.equal(await text('#byte'), '01100110');
  for (const [name, bits] of [['smiley', '00111100'], ['rocket', '00011000'], ['clear', '00000000']]) {
    await act('picture:' + name);
    assert.equal(await text('#byte'), bits);
  }
  await gesture('draw:0', 'draw:7');
  await wait('document.querySelector("#byte").textContent === "11111111"');
  await gesture('draw:7', 'draw:4');
  await wait('document.querySelector("#byte").textContent === "11110000"');
  await focus('[data-hit="draw:62"]');
  await key('ArrowRight', 'ArrowRight', 39);
  await space();
  assert.equal(await evaluate('document.activeElement.dataset.hit'), 'draw:63');
  assert.equal(await text('#byte'), '00000001');
  assert.match(await text('#live-status'), /第 8 行|Row 8/);
  await act('picture:heart');
  assert.equal(await text('#byte'), '01100110');
  assert.equal(await evaluate('stats.draws'), idleDraws, 'no WebGL draws during pixel editing');
  console.log(width, 'switchboard, audio, puzzle, touch/mouse painting and keyboard passed');

  await act('lab:gates');
  await view('gates');
  assert.equal(await count('[data-gate]'), 5);
  await gesture('input:0');
  await wait('document.querySelector("#gate-result").textContent === "1 AND 0 = 0"');
  await gesture('gate', 'input:0');
  assert.equal(await text('#gate-result'), '1 AND 0 = 0');
  await gesture('gate');
  assert.equal(await text('#gate-result'), '1 OR 0 = 1');
  await act('gate:not');
  assert.equal(await count('[data-input]'), 1);
  assert.equal(await text('#gate-result'), 'NOT 1 = 0');
  await act('gate:xor');
  assert.equal(await text('#gate-result'), '1 XOR 0 = 1');
  await gesture('input:1');
  await wait('document.querySelector("#gate-result").textContent === "1 XOR 1 = 0"');
  await act('gate:half');
  assert.equal(await text('#gate-result'), '1 + 1 = 10');
  assert.deepEqual(await evaluate('stats.labels.slice(-2)'), mobile ? ['Sum', 'Carry'] : ['本位', '进位']);
  await act('input:0');
  await click(mobile ? '[data-lang=zh]' : '[data-lang=en]');
  assert.deepEqual(await evaluate('stats.labels.slice(-2)'), mobile ? ['本位', '进位'] : ['Sum', 'Carry']);
  assert.equal(await text('#gate-result'), '0 + 1 = 01');
  await view('gates');

  await act('lab:origins');
  await view('abacus');
  assert.equal(await count('[data-era]'), 3);
  assert.equal(await count('[data-hit^="bead:"]'), 20);
  await gesture('bead:19', -65, { cancel: true });
  assert.equal(await text('#abacus-value'), '0');
  // Releasing a bead beyond the canvas cancels the stroke.
  if (!mobile) {
    await gesture('bead:19', -25000);
    assert.equal(await text('#abacus-value'), '0');
  }
  // Collapse only the canvas so the host's ResizeObserver cannot cancel for us.
  const dimension = mobile ? 'height' : 'width';
  await gesture('bead:0', 0, { beforeRelease: async () => {
    await evaluate(`document.querySelector("canvas").style.${dimension} = "0px"`);
    assert.equal(await evaluate(`document.querySelector("canvas").getBoundingClientRect().${dimension}`), 0);
  } });
  await evaluate(`document.querySelector("canvas").style.${dimension} = ""`);
  assert.equal(await text('#abacus-value'), '0');
  await gesture('bead:0');
  await wait('document.querySelector("#abacus-value").textContent === "5000"');
  await gesture('bead:19', -65);
  await wait('document.querySelector("#abacus-value").textContent === "5004"');
  await focus('[data-hit="bead:17"]');
  await space();
  assert.equal(await text('#abacus-value'), '5001');
  await act('reset');
  assert.equal(await text('#abacus-value'), '0');

  await gesture('bead:0', 35, { beforeRelease: async () => {
    assert(await evaluate('document.querySelector("canvas").hasPointerCapture(stats.pointer)'));
    await act('era:card');
    assert(await evaluate('!document.querySelector("canvas").hasPointerCapture(stats.pointer)'));
  } });
  await view('card');
  await act('pattern:diamond');
  assert.equal(await count('[data-hit^="punch:"][aria-pressed=true]'), 8);
  await act('pattern:clear');
  await gesture('punch:0');
  await gesture('punch:19');
  await wait('document.querySelectorAll(\'[data-hit^="punch:"][aria-pressed=true]\').length === 2');
  await gesture('feed', 45);
  await wait('document.querySelector("#pins").dataset.row === "4" && !document.querySelector("[data-act=feed]").disabled');
  assert.equal(await evaluate('document.querySelector("#pins").dataset.bits'), '10000 00000 00000 00001');
  await act('pattern:heart');
  assert.equal(await count('[data-hit^="punch:"][aria-pressed=true]'), 11);

  await act('era:turing');
  await view('turing');
  await gesture('step', 38, { cancel: true });
  assert.equal(await count('#tape[data-steps="0"]'), 1);
  assert.equal(await text('#tape'), '___10110___');
  await gesture('step', 38);
  await wait('document.querySelector("#tape").dataset.steps === "1"');
  assert.equal(await text('#tape'), '___00110___');
  await click(mobile ? '[data-lang=en]' : '[data-lang=zh]');
  assert.equal(await text('#tape'), '___00110___');
  await act('play');
  await wait('document.querySelector("#tape").dataset.state === "halt"', 300);
  assert.equal(await text('#tape'), '___01001___');
  assert.equal(await count('[data-act=play]:disabled, [data-act=step]:disabled'), 2);
  await act('program:inc');
  assert.equal(await text('#tape'), '___10111___');
  await act('step');
  assert.equal(await text('#tape'), '___10110___');
  await act('play');
  await wait('document.querySelector("#tape").dataset.state === "halt"', 300);
  assert.equal(await text('#tape'), '___11000___');
  await act('rewind');
  await act('play');
  await act('play');
  assert.equal(await count('[data-act=step]:enabled'), 1);
  console.log(width, 'gates, half-adder, abacus, punch-card reader and tape passed');

  await act('lab:search');
  await view('search');
  assert.equal(await count('[data-hit^="guess:"]:enabled'), 16);
  const restart = door => evaluate(`(() => {
    const random = Math.random;
    try {
      Math.random = () => (${door} - .5) / 16;
      document.querySelector('[data-act=restart]').click();
    } finally { Math.random = random; }
  })()`);
  await restart(11);
  await gesture('guess:8');
  await wait('document.querySelector("#range").dataset.low === "9"');
  await click(mobile ? '[data-lang=zh]' : '[data-lang=en]');
  assert.match(await text('#range'), /↑/);
  assert.equal(await count('[data-hit^="guess:"]:disabled'), 8);
  await gesture('guess:12');
  await wait('document.querySelector("#range").dataset.high === "11"');
  assert.match(await text('#range'), /↓/);
  assert.equal(await count('[data-hit^="guess:"]:enabled'), 3);
  await act('middle');
  assert.equal(await count('#range[data-found=true][data-low="11"]'), 1);
  assert.match(await text('#turns'), /3 步找到|3 steps!/);
  await restart(16);
  for (let step = 0; step < 4; step++) await act('middle');
  assert.equal(await count('#range[data-found=true][data-low="16"]'), 1);
  assert.match(await text('#turns'), /4 步找到|4 steps!/);
  await restart(6);
  await gesture('guess:6');
  await wait('document.querySelector("#range").dataset.found === "true"');
  assert.equal(await text('#range'), '6');
  await act('restart');
  assert.equal(await count('[data-hit^="guess:"]:enabled'), 16);

  const benchWidth = mobile ? width : 1280, benchHeight = mobile ? height : 800;
  const inspect = name => view(name, benchWidth, benchHeight);
  if (!mobile) await resize(benchWidth, benchHeight);
  await act('lab:silicon');
  await inspect('transistor');
  await gesture('voltage', -50);
  assert.equal(await count('[data-hit=voltage][aria-pressed=true]'), 1);
  await focus('[data-hit=voltage]');
  await space();
  assert.equal(await count('[data-act=voltage][aria-pressed=false]'), 1);
  await act('silicon:signal');
  await inspect('signal');
  assert.equal(await text('#meter'), '8 = 1000');
  await gesture('pulse:4');
  assert.equal(await text('#meter'), '12 = 1100');
  for (const [n, word] of [[5, '0101'], [12, '1100'], [15, '1111'], [8, '1000']]) {
    await act('preset:' + n);
    assert.equal(await text('#meter'), n + ' = ' + word);
  }
  await gesture('send');
  await wait('document.querySelector("#meter").dataset.received === "1000"');
  assert.equal(await text('#meter'), '8 = 1000');

  // Wait for the camera to settle before targeting small parts below the lid.
  const settle = () => send('Runtime.evaluate', {
    expression: 'new Promise(done => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 810))',
    awaitPromise: true,
  });
  await act('lab:chip');
  await inspect('chip');
  await gesture('zoom:blocks', -58);
  await settle();
  await inspect('chip');
  for (const block of ['cu', 'registers', 'alu', 'cache']) {
    await gesture('block:' + block);
    assert.equal(await count('[data-hit="block:' + block + '"][aria-pressed=true]'), 1);
  }
  await focus('[data-hit="block:array"]');
  await space();
  await settle();
  assert.equal(await count('[data-zoom=array][aria-pressed=true]'), 1);
  assert.equal(await evaluate('document.activeElement.dataset.hit'), 'zoom:blocks');
  await inspect('chip');
  await act('run');
  await wait('document.querySelector("#meter").textContent === "8 = 1000"');
  await act('sum:4');
  await act('run');
  await wait('document.querySelector("#meter").textContent === "9 = 1001"');
  await act('sum:2');
  await act('run');
  await act('zoom:whole');
  assert.equal(await count('[data-zoom=whole][aria-pressed=true]'), 1);
  console.log(benchWidth, 'gate, signal, chip zoom and register pipeline passed');

  await act('lab:machine');
  await inspect('boot');
  assert.equal(await count('[data-hit=key]:disabled'), 1);
  for (const part of ['disk', 'ram', 'cpu', 'screen']) {
    await gesture('part:' + part);
    assert.equal(await count('[data-hit="part:' + part + '"][aria-pressed=true]'), 1);
  }
  await gesture('power');
  await wait('document.querySelector("#meter").dataset.picture === "smiley"');
  await inspect('boot');
  await gesture('key');
  await wait('document.querySelector("#meter").dataset.picture === "heart"');
  await gesture('mouse');
  await wait('document.querySelector("#meter").dataset.picture === "smiley"');
  await act('power');
  assert.equal(await count('[data-act=key]:disabled'), 1);
  await act('computer:race');
  await inspect('race');
  await gesture('race');
  await wait('document.querySelector("#meter").dataset.winner === "gpu"');
  await wait('document.querySelector("#meter").dataset.done === "true"');
  assert.match(await text('#meter'), /CPU 64\/64\s+★ GPU 64\/64/);
  await act('task:chain');
  await focus('[data-hit=race]');
  await space();
  await wait('document.querySelector("#meter").dataset.winner === "cpu"');
  await wait('document.querySelector("#meter").dataset.done === "true"');
  assert.match(await text('#meter'), /★ CPU 16\/16\s+GPU 16\/16/);
  await inspect('race');
  if (!mobile) await resize(width, height);
  console.log(benchWidth, 'boot, keystroke and both race winners passed');

  await act('lab:binary');
  await act('mode:lamps');
  await act('bit:4');
  for (const lang of ['zh', 'en']) {
    await click('[data-lang=' + lang + ']');
    assert.equal(await evaluate('new URL(location.href).searchParams.get("lang")'), lang);
    assert.equal(await text('#decimal'), '4');
    assert.equal(await text('#guide'), lang === 'zh' ? '共读' : 'Guide');
    await view('lamps');
    await focus('#guide');
    await space();
    // The drawer's opening transform moves the articles even at maximum scroll.
    await wait('document.querySelector("#library[open]")?.getAnimations().length === 0');
    assert.equal(await count('#library details'), 8);
    assert.equal(await count('#library article'), 8);
    assert.equal(await count('#reading-3 h3'), 8);
    assert.equal(await count('#reading-4 a[href^="https://"]'), 5);
    assert.equal(await evaluate(`CSReading.library.every((article,i) => {
      const el = document.querySelector('#reading-' + i);
      const idx = document.documentElement.lang === 'en' ? 1 : 0;
      return el.querySelector('summary').textContent.includes(article.title[idx]) &&
        article.sections.every((section,j) => el.querySelectorAll('p')[j].textContent === section.body[idx]);
    })`), true);
    for (let i = 0; i < 8; i++) {
      if (!await count('#reading-' + i + '[open]')) await click('#reading-' + i + ' summary');
    }
    assert.equal(await count('#library details[open]'), 8);
    assert(await evaluate('document.querySelector("#library").scrollWidth <= document.querySelector("#library").clientWidth'));
    assert(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'));
    await evaluate('document.querySelector("#library").scrollTop = document.querySelector("#library").scrollHeight');
    const other = lang === 'en' ? 'zh' : 'en';
    await click('#library [data-lang=' + other + ']');
    assert.equal(await count('#library details[open]'), 8);
    assert(await evaluate(`CSReading.library.every((article,i) =>
      document.querySelector('#reading-' + i + ' summary').textContent.includes(article.title[${other === 'en' ? 1 : 0}]))`));
    const gap = await evaluate(`(() => {
      const library = document.querySelector('#library');
      return library.scrollHeight - library.clientHeight - library.scrollTop;
    })()`);
    assert(Math.abs(gap) < 2, `${width}px ${lang} to ${other} left the library ${gap}px from the bottom`);
    assert(await evaluate('document.querySelector("#reading-7").getBoundingClientRect().top < innerHeight'),
      `${width}px ${lang} to ${other} left the last article below the viewport`);
    await click('#library [data-lang=' + lang + ']');
    if (lang === 'en') await key('Escape', 'Escape', 27);
    else await click('#close');
    await wait('!document.querySelector("#library").open && document.querySelector("#guide").ariaExpanded === "false"');
    assert(await evaluate('document.activeElement.id === "guide"'));
  }
  if (!mobile) {
    await click('#guide');
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, x: 10, y: height - 30, button: 'left', clickCount: 1 });
    }
    await wait('!document.querySelector("#library").open && document.querySelector("#guide").ariaExpanded === "false"');
    await resize(390, 844, 3);
    await wait('document.querySelector("canvas").width <= 780 && document.querySelector("canvas").height > 500');
    await view('lamps', 390, 844);
    await gesture('bit:32');
    await wait('document.querySelector("#decimal").textContent === "36"');
    await resize(width, height);
    await wait('document.querySelector("canvas").width >= 1366');
    await view('lamps');
  }
  await wait('document.querySelector("canvas").getContext("webgl2").getError() === 0');
  assert(await evaluate('performance.getEntriesByType("resource").every(r => new URL(r.name).origin === location.origin)'));
  console.log(width, 'cabinet, eight bilingual articles and layout passed', pixels);

  // A navigation can stop after beforeunload without any matching pageshow.
  const before = Number(await text('#decimal'));
  await evaluate(`window.oldGL = document.querySelector("canvas").getContext("webgl2");
    dispatchEvent(new Event("beforeunload", { cancelable: true }))`);
  assert(await evaluate('!oldGL.isContextLost() && stats.closed === 0'));
  await gesture('bit:1');
  const decimal = await text('#decimal');
  assert.equal(decimal, String(before ^ 1));
  await click('#sound');
  await evaluate(`dispatchEvent(new PageTransitionEvent("pagehide", { persisted: ${mobile} }))`);
  await wait('oldGL.isContextLost() && stats.closed === 1 && stats.created === stats.buffers');
  const { exceptionDetails } = await send('Runtime.evaluate', {
    expression: `(${checkMotions})(${mobile})`, awaitPromise: true,
  });
  assert(!exceptionDetails, exceptionDetails?.exception?.description);
  console.log(width, 'interrupted animations, carry and asset disposal passed');
  if (mobile) {
    await evaluate('dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))');
    await wait('document.querySelector("#stage").dataset.view === "3d" && !document.querySelector("canvas").getContext("webgl2").isContextLost()', 350);
    await view('lamps');
    assert.equal(await text('#decimal'), decimal);
    await gesture('bit:1');
    assert.equal(await text('#decimal'), String(before));
    await evaluate('document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()');
    await wait('document.querySelector("#stage").dataset.view === "fallback" && stats.buffers === stats.created');
    await click('[data-hit="bit:1"]');
    assert.equal(await text('#decimal'), decimal);
  } else {
    await evaluate('dispatchEvent(new PageTransitionEvent("pagehide"))');
    assert.equal(await evaluate('stats.closed'), 1);
  }

  const fallback = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (${mobile} && type.startsWith('webgl')) throw new Error('WebGL blocked');
      return type.startsWith('webgl') ? null : original.call(this, type, ...args);
    };` });
  await navigate(url + '?lang=en');
  await wait('!window.oldGL && document.querySelector("#stage")?.dataset.view === "fallback"');
  assert.equal(await count('#sound[aria-pressed=false]'), 1);
  await focus('[data-hit="bit:1"]');
  await space();
  assert.equal(await evaluate('stats.audio'), 0);
  const physical = id => click('[data-hit="' + id + '"]');
  assert.equal(await text('#decimal'), '20');
  await act('mode:pixels');
  await act('picture:clear');
  await physical('draw:0');
  assert.equal(await text('#byte'), '10000000');
  await act('lab:gates');
  await act('gate:half');
  await physical('input:0');
  await physical('input:1');
  assert.equal(await text('#gate-result'), '1 + 1 = 10');
  await act('lab:origins');
  await physical('bead:15');
  assert.equal(await text('#abacus-value'), '5');
  await act('era:card');
  await act('pattern:clear');
  await physical('punch:3');
  await physical('feed');
  assert.equal(await text('#pins'), '00010');
  await evaluate('window.preset = document.querySelector("[data-act=\\"pattern:heart\\"]")');
  await evaluate('Object.defineProperty(document, "activeElement", { value: null, configurable: true })');
  await wait('Number(document.querySelector("#pins").dataset.row) >= 2');
  await evaluate('delete document.activeElement');
  assert(await evaluate('preset.isConnected'));
  await act('era:turing');
  await physical('step');
  assert.equal(await text('#fallback'), '___00110___');
  assert.equal(await text('#fallback mark'), '0');
  assert.equal(await evaluate('document.querySelector("#fallback").dataset.status'), 'Step 1');
  await act('play');
  await evaluate('window.pauseButton = document.querySelector("[data-act=play]")');
  await wait('Number(document.querySelector("#tape").dataset.steps) >= 2');
  assert(await evaluate('pauseButton.isConnected'));
  await act('play');
  await act('rewind');
  await act('play');
  await act('lab:search');
  await restart(7);
  await physical('guess:7');
  assert.equal(await text('#range'), '7');
  await new Promise(resolve => setTimeout(resolve, 750));
  await act('lab:origins');
  assert.equal(await count('#tape[data-steps="0"]'), 1);
  assert.equal(await count('[data-act=step]:enabled'), 1);
  await act('era:card');
  assert.equal(await count('#pins[data-row="0"]'), 1);
  assert.equal(await count('[data-hit^="punch:"]:enabled'), 20);
  await act('lab:silicon');
  await physical('voltage');
  assert.equal(await text('#meter'), 'Conducting');
  await act('silicon:signal');
  await physical('pulse:8');
  assert.equal(await text('#meter'), '0 = 0000');
  await physical('send');
  await wait('document.querySelector("#meter").dataset.received === "0"');
  await act('preset:5');
  assert.equal(await text('#meter'), '5 = 0101');
  await act('lab:chip');
  await physical('zoom:blocks');
  await physical('block:alu');
  assert.match(await text('#meter'), /ALU/);
  await act('run');
  await wait('document.querySelector("#meter").dataset.step === "registers"');
  await act('lab:machine');
  await physical('power');
  await wait('document.querySelector("#meter").dataset.step === "disk"');
  await physical('power');
  await act('computer:race');
  await physical('race');
  await wait('document.querySelector("#meter").dataset.winner === "gpu"');
  await act('task:chain');
  assert.equal(await count('#meter[data-winner=""][data-done=false]'), 1);
  await act('computer:boot');
  assert.equal(await count('[data-hit=key]:disabled'), 1);
  await wait('document.documentElement.scrollWidth <= innerWidth');
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: init.identifier });
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: fallback.identifier });
  console.log(width, 'non-WebGL fallback passed');
}

run(exercise, 45000).catch(error => { console.error(error); process.exitCode = 1; });
