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

function tapOnly() {
  const forbidden = document.querySelector('input, textarea, [contenteditable], [role="textbox"], kbd, ' +
    '[aria-keyshortcuts], [data-key], [data-submit], .ex-board, .ex-writing, [data-drag-word]');
  return forbidden?.outerHTML || document.body.textContent.match(/qwerty|键盘|打字|输入/i)?.[0] || null;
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
    if (el.hasAttribute('data-choice') && (r.height < 64 || r.width < 64)) issues.push(name + ' too small');
    for (const { box, label } of buttons) {
      if (Math.min(r.right, box.right) > Math.max(r.left, box.left) + 2 &&
          Math.min(r.bottom, box.bottom) > Math.max(r.top, box.top) + 2) issues.push(name + ' overlaps ' + label);
    }
    buttons.push({ box: r, label: name });
  }
  return issues;
}

// Exercise the actual question renderer for every card, without playing
// thousands of recordings or writing fabricated attempts to the logbook.
async function checkBank(tapOnly, overflow) {
  const { items } = await import('./curriculum.js');
  const { renderQuestion } = await import('./exam.js');
  const dialog = document.querySelector('#exam');
  dialog.showModal();
  try {
    for (const item of items) {
      const audio = renderQuestion(dialog, item, { mode: 'quick', title: '站点快练', done: 1, total: 6, fast: true });
      const issues = overflow(innerWidth);
      const forbidden = tapOnly();
      if (forbidden) issues.push(forbidden);
      const shown = dialog.querySelector('#ex-word')?.textContent || '';
      if (shown !== (item.cue === 'audio' ? '' : item.word)) issues.push('wrong visual cue');
      if (audio !== (item.cue === 'audio' || !!item.probeKey)) issues.push('wrong audio cue');
      const choices = [...dialog.querySelectorAll('[data-choice]')].map(button => button.innerText.trim());
      const expected = [item.answer, ...item.decoys];
      if (choices.length !== expected.length || expected.some(option => !choices.includes(option))) {
        issues.push('wrong choices');
      }
      if (issues.length) throw new Error(item.id + ' ' + issues.join(', '));
    }
    return items.length;
  } finally {
    dialog.close();
    dialog.replaceChildren();
  }
}

async function phonicsRules(send, _, base, mobile) {
  const { evaluate, wait, navigate } = controls(send);
  const [width, height] = mobile ? [390, 844] : [1280, 800];
  const query = selector => `document.querySelector(${JSON.stringify(selector)})`;
  const storage = 'lucca.letter-islands.v1';
  const stars = () => evaluate(`JSON.parse(localStorage.getItem('${storage}')).stars`);
  const hat = '#sheet [data-equip="hat"]';
  const reef = '#sheet [data-level="reef"]';
  async function rewardPane(name) {
    await tap(`#sheet [data-pane="${name}"]`);
    await wait(query(`#sheet [data-pane="${name}"][aria-pressed="true"]`));
    await layout(name);
  }
  async function layout(view) {
    // controls.wait also fails on page exceptions, console errors, network failures and HTTP errors.
    await wait('document.fonts.status === "loaded"');
    assert.equal(await evaluate(`(${tapOnly})()`), null, view);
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
  async function tap(selector) {
    const point = await center(selector);
    if (mobile) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      for (const type of ['mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      }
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

  await tap('#star-hub');
  await wait(query(hat));
  await layout('locked rewards');
  assert.ok(await evaluate(`${query(hat)}.disabled`));
  await rewardPane('levels');
  assert.ok(await evaluate(`${query(reef)}.disabled`));
  await tap('#sheet [data-close]');

  await tap('[data-group="magic"]');
  await tap('[data-rule="magic-e"]');
  const demo = query('#demo');
  await wait(`${demo}?.dataset.handle && ${demo}.dataset.active === 'false' && (${painted})(${demo})`);
  const { x, y, toX, toY } = await evaluate(`JSON.parse(${demo}.dataset.handle)`);
  const word = await evaluate(`${demo}.dataset.word`);
  assert.ok(Math.hypot(toX - x, toY - y) > 20, 'distinct dock and detached e');
  await tap('#toggle');
  await wait(`${demo}.dataset.active === 'true' && ${demo}.dataset.word === ${JSON.stringify(word + 'e')}`);
  await delay(700); // let the letter land before capturing the scene
  await layout('magic e');
  if (!mobile) await capture('magic-e');

  const pack = require('../../www/phonics-rules/packs/phonics-rules.json');
  const bank = new Map(pack.map(item => [item.id, item]));
  const exam = query('#exam'), next = query('#exam [data-next]');
  const current = `${exam}.open && ${exam}.dataset.itemId`;
  async function respond(item, { wrong = false, shot, goal = false, pause = 0 } = {}) {
    const answer = wrong ? item.decoys[0] : item.answer;
    if (item.cue === 'audio' || item.probeKey) {
      await wait(`${query('#exam [data-listen]:not(.ex-playing)')}`, 240);
      assert.ok(!await evaluate(`${query('#exam [data-parent]')}?.checkVisibility()`), 'audio prompt played');
    }
    await layout(item.id);
    if (shot) await capture(shot);
    if (process.env.SHOTS && pause) await delay(pause);
    await tap(`#exam [data-choice=${JSON.stringify(answer)}]`);
    if (goal) {
      await wait(`${query('#exam .ex-celebrate')}?.checkVisibility()`);
      assert.equal(await evaluate(`document.querySelectorAll('#exam .ex-flight .gold-star').length`), 3);
      assert.equal(await evaluate(`${query('#exam .ex-stars progress')}.value`), 30);
      assert.equal(await evaluate(`${query('#exam [data-star-total]')}.textContent.trim()`), '30');
      await layout('goal celebration');
      if (mobile && process.env.SHOTS) {
        await delay(320);
        await capture('goal-mobile');
      }
    }
    const changed = `(${current}) !== ${JSON.stringify(item.id)}`;
    await wait(`${changed} || ${next}?.checkVisibility()`);
    if (wrong) {
      await layout('correction');
      assert.equal(await evaluate(current), item.id);
      assert.equal(await evaluate(query('#exam .ex-gain')), null);
      assert.ok(await evaluate(`${next}?.checkVisibility()`), 'immediate correction');
      assert.equal(await evaluate(`${query('#exam .ex-feedback strong')}.textContent`), item.answer);
    }
    if (await evaluate(`${next}?.checkVisibility()`)) await tap('#exam [data-next]');
    await wait(changed);
  }
  await tap('#quick');
  await wait(current);
  assert.equal(await evaluate(`${query('#exam .ex-stars progress')}.max`), 30);
  let missed, retry;
  const seen = new Set();
  const expectedTotals = [2, 2, 4, 6, 9, 12, 15];
  for (let i = 0; i < 14 && await evaluate(current); i++) {
    const item = bank.get(await evaluate(current));
    assert.ok(item, 'every displayed item must be exported');
    const firstMatch = item.kind === 'match' && !missed;
    if (firstMatch) missed = { id: item.id, index: i };
    else if (item.id === missed?.id) retry = i - missed.index - 1;
    seen.add(item.kind);
    await respond(item, { wrong: firstMatch, shot: firstMatch && (mobile ? 'exam-mobile' : 'exam') });
    assert.equal((await stars()).total, expectedTotals[i], 'reward on tap ' + (i + 1));
  }
  for (const kind of ['pick', 'match', 'sort', 'odd']) assert.ok(seen.has(kind), kind);
  assert.ok(retry >= 2 && retry <= 4, 'wrong item returned after ' + retry + ' intervening questions');
  await layout('result');
  assert.ok(await evaluate(query('#result .round-rating[data-rating="2"]')));
  assert.match(await evaluate(`${query('#result .round-earned')}.textContent`), /15/);
  await tap('#result[open] [data-close]');
  await wait(query('#guide .best-stars[data-rating="2"]'));
  await tap('#mistakes');
  await layout('mistakes');
  await tap('[data-test="mistakes"]');
  await wait(current);
  assert.equal(await evaluate(current), missed.id, 'the corrected retry still needs independent retrieval');
  await respond(bank.get(missed.id));
  assert.equal((await stars()).total, 17, 'fresh combo on the next round');
  await tap('#result[open] [data-close]');
  await tap('#back-map');
  await wait(query('[data-group="magic"] .best-stars[data-rating="2"]'));
  assert.ok(await evaluate(`${query('#island [data-test="boss"]')}.disabled`), 'stars cannot bypass mastery gates');
  await layout('rated map');
  if (!mobile) await capture('rated-map');

  await tap('#star-hub');
  await tap(hat);
  await wait(query(hat + '[aria-pressed="true"]'));
  assert.deepEqual((await stars()).equipped, ['hat']);
  await layout('equipped hat');
  if (!mobile) await capture('rewards');
  await rewardPane('levels');
  assert.ok(await evaluate(`${query('#sheet [data-level="bay"]')}.disabled`));
  await tap(reef);
  await wait(current);
  for (let i = 0; i < 6; i++) {
    // Allow reading time so the result screenshot reflects a normal pace.
    await respond(bank.get(await evaluate(current)), { goal: i === 4, pause: 1200 });
  }
  await wait(query('#result[open] .round-rating[data-rating="3"]'));
  assert.equal((await stars()).total, 33);
  await delay(1100);
  await layout('three-star result');
  await capture(mobile ? 'result-mobile' : 'result');
  await tap('#result [data-close]');
  await tap('#star-hub');
  await rewardPane('calendar');
  const today = '#sheet [data-day][aria-current="date"]';
  assert.match(await evaluate(`${query(today)}.textContent`), /33/);
  assert.equal((await stars()).days[await evaluate(`${query(today)}.dataset.day`)], 33);
  if (mobile) await capture('calendar-mobile');
  await tap('#sheet [data-close]');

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
  const match = bank.get(await evaluate(current));
  assert.equal(match.kind, 'match');
  assert.equal(match.cue, 'audio');
  await respond(match);
  assert.notEqual(bank.get(await evaluate(current)).group, item.group);
  await tap('#exam [data-close]');
  await wait(`!${exam}.open`);
  await layout('pinyin map');
  await tap('#parents');
  await wait(`${query('#sheet .method')}`);
  await wait(`${query('#sheet .parent-stars')}?.checkVisibility()`);
  await layout('parent controls');
  assert.ok(await evaluate(`${query('#sheet .sheet-content')}.scrollWidth <= ${query('#sheet .sheet-content')}.clientWidth`));
  assert.match(await evaluate(`${query('#sheet .parent-stars')}.innerText`), /37 星[\s\S]*0 \/ 20/);
  if (!mobile) await capture('parents');
  await tap('#sheet [data-close]');

  // Reopen a pre-upgrade mistake and a new pinyin-to-character choice.
  const beforeRefresh = await stars();
  assert.equal(beforeRefresh.total, 37, 'partial placement keeps earned stars');
  await evaluate(`(() => {
    const saved = JSON.parse(localStorage.getItem('${storage}'));
    const learning = saved.learning;
    learning.cards['py-start-ba1-pick'] = { miss: true, turn: ++learning.turn };
    learning.cards['py-two-dots-lv4-spell'] = { miss: true, turn: ++learning.turn };
    localStorage.setItem('${storage}', JSON.stringify(saved));
  })()`);
  await send('Page.reload');
  await wait(`${query('#mistakes b')}?.textContent === '2'`);
  assert.deepEqual(await stars(), beforeRefresh);
  await tap('#star-hub');
  await wait(query(hat + '[aria-pressed="true"]'));
  await tap('#sheet [data-close]');
  await tap('#mistakes');
  await tap('[data-test="mistakes"]');
  await wait(current);
  for (const cue of ['character', 'pinyin']) {
    const card = bank.get(await evaluate(current));
    assert.equal(card.cue, cue);
    await respond(card, { shot: mobile && cue === 'character' && 'pinyin' });
  }
  await tap('#result[open] [data-close]');
  await wait(`${query('#mistakes b')}.hidden`);
  assert.equal((await stars()).total, 41);
  await tap('[data-course="en"]');
  await wait(query('[data-group="magic"] .best-stars[data-rating="2"]'));
  await tap('#star-hub');
  await rewardPane('levels');
  await wait(query(reef + ' .best-stars[data-rating="3"]'));
  if (mobile) await capture('levels-mobile');
  await tap('#sheet [data-close]');
  const sweep = await send('Runtime.evaluate', {
    expression: `(${checkBank})(${tapOnly}, ${overflow})`, awaitPromise: true, returnByValue: true,
  });
  assert(!sweep.exceptionDetails, sweep.exceptionDetails?.exception?.description);
  assert.equal(sweep.result.value, pack.length);
  await layout('after all cards');
  console.log(`${width}×${height} HTTP 200, WebGL, ${pack.length} tap-only cards, 0 browser errors, 0 overflow, retry after ${retry}, placement, mistakes, ratings, goal, calendar and unlocks passed`);
}

run(phonicsRules, 45000).catch(error => { console.error(error); process.exitCode = 1; });
