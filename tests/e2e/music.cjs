// node tests/e2e/music.cjs [--mobile|--desktop]
'use strict';
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Observe real browser sources and envelopes without replacing the audio graph.
function observe() {
  const sound = window.sound = {
    contexts: 0, active: 0, starts: 0, buffers: 0, pitches: [], peak: 0, events: [], flashes: [],
  };
  const sources = new WeakMap();
  // A scheduled oscillator can still expose its default .value at start().
  const scheduled = new WeakMap();
  const setValue = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (value, time) {
    scheduled.set(this, value);
    return setValue.call(this, value, time);
  };
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    if (this.matches('.key')) sound.flashes.push({ note: Number(this.dataset.note), time: sound.context?.currentTime });
    return animate.apply(this, args);
  };
  document.addEventListener('pointerdown', e => {
    window.lastPointer = e.pointerId;
    window.pointerStart = { x: e.clientX, y: e.clientY };
  }, true);
  document.addEventListener('pointercancel', e => { window.canceledPointer = e.pointerId; }, true);
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  const fillRect = CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) {
    if (this.canvas.parentElement?.id === 'plot' && this.fillStyle === '#9e531a') {
      this.canvas.stem = { x, y, w, h };
    }
    return fillRect.apply(this, arguments);
  };
  CanvasRenderingContext2D.prototype.drawImage = function (image, x, y, w, h) {
    // The textured tops give us the actual fallback rectangles, independent
    // of the camera, hit-test code, and perspective of the 3D slats.
    if (this.canvas.parentElement?.id === 'marimba' && h > w) {
      const bars = this.canvas.tops ??= [];
      bars.push({ x, y, w, h });
      if (bars.length > 8) bars.shift();
    }
    return drawImage.apply(this, arguments);
  };
  window.draws = 0;
  const draw = WebGL2RenderingContext.prototype.drawElements;
  WebGL2RenderingContext.prototype.drawElements = function (...args) {
    window.draws++;
    return draw.apply(this, args);
  };
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      super(...args);
      sound.contexts++;
      sound.context = this;
    }
    createGain() {
      const node = super.createGain();
      if (!sound.master) {
        const analyser = this.createAnalyser();
        node.connect(analyser);
        const samples = new Float32Array(analyser.fftSize);
        setInterval(() => {
          analyser.getFloatTimeDomainData(samples);
          sound.peak = Math.max(sound.peak, ...samples);
        }, 30);
        sound.master = node.gain;
      }
      sound.lastGain = node.gain;
      return node;
    }
  };
  for (const proto of [OscillatorNode.prototype, AudioBufferSourceNode.prototype]) {
    const original = proto.start;
    proto.start = function (...args) {
      const record = { start: args[0] };
      sources.set(this, record);
      sound.events.push(record);
      sound.active++;
      sound.starts++;
      if (this instanceof AudioBufferSourceNode) sound.buffers++;
      else {
        record.hz = scheduled.get(this.frequency) ?? this.frequency.value;
        sound.pitches.push(this.frequency.value);
      }
      this.addEventListener('ended', () => sound.active--);
      return original.apply(this, args);
    };
    const stop = proto.stop;
    proto.stop = function (time) {
      const record = sources.get(this);
      if (record) record.stop = time;
      sound.lastStop = time;
      return stop.call(this, time);
    };
  }
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective, e.blockedURI));
}

function simulateFailure() {
  const failure = new URLSearchParams(location.search).get('fail');
  if (failure === 'missingAudio') window.AudioContext = undefined;
  if (failure === 'deniedAudio') {
    window.AudioContext = class { constructor() { throw new Error('Audio denied'); } };
  }
  if (failure === 'brokenGraph') {
    window.AudioContext = class extends AudioContext {
      createPeriodicWave() { throw new Error('Audio graph unavailable'); }
    };
  }
  const get = HTMLCanvasElement.prototype.getContext;
  if (failure === 'link') {
    const proto = WebGL2RenderingContext.prototype;
    const parameter = proto.getProgramParameter;
    proto.getProgramParameter = function (program, name) {
      if (name === this.LINK_STATUS) {
        window.rejectedLink = true;
        return false;
      }
      return parameter.call(this, program, name);
    };
    return;
  }
  if (failure === 'render') {
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawElements;
    proto.drawElements = function () {
      proto.drawElements = draw;
      window.rejectedFrame = true;
      throw new Error('First draw rejected');
    };
    return;
  }
  if (failure === 'hidden') Object.defineProperty(document, 'hidden', { configurable: true, value: true });
  delete CanvasRenderingContext2D.prototype.roundRect;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    if (failure === 'none' || (failure === 'reject' && type.startsWith('webgl'))) {
      throw new Error('Context denied');
    }
    return type.startsWith('webgl') ? null : get.call(this, type, ...args);
  };
}

// Read the actual painted marker inside a bar, or the percussion highlights
// in the four corners. A stationary reduced-motion frame must keep them.
function cueVisible(index) {
  const c = document.querySelector('#marimba canvas');
  const { x, y, h } = c.tops[index];
  const dpr = c.width / c.clientWidth;
  const pixel = c.getContext('2d').getImageData((x + 3) * dpr, (y + h / 2) * dpr, 1, 1).data;
  return pixel[0] === 255 && pixel[1] === 247 && pixel[2] === 179;
}

function strikesVisible() {
  const c = document.querySelector('#wheel canvas');
  const { width, height } = c;
  const { data } = c.getContext('2d').getImageData(0, 0, width, height);
  const corners = [false, false, false, false];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] === 255 && data[i+1] === 245 && data[i+2] === 172) {
      const row = i / 4 >= width * height / 2 ? 2 : 0;
      corners[row + Number(i / 4 % width >= width / 2)] = true;
    }
  }
  return corners;
}

// Drive the existing graph and Three scene at 60 Hz. The real context stays
// suspended while its exposed clock simulates a 60 ms unlock delay.
function playbackFrames({ Scene, Vector3 }) {
  const ctx = sound.context;
  const base = ctx.currentTime, start = performance.now();
  const { requestAnimationFrame, cancelAnimationFrame } = window;
  const original = Scene.prototype.onBeforeRender;
  const pending = new Map();
  const results = {};
  let id = 0, time = 0, unlock;
  function frame() {
    time += 1000 / 60;
    for (const [key, fn] of [...pending]) {
      if (pending.delete(key)) fn(start + time);
    }
  }
  try {
    window.requestAnimationFrame = fn => { pending.set(++id, fn); return id; };
    window.cancelAnimationFrame = key => pending.delete(key);
    performance.now = () => start + time;
    ctx.resume = () => Promise.resolve();
    Object.defineProperties(ctx, {
      state: { configurable: true, get: () => time < unlock ? 'suspended' : 'running' },
      currentTime: { configurable: true, get: () => base + Math.max(0, time - unlock) / 1000 },
    });
    for (const lab of ['xylophone', 'rhythm']) {
      const marimba = lab === 'xylophone';
      document.querySelector('[data-lab=' + lab + ']').click();
      if (!marimba) document.querySelector('[data-groove=march]').click();
      const frames = [];
      const struck = () => marimba ? sound.flashes.length : !!document.querySelector('#rings .current');
      Scene.prototype.onBeforeRender = function () {
        if (!struck()) return;
        // Compare the felt sphere with the top of Do or the kick drum skin
        // in world coordinates at the instant WebGL actually draws them.
        const heads = [];
        let surface;
        this.traverse(obj => {
          if (!obj.isMesh) return;
          const { radius, radiusTop, height } = obj.geometry.parameters;
          const pos = obj.getWorldPosition(new Vector3());
          if (marimba ? obj.name === '1' : radiusTop === .695 && pos.x < 0) surface = pos.y + height / 2;
          if (marimba ? radius === .35 : radius === .207 && pos.x < 0 && pos.z < 0) heads.push(pos.y - radius);
        });
        frames.push({ time, gap: Math.min(...heads) - surface });
      };
      sound.events.length = sound.flashes.length = 0;
      unlock = time + 60;
      document.querySelector(marimba ? '#listen' : '#play-rhythm').click();
      frame(); frame(); frame();
      const early = !!struck();
      frame(); frame();
      const beforeOnset = !!struck();
      frame(); // 100 ms, the first frame after the 85 ms onset
      const firstFrame = time;
      frame();
      results[lab] = { early, beforeOnset, firstFrame, frames, sources: structuredClone(sound.events) };
      Scene.prototype.onBeforeRender = original;
      document.querySelector('#stop').click();
    }
  } finally {
    Scene.prototype.onBeforeRender = original;
    Object.assign(window, { requestAnimationFrame, cancelAnimationFrame });
    delete performance.now;
    delete ctx.resume;
    delete ctx.state;
    delete ctx.currentTime;
  }
  return results;
}

function issues(fallback) {
  const errors = [];
  if (document.documentElement.scrollWidth > innerWidth) errors.push('horizontal overflow');
  const lab = document.querySelector('article:not([hidden])');
  const instrument = lab.querySelector('.instrument').getBoundingClientRect();
  const canvas = lab.querySelector('.stage canvas');
  const stage = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio, 2);
  if (Math.abs(canvas.width - stage.width * dpr) >= 1 ||
      Math.abs(canvas.height - stage.height * dpr) >= 1) errors.push('incorrect canvas DPR');
  if (fallback ? !canvas.getContext('2d') : !canvas.getContext('webgl2') || !window.draws) {
    errors.push('missing instrument renderer');
  } else if (!fallback && lab.id === 'xylophone') {
    // The canvas touches the controls. Check the actual instrument inside it,
    // ignoring translucent shadows and the glow around a sounding bar.
    const gl = canvas.getContext('webgl2');
    const { width, height } = canvas;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] < 235) continue;
      const x = (i >> 2) % width, y = Math.floor((i >> 2) / width);
      if (Math.min(x, width - 1 - x) < 8 * dpr || Math.min(y, height - 1 - y) < 12 * dpr) {
        errors.push('marimba too close to the stage edge at ' + [x, y]);
        break;
      }
    }
  }
  if (document.documentElement.lang === 'en') {
    const labels = [...document.querySelectorAll('[aria-label]')].filter(el => !el.closest('[hidden]'))
      .map(el => el.ariaLabel);
    if (/[一-鿿]/.test(document.body.innerText + labels.join(' '))) errors.push('Chinese label in English');
  }
  const panel = lab.querySelector('.panel').getBoundingClientRect();
  const details = lab.querySelector('details');
  if (innerWidth === 390 && (instrument.top > 180 || instrument.height < 330 || stage.top > 180 || stage.height < 330)) {
    errors.push('phone instrument starts too low or is too small');
  }
  if (Math.max(instrument.bottom, panel.bottom) > innerHeight) errors.push('play controls below the fold');
  if (lab.querySelectorAll('details').length !== 1 || details.open ||
      details.getBoundingClientRect().top < Math.max(instrument.bottom, panel.bottom)) {
    errors.push('expected one closed disclosure below the controls');
  }
  if (Array.from(lab.querySelectorAll('p')).some(p => p.checkVisibility())) errors.push('visible prose');
  for (const target of document.querySelectorAll('button, [role=button], input, select, a, summary')) {
    if (target.closest('[hidden]')) continue;
    const box = target.getBoundingClientRect();
    if (box.width < 44 || box.height < 44 || box.x < 0 || box.right > innerWidth + .5) {
      errors.push((target.id || target.textContent || target.getAttribute('aria-label')) +
        ' has invalid bounds ' + [box.x, box.width, box.height]);
    }
    if (target.dataset.track) {
      // Every peg has a full-size numbered pad, even on a phone. Check
      // the actual contact perimeter, including near its neighbours.
      for (let i = 0; i < 24; i++) {
        const angle = Math.PI * i / 12;
        const x = box.x + box.width / 2 + 22 * Math.cos(angle);
        const y = box.y + box.height / 2 + 22 * Math.sin(angle);
        if (document.elementFromPoint(x, y) !== target) {
          errors.push('small hit area for ' + target.getAttribute('aria-label'));
          break;
        }
      }
    }
  }
  return errors;
}

async function music(send, site, www, mobile) {
  if (process.argv.includes(mobile ? '--desktop' : '--mobile')) return;
  const { navigate, evaluate, wait, click } = controls(send);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + observe + ')()' });
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride',
    { width, height, mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const layout = async (label, fallback = false) => {
    await evaluate('scrollTo(0,0)');
    await wait('document.fonts.status === "loaded" && document.querySelector("article:not([hidden]) .stage canvas")');
    await wait(`(() => {
      const canvas = document.querySelector('.stage canvas');
      return canvas.width === Math.floor(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    })()`);
    const problems = await evaluate('[...(' + inspectText + ')(), ...(' + issues + ')(' + fallback + ')]');
    assert.deepEqual(problems, [], label + ' ' + problems.join(', '));
  };
  const content = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').textContent');
  const learn = async (lab, lang) => {
    const selector = '#' + lab + ' details';
    const summary = selector + ' summary';
    assert.equal((await content(summary)).trim(), lang === 'en' ? 'Learn more' : '小知识');
    await click(summary);
    assert.ok(await evaluate(`document.querySelector('${selector}').open && document.querySelector('${summary} svg').checkVisibility()`));
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('${selector} h3')].map(h => h.innerText)`),
      lang === 'en' ? ['The math in the music', 'What is this good for?'] : ['音乐里的数学', '这能用来干嘛？']);
    assert.ok(await evaluate(`[...document.querySelectorAll('${selector} p')].filter(p =>
      p.checkVisibility() && p.innerText.length > 10 && /[一-鿿]/.test(p.innerText) === ${lang === 'zh'}).length === 2`));
    assert.deepEqual(await evaluate('(' + inspectText + ')()'), []);
    await click(summary);
  };
  const labels = () => evaluate('[...document.querySelectorAll(".key")].map(key => key.getAttribute("aria-label"))');
  const polygons = () => evaluate(`['drum','block'].map(track =>
    JSON.parse(document.querySelector('#wheel').dataset.polygons)[track])`);
  const raisedSteps = () => evaluate(`[...document.querySelectorAll('#rings [aria-pressed=true]')]
    .map(pad => Number(pad.textContent))`);
  const handle = key => evaluate(`(() => {
    const el = document.querySelector('article:not([hidden]) .stage');
    const [x,y] = JSON.parse(el.dataset.handles)[${JSON.stringify(key)}];
    const rect = el.getBoundingClientRect();
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) throw Error('Part outside stage');
    return { x: x + rect.left, y: y + rect.top };
  })()`);
  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const frame = () => send('Runtime.evaluate', { awaitPromise: true,
    expression: 'new Promise(resolve => requestAnimationFrame(() => resolve(true)))' });
  const selectedRing = async track => {
    await click('[data-voice=' + track + ']');
    if (!mobile) return;
    await outerRing(track);
  };
  const outerRing = async track => {
    await wait(`(() => {
      const stage = document.querySelector('#wheel');
      const points = JSON.parse(stage.dataset.handles);
      return ['drum','snare','block','chime'].every(name => points[name + '0'][1] >= points['${track}0'][1]);
    })()`);
    const distances = await evaluate(`(() => {
      const points = JSON.parse(document.querySelector('#wheel').dataset.handles);
      const count = document.querySelectorAll('#rings button').length;
      return Array.from({length: count}, (_, i) => {
        const [x, y] = points['${track}' + i], [u, v] = points['${track}' + (i+1) % count];
        return Math.hypot(u-x, v-y);
      });
    })()`);
    assert.ok(Math.min(...distances) >= 44, track + ' pegs too close together');
  };
  const touch = (type, touchPoints) => send('Input.dispatchTouchEvent', { type, touchPoints });
  const pointer = (action, pos) => mobile
    ? touch({ down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[action], action === 'up' ? [] : [pos])
    : send('Input.dispatchMouseEvent', {
      type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[action],
      ...pos, button: 'left', buttons: action === 'up' ? 0 : 1, clickCount: 1,
    });
  const center = selector => evaluate(`(() => {
    const el = document.querySelector('${selector}');
    el.scrollIntoView({block:'center', behavior:'instant'});
    const r = el.getBoundingClientRect();
    return {x:r.x + r.width/2, y:r.y + r.height/2};
  })()`);
  async function gesture(first, last) {
    const pos = input => typeof input === 'string' ? center(input) : input;
    const start = await pos(first);
    const end = last ? await pos(last) : start;
    await pointer('down', start);
    if (last) {
      await pointer('move', end);
      // Release at rest. Chrome can treat an instant lift as a fling and consume the next tap.
      if (mobile) await delay(150);
    }
    await pointer('up', end);
  }
  const stop = async () => {
    await click('#stop');
    await wait('sound.active === 0');
  };
  // These taps target a peg that moves to the outside after release. Give
  // the next touch a known interval inside the 800 ms repeat window, even
  // when painting the expanded ring stalls the DevTools round trip.
  async function tapPeg(point, timestamp) {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point], timestamp });
    const released = Date.now() / 1000;
    await pointer('up', point);
    return released + .1;
  }
  const repeatTapOrDrag = async () => {
    await click('[data-groove=eight]');
    for (const drag of [false, true]) {
      await click('#clear');
      await selectedRing('drum');
      const snare = await handle('snare2');
      const timestamp = await tapPeg(snare);
      await outerRing('snare');
      assert.deepEqual(await raisedSteps(), [3]);
      const kick = await handle('drum2'), next = await handle('drum3');
      assert.ok(Math.hypot(kick.x - snare.x, kick.y - snare.y) <= 12, 'Kick 3 is inside the repeat tap radius');
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [kick], timestamp });
      assert.equal(await content('#snare-fraction'), '1/8', 'a possible repeat waits for release');
      assert.equal(await content('#drum-fraction'), '0/8');
      if (drag) await pointer('move', next);
      await pointer('up', drag ? next : kick);
      assert.equal(await content('#snare-fraction'), drag ? '1/8' : '0/8', 'only a repeat tap undoes Snare 3');
      assert.equal(await content('#drum-fraction'), drag ? '2/8' : '0/8');
      assert.deepEqual(await raisedSteps(), drag ? [3,4] : [], 'a drag paints from the visible Kick 3');
    }
  };
  // Chrome can filter small touch moves. Measure from the actual press
  // so viewport scaling doesn't push a 12 px move beyond the tolerance.
  const driftAroundPeg = () => evaluate(`(() => {
    const canvas = document.querySelector('#wheel canvas');
    for (const [dx, dy] of [[8, 2], [12, 0], [-12, 0]]) {
      canvas.dispatchEvent(new PointerEvent('pointermove', {
        pointerId: lastPointer, pointerType: 'touch', clientX: pointerStart.x + dx, clientY: pointerStart.y + dy,
      }));
    }
  })()`);
  const offCenterSnareDrag = async offset => {
    await click('[data-groove=eight]');
    await click('#clear');
    await selectedRing('drum');
    const [first, second, third] = await Promise.all(['snare0','snare1','snare2'].map(handle));
    first.y += offset;
    for (const erase of [false, true]) {
      await pointer('down', first);
      await driftAroundPeg();
      assert.equal(await evaluate('document.querySelector("#rings").className'), 'snare');
      assert.deepEqual(await raisedSteps(), erase ? [1,2,3] : [], 'drift within 12 px only selects Snare');
      await pointer('move', second);
      await pointer('move', third);
      await pointer('up', third);
      await outerRing('snare');
      assert.deepEqual(await raisedSteps(), erase ? [] : [1,2,3], 'drag includes the off-center first peg');
      assert.deepEqual(await evaluate(`[...document.querySelectorAll('.legend b')].map(el => el.textContent)`),
        ['0/8', erase ? '0/8' : '3/8', '0/8', '0/8'], 'the drag stays on Snare');
      if (!erase) await selectedRing('drum');
    }
  };
  const innerRingDrift = async () => {
    await click('[data-groove=cross]');
    for (const drag of [false, true]) {
      await click('#clear');
      await selectedRing('drum');
      const start = await handle('chime0'), end = await handle('chime2');
      await pointer('down', start);
      await driftAroundPeg();
      assert.deepEqual(await raisedSteps(), [1], 'drift inside a tap edits only Chime 1');
      if (drag) await pointer('move', end);
      await pointer('up', drag ? end : start);
      await outerRing('chime');
      assert.deepEqual(await raisedSteps(), drag ? [1,2,3] : [1], 'painting starts at the original contact');
    }
    await click('#clear');
  };
  const stringPadding = async () => {
    // Measure two points on the resting wire using the midpoint at two
    // lengths. The orthographic projection keeps the quarters collinear.
    await click('[data-length="1"]');
    const mid = await handle('string');
    await click('[data-length="8"]');
    const quarter = await handle('string');
    await click('[data-length="1"]');
    const far = { x: 2 * mid.x - quarter.x, y: 2 * mid.y - quarter.y };
    for (const [point, dy] of [[quarter, 18], [quarter, -22], [far, -18], [far, 22]]) {
      await click('#play-waves');
      assert.equal((await content('#play-waves')).trim(), 'Pause');
      await gesture({ x: point.x, y: point.y + dy });
      assert.equal((await content('#play-waves')).trim(), 'Play', 'pluck at x=' + point.x + ', offset ' + dy);
    }
  };
  const singleRowPaths = async selector => {
    const canvas = selector === '#marimba';
    const position = note => canvas ? handle(note) : center('[data-note="' + note + '"]');
    const first = await position(1), last = await position(8);
    const { right, top } = await evaluate(`(() => {
      const { right, top } = document.querySelector('${selector}').getBoundingClientRect();
      return { right, top };
    })()`);
    const above = top - 6;
    for (const [path, notes] of [
      [[{ x: canvas ? right - 1 : right + 4, y: first.y }], [1,2,3,4,5,6,7,8]],
      [[{ x: first.x, y: above }, { x: last.x, y: above }, last], [1,8]],
    ]) {
      await evaluate('sound.flashes.length = 0');
      await pointer('down', first);
      for (const point of path) await pointer('move', point);
      await pointer('up', path.at(-1));
      await wait('sound.flashes.at(-1)?.note === 8');
      assert.deepEqual(await evaluate('sound.flashes.map(f => f.note)'), notes, selector + ' follows the finger path');
    }
  };
  // Capture the frame inside the pointer event, before CDP round trips
  // or a slow software renderer can outlast the short highlight.
  const silentPluck = async () => {
    await stop();
    // Closing the explanation can resize the stage. Let ResizeObserver and
    // the reduced-motion media query settle before saving the idle pixels.
    await frame();
    await frame();
    await evaluate(`(() => {
      const canvas = document.querySelector('#plot canvas');
      const idle = canvas.toDataURL();
      window.pluckFrame = {};
      window.addEventListener('pointerdown', () => queueMicrotask(() => {
        pluckFrame.lit = canvas.toDataURL() !== idle;
        setTimeout(() => { pluckFrame.restored = canvas.toDataURL() === idle; }, 450);
      }), { once: true });
    })()`);
    await gesture(await handle('string'));
    await wait('window.pluckFrame.restored !== undefined');
    assert.deepEqual(await evaluate('pluckFrame'), { lit: true, restored: true }, 'stationary muted pluck feedback');
    assert.equal(await evaluate('sound.active'), 0);
  };
  await size(mobile ? 390 : 1440, mobile ? 844 : 900);
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await navigate(www + '/music/index.html?lang=zh');
  await wait('document.querySelectorAll(".key").length === 8');
  await layout('landing');
  assert.equal(await evaluate('document.querySelector("h1").innerText.trim()'), '音乐与节拍');
  assert.equal((await handle(1)).y, (await handle(8)).y, 'one level swipe reaches every wooden bar');
  assert.equal(await evaluate('sound.contexts'), 0);
  assert.ok(await evaluate(`performance.getEntriesByType('resource').some(r =>
    new URL(r.name).pathname === '/shared/three/three.module.js' && new URL(r.name).origin === location.origin)`));
  assert.ok(await evaluate(`(() => {
    const gl = document.querySelector('#marimba canvas').getContext('webgl2');
    const pixel = new Uint8Array(4);
    gl.readPixels(gl.drawingBufferWidth / 2, gl.drawingBufferHeight / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return pixel[3] > 0;
  })()`));
  await learn('xylophone', 'zh');
  assert.equal((await labels()).at(-1), '高音 Do');
  await click('#mute');
  assert.equal(await evaluate('sound.contexts'), 0);
  await gesture(await handle(5));
  assert.equal(await evaluate('sound.contexts'), 0, 'muted 3D taps must not allocate an audio context');
  assert.equal(await evaluate('sound.starts'), 0);
  assert.equal(await content('#ratio'), 'Sol = 3:2');
  assert.equal(await content('#count'), '0 / 42');
  if (mobile) {
    const bars = await Promise.all(Array.from({length: 8}, (_, i) => handle(i + 1)));
    assert.ok(bars.every((p, i) => !i || p.x - bars[i-1].x >= 44), 'all eight bar centres are a finger-width apart');
    const [, , a, b] = bars;
    await gesture({ x: a.x + 22, y: a.y });
    assert.equal(await content('#ratio'), 'Mi = 5:4');
    await gesture({ x: b.x - 22, y: b.y });
    assert.equal(await content('#ratio'), 'Fa = 4:3');
    await gesture({ x: a.x + 18, y: a.y - 26 });
    assert.equal(await content('#ratio'), 'Mi = 5:4');
    await gesture({ x: b.x - 18, y: b.y + 26 });
    assert.equal(await content('#ratio'), 'Fa = 4:3');
  }
  // Sample both mallets on high Do at the top of the handle's return arc.
  await evaluate(`(() => {
    const high = document.querySelector('[data-note="8"]');
    const now = performance.now();
    performance.now = () => now;
    high.click();
    high.click();
  })()`);
  await frame(); // contact
  await evaluate('performance.now = ((now) => () => now + 155)(performance.now())');
  await frame();
  await layout('high Do rebound');
  await evaluate('delete performance.now');
  // Even a muted transport must animate without unlocking audio.
  await click('#listen');
  await wait('document.querySelector("#progress").value >= 1');
  await stop();
  assert.equal(await evaluate('sound.contexts'), 0);
  await wait('sound.active === 0');
  await click('#mute');
  assert.equal(await evaluate('document.querySelector("#mute").ariaPressed'), 'false');
  await gesture('[data-note="1"]');
  await wait('sound.context?.state === "running" && sound.master.value > 0 && sound.starts >= 4 && sound.peak > .001');
  assert.equal(await evaluate('sound.buffers'), 1, 'mallet attack');
  await click('#mute');
  await wait('sound.master.value === 0');
  await wait('sound.active === 0');
  await click('#mute');
  assert.match(await content('#vibration-hint'), /高音 Do/);
  await wait('document.querySelector("#progress").value === 1');
  await gesture('[data-note="1"]');
  assert.equal(await evaluate('document.querySelector(".key.cued").dataset.note'), '5');
  await evaluate('document.querySelector(".key.cued").focus()');
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : '',
    });
  }
  assert.equal(await content('#count'), '3 / 42');
  const focusedCue = selector => evaluate(`(() => {
    const el = document.querySelector('${selector}');
    el.focus();
    const style = getComputedStyle(el);
    return el.matches(':focus-visible') && style.outlineStyle === 'solid' && parseFloat(style.outlineWidth) >= 3 &&
      style.boxShadow.includes('inset') && !style.boxShadow.includes(style.outlineColor);
  })()`);
  assert.ok(await focusedCue('.key.cued'), 'a cued key retains an independent focus ring');
  assert.equal(await evaluate(`(() => {
    const before = sound.starts;
    for (const el of document.querySelectorAll('body, #listen, input, select')) {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: '8', bubbles: true }));
    }
    return sound.starts - before;
  })()`), 0, 'number keys leave unrelated controls alone');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: '8', code: 'Digit8', windowsVirtualKeyCode: 56 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: '8', code: 'Digit8', windowsVirtualKeyCode: 56 });
  assert.equal(await content('#ratio'), 'Do′ = 2:1');
  await click('#restart-song');
  assert.equal(await content('#count'), '0 / 42');
  // Hold the clock still to inspect a queued strike and simulate a browser
  // that denies resume until the first touch ends.
  await stop();
  await evaluate('sound.context.suspend()');
  await wait('sound.context.state === "suspended"');
  await evaluate(`sound.context.resume = () => Promise.reject(new Error('Waiting for pointerup'));
    window.addEventListener('pointerup', () => delete sound.context.resume, { capture: true, once: true })`);
  await click('#listen');
  assert.equal(await evaluate('sound.active'), 4, 'the first mallet is queued on the suspended clock');
  assert.equal(await evaluate('sound.lastGain.value'), 0);
  await click('#stop');
  assert.equal(await evaluate('sound.lastStop'), await evaluate('sound.context.currentTime'));
  const suspendedStarts = await evaluate('sound.events.length = sound.flashes.length = 0; sound.starts');
  const low = mobile ? await handle(1) : await center('[data-note="1"]');
  const high = mobile ? await handle(8) : await center('[data-note="8"]');
  await pointer('down', low);
  await pointer('move', high);
  await wait('sound.flashes.length === 8');
  assert.deepEqual(await evaluate('sound.flashes.map(f => f.note)'), [1,2,3,4,5,6,7,8]);
  assert.equal(await content('#pitch'), '523.3 Hz');
  await delay(480);
  assert.deepEqual(await evaluate('[sound.starts, sound.flashes.length]'), [suspendedStarts, 8],
    'the held sweep stays silent and still until release');
  await pointer('up', high);
  await wait('sound.context.state === "running" && sound.events.length >= 4');
  assert.equal(await evaluate('sound.starts'), suspendedStarts + 4, 'only the released mallet should sound');
  const release = await evaluate('({ flashes: sound.flashes, attack: sound.events[0] })');
  assert.equal(release.attack.hz.toFixed(1), '523.3', 'release sounds high Do');
  assert.equal(release.flashes.length, 9);
  assert.equal(release.flashes.at(-1).note, 8);
  assert.ok(Math.abs(release.flashes.at(-1).time - release.attack.start) < .02, 'high Do flashes at the audible attack');
  assert.equal(await content('#count'), '1 / 42');
  const firstSweep = await evaluate('sound.starts');
  await gesture(await handle('1'), await handle('8'));
  assert.equal(await evaluate('sound.starts'), firstSweep + 32, 'all eight bars on the 3D glissando');
  await wait('sound.master.value > 0');
  await wait('document.querySelector("#length").textContent === "71%"');
  assert.equal(await content('#length'), '71%');
  // Multiple jumps in a single task expose deadlines reset on pointermove.
  // Use an actual captured pointer and send the moves before any timers run.
  const glissando = async canvas => {
    const start = canvas ? await handle(1) : await center('[data-note="1"]');
    await evaluate('sound.events.length = sound.flashes.length = 0');
    await pointer('down', start);
    const immediate = await evaluate(`(() => {
      const surface = document.querySelector('${canvas ? '#marimba canvas' : '#keys'}');
      const stage = document.querySelector('#marimba');
      const bounds = stage.getBoundingClientRect();
      const handles = JSON.parse(stage.dataset.handles);
      for (const note of [6, 3, 8]) {
        const rect = document.querySelector('[data-note="' + note + '"]').getBoundingClientRect();
        const [x, y] = ${canvas} ? [bounds.x + handles[note][0], bounds.y + handles[note][1]] :
          [rect.x + rect.width / 2, rect.y + rect.height / 2];
        surface.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerId: lastPointer }));
      }
      return [sound.flashes.length, document.querySelector('#ratio').textContent];
    })()`);
    await pointer('up', start);
    const order = [1,2,3,4,5,6,5,4,3,4,5,6,7,8];
    assert.ok(immediate[0] < order.length && immediate[1] !== 'Do′ = 2:1', 'future flashes are deferred');
    await wait('sound.flashes.length >= ' + order.length);
    const { times, flashes } = await evaluate(`({
      times: sound.events.filter((_, i) => i % 4 === 0).map(e => e.start), flashes: sound.flashes,
    })`);
    assert.equal(times.length, order.length);
    assert.deepEqual(flashes.map(f => f.note), order, 'visual notes follow the sweep');
    assert.ok(times.every((t,i) => !i || t >= times[i-1] + .0139), 'onsets strictly increase across jumps');
    assert.ok(times.every((t,i) => flashes[i].time >= t - .012), 'no flash ahead of its note');
    assert.equal(await content('#ratio'), 'Do′ = 2:1');
  };
  await glissando(true);
  await glissando(false);
  await stop();
  if (mobile) {
    await singleRowPaths('#marimba');
    await singleRowPaths('#keys');
    await stop();
  }
  // A pre-existing, suspended audio clock must never stall a muted song.
  await click('#mute');
  await evaluate('sound.context.suspend()');
  await wait('sound.context.state === "suspended"');
  const frozen = await evaluate('sound.starts');
  await click('#listen');
  await wait('document.querySelector("#progress").value >= 2');
  assert.equal(await evaluate('sound.starts'), frozen);
  const progressed = await evaluate('document.querySelector("#progress").value');
  await click('#mute');
  await wait('sound.context.state === "running" && sound.starts > ' + frozen);
  await wait('document.querySelector("#progress").value > ' + progressed);
  await stop();
  await click('[data-song=tigers]');
  await gesture('#listen');
  await wait('document.querySelector("#progress").value >= 2');
  await stop();
  assert.equal(await content('#count'), '0 / 32');
  await gesture('[data-note="1"]');
  assert.doesNotMatch(await content('#vibration-hint'), /高音 Do|Do′/);
  await click('[data-lang=en]');
  assert.doesNotMatch(await content('#vibration-hint'), /High Do|Do′/);
  await click('[data-lang=zh]');
  await click('[data-song=jasmine]');
  await layout('folk song');
  await click('[data-scale=pentatonic]');
  assert.equal(await evaluate('document.querySelectorAll(".key").length'), 6);
  const before = await evaluate('sound.starts');
  await gesture('[data-note="1"]','[data-note="8"]');
  await wait('sound.starts >= ' + (before + 24));
  await wait('document.querySelector("#ratio").textContent === "Do′ = 2:1"');
  assert.equal(await content('#ratio'), 'Do′ = 2:1');
  assert.match(await content('#xylophone details #vibration-hint'), /七成那么长/);
  assert.equal((await labels()).at(-1), '高音 Do（高宫）');
  await click('[data-lang=en]');
  assert.match(await content('h1'), /Music/);
  assert.equal(await evaluate('localStorage.getItem("lucca-lang")'), 'en');
  await layout('pentatonic');
  await learn('xylophone', 'en');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".key small")].map(el => el.textContent)'),
    ['Gong','Shang','Jue','Zhi','Yu','High Gong']);
  assert.deepEqual(await labels(), ['Do (Gong)','Re (Shang)','Mi (Jue)','Sol (Zhi)','La (Yu)','High Do (High Gong)']);
  await click('[data-song=jasmine]');
  assert.deepEqual((await labels()).slice(0, 2), ['Low Sol (Low Zhi)', 'Low La (Low Yu)']);
  await layout('English pentatonic with low notes');
  await click('#listen');
  await wait('document.querySelector("#progress").value > 0');
  assert.equal(await evaluate('document.querySelector("#progress").max'), 67);
  await stop();
  await click('[data-lab=rhythm]');
  await layout('rhythm');
  const [north, east, south, west] = await Promise.all([0, 2, 4, 6].map(i => handle('drum' + i)));
  assert.ok(Math.abs(south.y - north.y - (east.x - west.x)) <= 1, 'equal steps form an undistorted circle');
  await learn('rhythm', 'en');
  assert.equal(await evaluate('document.querySelector("#wheel").getAttribute("role")'), 'group');
  assert.deepEqual(await polygons(), [3,8]);
  assert.equal(await content('#drum-fraction'), '3/8');
  await gesture(await handle('drum0'));
  assert.equal(await content('#drum-fraction'), '2/8');
  assert.match(await content('#rhythm details #unit'), /2\/8/);
  await selectedRing('block');
  await gesture('[data-track=block][data-index="0"]');
  assert.equal(await content('#block-fraction'), '7/8');
  assert.deepEqual(await polygons(), [2,7]);
  for (const [name, count] of [['snare',3],['chime',4]]) {
    const starts = await evaluate('sound.starts');
    assert.equal(await content('#' + name + '-fraction'), '0/8');
    await gesture(await handle(name + '2'));
    assert.equal(await content('#' + name + '-fraction'), '1/8');
    assert.equal(await evaluate('sound.starts'), starts + count);
    assert.equal(await evaluate(`document.querySelector('[data-track=${name}][data-index="2"]').ariaPressed`), 'true');
    if (mobile) await frame();
  }
  for (const n of [4,6,12]) {
    await click('[data-slices="' + n + '"]');
    assert.equal(await evaluate('Object.keys(JSON.parse(document.querySelector("#wheel").dataset.handles)).length'), 4*n);
    for (const track of ['drum','snare','block','chime']) {
      await selectedRing(track);
      assert.equal(await evaluate(`document.querySelectorAll("[data-track=${track}]").length`), n);
      await layout(track + ' ' + n + ' pads');
    }
    await layout(n + ' slices');
  }
  if (!mobile) {
    // Cross the layout breakpoint without changing the number of steps.
    // Keep the edited pattern and transport alive through both resizes.
    await motion('reduce');
    await click('[data-groove=cross]');
    await selectedRing('chime');
    await gesture('[data-track=chime][data-index="4"]');
    await click('#play-rhythm');
    await wait('document.querySelector("#rings .current") && Number(document.querySelector("#wheel").dataset.angle) > 0');
    await size(390, 844);
    await outerRing('chime');
    assert.deepEqual(await raisedSteps(), [5]);
    assert.deepEqual(await polygons(), [3,4]);
    const point = await handle('chime0');
    await gesture({ x: point.x + 11, y: point.y });
    assert.deepEqual(await raisedSteps(), [1,5], '11 px off centre still plays the first Chime peg after resize');
    assert.equal((await content('#play-rhythm')).trim(), 'Pause');
    const beat = await content('#rings .current');
    await wait('document.querySelector("#rings .current").textContent !== ' + JSON.stringify(beat));
    await size(1440, 900);
    await outerRing('drum');
    assert.equal(await evaluate('document.querySelector("#rings").className'), 'chime');
    assert.deepEqual(await raisedSteps(), [1,5]);
    await stop();
    await motion('no-preference');
  }
  if (mobile) {
    await click('#clear');
    await repeatTapOrDrag();
    await offCenterSnareDrag(6);
    await motion('reduce');
    await innerRingDrift();
    // Start on each physical row, including the unselected ones. At the
    // innermost row this offset is between Chime 1 and 2, so the first
    // contact should bring Chime forward without changing either beat.
    for (const track of ['drum', 'snare', 'block', 'chime']) {
      await selectedRing('drum');
      const point = await handle(track + '0');
      const starts = await evaluate('sound.starts');
      await gesture({ x: point.x + 10, y: point.y });
      await outerRing(track);
      assert.equal(await evaluate('document.querySelector("#rings").className'), track);
      if (track === 'chime') {
        assert.deepEqual(await raisedSteps(), [], 'ambiguous first tap only selects Chime');
        assert.equal(await evaluate('sound.starts'), starts, 'selection is silent');
        const expanded = await handle('chime0');
        await gesture({ x: expanded.x + 10, y: expanded.y });
      }
      assert.deepEqual(await raisedSteps(), [1], track + ' first beat, 10 px off centre');
      assert.deepEqual(await evaluate(`[...document.querySelectorAll('.legend b')].map(el => el.textContent).sort()`),
        ['0/12','0/12','0/12','1/12'], 'no other row changed');
      await click('#clear');
    }
    await selectedRing('drum');
    // A single straight move crosses Kick 2, whereas a diameter passes
    // through other instruments and must leave those rows alone.
    for (const [end, steps] of [[2, [1,2,3]], [6, [1,7]]]) {
      const starts = await evaluate('sound.starts');
      await gesture(await handle('drum0'), await handle('drum' + end));
      assert.deepEqual(await raisedSteps(), steps, 'paint only the crossed pegs');
      await gesture(await handle('drum' + end), await handle('drum0'));
      assert.deepEqual(await raisedSteps(), [], 'erase the crossed pegs in reverse');
      assert.equal(await evaluate('sound.starts'), starts + steps.length * 6, 'one kick per crossing in each direction');
    }
    const inner = await handle('chime0');
    const repeatAt = await tapPeg(inner);
    await outerRing('chime');
    assert.equal(await evaluate(`document.querySelector('[data-track=chime][data-index="0"]').ariaPressed`), 'true');
    await tapPeg({ x: inner.x + 10, y: inner.y }, repeatAt);
    assert.equal(await content('#chime-fraction'), '0/12', 'drift on a repeat tap undoes the original Chime beat');
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.legend b')].map(el => el.textContent)`),
      Array(4).fill('0/12'), 'the newly exposed peg under the finger stays unchanged');
    const raised = await handle('chime0');
    for (const dx of [-20, 20]) {
      await gesture({ x: raised.x + dx, y: raised.y });
      assert.equal(await evaluate(`document.querySelector('[data-track=chime][data-index="0"]').ariaPressed`), String(dx < 0));
    }
    assert.equal(await content('#chime-fraction'), '0/12');
    const peg = await handle('chime3'), adjacent = await handle('drum3');
    // Sample the four edges of a real 44 px contact. This includes the
    // inward edge and both neighbours along the most crowded 12-step row.
    for (const [dx, dy] of [[0,22], [0,-22], [-22,0], [22,0]]) {
      const p = await handle('chime3');
      const previous = await content('#chime-fraction');
      await gesture({ x: p.x + dx, y: p.y + dy });
      assert.equal(await content('#chime-fraction'), previous === '0/12' ? '1/12' : '0/12');
      assert.equal(await evaluate(`document.querySelector('[data-index="3"]').ariaPressed`), String(previous === '0/12'));
    }
    await motion('no-preference');
    await gesture({ x: (peg.x + adjacent.x) / 2 - 1, y: peg.y });
    assert.equal(await content('#chime-fraction'), '1/12', 'prefer the selected ring in the gap');
    assert.equal(await content('#drum-fraction'), '0/12');
    await gesture(adjacent);
    assert.equal(await content('#drum-fraction'), '1/12', 'a direct hit always selects that peg');
    await outerRing('drum');
    // A second finger switches the strip to another track mid-stroke.
    // Repeat with erase intent while the second track has empty pads.
    await click('#clear');
    for (const [step, count] of [[5,2], [7,0]]) {
      await selectedRing('drum');
      const start = { ...await center('[data-index="0"]'), id: 1 };
      const finish = { ...await center('[data-index="1"]'), id: 1 };
      const other = { ...await handle('chime' + step), id: 2 };
      await touch('touchStart', [start]);
      await touch('touchStart', [start, other]);
      await touch('touchMove', [finish, other]);
      await touch('touchEnd', []);
      assert.equal(await content('#drum-fraction'), count + '/12');
      assert.equal(await content('#chime-fraction'), (step === 5 ? 1 : 2) + '/12');
      assert.equal(await evaluate('document.querySelector("#rings").className'), 'chime');
    }
  }
  await click('[data-groove=march]');
  assert.equal(await content('#snare-fraction'), '0/8');
  assert.equal(await content('#chime-fraction'), '0/8');
  assert.deepEqual(await polygons(), [2,2]);
  await click('[data-groove=cross]');
  assert.equal(await content('#block-fraction'), '4/12');
  assert.deepEqual(await polygons(), [3,4]);
  const angle = 'Number(document.querySelector("#wheel").dataset.angle)';
  await motion('reduce');
  await gesture('#play-rhythm');
  await wait(angle + ' !== 0');
  assert.equal(await evaluate(angle + ' % 30'), 0, 'the hand snaps to one of twelve slices');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert.ok(await focusedCue('#rings .current'), 'a playing pad retains an independent focus ring');
  await motion('no-preference');
  await wait(angle + ' % 30 !== 0');
  await evaluate('const tempo = document.querySelector("#tempo"); tempo.value = 156; tempo.dispatchEvent(new Event("input"))');
  assert.equal(await content('#speed'), '156 BPM');
  await click('#play-rhythm');
  await wait('sound.active === 0');
  await click('#clear');
  assert.equal(await content('#drum-fraction'), '0/12');
  assert.deepEqual(await polygons(), [0,0]);
  await click('[data-voice=drum]');
  const pads = ['[data-track=drum][data-index="0"]', '[data-track=drum][data-index="1"]'];
  const taps = await evaluate('sound.starts');
  await gesture(...pads);
  assert.equal(await content('#drum-fraction'), '2/12');
  assert.equal(await evaluate('sound.starts'), taps + 6, 'one drum strike per painted slice');
  await gesture(...pads);
  assert.equal(await content('#drum-fraction'), '0/12');
  await click('[data-slices="8"]');
  const firstPad = '[data-index="0"]', lastPad = '[data-index="7"]';
  const strokes = await evaluate('sound.starts');
  await gesture(firstPad, lastPad);
  assert.deepEqual(await raisedSteps(), [1,2,3,4,5,6,7,8], 'a sparse swipe paints the entire strip');
  const onsets = await evaluate('sound.events.slice(-24).filter((_, i) => i % 3 === 0).map(e => e.start)');
  assert.ok(onsets.every((time, i) => !i || time - onsets[i-1] >= .016),
    'each painted pad gets a distinct percussion onset ' + onsets);
  await gesture(lastPad, firstPad);
  assert.deepEqual(await raisedSteps(), [], 'a sparse reverse swipe erases the entire strip');
  assert.equal(await evaluate('sound.starts'), strokes + 16 * 3, 'each crossed pad sounds once per stroke');
  await click('[data-groove=waltz]');
  assert.deepEqual(await polygons(), [0,2]);
  await click('#play-rhythm');
  await wait('sound.active > 0');
  await click('[data-lab=waves]');
  await wait('sound.active === 0');
  await layout('waves');
  assert.equal(await evaluate('document.querySelector("#plot").getAttribute("aria-describedby")'), 'trace-key wave-hint');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('#trace-key span')].map(el => {
    const sample = getComputedStyle(el, '::before');
    return [el.innerText, sample.borderTopStyle, sample.borderTopWidth];
  })`), [['A wave','solid','2px'], ['B wave','dashed','2px'], ['A+B combined','solid','4px']]);
  await learn('waves', 'en');
  await motion('reduce');
  await click('#mute');
  await silentPluck();
  await click('#mute');
  await motion('no-preference');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#rail button")].map(el => el.textContent)'),
    ['1/1','8/9','4/5','3/4','2/3','3/5','8/15','1/2']);
  const plucks = await evaluate('sound.starts');
  await gesture(await handle('string'));
  assert.equal(await evaluate('sound.starts'), plucks + 2);
  const bridge = await handle('bridge');
  const middle = await handle('string');
  if (!mobile) {
    // The cones sit about 30 px to either side of the initial grip, beyond
    // the ordinary 26 px padding and overlapping the string on the left.
    await motion('reduce');
    for (const dx of [-30, 30]) {
      const starts = await evaluate('sound.starts');
      const arrow = { x: bridge.x + dx, y: bridge.y + 3 };
      const end = { x: middle.x + dx, y: arrow.y };
      await pointer('down', arrow);
      assert.equal(await evaluate('sound.starts'), starts, 'pressing a bridge arrow must not pluck');
      await pointer('move', end);
      await pointer('up', end);
      assert.equal(await content('#freq-a'), '523.3 Hz', 'drag from arrow at offset ' + dx);
      await click('[data-length="1"]');
    }
    await motion('no-preference');
  }
  const beforeEdge = await evaluate('sound.starts');
  const edge = { x: bridge.x - 18, y: bridge.y + 19 };
  await pointer('down', edge);
  assert.equal(await evaluate('sound.starts'), beforeEdge, 'the padded grip beats the string hit volume');
  await evaluate('window.dispatchEvent(new Event("resize"))');
  await pointer('move', { x: middle.x - 18, y: edge.y });
  await pointer('up', { x: middle.x - 18, y: edge.y });
  assert.equal(await content('#freq-a'), '523.3 Hz');
  await wait(`document.querySelector('[data-length="8"]').ariaPressed === 'true'`);
  // Grab the moving fret 64 ms into a slide. The chrome surrounding the
  // grip overlaps the string hit volume, especially at phone scale.
  await motion('reduce');
  await click('[data-length="1"]');
  await frame();
  await motion('no-preference');
  await frame();
  await evaluate(`(() => {
    const start = performance.now();
    performance.now = () => start;
    document.querySelector('[data-length="8"]').click();
    performance.now = () => start + 64;
  })()`);
  await frame();
  const sliding = await handle('bridge');
  assert.equal(sliding.y, bridge.y, 'the bridge follows a horizontal drag');
  assert.ok(sliding.x > middle.x + 8 && sliding.x < bridge.x - 8, 'fret is still sliding');
  const beforeGrab = await evaluate('sound.starts');
  await gesture(sliding, { x: sliding.x + 4, y: sliding.y });
  assert.equal(await content('#freq-a'), '523.3 Hz');
  assert.equal(await evaluate('sound.starts'), beforeGrab, 'small movements during re-grab neither retune nor pluck');
  await evaluate('delete performance.now');

  // Resize the actual stage while Chrome owns an active pointer. Carry
  // the 3/4 stop over to the new projection without a pitch jump.
  await motion('reduce');
  await click('[data-length="1"]');
  await frame();
  const offset = { x: bridge.x - 7, y: bridge.y };
  const halfway = { ...offset, x: offset.x - (bridge.x - middle.x) / 2 };
  const captured = () => evaluate('document.querySelector(".stage canvas").hasPointerCapture(lastPointer)');
  const resizePlot = width => evaluate(`(() => {
    document.querySelector('#plot').style.width = '${width}';
    window.dispatchEvent(new Event('resize'));
  })()`);
  await pointer('down', offset);
  assert.ok(await captured());
  assert.equal(await evaluate('sound.starts'), beforeGrab + 2, 'pressing 7 px left of the grip does not pluck');
  await pointer('move', halfway);
  assert.equal(await content('#freq-a'), '348.8 Hz');
  await resizePlot('60%');
  assert.ok(await captured(), 'resizing does not discard pointer capture');
  const changed = await handle('bridge'), midpoint = await handle('string');
  const end = { ...halfway, x: halfway.x - (changed.x - midpoint.x) * 2 / 3 };
  await pointer('move', end);
  await pointer('up', end);
  assert.equal(await content('#freq-a'), '523.3 Hz', 'drag distance uses the resized rail');
  await resizePlot('');
  await pointer('down', await handle('bridge'));
  assert.ok(await captured());
  await click('[data-lab=xylophone]');
  assert.equal(await captured(), false, 'switching instruments releases the pointer');
  await pointer('up', end);
  await click('[data-lab=waves]');
  await click('[data-length="1"]');
  await motion('no-preference');
  for (const [mode, hz] of [[2,'523.3'], [3,'784.9'], [1,'261.6']]) {
    await click('[data-mode="' + mode + '"]');
    assert.equal(await content('#freq-a'), hz + ' Hz');
    assert.equal(await evaluate('sound.pitches.at(-2).toFixed(1)'), hz);
  }
  await click('[data-pair="1"]');
  assert.equal(await content('#wave-ratio'), '1:1');
  await click('[data-pair="8"]');
  await stop();
  if (mobile) {
    const pad = await center('[data-pair="5"]');
    const starts = await evaluate('sound.starts');
    await click('#waves summary'); // Give the page room to scroll.
    await touch('touchStart', [pad]);
    await touch('touchMove', [{ x: pad.x + 3, y: pad.y - 60 }]);
    await touch('touchMove', [{ x: pad.x + 4, y: pad.y - 120 }]);
    await touch('touchEnd', []);
    await wait('scrollY > 0');
    assert.match(await content('#wave-ratio'), /2:1/);
    assert.equal(await evaluate('sound.starts'), starts, 'scrolling over a pad stays silent');
    await click('#waves summary');
    const tap = await center('[data-pair="5"]');
    await touch('touchStart', [tap]);
    await touch('touchCancel', []);
    assert.equal(await evaluate('sound.starts'), starts, 'a canceled touch stays silent');
    await touch('touchStart', [tap]);
    assert.equal(await evaluate('sound.starts'), starts, 'a touch waits for a tap or horizontal drag');
    await touch('touchEnd', []);
    assert.match(await content('#wave-ratio'), /3:2/);
    assert.equal(await evaluate('sound.starts'), starts + 2, 'one preview on release');
  }
  const notes = await evaluate('sound.starts');
  await gesture('[data-pair="4"]', '[data-pair="3"]');
  assert.equal(await evaluate('sound.starts'), notes + 4, 'preview both intervals during a slide');
  assert.match(await content('#wave-ratio'), /5:4/);
  assert.equal((await content('#play-waves')).trim(), 'Play');
  await wait('sound.active === 0');
  await motion('reduce');
  await evaluate('sound.peak = 0');
  await gesture('#play-waves');
  await wait('sound.active === 2 && sound.peak > .001');
  await click('#mute');
  await wait('sound.master.value === 0 && sound.active === 2');
  await click('#mute');
  await wait('sound.master.value > 0 && sound.active === 2');
  const [draws, time] = await evaluate('[draws, sound.context.currentTime]');
  await wait('sound.context.currentTime > ' + (time + .12));
  assert.equal(await evaluate('draws'), draws, 'reduced motion keeps the plot still while audio plays');
  await motion('no-preference');
  await wait('draws > ' + (draws + 1));
  await click('[data-pair="5"]');
  assert.match(await content('#wave-ratio'), /3:2/);
  await click('[data-pair="2"]');
  assert.match(await content('#wave-ratio'), /9:8.*32\.7 Hz/);
  await layout('beating');
  await evaluate('const b = document.querySelector("#note-b"); b.value = "0"; b.dispatchEvent(new Event("change"))');
  await wait('sound.active === 1');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('#trace-key span:not([hidden])')].map(el => el.innerText)`), ['A wave']);
  await stop();
  assert.equal(await evaluate('sound.contexts'), 1);
  await click('[data-pair="8"]');
  await click('[data-lang=zh]');
  await layout('八度');
  assert.match(await content('#trace-key'), /A\+B 合成波/);
  await learn('waves', 'zh');
  await click('[data-lab=rhythm]');
  await layout('华尔兹');
  await learn('rhythm', 'zh');
  await click('[data-lab=xylophone]');
  await click('[data-song=star]');
  await click('[data-lang=en]');
  await layout('Twinkle');
  assert.deepEqual(await labels(), ['Do','Re','Mi','Fa','Sol','La','Si','High Do']);
  assert.doesNotMatch(await content('#keys'), /\p{Script=Han}/u);
  if (!mobile) {
    await stop();
    await evaluate('sound.context.suspend()');
    await wait('sound.context.state === "suspended"');
    const samples = await send('Runtime.evaluate', {
      expression: "import('/shared/three/three.module.js').then(" + playbackFrames + ")",
      awaitPromise: true, returnByValue: true,
    });
    assert.ok(!samples.exceptionDetails, samples.exceptionDetails?.exception?.description);
    for (const [lab, { early, beforeOnset, firstFrame, frames, sources }] of Object.entries(samples.result.value)) {
      assert.equal(early, false, lab + ' waits while the audio clock is suspended');
      assert.equal(beforeOnset, false, lab + ' waits for the scheduled onset after unlock');
      assert.equal(sources.length, lab === 'xylophone' ? 4 : 3);
      assert.ok(sources.every(s => s.stop > s.start), lab + ' retains every source of the first audible note');
      assert.equal(frames[0]?.time, firstFrame, lab + ' renders on the first due animation frame');
      assert.ok(Number.isFinite(frames[0].gap) && Math.abs(frames[0].gap) < 1e-6, lab + ' shows contact');
      assert.ok(frames[1]?.gap > .01, lab + ' rebounds after contact');
    }
    await evaluate('sound.context.resume()');
    await wait('sound.context.state === "running" && sound.active === 0');
    await size(1180,820);
    for (const lang of ['zh','en']) {
      await click('[data-lang=' + lang + ']');
      for (const lab of ['xylophone','rhythm','waves']) {
        await click('[data-lab=' + lab + ']');
        await layout('1180 ' + lang + ' ' + lab);
      }
    }
  } else {
    await motion('reduce');
    await click('#mute');
    for (const [width, height] of [[375,667], [320,568]]) {
      await size(width, height);
      await click('[data-lab=xylophone]');
      await click('[data-song=star]');
      await layout(width + ' marimba');
      const bars = await Promise.all(Array.from({ length: 8 }, (_, i) => handle(i + 1)));
      for (const [i, bar] of bars.entries()) {
        assert.ok(bars.slice(0, i).every(p => Math.hypot(p.x - bar.x, p.y - bar.y) >= 44),
          width + ' marimba spacing at bar ' + (i + 1));
        await gesture(bar);
        assert.equal(await evaluate('sound.flashes.at(-1).note'), i + 1);
      }
      if (width === 320) {
        const keyboard = await evaluate(`[...document.querySelectorAll('.key')].map(el => {
          const rect = el.getBoundingClientRect();
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        })`);
        for (const surface of [bars, keyboard]) {
          for (const order of [[1,5], [1,2,7,8], [4,3,2,1]]) {
            await evaluate('sound.flashes.length = 0');
            await gesture(surface[order[0]-1], surface[order.at(-1)-1]);
            await wait('sound.flashes.at(-1)?.note === ' + order.at(-1));
            assert.deepEqual(await evaluate('sound.flashes.map(f => f.note)'), order,
              (surface === bars ? 'wooden bars' : 'keyboard') + ' only plays the keys crossed');
          }
        }
      }
      await click('[data-song=jasmine]');
      await layout(width + ' pentatonic with low notes');
      await click('[data-lab=rhythm]');
      await offCenterSnareDrag(4);
      await click('[data-groove=eight]');
      await selectedRing('drum');
      await layout(width + ' eight-step wheel');
      for (let i = 0; i < 8; i++) {
        const point = await handle('snare' + i);
        const repeatAt = await tapPeg(point);
        assert.equal(await content('#snare-fraction'), (i + 1) + '/8', width + ' direct Snare hit ' + i);
        assert.equal(await content('#drum-fraction'), '3/8');
        if (i === 0) {
          const thirdAt = await tapPeg(point, repeatAt);
          assert.equal(await content('#snare-fraction'), '0/8', 'a repeat tap edits the same peg');
          await tapPeg(point, thirdAt);
        }
      }
      if (width === 375) {
        // Force a collision with the outer padding independently of the
        // shipping layout, so resizing alone cannot mask a picking bug.
        const resize = height => evaluate(`(() => {
          document.querySelector('#wheel').style.height = '${height}';
          window.dispatchEvent(new Event('resize'));
        })()`);
        await resize('144px');
        const kick = await handle('drum2'), snare = await handle('snare2');
        assert.ok(Math.hypot(snare.x - kick.x, snare.y - kick.y) < 23);
        await gesture(snare);
        assert.equal(await content('#snare-fraction'), '7/8', 'a peg beats overlapping ring padding');
        await gesture(snare);
        await resize('');
      }
      if (width === 320) {
        await evaluate('const s = document.querySelector("#slice-select"); s.value = 12; s.dispatchEvent(new Event("change"))');
      } else await click('[data-slices="12"]');
      await selectedRing('drum');
      // Check both sides of the gap between the outer Kick and raised
      // Snare. Neither contact can steal the other row's beat.
      const outside = await handle('drum3');
      await gesture({ x: outside.x - 22, y: outside.y });
      assert.equal(await content('#drum-fraction'), '4/12');
      assert.equal(await content('#snare-fraction'), '8/12');
      const tight = await handle('snare3');
      await gesture({ x: tight.x + 10, y: tight.y });
      await outerRing('snare');
      assert.equal(await content('#drum-fraction'), '4/12');
      assert.equal(await content('#snare-fraction'), '7/12');
      await gesture(await handle('snare3'));
      assert.equal(await content('#snare-fraction'), '8/12');
      await layout(width + ' twelve-step wheel');
      const pegs = await Promise.all(Array.from({ length: 12 }, (_, i) => handle('snare' + i)));
      for (const [i, p] of pegs.entries()) {
        const next = pegs[(i + 1) % pegs.length];
        assert.ok(Math.hypot(p.x - next.x, p.y - next.y) >= 44, width + ' twelve-step spacing at peg ' + i);
      }
      await gesture(pegs[3]);
      assert.equal(await content('#snare-fraction'), '7/12');
      if (width === 320) await innerRingDrift();
      await click('[data-lab=waves]');
      await layout(width + ' strings');
      await stringPadding();
    }
    await size(568,320);
    for (const lab of ['xylophone', 'rhythm', 'waves']) {
      await click('[data-lab=' + lab + ']');
      await wait('innerHeight === 320 && document.querySelector(".stage[data-handles]")');
      const stage = await evaluate(`(() => {
        const el = document.querySelector('.stage[data-handles]');
        const header = document.querySelector('header');
        scrollBy(0, el.getBoundingClientRect().top - header.getBoundingClientRect().height);
        const r = el.getBoundingClientRect();
        return [r.left, innerWidth - r.right, r.top, r.bottom, scrollY, document.documentElement.scrollWidth];
      })()`);
      const [left, right, top, bottom, initial, pageWidth] = stage;
      assert.equal(pageWidth, 568);
      assert.ok(left >= 44 && right >= 44 && top <= 60 && bottom >= 320, lab + ' landscape stage ' + stage);
      // Start next to the middle of the instrument with the stage filling
      // the available height. Scroll toward the controls and back to the top.
      for (const [x, y, dy] of [[left / 2, 260, -80], [568 - right / 2, 90, 90]]) {
        await touch('touchStart', [{ x, y }]);
        // Small, paced moves keep Chrome's scroll prediction from adding
        // half an 80 px jump to just one direction of the round trip.
        for (let step = 1; step <= 8; step++) {
          await touch('touchMove', [{ x, y: y + dy * step / 4 }]);
          await delay(20);
        }
        await delay(150);
        await touch('touchEnd', []);
        await wait(dy < 0 ? 'scrollY > ' + (initial + 30) : 'scrollY <= ' + initial);
        assert.ok(await evaluate(`[...document.querySelectorAll('#stop, #labs button')].every(el => {
          const r = el.getBoundingClientRect();
          return r.width >= 44 && r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight &&
            el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        })`), lab + ' Stop and the stations remain reachable while scrolling');
      }
    }
    await size(390,844);
    await motion('no-preference');
  }
  // Exercise startup before the first visible frame, a missing roundRect,
  // denied WebGL, a rejected first draw and a completely unavailable canvas.
  const noGL = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + simulateFailure + ')()' });
  await navigate(www + '/music/?lang=en&fail=hidden#xylophone');
  await wait('document.querySelector("#marimba canvas[data-renderer=canvas2d]") && document.documentElement.lang === "en"');
  assert.deepEqual(await evaluate(`(() => {
    const stage = document.querySelector('#marimba'), canvas = stage.querySelector('canvas');
    const move = () => canvas.dispatchEvent(new PointerEvent('pointermove', {clientX: 40, clientY: 225}));
    const initial = stage.hasAttribute('data-handles');
    delete document.hidden;
    move();
    document.dispatchEvent(new Event('visibilitychange'));
    const projected = Object.keys(JSON.parse(stage.dataset.handles)).length;
    canvas.style.display = 'none';
    move();
    canvas.style.display = '';
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    document.querySelector('[data-lab="rhythm"]').click();
    const stale = !!document.querySelector('.stage[data-handles]');
    delete document.hidden;
    move();
    document.dispatchEvent(new Event('visibilitychange'));
    const pegs = Object.keys(JSON.parse(document.querySelector('#wheel').dataset.handles)).length;
    document.querySelector('[data-lab="xylophone"]').click();
    return [initial, projected, stale, pegs];
  })()`), [false, 8, false, 32], 'only the visible instrument has an immediately usable projection');
  await layout('fallback marimba', true);
  await click('#mute');
  await motion('reduce');
  assert.ok(await evaluate('(' + cueVisible + ')(0)'), 'Do has the initial guide marker');
  const painted = await evaluate(`(() => {
    const canvas = document.querySelector('#marimba canvas'), rect = canvas.getBoundingClientRect();
    return canvas.tops.map(({ x, y, w, h }) => ({
      left: x + rect.left, top: y + rect.top, w, h,
    }));
  })()`);
  assert.equal(painted.length, 8);
  if (mobile) assert.ok(painted.every(bar => bar.w >= 44), 'painted bars are at least 44 px wide');
  for (const [i, name] of ['Do','Re','Mi','Fa','Sol','La','Si','Do′'].entries()) {
    const { left, top, w, h } = painted[i];
    await gesture({ x: left + w - 5, y: top + h * .16 });
    assert.equal((await content('#ratio')).split(' ')[0], name, 'upper edge of painted bar ' + i);
    await gesture({ x: left + 5, y: top + h * .84 });
    assert.equal((await content('#ratio')).split(' ')[0], name, 'lower edge of painted bar ' + i);
    if (i === 0) {
      assert.equal(await evaluate('(' + cueVisible + ')(0)'), false);
      assert.ok(await evaluate('(' + cueVisible + ')(4)'), 'the next guide marker is painted on Sol');
    }
  }
  await gesture(await handle(8));
  assert.match(await content('#ratio'), /2:1/);
  if (mobile) await singleRowPaths('#marimba');
  await click('[data-lab=rhythm]');
  await layout('fallback rhythm', true);
  // Read the reduced-motion frame during this touch. CDP may deliver the
  // touchEnd acknowledgement later than the 320 ms highlight.
  await evaluate(`window.addEventListener('pointerdown', () => queueMicrotask(() => {
    window.firstStrike = (${strikesVisible})();
  }), { once: true })`);
  await gesture(await handle('chime2'));
  assert.equal(await content('#chime-fraction'), '1/8');
  assert.deepEqual(await evaluate('window.firstStrike'), [false, false, false, true]);
  if (mobile) {
    for (const control of ['#clear', '[data-groove=march]', '[data-voice=snare]', '[data-index="0"]']) {
      await click('#clear');
      await selectedRing('drum');
      const old = await handle('snare2');
      await gesture(old);
      await outerRing('snare');
      assert.deepEqual(await raisedSteps(), [3]);
      await click(control);
      assert.deepEqual(await handle('drum2'), old, 'Kick 3 moves under the original contact');
      await gesture(old);
      assert.equal(await evaluate('document.querySelector("#rings").className'), 'drum', control + ' ends repeat taps');
      assert.ok((await raisedSteps()).includes(3), 'the visible Kick 3 is edited after ' + control);
    }
    await innerRingDrift();
    await size(320,568);
    await wait('!document.querySelector("#slice-select").hidden');
    await layout('short phone fallback wheel', true);
    await repeatTapOrDrag();
    await offCenterSnareDrag(4);
    await innerRingDrift();
    await click('[data-lab=waves]');
    await layout('short phone fallback strings', true);
    await stringPadding();
    await size(390,844);
    await wait('document.querySelector("#slice-select").hidden');
  }
  await click('[data-lab=waves]');
  await layout('fallback strings', true);
  await silentPluck();
  const grip = await handle('bridge');
  await gesture(grip, { x: (await handle('string')).x, y: grip.y });
  assert.equal(await content('#freq-a'), '523.3 Hz');
  await click('[data-length="1"]');
  const stem = await evaluate(`(() => {
    const c = document.querySelector('#plot canvas'), rect = c.getBoundingClientRect();
    const { x, y, w, h } = c.stem;
    return { x: rect.x + x + w / 2, y: rect.y + y + h - 1 };
  })()`);
  await gesture(stem, { x: (await handle('string')).x, y: stem.y });
  assert.equal(await content('#freq-a'), '523.3 Hz', 'grab the bottom of the painted bridge');
  assert.equal(await evaluate('sound.contexts'), 0);
  await click('#play-waves');
  assert.equal(await evaluate('sound.contexts'), 0, 'muted sustained playback is visual only');
  await gesture('#mute');
  await wait('sound.context?.state === "running" && sound.active === 2 && sound.peak > .001');
  await stop();
  await click('[data-lab=rhythm]');
  await click('[data-groove=march]');
  await click('[data-slices="4"]');
  await selectedRing('drum');
  // Edit the first beat in the look-ahead window. Freeze only the first
  // visual frame, leaving the real WebAudio clock and sources running.
  const edits = await evaluate(`(() => {
    const play = document.querySelector('#play-rhythm');
    const first = () => document.querySelector('#rings button').click();
    const tempo = document.querySelector('#tempo');
    tempo.value = 50;
    tempo.dispatchEvent(new Event('input'));
    const frame = window.requestAnimationFrame;
    sound.events.length = 0;
    let paintBeat;
    window.requestAnimationFrame = callback => { paintBeat = callback; return 0; };
    try { play.click(); } finally { window.requestAnimationFrame = frame; }
    first();
    document.querySelector('[data-voice=chime]').click();
    first();
    // Remove the chime just after its audible onset, before drawing.
    // Keep the edit and pixel read in the page so CDP latency can't
    // carry them into a later beat.
    function afterOnset() {
      if (sound.context.currentTime <= sound.events[0].start) return setTimeout(afterOnset, 5);
      first();
      paintBeat();
      queueMicrotask(() => {
        window.editedStrike = {
          beat: document.querySelector('#rings .current')?.textContent,
          corners: (${strikesVisible})(),
        };
      });
    }
    setTimeout(afterOnset, 30);
    return sound.events;
  })()`);
  assert.equal(edits.length, 7, 'a queued kick was replaced by a chime');
  assert.ok(edits.slice(0,3).every(event => event.stop <= event.start), 'all pending kick sources are stopped');
  assert.ok(edits.slice(3).every(event => event.start === edits[0].start && event.stop > event.start),
    'replacement sources retain the beat deadline');
  await wait('window.editedStrike');
  assert.deepEqual(await evaluate('window.editedStrike'), { beat: '1', corners: [false, false, false, true] });
  assert.equal(await content('#chime-fraction'), '0/4');
  await stop();
  if (mobile) {
    // Keep the real audio graph suspended until release. Control only the
    // age of the preview so CDP latency cannot hide a cancellation bug.
    const checkPreview = async (label, point, sources) => {
      for (const cancel of [false, true]) {
        await evaluate('sound.context.suspend()');
        await wait('sound.context.state === "suspended"');
        const starts = await evaluate(`
          sound.denied = 0;
          sound.context.resume = () => {
            sound.denied++;
            return Promise.reject(new Error('Waiting for release'));
          };
          sound.now = performance.now();
          performance.now = () => sound.now;
          sound.starts`);
        await pointer('down', point);
        assert.deepEqual(await evaluate('[sound.denied, sound.starts]'), [1, starts], label + ' waits for unlock');
        if (cancel) {
          // CDP can acknowledge touchCancel before the page receives it.
          await touch('touchCancel', []);
          await wait('window.canceledPointer === lastPointer');
        }
        await evaluate(`delete sound.context.resume; sound.now += ${cancel ? 50 : 480}`);
        if (cancel) {
          await evaluate(`window.dispatchEvent(new PointerEvent('pointerup', { pointerId: lastPointer + 1 }))`);
        } else await pointer('up', point);
        await wait('sound.context.state === "running"');
        await frame();
        await evaluate('delete performance.now');
        assert.equal(await evaluate('sound.starts'), starts + (cancel ? 0 : sources),
          label + (cancel ? ' stays silent on an unrelated release' : ' sounds once on its own delayed release'));
        await stop();
      }
    };
    await selectedRing('drum');
    await checkPreview('Kick peg', await handle('drum0'), 3);
    await checkPreview('Kick pad', await center('[data-index="1"]'), 3);
    await click('[data-lab=waves]');
    await checkPreview('String', await handle('string'), 2);
    await click('[data-lab=xylophone]');
    await checkPreview('Marimba', await handle(3), 4);
  }
  await motion('no-preference');
  if (!mobile) {
    // Keep the real Web Audio clock frozen. Both denied activation and an
    // unresolved permission request must leave the instruments playable.
    await click('[data-lab=xylophone]');
    await click('[data-song=star]');
    await evaluate('sound.context.suspend()');
    await wait('sound.context.state === "suspended"');
    const locked = await evaluate(`(() => {
      sound.context.resume = () => Promise.reject(new Error('Audio locked'));
      const starts = sound.starts, flashes = sound.flashes.length;
      for (let i = 0; i < 16; i++) document.querySelector('[data-note="3"]').click();
      return [sound.starts - starts, sound.flashes.length - flashes, sound.starts];
    })()`);
    assert.deepEqual(locked.slice(0, 2), [0,16], 'manual taps flash without allocating suspended voices');
    await delay(500);
    await evaluate('delete sound.context.resume; sound.context.resume()');
    await wait('sound.context.state === "running"');
    await frame();
    assert.equal(await evaluate('sound.starts'), locked[2], 'no stale strike after a late unlock');
    for (const [lab, failure] of [['xylophone', 'reject'], ['rhythm', 'pending']]) {
      await click('[data-lab=' + lab + ']');
      const song = lab === 'xylophone';
      if (!song) await click('[data-groove=eight]');
      await evaluate('sound.context.suspend()');
      await wait('sound.context.state === "suspended"');
      const time = await evaluate(`sound.events.length = 0;
        sound.context.resume = () => ${song ? "Promise.reject(new Error('Denied'))" : 'new Promise(() => {})'};
        sound.context.currentTime`);
      if (!song) {
        await evaluate(`for (let i = 0; i < 16; i++) document.querySelector('#rings button').click()`);
        assert.equal(await evaluate('sound.events.length'), 0, 'no accumulating percussion previews');
      }
      await click(song ? '#listen' : '#play-rhythm');
      const progress = song ? 'document.querySelector("#progress").value' : 'Number(document.querySelector("#rings .current")?.textContent)';
      await wait(progress + ' >= 2');
      const before = await evaluate(progress);
      assert.equal(await evaluate('sound.context.currentTime'), time, lab + ' advances visually on ' + failure);
      const queued = await evaluate('sound.events');
      assert.ok(queued.length <= (song ? 4 : 6) && queued.every(e => e.stop <= e.start),
        lab + ' cancels the first frozen beat and keeps later beats silent');
      await evaluate('sound.events.length = 0; delete sound.context.resume; sound.context.resume()');
      await wait('sound.context.state === "running" && sound.events.length > 0');
      await wait(progress + ' > ' + before);
      assert.ok(await evaluate('sound.events.every(e => e.start > ' + time + ')'), lab + ' resumes on future beats');
      await stop();
    }
    for (const failure of ['missingAudio', 'deniedAudio', 'brokenGraph']) {
      await navigate(www + '/music/?lang=en&fail=' + failure);
      await wait(`location.search.endsWith('=${failure}') && document.querySelector('#marimba[data-handles]')`);
      await gesture(await handle(1), await handle(8));
      await wait('sound.flashes.length === 8');
      assert.deepEqual(await evaluate('sound.flashes.map(f => f.note)'), [1,2,3,4,5,6,7,8], failure);
      await click('#listen');
      await wait('document.querySelector("#progress").value >= 2');
      await stop();
      assert.equal((await content('#listen')).trim(), 'Listen');
      await click('[data-lab=rhythm]');
      await click('#play-rhythm');
      await click('[data-index="0"]');
      await wait('document.querySelector("#rings .current")');
      assert.equal(await content('#drum-fraction'), '2/8');
      await stop();
      assert.equal((await content('#play-rhythm')).trim(), 'Play');
      assert.equal(await evaluate('sound.starts'), 0);
      if (failure === 'brokenGraph') await wait('sound.context.state === "closed"');
    }
    for (const failure of ['reject', 'render', 'link', 'none']) {
      await navigate(www + '/music/?lang=en&fail=' + failure);
      await wait(`location.search.endsWith('=${failure}') && document.querySelectorAll('.key').length === 8 &&
        document.querySelector('#marimba canvas[data-renderer=${failure === 'none' ? 'none' : 'canvas2d'}]')`);
      if (failure === 'render') assert.ok(await evaluate('window.rejectedFrame'));
      await click('#mute');
      if (failure === 'link') {
        assert.ok(await evaluate('window.rejectedLink && !draws'), 'the failed program never drew');
        await layout('failed shader link', true);
        assert.ok(await evaluate('(' + cueVisible + ')(0)'), 'the fallback paints the guide');
        await gesture(await handle(5));
        assert.equal(await content('#ratio'), 'Sol = 3:2', 'the replacement canvas accepts input');
      }
      await click('[data-note="3"]');
      assert.equal(await content('#ratio'), 'Mi = 5:4', 'keyboard survives ' + failure);
      assert.equal(await evaluate('sound.contexts'), 0);
    }
  }
  await send('Page.removeScriptToEvaluateOnNewDocument', noGL);
  await navigate(www + '/music/#rhythm');
  await wait('document.querySelector("#rhythm:not([hidden]) [data-track]") && document.documentElement.lang === "en"');
  assert.equal(await evaluate('sound.contexts'), 0);
  // DevTools leaves the target hidden when thawed, so freeze only after
  // all tests that require an interactive, foreground tab are complete.
  if (mobile) {
    await gesture('#play-rhythm');
    await wait('sound.active > 0');
    await send('Page.setWebLifecycleState', { state: 'frozen' });
    await send('Page.setWebLifecycleState', { state: 'active' });
    await wait('document.querySelector("#play-rhythm").textContent.trim() === "Play" && sound.active === 0');
  }
  await send('Page.removeScriptToEvaluateOnNewDocument', {identifier});
  console.log('Music labs passed', mobile ? '390×844, 375×667, 320×568 and 568×320' : '1440×900 and 1180×820');
}

run(music, 60000).catch(error => { console.error(error); process.exitCode = 1; });
