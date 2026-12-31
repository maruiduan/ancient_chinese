// DRILL_SHOTS=/workspace/burst-drill/shots node tests/e2e/drill.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');
const pinyin = require('../../www/drill/packs/pinyin.json');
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

// Catch even short-lived fields, including in overlays and between cards.
function watchPage() {
  const forbidden = 'input, textarea, [contenteditable], [role=textbox], kbd, .keyboard, .keyrow, [data-key]';
  window.fields = [];
  window.answers = [];
  window.starFlights = 0;
  window.celebrations = 0;
  new MutationObserver(changes => {
    for (const { addedNodes, attributeName, target } of changes) {
      for (const node of addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches('.flying-star')) window.starFlights++;
        if (node.matches('.confetti') && !node.previousElementSibling?.matches('.confetti')) window.celebrations++;
        const field = node.matches(forbidden) ? node : node.querySelector(forbidden);
        if (field) window.fields.push(field.outerHTML);
      }
      if (attributeName === 'data-status' && target.id === 'question' &&
          ['correct', 'wrong'].includes(target.dataset.status)) {
        window.answers.push({ ...target.dataset, context: target.querySelector('.context').innerText,
          right: target.querySelector('.right')?.dataset.answer,
          disabled: [...target.querySelectorAll('button')].every(b => b.disabled) });
      }
    }
  }).observe(document, { subtree: true, childList: true, attributeFilter: ['data-status'] });
}

// Exercise the actual download and detached file chooser without writing a file.
async function backupRoundTrip() {
  let url, file;
  const anchor = HTMLAnchorElement.prototype, download = anchor.click;
  const input = HTMLInputElement.prototype, pick = input.click;
  const confirm = window.confirm;
  try {
    anchor.click = function () { url = this.href; };
    document.querySelector('#drill-export').click();
    const bank = await (await fetch(url)).blob();
    document.querySelector('select[name=length]').value = 8;
    document.querySelector('#drill-settings button').click();
    input.click = function () { file = this; };
    document.querySelector('#drill-import').click();
    if (file.isConnected || file.type !== 'file') return false;
    const files = new DataTransfer();
    files.items.add(new File([bank], 'progress.json', { type: 'application/json' }));
    file.files = files.files;
    window.confirm = () => true;
    await file.onchange();
    return document.querySelector('[data-parent=stats]').getAttribute('aria-pressed') === 'true';
  } finally {
    anchor.click = download;
    input.click = pick;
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
  const script = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + watchPage + ')()' });
  await navigate(url);

  // controls.wait also fails on any page exception, console/log error, failed
  // resource request or HTTP error observed by the shared browser harness.
  const find = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const visible = selector => wait(find(selector) + '?.checkVisibility()');
  const question = find('#question');
  let pack = pinyin;
  const choice = value => '#question [data-answer="' + value + '"]';
  async function ready(mode) {
    await visible('#question[data-status=ready]' + (mode ? '[data-mode=' + mode + ']' : ''));
    const card = await evaluate(`(() => {
      const q = ${question};
      return { ...q.dataset, text: q.querySelector('.stimulus')?.innerText || '',
        buttons: [...q.querySelectorAll('.option')].map(b => {
          const { width, height } = b.getBoundingClientRect();
          return { value: b.dataset.answer, width, height };
        }) };
    })()`);
    const item = pack.items.find(i => i.id === card.id);
    assert.ok(item, 'Unrecognized item ' + card.id);
    const reverse = ['read', 'hear'].includes(card.mode);
    const rule = card.mode === 'rule';
    const listening = ['listen', 'hear'].includes(card.mode) || (pack === phonics && card.mode === 'contrast');
    const answer = rule ? item.rule.answer : reverse ? item.prompt.text : item.answer;
    const decoys = rule ? item.rule.decoys : reverse ? item.choices : item.decoys;
    assert.equal(card.text, listening ? '' : reverse || rule ? item.answer : item.prompt.text);
    assert.deepEqual(card.buttons.map(b => b.value).sort(), [answer, ...decoys].sort());
    assert.ok(card.buttons.every(b => b.width >= 100 && b.height >= 72), 'Small tap target');
    return { item, mode: card.mode, answer, decoys };
  }
  async function layout() {
    await wait('document.fonts.status === "loaded"');
    assert.deepEqual(await evaluate('window.fields'), []);
    const size = await evaluate('[document.documentElement.scrollWidth, document.documentElement.scrollHeight]');
    assert.deepEqual(size, [width, height], 'Viewport overflow');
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
  let answered = 0;
  async function respond(card, correct = true) {
    await tap(choice(correct ? card.answer : card.decoys[0]));
    await wait('window.answers.length === ' + ++answered);
    const result = await evaluate('window.answers.at(-1)');
    assert.equal(result.id, card.item.id);
    assert.equal(result.status, correct ? 'correct' : 'wrong');
    assert.equal(result.right, card.answer);
    assert.ok(result.disabled && result.context.includes(card.answer));
    const stat = await evaluate(`JSON.parse(localStorage.getItem('lucca.drill.v1.${pack.id}')).progress.items['${card.item.id}']`);
    assert.ok(stat.ms > 0);
    return stat;
  }

  const first = await ready('read');
  const missed = first.item;
  assert.equal(await evaluate('location.href'), url);
  assert.equal(await evaluate('performance.getEntriesByType("navigation")[0].responseStatus'), 200);
  await visible('#world[data-renderer=webgl]');
  await layout();
  const png = await screenshot(mobile ? 'mobile' : 'desktop');
  const pixels = await send('Runtime.evaluate', {
    expression: `(${minePixels})('${png}')`, awaitPromise: true, returnByValue: true,
  });
  assert.ok(pixels.result.value > 32, pixels.exceptionDetails?.exception?.description || 'Missing or blank WebGL mine');

  await respond(first, false);
  assert.equal(await evaluate('window.starFlights'), 0);
  assert.equal(await evaluate(find('#star-count') + '.innerText'), '0');
  const between = [];
  for (;;) {
    const card = await ready();
    if (card.item.id === missed.id) {
      assert.equal(card.mode, 'read');
      break;
    }
    between.push(card.item.id);
    assert.ok(between.length <= 4, 'Missed item did not return in time');
    await respond(card);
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

  await tap('#map');
  await visible('.map-row');
  await layout();
  await tap('#close');
  await tap('#parent');
  for (const tab of ['stats', 'groups', 'custom', 'settings']) {
    await visible('[data-parent=' + tab + ']');
    await tap('[data-parent=' + tab + ']');
    await visible('[data-parent=' + tab + '][aria-pressed=true]');
    await layout();
  }
  await evaluate('document.querySelector("select[name=length]").value = 1');
  await tap('#drill-settings button');
  const result = await send('Runtime.evaluate', {
    expression: '(' + backupRoundTrip + ')()', awaitPromise: true, returnByValue: true,
  });
  assert.ok(result.result.value, result.exceptionDetails?.exception?.description || 'Import failed');
  await tap('[data-parent=settings]');
  await visible('select[name=length]');
  assert.equal(await evaluate('document.querySelector("select[name=length]").value'), '1');
  await tap('#close');
  await wait('document.querySelector("#quest").innerText === "摸底挑战"');
  async function switchTo(selector) {
    await tap('#modes');
    await visible('#panel ' + selector);
    await layout();
    await tap('#panel ' + selector);
    await wait('!document.querySelector("dialog[open]")');
  }
  const device = mobile ? 'mobile' : 'desktop';
  const capture = async name => {
    await layout();
    if (process.env.DRILL_SHOTS) await screenshot(device + '-' + name);
  };
  for (const mode of pinyin.modes) {
    await switchTo('[data-mode=' + mode + ']');
    const card = await ready(mode);
    await layout();
    if (mode === 'choice' && process.env.DRILL_SHOTS) await screenshot(device + '-choice');
    if (mode === 'read') await tap('#question .replay');
    const stat = await respond(card);
    if (mode === 'read') assert.equal(stat.fastStreak, 0, 'Hint counted as independent');
    await visible('#summary');
    assert.ok(await evaluate(find('#summary') + '.innerText.includes("100%")'));
    await layout();
  }

  pack = phonics;
  await switchTo('[data-pack=phonics]');
  await ready('rule');
  assert.equal(await evaluate(find('#star-count') + '.innerText'), '0');
  for (const mode of phonics.modes) {
    await switchTo('[data-mode=' + mode + ']');
    const card = await ready(mode);
    await layout();
    if (mode !== 'contrast' && process.env.DRILL_SHOTS) await screenshot(device + '-phonics-' + mode);
    await respond(card);
  }

  // Start a new learner. Earn the goal and equipment with real taps.
  const readSave = 'JSON.parse(localStorage.getItem("lucca.drill.v1.pinyin"))';
  await evaluate('localStorage.removeItem("lucca.drill.v1.pinyin")');
  pack = pinyin;
  await switchTo('[data-pack=pinyin]');
  await ready('read');
  await tap('#stars');
  await visible('.island:disabled');
  await layout();
  assert.ok(await evaluate('document.querySelectorAll(".island:disabled, .prize:disabled").length === 5'));
  await tap('#close');
  await tap('#parent');
  await tap('[data-parent=settings]');
  await evaluate('document.querySelector("select[name=length]").value = 11');
  await evaluate('document.querySelector("select[name=target]").value = 10');
  await tap('#drill-settings button');
  await tap('#close');
  await wait('!document.querySelector("dialog[open]")');
  await switchTo('[data-mode=choice]');
  const flights = await evaluate('window.starFlights');
  for (let i = 0; i < 11; i++) {
    const card = await ready('choice');
    await delay(350);
    await respond(card);
    const total = Math.max(2, (i + 1) * 3 - 2);
    assert.equal(await evaluate(readSave + '.stars.total'), total);
    assert.equal(await evaluate('window.starFlights'), flights + total);
    if (i === 10) {
      assert.equal(await evaluate(readSave + '.history.at(-1).rating'), 3);
      await visible('#stars[data-reached=true]');
      await visible('#celebration');
      await delay(260);
      await capture('goal');
    }
  }
  await visible('#summary [data-rating="3"]');
  await wait('document.querySelector("#summary").getAnimations({ subtree:true }).length === 0');
  assert.equal(await evaluate(readSave + '.history.at(-1).stars'), 31);
  await capture('round');
  await tap('#map');
  await visible('.layer-title [data-rating="3"]');
  await visible('.map-row [data-rating="3"]');
  await capture('map');
  await tap('#close');
  await tap('#parent');
  await visible('.pf-stars');
  assert.ok(await evaluate(find('.pf-stars') + '.innerText.includes("31")'));
  assert.ok(await evaluate(find('.pf-mastery') + '.innerText.includes("0 / ' + pack.items.length + '")'));
  await capture('parent');
  await tap('#close');
  await tap('.prize-link');
  await visible('[data-island=twins]:enabled');
  await visible('[data-island=rainbow]:disabled');
  await tap('[data-prize=hat]');
  await visible('[data-prize=hat][aria-pressed=true]');
  await capture('rewards');
  await tap('[data-island=twins]');
  for (let i = 0; i < 6; i++) await respond(await ready(i % 2 ? 'choice' : 'read'));
  await visible('#summary [data-rating="3"]');
  assert.equal(await evaluate(readSave + '.stars.best.twins'), 3);
  assert.equal(await evaluate('window.celebrations'), 1);

  // Include past practice days to test cross-day calendar and restored gear.
  const taps = answered;
  await evaluate(`(() => {
    const state = ${readSave}, d = new Date();
    for (const n of [8, 31, 14, 20]) {
      d.setDate(d.getDate() - 1);
      const key = [d.getFullYear(), d.getMonth()+1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-');
      state.stars.days[key] = n;
      state.stars.total += n;
    }
    localStorage.setItem('lucca.drill.v1.pinyin', JSON.stringify(state));
  })()`);
  await navigate(url);
  await visible('#world[data-renderer=webgl]');
  await wait('document.querySelector("#star-count")?.innerText === "120"');
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: script.identifier });
  await tap('#stars');
  await visible('[data-prize=hat][aria-pressed=true]');
  await visible('[data-island=twins] [data-rating="3"]');
  await tap('[data-prize=pickaxe]');
  await tap('[data-prize=boat]');
  assert.deepEqual(await evaluate(readSave + '.stars.equipped'), { hat: true, pickaxe: true, boat: true });
  await capture('collection');
  await tap('.treasure-tabs button:last-child');
  await visible('.calendar .achieved[aria-current=date]');
  assert.equal(await evaluate(find('.streak') + '.innerText'), '连续练习 5 天');
  assert.equal(await evaluate(find('.calendar [aria-current=date] strong') + '.innerText'), '47');
  await capture('calendar');
  await tap('.month button:first-child');
  await visible('.month button:last-child:enabled');
  await tap('.month button:last-child');
  await visible('.calendar [aria-current=date]');
  await tap('#close');
  await ready('read');
  await capture('miner');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tap('#sound');
  await tap('#stars');
  await tap('[data-island=rainbow]');
  await visible('#question[data-status=ready]');
  assert.equal(await evaluate(find('#quest') + '.innerText'), '彩虹岛');
  answered = 0;
  await respond(await ready(), false);
  await layout();
  assert.equal(await evaluate(readSave + '.stars.total'), 120);
  await respond(await ready());
  assert.equal(await evaluate(readSave + '.stars.total'), 122);
  assert.equal(await evaluate('window.starFlights'), 0);
  await send('Emulation.setEmulatedMedia', { features: [] });
  await wait('window.fields.length === 0');
  console.log({
    width, height, http: 200, webglColors: pixels.result.value,
    retryAfter: between.length, taps: taps + answered, modes: pinyin.modes.length + phonics.modes.length,
    pointer: mobile ? 'touch' : 'mouse', errors: 0, overflow: 0,
  });
}

run(drill, 60000).catch(error => { console.error(error); process.exitCode = 1; });
