// node tests/e2e/phonics.cjs
'use strict';
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Read the WebGL surface, separately sampling the prop and the mechanism.
// This rejects a blank canvas, an empty pedestal and an unpainted GL context.
function sample() {
  const canvas = document.querySelector('#stage canvas');
  const width = 192, height = 128;
  const temp = document.createElement('canvas');
  temp.width = width;
  temp.height = height;
  const ctx = temp.getContext('2d');
  ctx.drawImage(canvas, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height).data;
  let toy = 0, machine = 0, ink = 0, hash = 0, left = width, right = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 220) continue;
    const x = i / 4 % width, y = Math.floor(i / 4 / width);
    if (y < 47) toy++;
    if (y > 68) {
      machine++;
      if (data[i] < 105 && data[i + 1] < 105) ink++;
      left = Math.min(left, x);
      right = Math.max(right, x);
      hash = Math.imul(hash ^ data[i] ^ (data[i + 1] << 8), 16777619);
    }
  }
  return { toy, machine, ink, hash, extent: (right - left + 1) / width };
}

// A misplaced drum core can show through a labelled facet as a brown bar.
// Sample the centre of the ivory panel around the C on both sides of its ink.
function clearFacet() {
  const canvas = document.querySelector('canvas');
  const [x, y] = JSON.parse(canvas.parentElement.dataset.handles).drum;
  const radius = Math.min(canvas.clientWidth / 8.72, canvas.clientHeight / 7.3);
  const scale = canvas.width / canvas.clientWidth;
  const temp = document.createElement('canvas');
  temp.width = 48;
  temp.height = 9;
  const ctx = temp.getContext('2d');
  ctx.drawImage(canvas, (x - radius * .6) * scale, (y - radius * .14) * scale,
    radius * 1.2 * scale, radius * .36 * scale, 0, 0, 48, 9);
  const data = ctx.getImageData(0, 0, 48, 9).data;
  let ivory = 0, ink = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > 174 && data[i+1] > 157) ivory++;
    if (data[i] < 70 && data[i+1] < 114) ink++;
  }
  return { ivory, ink };
}

// Simulate a provider that never finishes an utterance on its own. Every
// button press must replace the previous word, even in a single JS turn.
function checkReplays() {
  const words = new Set(), errors = [];
  let pending, calls = 0;
  Object.defineProperty(window, 'speechSynthesis', { value: {
    cancel() { pending = null; },
    speak(voice) {
      if (pending) errors.push('Overlapping ' + pending.text + ' and ' + voice.text);
      pending = voice;
      calls++;
    },
  } });
  for (const tab of document.querySelectorAll('nav button')) {
    tab.click();
    if (pending) errors.push('Stale speech on ' + tab.dataset.machine);
    for (const choice of document.querySelectorAll('#choices button')) {
      choice.click();
      const turns = tab.dataset.machine === 'tumbler' ? 6 : 2;
      for (let i = 0; i < turns; i++) {
        if (i) document.querySelector('#action').click();
        const word = document.querySelector('#read strong').textContent;
        words.add(word);
        const before = calls;
        document.querySelector('#read').click();
        const normal = pending;
        document.querySelector('#slow').click();
        if (calls !== before + 2 || ![normal, pending].every(v => v?.text === word && v.lang === 'en-US') ||
            !(pending.rate > 0 && pending.rate < normal.rate)) errors.push(word);
      }
    }
  }
  return { words: words.size, errors };
}

async function phonics(send, site, www, mobile) {
  const width = mobile ? 390 : 1280, height = mobile ? 844 : 800;
  // controls.wait also fails on CDP page exceptions, console and log errors,
  // HTTP errors, missing files, and unsuccessful resource requests.
  const { evaluate, wait, navigate, click } = controls(send);
  const url = www + '/phonics/index.html';
  const resize = (width, height, deviceScaleFactor = 1) =>
    send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor });
  const stage = 'document.querySelector("#stage")';
  const state = () => evaluate(`({...${stage}.dataset})`);
  const select = id => click(`nav [data-machine="${id}"]`);
  const word = i => click(`#choices [data-index="${i}"]`);
  const pixels = () => evaluate(`(${sample})()`);
  const settled = () => wait(`${stage}.dataset.settled === "true"`);
  const handles = () => evaluate(`JSON.parse(${stage}.dataset.handles)`);
  const named = `["action", "guide"].every(id => {
    const button = document.getElementById(id);
    return button.ariaLabel && button.ariaLabel === button.querySelector("span").textContent;
  })`;
  const assertState = async (machine, word, active, renderer = 'webgl') => {
    await wait(`${stage}.dataset.word === "${word}" && ${stage}.dataset.active === "${active}"`);
    const d = await state();
    assert.equal(d.machine, machine);
    assert.equal(d.renderer, renderer);
    assert.equal(await evaluate('document.querySelector("#read strong").textContent'), word);
    assert.ok(await evaluate(named));
    if (renderer === 'webgl') await wait(`${stage}.dataset.prop === "${word}"`);
  };

  async function inspectLayout(id) {
    await wait('document.fonts.status === "loaded"');
    const info = await evaluate(`(() => {
      const errors = (${inspectText})();
      if (document.documentElement.scrollWidth > innerWidth ||
          document.documentElement.scrollHeight > innerHeight || scrollY) errors.push('page scroll');
      for (const el of document.querySelectorAll('button, a')) {
        if (!el.checkVisibility()) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 43.9 || r.height < 43.9 || r.top < 0 || r.bottom > innerHeight ||
            r.left < 0 || r.right > innerWidth || el.scrollWidth > el.clientWidth + 1)
          errors.push(el.outerHTML.slice(0, 80) + ' ' + r.width + ' x ' + r.height);
      }
      const stage = document.querySelector('#stage'), canvas = stage.querySelector('canvas');
      return { errors, words: document.body.innerText.trim().split(/\\s+/).length,
        stageHeight: stage.clientHeight, canvasHeight: canvas.clientHeight, ratio: canvas.width / canvas.clientWidth,
        touch: getComputedStyle(canvas).touchAction,
        tabs: document.querySelectorAll('nav button').length,
        selected: document.querySelector('nav [aria-pressed=true]').dataset.machine,
        current: document.querySelectorAll('#choices button[aria-pressed=true]').length };
    })()`);
    assert.deepEqual(info.errors, [], id + ' ' + JSON.stringify(info.errors));
    assert.equal(info.tabs, 4);
    assert.equal(info.current, 1);
    assert.equal(info.selected, id);
    assert.ok(info.words <= 32, 'Too much visible copy ' + info.words);
    assert.ok(await evaluate(named));
    return info;
  }

  async function inspect(id) {
    const info = await inspectLayout(id);
    if ((await state()).renderer === 'dom') return;
    assert.equal(info.touch, 'none');
    assert.equal(info.canvasHeight, info.stageHeight);
    assert.ok(info.canvasHeight >= (mobile ? Math.max(520, height * .6) : height * .6), JSON.stringify(info));
    assert.ok(info.ratio > 0 && info.ratio <= 2);
    const p = await pixels();
    assert.ok(p.machine > 1800 && p.ink > 50 && p.toy > 100, JSON.stringify(p));
    assert.ok(p.extent > (mobile ? .82 : .43), JSON.stringify(p));
  }

  // Resolve the real projected mesh after each resize or spring. All input
  // below goes through Chrome hit testing, capture and native pointer events.
  async function gesture(part, dx = 0, dy = 0, { offset = 0, cancel = false, outside = false, during } = {}) {
    const [x, y] = (await handles())[part];
    const { left, top, bottom, unit } = await evaluate(`(() => {
      const r = ${stage}.getBoundingClientRect();
      return { left: r.left, top: r.top, bottom: r.bottom, unit: Math.min(r.width/8.72, r.height/7.3) };
    })()`);
    if (outside) dy = (bottom + 15 - top - y) / unit;
    const point = fraction => ({ x: left + x + dx * unit * fraction, y: top + y + unit * (offset + dy * fraction) });
    const second = mobile && outside;
    async function pointer(type, fraction) {
      const end = type === 'End' || type === 'Cancel';
      if (mobile) {
        const touchPoints = [{ ...point(fraction), id: 1 }];
        if (second && !end) {
          if (type === 'Start') await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
          touchPoints.push({ x: left + 100 - fraction * 80, y: top + y, id: 2 });
        }
        await send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: end ? [] : touchPoints });
      }
      else await send('Input.dispatchMouseEvent', {
        type: end ? 'mouseReleased' : type === 'Start' ? 'mousePressed' : 'mouseMoved',
        ...point(fraction), button: 'left', buttons: end ? 0 : 1, clickCount: 1,
      });
    }
    await pointer('Start', 0);
    await wait(`${stage}.dataset.dragging === "true"`);
    if (dx || dy) {
      await pointer('Move', .55);
      await pointer('Move', 1);
      if (part === 'drum') await delay(135); // stop before release, no extra coast
      else {
        // Wait for an actual frame even on very fast input dispatchers.
        await wait(`(JSON.parse(${stage}.dataset.handles)["${part}"][0] - ${x}) * ${dx} > 0`);
      }
    }
    if (during) {
      await during();
      assert.equal((await state()).dragging, 'false');
    }
    await pointer(cancel ? 'Cancel' : 'End', 1);
    await wait(`${stage}.dataset.dragging === "false"`);
  }

  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await resize(width, height);
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 2 });
  // Track the backing canvas across rebuilds and real WebGL context loss.
  const { identifier: probe } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.grains = [];
    const create = CanvasRenderingContext2D.prototype.createImageData;
    CanvasRenderingContext2D.prototype.createImageData = function(...args) {
      if (args[0] === 768 && args[1] === 256) grains.push(this.canvas);
      return create.apply(this, args);
    };
  ` });
  await navigate(url);
  await wait(`${stage}?.dataset.renderer === "webgl"`);
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: probe });
  await settled();
  await evaluate(`(() => {
    const say = speechSynthesis.speak.bind(speechSynthesis);
    window.spoken = [];
    speechSynthesis.speak = voice => {
      spoken.push([voice.text, voice.lang, voice.rate]);
      say(voice);
    };
    window.tones = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function(...args) { tones++; start.apply(this, args); };
  })()`);
  assert.ok(await evaluate(`document.querySelector('canvas').getContext('webgl2') &&
    document.fonts.check('700 54px "Lucca Pinyin"', 'ag') && !document.querySelector('dialog').open`));
  await assertState('magic-e', 'cap', false);
  assert.equal(await evaluate('document.querySelector("h1").textContent'), '自然拼读');
  assert.equal(await evaluate('document.querySelector("#hint").textContent'), '向左推 e');
  await inspect('magic-e');
  const original = await pixels();
  await gesture('e', -1.06);
  await assertState('magic-e', 'cape', true);
  assert.equal(await evaluate('document.querySelector("#hint").textContent'), '向右拉开 e');
  await settled();
  assert.notEqual((await pixels()).hash, original.hash);
  assert.ok(await evaluate('tones >= 7'));
  await click('#read');
  await click('#slow');
  const speech = await evaluate('spoken.slice(-3)');
  assert.deepEqual(speech.map(([w, lang]) => [w, lang]), Array(3).fill(['cape', 'en-US']));
  assert.ok(speech[1][2] > speech[2][2]);
  await gesture('e');
  await assertState('magic-e', 'cap', false);
  await settled();
  if (mobile) {
    await gesture('e', -1, 0, { cancel: true });
    await assertState('magic-e', 'cap', false);
    await settled();
  }
  await gesture('slot');
  await assertState('magic-e', 'cape', true);
  await settled();
  await gesture('e', 1.19);
  await assertState('magic-e', 'cap', false);
  await word(1);
  await click('#action');
  await assertState('magic-e', 'kite', true);
  if (mobile) {
    await gesture('e', 0, 0, { during: () => click('#action') });
    await assertState('magic-e', 'kit', false);
    await settled();
    await gesture('e', -1, 0, { during: () => evaluate(`(() => {
      document.querySelector('[data-machine="bossy-r"]').click();
      document.querySelector('#action').click();
      document.querySelector('[data-machine="vowel-teams"]').click();
      document.querySelector('[data-machine="tumbler"]').click();
    })()`) });
    await assertState('tumbler', 'cat', false);
  }
  console.log(width, 'rail, reversible drag, slot, speech and chimes passed');

  await select('tumbler');
  await assertState('tumbler', 'cat', false);
  await settled();
  await inspect('tumbler');
  const face = await evaluate(`(${clearFacet})()`);
  assert.ok(face.ivory > 220 && face.ink > 10, 'Unobstructed drum face ' + JSON.stringify(face));
  const initialTones = await evaluate('tones');
  await gesture('drum', 0, -1.19);
  await assertState('tumbler', 'bat', true);
  await settled();
  assert.ok(await evaluate('tones > ' + initialTones));
  assert.equal(await evaluate('spoken.at(-1)[0]'), 'bat');
  await gesture('drum', 0, 0, { offset: -.47 });
  await assertState('tumbler', 'cat', true);
  await settled();
  await gesture('drum', 0, 1.16);
  await assertState('tumbler', 'sat', true);
  assert.equal((await state()).facet, '5');
  await click('#action');
  await assertState('tumbler', 'cat', true);
  await settled();
  // Start a spin just before capture, while the visible face is still cat.
  // Dragging up one facet from there should reach bat, never skip to hat.
  await evaluate(`document.querySelector('canvas').addEventListener('pointerdown',
    () => document.querySelector('#action').click(), { capture: true, once: true })`);
  await gesture('drum', 0, -1.19);
  await assertState('tumbler', 'bat', true);
  await word(2);
  await assertState('tumbler', 'light', false);
  await gesture('drum', 0, 0, { offset: .59 });
  await assertState('tumbler', 'night', true);
  await word(5);
  await assertState('tumbler', 'sheep', false);
  await click('#action');
  await assertState('tumbler', 'jeep', true);
  console.log(width, 'drum facets, both directions, wrap and family change passed');

  await select('vowel-teams');
  await assertState('vowel-teams', 'rain', false);
  await settled();
  await inspect('vowel-teams');
  if (mobile) {
    // The ten choices occupy four rows in landscape.
    for (const [w, h] of [[844, 390], [360, 740]]) {
      await resize(w, h);
      await wait(`document.querySelector("canvas").height === ${stage}.clientHeight`);
      const info = await inspectLayout('vowel-teams');
      assert.ok(info.canvasHeight >= h * .6, JSON.stringify(info));
    }
    await resize(width, height);
    await wait('document.querySelector("canvas").width === 390');
  }
  await gesture('first', .97);
  await assertState('vowel-teams', 'rain', true);
  await settled();
  let pair = await handles();
  assert.ok(pair.first[1] < pair.second[1] - 3);
  assert.equal(await evaluate('spoken.at(-1)[0]'), 'rain');
  await gesture('second', .98);
  await assertState('vowel-teams', 'rain', false);
  await settled();
  await gesture('second', -.94);
  await assertState('vowel-teams', 'rain', true);
  await gesture('first');
  await assertState('vowel-teams', 'rain', false);
  await word(8);
  await click('#action');
  await assertState('vowel-teams', 'moon', true);
  await settled();
  pair = await handles();
  assert.ok(Math.abs(pair.first[1] - pair.second[1]) <= 6);
  console.log(width, 'both bridge grips and twin oo passed');

  await select('bossy-r');
  await assertState('bossy-r', 'car', false);
  await settled();
  await inspect('bossy-r');
  await gesture('first', .3); // The vowel must move even before the snap threshold.
  await assertState('bossy-r', 'car', false);
  await settled();
  const before = await handles();
  await gesture('r', -1.16);
  await assertState('bossy-r', 'car', true);
  await settled();
  const after = await handles();
  assert.ok(after.first[0] > before.first[0] && after.r[0] < before.r[0]);
  assert.equal(await evaluate('spoken.at(-1)[0]'), 'car');
  await gesture('r');
  await assertState('bossy-r', 'car', false);
  await word(5);
  await click('#action');
  await assertState('bossy-r', 'bird', true);
  await settled();
  await gesture('r', 1.08);
  await assertState('bossy-r', 'bird', false);

  const dialogOpen = 'document.querySelector("dialog").open';
  for (const close of ['button', 'Escape', 'backdrop']) {
    await click('#guide');
    await wait(dialogOpen);
    if (close === 'button') await click('dialog button');
    else if (close === 'Escape') {
      for (const type of ['keyDown', 'keyUp'])
        await send('Input.dispatchKeyEvent', { type, key: close, code: close, windowsVirtualKeyCode: 27 });
    } else if (mobile) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 8, y: 8 }] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      for (const type of ['mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x: 8, y: 8, button: 'left', clickCount: 1 });
    }
    await wait('!' + dialogOpen);
  }
  const labels = '[...document.querySelectorAll("[data-en]")].map(el => el.getAttribute("aria-label") || el.textContent)';
  const zh = await evaluate(labels);
  await click('#language');
  await wait('document.documentElement.lang === "en" && localStorage.getItem("lucca-lang") === "en"');
  assert.deepEqual(await evaluate(labels), await evaluate('[...document.querySelectorAll("[data-en]")].map(el => el.dataset.en)'));
  assert.equal(await evaluate('document.querySelector("#read").ariaLabel'), 'Listen to bird');
  assert.equal(await evaluate('document.querySelector("#action span").textContent'), 'Join r');
  assert.equal(await evaluate('document.querySelector(".brand a").getAttribute("href")'), '/?lang=en');
  assert.equal(await evaluate('document.querySelector("#hint").textContent'), 'Slide r left');
  assert.equal(await evaluate('document.querySelector("h1").textContent'), 'Phonics');
  assert.ok(await evaluate(named));
  await click('#language');
  assert.deepEqual(await evaluate(labels), zh);
  assert.ok(await evaluate(named));
  assert.equal(await evaluate('document.querySelector("#read").ariaLabel'), '听读音 bird');
  await click('#language');
  await settled();
  await inspect('bossy-r');
  assert.ok(await evaluate('performance.getEntriesByType("resource").every(r => new URL(r.name).origin === location.origin)'));
  if (mobile) {
    await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } });
    await wait('getComputedStyle(document.body).paddingTop === "47px"');
    assert.ok(await evaluate(`document.querySelector('canvas').clientHeight >= innerHeight * .6 &&
      document.documentElement.scrollHeight === innerHeight && document.documentElement.scrollWidth === innerWidth`));
    await send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
    await resize(320, 640, 3);
    await wait('document.querySelector("canvas").width === 640');
    assert.ok(await evaluate('document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth'));
    await resize(width, height);
    await wait('document.querySelector("canvas").width === 390');
    await gesture('r');
    await assertState('bossy-r', 'bird', true);
  }
  console.log(width, 'magnet, guide, language and layout passed');

  // Test real context loss as well as a browser that lacks WebGL at startup.
  assert.deepEqual(await evaluate('grains.map(c => c.width)'), [768]);
  await evaluate(`window.loss = document.querySelector("canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
    loss.loseContext()`);
  await wait(`${stage}.dataset.renderer === "dom"`);
  await select('magic-e');
  await click('#fallback .movable');
  await assertState('magic-e', 'cape', true, 'dom');
  await evaluate('loss.restoreContext()');
  await wait(`${stage}.dataset.renderer === "webgl" && document.querySelector("#fallback").hidden`);
  assert.deepEqual(await evaluate('grains.map(c => c.width)'), [0, 768]);
  await assertState('magic-e', 'cape', true);
  await settled();
  await inspect('magic-e');
  await gesture('e', 1.4, 0, { outside: true });
  await assertState('magic-e', 'cap', false);
  // A failed animation frame must leave the current word playable.
  await evaluate(`document.querySelector("canvas").getContext("webgl2").drawElements = () => { throw Error("GPU failure"); };
    document.querySelector('#action').click()`);
  await wait(`${stage}.dataset.renderer === "dom"`);
  await assertState('magic-e', 'cape', true, 'dom');
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type.includes("webgl") ? null : get.call(this, type, ...args);
    };
    for (const key of ["speechSynthesis", "AudioContext", "webkitAudioContext"])
      Object.defineProperty(window, key, { value: undefined, configurable: true });
    window.withoutGL = true;
  ` });
  await navigate(url);
  await wait(`window.withoutGL && ${stage}?.dataset.renderer === "dom"`);
  assert.equal(await evaluate('document.documentElement.lang'), 'en');
  for (const [id, result] of [['magic-e', 'cape'], ['tumbler', 'bat'], ['vowel-teams', 'rain'], ['bossy-r', 'car']]) {
    await select(id);
    await click('#action');
    await assertState(id, result, true, 'dom');
    await click('#read');
    await click('#slow');
    await inspect(id);
  }
  assert.deepEqual(await evaluate(`(${checkReplays})()`), { words: 68, errors: [] });
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await wait('document.readyState === "complete"');
  console.log(width + 'x' + height, 'context recovery, off-canvas release, fallback and all 68 replays passed');
}

run(phonics, 30000).catch(error => { console.error(error); process.exitCode = 1; });
