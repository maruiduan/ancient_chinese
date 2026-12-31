// SHOTS=/path/to/shots node tests/e2e/phonics-rules.cjs www
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Both scenes preserve their framebuffers. Require varied painted pixels
// as well as a live WebGL context to reject an empty or solid canvas.
function painted(canvas) {
  if (!canvas?.checkVisibility() || !canvas.width || !canvas.height) return false;
  const gl = canvas.getContext('webgl2');
  if (!gl || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return false;
  const sample = document.createElement('canvas');
  sample.width = 96;
  sample.height = 80;
  const ctx = sample.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 96, 80);
  const pixels = ctx.getImageData(0, 0, 96, 80).data;
  const colors = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 128) colors.add((pixels[i] >> 4) * 256 + (pixels[i+1] >> 4) * 16 + (pixels[i+2] >> 4));
  }
  return colors.size > 30;
}

function overflow(width) {
  const issues = [];
  if (document.documentElement.scrollWidth > width) issues.push('horizontal page overflow');
  const modal = document.querySelector('dialog[open]');
  if (modal && (modal.scrollWidth > modal.clientWidth || modal.scrollHeight > modal.clientHeight + 1)) {
    issues.push('dialog overflow');
  }
  const buttons = [];
  for (const el of (modal || document).querySelectorAll('button,a,summary')) {
    if (!el.checkVisibility({ visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect(), name = el.id || el.ariaLabel || el.textContent;
    if (el.scrollWidth > el.clientWidth + 2 || r.x < -1 || r.right > width + 1) issues.push(name + ' clipped');
    for (const { box, label } of buttons) {
      if (Math.min(r.right, box.right) > Math.max(r.left, box.left) + 2 &&
          Math.min(r.bottom, box.bottom) > Math.max(r.top, box.top) + 2) issues.push(name + ' overlaps ' + label);
    }
    buttons.push({ box: r, label: name });
  }
  return issues;
}

async function phonicsRules(send, _, base, mobile) {
  const { evaluate, wait, navigate } = controls(send);
  const [width, height] = mobile ? [390, 844] : [1280, 800];
  const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
  async function layout(view) {
    // controls.wait also fails on page exceptions, console errors, network failures and HTTP errors.
    await wait('document.fonts.status === "loaded"');
    const errors = await evaluate(`(${overflow})(${width})`);
    // Under a native modal the underlying page is intentionally obscured.
    if (!await evaluate('document.querySelector("dialog[open]") !== null')) {
      errors.push(...await evaluate(`(${inspectText})()`));
    }
    assert.deepEqual(errors, [], `${width} ${view}: ${errors.join(', ')}`);
  }
  async function capture(name) {
    if (!process.env.SHOTS) return;
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(process.env.SHOTS, { recursive: true });
    fs.writeFileSync(path.join(process.env.SHOTS, name + '.png'), Buffer.from(data, 'base64'));
  }

  async function center(selector) {
    await wait(`${query(selector)}?.checkVisibility() && !${query(selector)}.disabled`);
    return evaluate(`(() => {
      const el = ${query(selector)};
      el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
  }
  async function pointer(start, end) {
    const event = (type, point) => mobile
      ? send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: type === 'End' ? [] : [point] })
      : send('Input.dispatchMouseEvent', {
        type: { Start: 'mousePressed', Move: 'mouseMoved', End: 'mouseReleased' }[type],
        ...point, button: 'left', buttons: type === 'End' ? 0 : 1, clickCount: 1,
      });
    await event('Start', start);
    if (end) for (const t of [.25, .6, 1]) {
      await event('Move', { x: start.x + t * (end.x - start.x), y: start.y + t * (end.y - start.y) });
    }
    await event('End', end || start);
  }
  const tap = async selector => pointer(await center(selector));
  async function press(key) {
    const letter = key.length === 1;
    const code = letter ? 'Key' + key.toUpperCase() : key;
    const windowsVirtualKeyCode = letter ? key.toUpperCase().charCodeAt(0) : key === 'Enter' ? 13 : 27;
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode });
    }
  }

  await navigate('about:blank');
  await wait('location.href === "about:blank"');
  await send('Storage.clearDataForOrigin', { origin: base, storageTypes: 'all' });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 2 });
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await navigate(base + '/phonics-rules/');
  await wait(`${query('#start-placement')}?.checkVisibility() && (${painted})(${query('#world')})`);
  assert.equal(await evaluate('performance.getEntriesByType("navigation")[0].responseStatus'), 200);
  await layout('map');
  await capture(mobile ? 'mobile' : 'map');

  await tap('[data-group="magic"]');
  await tap('[data-rule="magic-e"]');
  const demo = query('#demo');
  await wait(`${demo}?.dataset.handle && ${demo}.dataset.active === 'false' && (${painted})(${demo})`);
  const { left, top, x, y, toX, toY, word } = await evaluate(`(() => {
    const c = ${demo}, r = c.getBoundingClientRect();
    return { left: r.left, top: r.top, ...JSON.parse(c.dataset.handle), word: c.dataset.word };
  })()`);
  assert.ok(Math.hypot(toX - x, toY - y) > 20, 'distinct dock and detached e');
  await pointer({ x: left + x, y: top + y }, { x: left + toX, y: top + toY });
  await wait(`${demo}.dataset.active === 'true' && ${demo}.dataset.word === ${JSON.stringify(word + 'e')}`);
  await delay(700); // let the letter land before capturing the scene
  await layout('magic e');
  if (!mobile) await capture('magic-e');

  const pack = require('../../www/phonics-rules/packs/phonics-rules.json');
  const bank = new Map(pack.map(item => [item.id, item]));
  const exam = query('#exam'), next = query('#exam [data-next]');
  const current = `${exam}.open && ${exam}.dataset.itemId`;
  async function respond(item, wrong = false, captureTyping = false) {
    const answer = wrong ? item.decoys[0] : item.answer;
    // Wait for the prompt to finish before hit testing a newly mounted keyboard.
    if (item.kind === 'spell' || item.probeKey) {
      await wait(`!${query('#exam [data-listen].ex-playing')}`, 240);
      assert.ok(!await evaluate(`${query('#exam [data-parent]')}?.checkVisibility()`), 'audio prompt played');
    }
    if (item.kind === 'spell') {
      for (const [index, letter] of [...answer].entries()) {
        if (mobile) await tap(`#exam [data-key="${letter}"]`);
        else await press(letter);
        if (captureTyping && index === 1) await capture('exam');
      }
      assert.equal(await evaluate(`${query('#exam output')}.textContent`), answer);
      if (mobile) await tap('#exam [data-submit]');
      else await press('Enter');
    } else {
      const choice = `#exam [data-choice=${JSON.stringify(answer)}]`;
      if (item.kind === 'sort') await pointer(await center('#exam [data-drag-word]'), await center(choice));
      else await tap(choice);
    }
    const changed = `(${current}) !== ${JSON.stringify(item.id)}`;
    await wait(`${changed} || ${next}?.checkVisibility()`);
    if (wrong) {
      assert.equal(await evaluate(current), item.id);
      assert.ok(await evaluate(`${next}?.checkVisibility()`), 'immediate correction');
      assert.equal(await evaluate(`${query('#exam .ex-feedback strong')}.textContent`), item.answer);
    }
    if (await evaluate(`${next}?.checkVisibility()`)) await tap('#exam [data-next]');
    await wait(changed);
  }
  await tap('#quick');
  await wait(current);
  const missed = await evaluate(current);
  assert.notEqual(bank.get(missed).kind, 'spell');
  let retry, spelled = false;
  for (let i = 0; i < 14 && await evaluate(current); i++) {
    const item = bank.get(await evaluate(current));
    assert.ok(item, 'every displayed item must be exported');
    if (item.id === missed && i) retry = i - 1;
    const firstSpell = item.kind === 'spell' && !spelled;
    if (i === 0 || firstSpell) await layout(item.kind);
    await respond(item, i === 0, !mobile && firstSpell);
    if (firstSpell) spelled = true;
  }
  assert.ok(retry >= 2 && retry <= 4, 'wrong item returned after ' + retry + ' intervening questions');
  assert.ok(spelled);
  await tap('#result[open] [data-close]');
  await tap('#mistakes');
  await tap('[data-test="mistakes"]');
  await wait(current);
  assert.equal(await evaluate(current), missed, 'the corrected retry still needs independent retrieval');
  await respond(bank.get(missed));
  await tap('#result[open] [data-close]');
  await tap('#back-map');
  await tap('[data-group="soft"]');
  await tap('[data-rule="soft-c"]');
  await wait(`${demo}.dataset.word === 'cat'`);
  await tap('[data-example="3"]');
  await wait(`${demo}.dataset.word === 'cent'`);
  await layout('soft c');
  await tap('#back-map');
  await tap('[data-course="py"]');
  await tap('#start-placement');
  await wait(current);
  const item = bank.get(await evaluate(current));
  assert.match(item.group, /^py-/);
  await respond(item);
  const encoding = bank.get(await evaluate(current));
  assert.equal(encoding.kind, 'spell');
  await respond(encoding);
  assert.notEqual(bank.get(await evaluate(current)).group, item.group);
  await press('Escape');
  await wait(`!${exam}.open`);
  await layout('pinyin map');
  console.log(`${width}×${height} HTTP 200, WebGL, no layout or browser errors, magic e drag, spelling, retry after ${retry}, soft c and pinyin placement passed`);
}

run(phonicsRules, 45000).catch(error => { console.error(error); process.exitCode = 1; });
