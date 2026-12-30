// node tests/e2e/phonics.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Sample actual composited pixels, including the empty space on either side
// of the word. A context and a nonzero canvas size alone can still be blank.
function sample() {
  const canvas = document.querySelector('#stage canvas');
  const width = 150, height = 60;
  const temp = document.createElement('canvas');
  temp.width = width;
  temp.height = height;
  const ctx = temp.getContext('2d');
  ctx.drawImage(canvas, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height).data;
  let pixels = 0, ink = 0, hash = 0, left = width, right = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 210) continue;
    pixels++;
    hash = Math.imul(hash ^ data[i] ^ (data[i + 1] << 8), 16777619);
    if (data[i] < 95 && data[i + 1] < 95) ink++;
    if (Math.floor(i / 4 / width) === 25) {
      const x = i / 4 % width;
      left = Math.min(x, left);
      right = Math.max(x, right);
    }
  }
  return { pixels, ink, hash, extent: (right - left + 1) / width };
}

async function phonics(send, site, www, mobile) {
  const width = mobile ? 390 : 1440, height = mobile ? 844 : 900;
  const { evaluate, wait, navigate, click } = controls(send);
  const url = www + '/phonics/';
  const text = selector => evaluate(`document.querySelector('${selector}').innerText`);
  async function key(code) {
    const space = code === 'Space' ? { key: ' ', windowsVirtualKeyCode: 32 } : {};
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, code, ...space });
  }
  async function press(selector, expected = selector) {
    await evaluate(`document.querySelector('${selector}').focus()`);
    await key('Space');
    assert.ok(await evaluate(`document.activeElement.matches('${expected}')`), 'Expected focus on ' + expected);
  }
  const record = 'JSON.parse(localStorage.getItem("lucca_phonics_v1"))';
  const inspect = async view => {
    await wait('document.fonts.status === "loaded"');
    const errors = await evaluate(`(() => {
      const errors = (${inspectText})();
      if (document.documentElement.scrollWidth > innerWidth) errors.push('horizontal overflow');
      for (const element of document.querySelectorAll('summary, a, button')) {
        const r = element.getBoundingClientRect();
        if (!r.width || !element.checkVisibility()) continue;
        const minimum = element.matches('#candidates button, #bank button, #slots button') ? 48 : 44;
        if (r.width < minimum - .1 || r.height < minimum - .1)
          errors.push(element.outerHTML.slice(0,100) + ' is ' + r.width + ' x ' + r.height);
        if (element.scrollWidth > element.clientWidth + 1)
          errors.push('text overflow in ' + element.outerHTML.slice(0,100));
      }
      return errors;
    })()`);
    assert.deepEqual(errors, [], width + ' ' + view + ' ' + JSON.stringify(errors));
  };
  async function pixels() {
    await wait('window.sample().ink > 25 && window.sample().pixels > 1000');
    return evaluate('window.sample()');
  }
  async function drag(selector, fractions = [.24, .5, .76]) {
    const points = await evaluate(`(() => {
      const {x, y, width, height} = document.querySelector('${selector}').getBoundingClientRect();
      return ${JSON.stringify(fractions)}.map(t => ({ x: x + width * t, y: y + height / 2 }));
    })()`);
    for (let i = 0; i <= points.length; i++) {
      const up = i === points.length;
      if (mobile) {
        await send('Input.dispatchTouchEvent', {
          type: up ? 'touchEnd' : i ? 'touchMove' : 'touchStart',
          touchPoints: up ? [] : [points[i]],
        });
      } else {
        await send('Input.dispatchMouseEvent', {
          type: up ? 'mouseReleased' : i ? 'mouseMoved' : 'mousePressed',
          ...(points[i] || points[i - 1]), clickCount: 1, button: 'left', buttons: up ? 0 : 1,
        });
      }
      if (!up) await wait(`document.querySelector('#track .active')?.dataset.index === '${i}'`);
      if (!up && i === 3) assert.ok(await evaluate('!!document.querySelector("#track .silent.active")'));
    }
    await wait('!document.querySelector("#track button:not(.passed, .long, .silent)") && document.querySelector("#blend-message strong")');
  }

  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 2 });
  await navigate(url);
  const ready = 'document.querySelector("#stage")?.dataset.renderer === "webgl"';
  await wait(ready);
  await evaluate(`window.sample = ${sample}`);
  assert.ok(await evaluate(`document.querySelector('canvas').getContext('webgl2') &&
    document.fonts.check('700 50px "Lucca Pinyin"', 'ag')`));
  const initial = await pixels();
  assert.ok(initial.extent > .62 && initial.extent < .8, JSON.stringify(initial));
  await evaluate(`(() => {
    window.draws = 0;
    const gl = document.querySelector('canvas').getContext('webgl2');
    const draw = gl.drawElements.bind(gl);
    gl.drawElements = (...args) => { window.draws++; return draw(...args); };
  })()`);
  await inspect('blending');
  await drag('#stage');
  await delay(450);
  assert.ok((await pixels()).extent < initial.extent - .06);
  const blended = await evaluate('draws');
  assert.ok(blended > 0);
  await delay(200);
  assert.equal(await evaluate('draws'), blended, 'blended blocks should come to rest');
  assert.match(await text('#blend-message'), /cat.*猫/s);
  await click('#forward');
  await drag('#track');
  assert.match(await text('#blend-message'), /bat/s);
  await click('#previous');
  await click('#play-blend');
  await wait('document.querySelector("#track .active")');
  await wait('document.querySelector("#blend-message strong")?.textContent === "cat"');
  await click('#read');
  await click('summary');
  await click('#letters button[data-index="x"]');
  assert.match(await text('#example'), /box/);
  await inspect('letter sounds');
  await click('summary');

  for (const i of [1, 2, 4, 3]) {
    await press('#stages button[data-index="' + i + '"]');
    await inspect('stage ' + (i + 1));
  }
  const beforeMagic = await evaluate('draws');
  await click('#toggle-e');
  await wait('document.querySelector("#track .long") && document.querySelector("#track .silent")');
  await delay(1050);
  assert.ok(await evaluate('draws') > beforeMagic);
  assert.match(await text('#blend-message'), /cape/);
  assert.notEqual((await pixels()).hash, initial.hash);
  await inspect('magic e');
  await drag('#track', [.2, .4, .6]);
  await drag('#stage', [.2, .4, .6, .8]);
  await click('[data-lang=en]');
  await wait('document.documentElement.lang === "en" && localStorage.getItem("lucca-lang") === "en"');
  assert.equal(await text('#play-blend'), 'Play Blend');
  assert.match(await text('#blend-message'), /cloak/);
  await inspect('English magic e');
  await click('#toggle-e');
  await click('#read');
  assert.match(await text('#blend-message'), /cap\b/);

  await click('[data-mode=chain]');
  await delay(300);
  const start = await pixels();
  assert.ok(start.extent > .6 && start.extent < .8, JSON.stringify(start));
  await inspect('chain');
  await press('#candidates button:not([data-part=h])', '#candidates button:enabled');
  assert.equal(await text('#ladder'), 'cat');
  // Track the intermediate frames of a real flip, not just the updated word.
  await evaluate(`window.framesSeen = new Set();
    function observe() {
      framesSeen.add(window.sample().hash);
      if (framesSeen.size < 4 && !window.endObservation) requestAnimationFrame(observe);
    }
    observe();`);
  for (const [letter, word] of [['h','hat'],['o','hot'],['p','hop'],['e','hope'],['r','rope'],
    ['d','rode'],['i','ride'],['h','hide'],['s','side']]) {
    await press('#candidates [data-part="' + letter + '"]', '#candidates button:enabled');
    assert.equal(await text('#ladder [aria-current=step]'), word);
    if (word === 'hat') {
      await wait('window.framesSeen.size >= 3');
      await evaluate('window.endObservation = true');
      await delay(620);
      assert.notEqual((await pixels()).hash, start.hash);
    }
    if (word === 'hope') { await delay(650); await pixels(); }
  }
  assert.equal(await evaluate('document.querySelectorAll("#ladder button").length'), 10);
  await click('#ladder button');
  await inspect('full ladder');
  await press('#candidates .repeat', '#candidates button[data-part]');
  await press('#chains button[data-index="4"]');
  for (const part of ['e', 't', '-']) await click('#candidates [data-part="' + part + '"]');
  assert.equal(await text('#ladder [aria-current=step]'), 'tap');
  await delay(620);
  await pixels();

  await click('[data-mode=sight]');
  await inspect('sight words');
  if (mobile) {
    for (const w of [320, 430, width]) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height, mobile, deviceScaleFactor: 1 });
      await inspect('flashcard wrapping at ' + w);
    }
  }
  const inactive = await evaluate('draws');
  assert.equal(await text('#time'), '1:00');
  await press('#start');
  await wait('document.querySelector("progress").value < 60');
  await key('Space');
  assert.equal(await text('#start'), 'Resume');
  const paused = await text('#time');
  await delay(1100);
  assert.equal(await text('#time'), paused);
  await click('#reset');
  assert.equal(await text('#time'), '1:00');
  const missed = await text('#card');
  await click('#start');
  await evaluate(`window.reads = 0;
    document.querySelector('#speak-card').addEventListener('click', () => reads++);
    for (const tag of ['input', 'textarea']) {
      const field = document.body.appendChild(document.createElement(tag));
      for (const code of ['Space', 'KeyR']) field.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code }));
      field.remove();
    }
    document.activeElement.blur();`);
  assert.equal(await evaluate('reads'), 0);
  assert.equal(await text('#card'), missed);
  await key('KeyR');
  assert.equal(await evaluate('reads'), 1);
  await key('ArrowLeft');
  await key('ArrowRight');
  await key('Space');
  await press('#got');
  assert.deepEqual(await evaluate(record + '.weak'), [missed]);
  // Advance only the page's monotonic reading, after testing real countdown ticks.
  await evaluate('const realNow = performance.now.bind(performance); performance.now = () => realNow() + 61000');
  await wait('document.querySelector("#time").textContent === "0:00"');
  await evaluate('delete performance.now');
  assert.equal(await evaluate(record + '.best[0]'), 3);
  await press('#decks button[data-index="4"]');
  assert.equal(await text('#card'), missed);
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'phonics-export-'));
  try {
    await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: directory });
    await click('#export');
    const file = path.join(directory, 'lucca_phonics_v1.json');
    for (let i = 0; i < 60 && !fs.existsSync(file); i++) await delay(50);
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.deepEqual(saved, await evaluate(record));
    await click('#start');
    await press('#got', '#decks [aria-pressed=true]');
    assert.deepEqual(await evaluate(record + '.weak'), []);
    const { root } = await send('DOM.getDocument');
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' });
    await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    await wait('document.querySelector("#notice").textContent.includes("imported")');
    assert.deepEqual(await evaluate(record), saved);
    fs.writeFileSync(file, '{"version":1,"best":[],"weak":["xyz"]}');
    await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    await wait('document.querySelector("#notice").textContent.includes("Invalid")');
    assert.deepEqual(await evaluate(record), saved);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
  await inspect('weak words');

  await click('[data-mode=build]');
  await evaluate(`(() => {
    const say = speechSynthesis.speak.bind(speechSynthesis);
    window.spoken = [];
    window.tones = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function(at) {
      tones.push(at - this.context.currentTime);
      start.call(this, at);
    };
    speechSynthesis.speak = voice => {
      spoken.push([voice.text, voice.lang, voice.rate]);
      say(voice);
    };
  })()`);
  await click('#listen');
  await click('#slow');
  const spoken = await evaluate('window.spoken');
  assert.deepEqual(spoken.map(([word, lang]) => [word, lang]), [['cat', 'en-US'], ['cat', 'en-US']]);
  assert.ok(spoken[0][2] > spoken[1][2]);
  assert.deepEqual(await evaluate('tones'), []);
  await inspect('builder');
  async function tile(part, onFull = '#next-build') {
    const index = await evaluate(`[...document.querySelectorAll('#bank button:enabled')]
      .find(b => b.innerText === "${part}").dataset.index`);
    const last = await evaluate('document.querySelectorAll("#slots button:empty").length === 1');
    await press(`#bank button[data-index="${index}"]`, last ? onFull : '#bank button:enabled');
  }
  await tile('a');
  await tile('c');
  await tile('t', '#slots .wrong');
  await press('#slots button', '#bank button:enabled');
  assert.equal(await evaluate('document.activeElement.textContent'), 'a');
  await press('#stages button[data-index="0"]');
  await click('#hint');
  assert.equal(await text('#bank .hint'), 'c');
  for (const part of ['c','a','t']) await tile(part);
  assert.match(await text('#streak'), /1/);
  assert.match(await text('#builder-message'), /cat/);
  assert.ok(await evaluate('tones.length === 1 && tones[0] > .3'));
  await click('#next-build');
  for (const [index, spelling] of ['b l a ck', 'sh i p', 'c a p e', 'r ai n'].entries()) {
    await press('#stages button[data-index="' + (index + 1) + '"]');
    for (const part of spelling.split(' ')) await tile(part);
    assert.match(await text('#builder-message'), new RegExp(spelling.replaceAll(' ', '')));
    await inspect('builder ' + index);
  }
  assert.match(await text('#streak'), /5/);
  assert.equal(await evaluate('draws'), inactive, 'card and spelling practice should pause WebGL');
  assert.ok(await evaluate('performance.getEntriesByType("resource").every(r => new URL(r.name).origin === location.origin)'));

  // No WebGL or speech provider. Controls, meaning hints and saved data still work.
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type.includes("webgl") ? null : get.call(this, type, ...args);
    };
    Object.defineProperty(window, 'speechSynthesis', {value: undefined});
  ` });
  await navigate(url);
  await wait('document.querySelector("#stage")?.dataset.renderer === "dom"');
  assert.equal(await evaluate('document.documentElement.lang'), 'en');
  assert.equal(await evaluate(record + '.best[0]'), 3);
  await inspect('fallback');
  await drag('#stage');
  await click('[data-mode=chain]');
  await click('#candidates [data-part=h]');
  assert.equal(await text('#fallback b'), 'h');
  await click('[data-lang=zh]');
  await click('[data-mode=build]');
  await click('#listen');
  await wait('document.querySelector("#builder-message").textContent.includes("猫")');
  await inspect('builder fallback');
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  console.log(width + 'x' + height, 'all four modes, WebGL motion, storage, fallback and layout passed');
}

run(phonics).catch(error => { console.error(error); process.exitCode = 1; });
