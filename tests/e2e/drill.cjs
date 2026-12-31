// DRILL_SHOTS=/workspace/burst-drill/shots node tests/e2e/drill.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');
const { items } = require('../../www/drill/packs/pinyin.json');
const phonics = require('../../www/drill/packs/phonics.json');

// Read pixels from the actual composited screenshot. A mobile WebGL canvas
// can discard its drawing buffer between frames. Exclude the HUD at the edges.
async function minePixels(png) {
  const canvas = document.querySelector('#world');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return 0;
  const bytes = Uint8Array.from(atob(png), c => c.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const { x, y, width, height } = canvas.getBoundingClientRect();
  const ctx = new OffscreenCanvas(96, 64).getContext('2d');
  ctx.drawImage(image, x + width * .1, y + height * .22, width * .8, height * .56, 0, 0, 96, 64);
  image.close();
  const pixels = ctx.getImageData(0, 0, 96, 64).data;
  const colors = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    colors.add((pixels[i] >> 4) * 256 + (pixels[i + 1] >> 4) * 16 + (pixels[i + 2] >> 4));
  }
  return colors.size;
}

// Round-trip the actual parent download through a file input, without leaving
// a download on the machine. Flip the preference first to prove it is restored.
async function backupRoundTrip() {
  let url;
  const anchor = HTMLAnchorElement.prototype, click = anchor.click;
  const confirm = window.confirm;
  try {
    anchor.click = function () { url = this.href; };
    document.querySelector('#drill-export').click();
    const bank = await (await fetch(url)).blob();
    document.querySelector('input[name=tone]').click();
    document.querySelector('#drill-settings').requestSubmit();
    const file = document.querySelector('input[name=backup]');
    const files = new DataTransfer();
    files.items.add(new File([bank], 'progress.json', { type: 'application/json' }));
    file.files = files.files;
    window.confirm = () => true;
    await file.onchange();
    return !file.isConnected;
  } finally {
    anchor.click = click;
    window.confirm = confirm;
  }
}

async function drill(send, _site, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  const width = mobile ? 390 : 1280, height = mobile ? 844 : 800;
  const url = www + '/drill/';
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await navigate(url);

  // controls.wait also fails on any page exception, console/log error, failed
  // resource request or HTTP error observed by the shared browser harness.
  const find = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const visible = selector => wait(find(selector) + '?.checkVisibility()');
  const question = find('#question');
  async function ready(mode) {
    await visible('#question[data-status=ready]' + (mode ? '[data-mode=' + mode + ']' : ''));
    const state = await evaluate(`({ ...${question}.dataset })`);
    const item = items.find(item => item.id === state.id);
    assert.ok(item, 'Unrecognized item ' + state.id);
    return { item, mode: state.mode };
  }
  async function layout() {
    await wait('document.fonts.status === "loaded"');
    assert.equal(await evaluate('document.documentElement.scrollWidth'), width);
    if (await evaluate('!document.querySelector("dialog[open]")')) {
      assert.deepEqual(await evaluate('(' + inspectText + ')()'), []);
    } else {
      assert.ok(await evaluate('document.querySelector("#panel-body").scrollWidth <= document.querySelector("#panel-body").clientWidth'));
    }
  }
  async function screenshot(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    if (process.env.DRILL_SHOTS) {
      fs.mkdirSync(process.env.DRILL_SHOTS, { recursive: true });
      fs.writeFileSync(path.join(process.env.DRILL_SHOTS, name + '.png'), Buffer.from(data, 'base64'));
    }
    return data;
  }
  async function tap(selector) {
    const point = await evaluate(`(() => {
      const el = ${find(selector)}, rect = el.getBoundingClientRect();
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      return el.contains(document.elementFromPoint(x, y)) && { x, y };
    })()`);
    assert.ok(point, 'Unreachable button ' + selector);
    if (mobile) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      for (const type of ['mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
    }
  }
  async function typeAnswer(keys) {
    for (const key of [...keys, 'Enter']) {
      if (mobile) await tap('[data-key="' + key + '"]');
      else {
        const code = key === 'Enter' ? key : /\d/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase();
        for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', {
          type, code, key, windowsVirtualKeyCode: key === 'Enter' ? 13 : key.toUpperCase().charCodeAt(0),
        });
      }
    }
  }

  const { item: missed } = await ready('read');
  assert.equal(await evaluate('location.href'), url);
  assert.equal(await evaluate('performance.getEntriesByType("navigation")[0].responseStatus'), 200);
  await visible('#world[data-renderer=webgl]');
  await layout();
  const png = await screenshot(mobile ? 'mobile' : 'desktop');
  const pixels = await send('Runtime.evaluate', {
    expression: `(${minePixels})('${png}')`, awaitPromise: true, returnByValue: true,
  });
  assert.ok(pixels.result.value > 32, pixels.exceptionDetails?.exception?.description || 'Missing or blank WebGL mine');

  const choice = value => '#question [data-answer="' + value + '"]';
  await tap(choice(missed.choices[0]));
  await visible('#question[data-status=wrong]');
  assert.ok(await evaluate(find('#question .context') + '.innerText.includes(' + JSON.stringify(missed.prompt.text) + ')'));
  const between = [];
  for (;;) {
    const { item, mode } = await ready();
    if (item.id === missed.id) {
      assert.equal(mode, 'read');
      break;
    }
    between.push(item.id);
    assert.ok(between.length <= 4, 'Missed item did not return in time');
    if (mode === 'type') await typeAnswer(item.keys);
    else await tap(choice(mode === 'read' ? item.prompt.text : item.answer));
    await visible('#question[data-status=correct]');
  }
  assert.ok(between.length >= 2, 'Missed item returned too soon');
  await tap('#mistakes');
  await visible('#only-mistakes:enabled');
  await layout();
  assert.ok(await evaluate(find('#panel') + '.innerText.includes(' + JSON.stringify(missed.prompt.text) + ')'));
  if (mobile) await screenshot('mistakes');
  await click('#only-mistakes');
  await wait('!document.querySelector("dialog[open]")');
  assert.equal((await ready()).item.id, missed.id);

  await tap('#parent');
  await visible('[data-parent=settings]');
  await click('[data-parent=settings]');
  await visible('input[name=tone]');
  await click('input[name=tone]');
  await evaluate('document.querySelector("input[name=length]").value = 1');
  await click('#drill-settings button[type=submit]');
  if (!mobile) {
    const result = await send('Runtime.evaluate', {
      expression: '(' + backupRoundTrip + ')()', awaitPromise: true, returnByValue: true,
    });
    assert.ok(result.result.value, result.exceptionDetails?.exception?.description || 'Import failed');
    await click('[data-parent=settings]');
    assert.ok(await evaluate('document.querySelector("input[name=tone]").checked'));
  }
  await click('#close');
  async function switchTo(selector) {
    await tap('#modes');
    await visible('#panel ' + selector);
    await click('#panel ' + selector);
  }
  await switchTo('[data-mode=type]');
  const { item } = await ready('type');
  await layout();
  if (process.env.DRILL_SHOTS) await screenshot(mobile ? 'mobile-typing' : 'desktop-typing');
  assert.ok(item.numbered);
  await typeAnswer(item.numbered);
  await visible('#question[data-status=correct]');
  await visible('#summary');
  assert.ok(await evaluate(find('#summary') + '.innerText.includes("100%")'));
  await layout();

  await switchTo('[data-mode=tiles]');
  const { item: tileItem } = await ready('tiles');
  for (const [answer] of tileItem.tiles) {
    const labels = await evaluate('[...document.querySelectorAll(".tile")].map(b => b.innerText)');
    const index = labels.indexOf(answer);
    assert.notEqual(index, -1);
    await tap('.tile:nth-child(' + (index + 1) + ')');
  }
  await visible('#question[data-status=correct]');
  await visible('#summary');
  await switchTo('[data-pack=phonics]');
  await visible('#question[data-status=ready]');
  await layout();
  const word = await evaluate(question + '.dataset.id');
  assert.ok(phonics.items.some(item => item.id === word));
  console.log({
    width, height, http: 200, webglColors: pixels.result.value,
    retryAfter: between.length, input: mobile ? 'touch' : 'physical',
  });
}

run(drill, 30000).catch(error => { console.error(error); process.exitCode = 1; });
