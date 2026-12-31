// WRITING_SHOTS=/tmp/shots node tests/e2e/writing.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Sample the rendered page, including any transparency in the writing surface.
function ink() {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 128;
  const ctx = sample.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, 128, 128);
  ctx.drawImage(document.querySelector('#pad'), 0, 0, 128, 128);
  const pixels = ctx.getImageData(0, 0, 128, 128).data;
  let dark = 0, visible = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const brightness = pixels[i] + pixels[i+1] + pixels[i+2];
    if (brightness < 390) dark++;
    if (brightness < 675) visible++;
  }
  return { dark, visible };
}

async function writing(send, site, www, mobile) {
  const { strokes } = await import('../../www/writing/strokes.js');
  const { navigate, wait, evaluate, click } = controls(send);
  const width = mobile ? 390 : 1280, height = mobile ? 844 : 800;
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  // Headless Chrome has no Mandarin voice installed. Verify the utterance itself.
  const injection = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.chimes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function(...args) {
      window.chimes++;
      return start.apply(this, args);
    };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      cancel() {}, addEventListener() {},
      speak(u) { window.heard = [u.lang, u.text]; u.onstart?.(); u.onend?.(); }
    }});
  ` });
  const pad = 'document.querySelector("#pad")';
  const data = pad + '.dataset';
  const paint = '(' + ink + ')()';
  const count = 'Number(document.querySelector("#count").textContent)';
  // Pad paints are coalesced at the next animation frame. Wait for that paint
  // before sampling pixels, even if the DOM already shows the new mode.
  const painted = () => send('Runtime.evaluate', {
    expression: 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))',
    awaitPromise: true,
  });
  const mode = async name => {
    await click('button[data-mode="' + name + '"]');
    await wait(data + '.mode === "' + name + '"');
  };
  async function audit() {
    // controls.wait also asserts no failed requests, console errors or exceptions.
    await wait('document.fonts.status === "loaded"');
    assert.deepEqual(await evaluate('[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight]'),
      [width, height, width, height]);
    assert.deepEqual(await evaluate('(' + inspectText + ')()'), []);
    const rect = await evaluate(pad + '.getBoundingClientRect().toJSON()');
    assert.ok(rect.width >= 280 && Math.abs(rect.height - rect.width) < 1 && rect.top >= 0 &&
      rect.bottom <= height && rect.left >= 0 && rect.right <= width, JSON.stringify(rect));
  }
  async function draw(points) {
    const rect = await evaluate(pad + '.getBoundingClientRect().toJSON()');
    const start = await evaluate('scrollY');
    for (let i = 0; i <= points.length; i++) {
      const end = i === points.length;
      const [u, v] = points[end ? i-1 : i];
      const x = rect.x + u * rect.width / 1000, y = rect.y + v * rect.height / 1000;
      if (mobile) await send('Input.dispatchTouchEvent', {
        type: end ? 'touchEnd' : i ? 'touchMove' : 'touchStart', touchPoints: end ? [] : [{ x, y }],
      });
      else await send('Input.dispatchMouseEvent', {
        type: end ? 'mouseReleased' : i ? 'mouseMoved' : 'mousePressed', x, y,
        button: 'left', buttons: end ? 0 : 1, clickCount: 1,
      });
    }
    await painted();
    assert.equal(await evaluate('scrollY'), start, 'drawing must not scroll the page');
  }
  await navigate(www + '/writing/');
  await wait(`document.readyState === 'complete' && ${pad}?.dataset.char === '木' &&
    ${data}.mode === 'trace' && ${data}.step === '0' && ${paint}.visible > 200`);
  assert.equal(await evaluate("performance.getEntriesByType('navigation')[0].responseStatus"), 200);
  assert.equal(await evaluate('getComputedStyle(' + pad + ').touchAction'), 'none');
  assert.equal(await evaluate(count), 0);
  await audit();
  if (process.env.WRITING_SHOTS) {
    fs.mkdirSync(process.env.WRITING_SHOTS, { recursive: true });
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.WRITING_SHOTS, mobile ? 'mobile.png' : 'desktop.png'),
      Buffer.from(shot.data, 'base64'));
  }

  await click('#speak');
  await wait('window.heard?.[0] === "zh-CN" && heard[1].includes("木")');
  const lines = strokes.木.medians;
  await draw(lines[1]);
  assert.equal(await evaluate(data + '.step'), '0', 'wrong order');
  await draw([...lines[0]].reverse());
  assert.equal(await evaluate(data + '.step'), '0', 'wrong direction');
  assert.equal(await evaluate('window.chimes'), 0, 'mistakes are quiet');
  for (const [i, line] of lines.entries()) {
    await draw(line);
    await wait(`${data}.step === "${i+1}"`);
    if (i === 0) {
      assert.equal(await evaluate('window.chimes'), 1);
      await click('#steps button:nth-child(2)');
      await wait(`${data}.mode === "demo" && document.querySelector("#badge").textContent.includes("竖")`);
      await mode('trace');
      assert.equal(await evaluate(data + '.step'), '1', 'watching a stroke preserves tracing');
    }
  }
  await wait(`${count} === 1 && ${paint}.dark > 600 && !document.querySelector("#seal").hidden`);
  assert.equal(await evaluate('window.chimes'), 5, 'last stroke rings twice');
  await audit();
  await mode('demo');
  await painted();
  const frame = await evaluate(paint);
  await wait(`Math.abs(${paint}.dark - ${frame.dark}) > 50`);
  await audit();

  await mode('copy');
  await click('button[data-grid="mi"]');
  await click('button[data-tool="pencil"]');
  await wait(`${data}.grid === "mi" && ${data}.tool === "pencil"`);
  await painted();
  await audit();
  const blank = await evaluate(paint);
  assert.equal(blank.dark, 0);
  await draw(lines[0]);
  await wait(`${paint}.dark > ${blank.dark} + 20`);
  await click('#undo');
  await wait(`${paint}.dark === ${blank.dark}`);
  await draw(lines[1]);
  await wait(`${paint}.dark > ${blank.dark} + 20`);
  const drawn = await evaluate(paint);
  await click('#compare');
  await wait(`${paint}.visible > ${drawn.visible} + 100`);
  await click('#compare');
  await wait(`${paint}.visible === ${drawn.visible}`);
  await click('#reset');
  await wait(`${paint}.dark === ${blank.dark}`);
  await click('button[data-tool=brush]');
  await click('#sound');
  for (const line of lines) await draw(line);
  assert.ok((await evaluate(paint)).dark > drawn.dark, 'copy contains ink');
  assert.equal(await evaluate(count), 1, 'free drawing is ungraded');
  await audit();
  await mode('trace');
  assert.equal(await evaluate(data + '.step'), '4');
  await click('#reset');
  const tapStroke = name => evaluate(`[...document.querySelectorAll('#choices button')]
    .find(b => b.textContent === ${JSON.stringify(name)}).click()`);
  await evaluate("[...document.querySelectorAll('#choices button')].find(b => b.textContent !== '横').click()");
  assert.equal(await evaluate(data + '.step'), '0', 'a wrong tap leaves the current step available');
  for (const name of '横竖撇捺') await tapStroke(name);
  await wait(`${count} === 2 && !document.querySelector("#seal").hidden`);
  assert.equal(await evaluate('window.chimes'), 5, 'mute silences completion');
  await click('#next');
  await wait(`${data}.char !== '木' && ${data}.step === '0'`);
  if (mobile) await click('#bank-open');
  await click('#theme-open');
  await click('[data-theme="0"]');
  await click('#bank [data-char="一"]');
  await wait(`${data}.char === '一'`);
  await tapStroke('横');
  await wait(count + ' === 3');
  await evaluate('window.beforeReload = true');
  await send('Page.reload');
  await wait(`!window.beforeReload && document.readyState === 'complete' &&
    document.querySelector('#count') && ${count} === 3`);
  await click('#shelf-open');
  await wait('document.querySelector("#shelf").open');
  assert.equal(await evaluate('document.querySelector("#collection").textContent'), '一木木');
  await click('#collection button');
  await wait(`!document.querySelector("#shelf").open && ${data}.char === '一' && ${data}.step === '0'`);
  await send('Page.removeScriptToEvaluateOnNewDocument', injection);
  await audit();
  console.log('Writing', width, height, mobile ? 'touch' : 'mouse', 'passed');
}
run(writing).catch(error => { console.error(error); process.exitCode = 1; });
