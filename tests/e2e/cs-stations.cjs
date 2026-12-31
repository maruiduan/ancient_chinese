// CS_SHOTS=/path/to/shots node tests/e2e/cs-stations.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('./browser.cjs');

function layout() {
  const issues = [];
  const doc = document.documentElement;
  if (doc.scrollWidth > innerWidth || doc.scrollHeight > innerHeight) {
    issues.push('page ' + doc.scrollWidth + ' × ' + doc.scrollHeight);
  }
  const interactive = 'button,input,[role=slider],#home,#hint,#station-title,output';
  const boxes = [];
  for (const el of document.querySelectorAll(interactive)) {
    if (!el.checkVisibility() || el.closest('.sr-only')) continue;
    const r = el.getBoundingClientRect();
    const key = el.outerHTML.slice(0, 80);
    if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
      issues.push('outside ' + key);
    if (el.clientWidth + 1 < el.scrollWidth || el.clientHeight + 1 < el.scrollHeight)
      issues.push('clipped ' + key);
    if (!el.matches('button,input')) continue;
    for (const [prev, label] of boxes) {
      const width = Math.min(prev.right, r.right) - Math.max(prev.left, r.left);
      const height = Math.min(prev.bottom, r.bottom) - Math.max(prev.top, r.top);
      if (width > 1 && height > 1) issues.push('overlap ' + key + ' with ' + label);
    }
    boxes.push([r, key]);
  }
  return issues;
}

async function exercise(send, unused, base, mobile) {
  const { wait, click, evaluate, navigate } = controls(send);
  const width = mobile ? 390 : 1280, height = mobile ? 844 : 800;
  const $ = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const read = (selector, attr = 'textContent') => evaluate($(selector) + '.' + attr);
  // Let the compositor install new touch targets after an edit or showModal.
  const paint = () => send('Runtime.evaluate', {
    expression: 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))', awaitPromise: true,
  });
  const press = async (selector, to) => {
    await paint();
    const center = target => evaluate(`(() => {
      const r = ${$(target)}.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    const start = await center(selector), end = to ? await center(to) : start;
    assert(await evaluate(`${$(selector)}.closest('button').contains(document.elementFromPoint(${start.x},${start.y}))`), selector);
    if (mobile) {
      const touch = (type, touchPoints) => send('Input.dispatchTouchEvent', { type, touchPoints });
      await touch('touchStart', [start]);
      if (to) {
        await touch('touchMove', [end]);
        // Hold at the destination before lifting. An instantaneous fling
        // makes Chrome consume the next tap to stop the fling.
        await new Promise(resolve => setTimeout(resolve, 180));
      }
      await touch('touchEnd', []);
    } else {
      const mouse = (type, p) => send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
      await mouse('mousePressed', start);
      if (to) await mouse('mouseMoved', end);
      await mouse('mouseReleased', end);
    }
  };
  const capture = async id => {
    if (!process.env.CS_SHOTS) return;
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.CS_SHOTS, id + '-' + width + '.png'), Buffer.from(data, 'base64'));
  };
  const ready = async id => {
    await wait(`document.querySelector('.cs-${id}:not([aria-busy]) button') &&
      document.fonts.status === 'loaded' && !document.querySelector('dialog[open]')`);
    await paint();
    const issues = await evaluate('(' + layout + ')()');
    assert.deepEqual(issues, [], id + ' at ' + width + ': ' + issues.join(', '));
    assert.equal(await evaluate('location.hash'), '#' + id);
  };

  const cases = {
    async color() {
      await press('[data-lamp="0"]');
      assert.equal(await read('.cs-color .sample', 'ariaLabel'), 'RGB 0, 235, 255');
      await click('[data-undo]');
      assert.equal(await read('.cs-color .sample', 'ariaLabel'), 'RGB 115, 235, 255');
      await press('[data-pixel="0"]');
      await click('[data-paint]');
      await press('[data-pixel="0"]', '[data-pixel="7"]');
      assert.match(await read('[data-pixel="5"]', 'ariaLabel'), /36, 57, 89/);
    },
    async packets() {
      await press('[data-route="0"]');
      assert.equal(await read('[data-route="0"]', 'ariaPressed'), 'false');
      await click('[data-route="0"]');
      await press('[data-send]');
      await wait(`${$('[data-flight="1"]')}.getAttribute('visibility') === 'visible'`);
      await click('#guide');
      await wait('document.querySelector("#library").open');
      assert.match(await read('[data-send]'), /继续/);
      await click('#close');
      await click('[data-send]');
      if (process.env.CS_SHOTS) {
        await wait(`${$('[data-flight="3"]')}.getAttribute('visibility') === 'visible'`, 400);
        await capture('packets-travel');
      }
      await wait(`${$('.cs-packets [role=status]')}.textContent.includes('2, 1, 4, 3')`, 600);
    },
    async wheel() {
      await press('[data-turn="1"]');
      assert.equal(await read('.cs-wheel .distance'), '移 4 格');
      assert.equal(await evaluate('[...document.querySelectorAll(".strip b")].map(el=>el.textContent).join("")'), 'PYGGE');
    },
    async adder() {
      await press('[data-row=x][data-place="3"]');
      assert.equal(await read('.cs-adder .readout'), '15 + 5 = 20');
      await click('.cs-adder [data-example]');
      await click('[data-step]');
      assert.equal(await read('.cs-adder .readout'), '15 + 1 = ?');
      await click('[data-run]');
      await wait(`${$('.cs-adder .readout')}.textContent === '15 + 1 = 16'`, 360);
    },
    async memory() {
      await press('[data-mem=read]');
      assert.equal(await read('.mem-byte output'), '219');
      await click('[data-mem=address][data-index="4"]');
      const row = '[data-mem=address][data-index="4"] em';
      await click('[data-mem=write]');
      assert.equal(await read(row), '219');
      for (const key of ['save', 'power', 'power']) await click('[data-mem=' + key + ']');
      assert.equal(await read(row), '0');
      await click('[data-mem=load]');
      assert.equal(await read(row), '219');
    },
    async cpu() {
      await press('[data-edit="4"]');
      await click('[data-edit="1"]');
      for (let i = 0; i < 6; i++) await click('[data-cpu=step]');
      assert.equal(await read('.acc b'), '20');
      await capture('cpu-execute');
      for (let i = 0; i < 3; i++) await click('[data-cpu=step]');
      assert.equal(await read('[data-slot="6"] b'), '20');
      await click('[data-cpu=bits]');
      assert.equal(await read('[data-slot="6"] b'), '00010100');
    },
    async sort() {
      const row = () => evaluate('[...document.querySelectorAll("[data-car]")].map(el=>el.dataset.value).join("")');
      await press('[data-car="0"] .sort-plate', '[data-car="3"] .sort-plate');
      assert.equal(await row(), '124563');
      await click('[data-sort=reset]');
      await click('[data-sort=step]');
      await click('[data-sort=step]');
      assert.equal(await row(), '254163');
    },
    async maze() {
      await press('[data-maze=step]');
      assert.match(await read('.cs-maze output'), /1/);
      await evaluate('for (let i=1;i<22;i++) document.querySelector("[data-maze=step]").click()');
      assert.match(await read('.cs-maze output'), /22/);
      await capture('maze-solved');
      await press('[data-cell="42"]');
      assert.equal(await read('[data-cell="42"]', 'ariaPressed'), 'true');
    },
    async loops() {
      await press('[data-example="1"]');
      assert.equal(await read('.times'), '4');
      await click('[data-draw=reset]');
      await click('[data-draw=step]');
      assert.equal(await read('.cs-loops input', 'value'), '1');
      await click('[data-add=go]');
      assert.equal(await read('.cs-loops input', 'max'), '12');
    },
    async robot() {
      await press('.cs-robot .step');
      assert.equal(await read('.cs-robot .measured'), '47 cm');
      await click('.cs-robot .follow');
      await wait(`${$('.cs-robot .measured')}.textContent === '15 cm'`, 360);
      assert.equal(await read('.cs-robot .compare'), '=');
    },
  };
  // A hash-only navigation intentionally keeps each drawing and program.
  // Give the touch run a fresh document with the original examples.
  await navigate('about:blank');
  await wait("location.href === 'about:blank'");
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  console.log(width, 'loading stations');
  await navigate(base + '/cs/index.html?lang=zh#color');
  await ready('color');
  assert.equal(await evaluate('performance.getEntriesByType("navigation")[0].responseStatus'), 200);
  for (const [id, test] of Object.entries(cases)) {
    console.log(width, 'opening', id);
    await click('#all-stations');
    await wait('document.querySelector("#station-menu[open]")');
    if (id === 'color') {
      assert.equal(await evaluate('document.querySelectorAll("#station-menu [data-go]").length'), 17);
      await capture('menu');
    }
    await press('#station-menu [data-go=' + id + ']');
    await ready(id);
    await capture(id);
    await test();
    await click('#guide');
    await wait('document.querySelector("#library[open]")?.getAnimations().length === 0');
    assert.equal(await read('#station-reading h3'), (await read('#station-title')).trim());
    assert(await evaluate('document.querySelectorAll("#station-reading p").length >= 2'));
    await click('#close');
    await click('.mast [data-lang=en]');
    await ready(id);
    await click('.mast [data-lang=zh]');
    await ready(id);
    console.log(width, id, 'interaction, parent guide and bilingual layout passed');
  }
  // Return to a real WebGL instrument after visiting only flat stations.
  await click('#all-stations');
  await click('#station-menu [data-go=binary]');
  await wait('document.querySelector("#stage").dataset.view === "3d"', 500);
  assert(await evaluate('document.querySelector("#workbench").getContext("webgl2").getError() === 0'));
  assert(await evaluate('performance.getEntriesByType("resource").every(r => r.responseStatus === 200)'));
  await click('#all-stations');
  await press('#station-menu [data-go=memory]');
  await ready('memory');
  assert.equal(await read('[data-mem=address][data-index="4"] em'), '219');
}

run(exercise, 120000, ['--disable-gpu-compositing', '--use-angle=swiftshader-webgl']).catch(error => { console.error(error); process.exitCode = 1; });
