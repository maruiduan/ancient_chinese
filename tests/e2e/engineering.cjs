// node tests/e2e/engineering.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

function inspect() {
  const problems = [];
  const canvas = document.querySelector('canvas');
  const gl = canvas.getContext('webgl2');
  if (window.workshopCanvas !== canvas || !gl || gl.isContextLost() || gl.getError()) problems.push('WebGL');
  if (canvas.clientHeight < .52 * innerHeight) problems.push('small stage');
  if (canvas.width !== Math.floor(canvas.clientWidth * Math.min(devicePixelRatio, 2))) problems.push('pixel ratio');
  if (document.documentElement.scrollWidth > innerWidth) problems.push('page width');
  const strokes = document.querySelector('#strokes');
  const guides = document.querySelectorAll('[data-guide]:not([hidden])');
  if (guides.length !== 1 || guides[0].dataset.guide !== document.querySelector('#lab').dataset.active)
    problems.push('wrong station guide');
  if (document.querySelector('#lab').dataset.active === 'engine') {
    const bounds = strokes.getBoundingClientRect(), stage = canvas.getBoundingClientRect();
    if (bounds.left < stage.left || bounds.right > stage.right) problems.push('clipped strokes');
    for (const label of strokes.children) {
      const range = document.createRange();
      range.selectNodeContents(label);
      if (range.getClientRects().length !== 1) problems.push('wrapped ' + label.textContent);
    }
  }
  for (const el of document.querySelectorAll('button, input, summary, a')) {
    if (!el.checkVisibility()) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 40 || box.height < 40 || box.left < 0 || box.right > innerWidth + 1 ||
        el.scrollWidth > el.clientWidth + 1) problems.push(el.outerHTML.slice(0, 100));
  }
  if (document.documentElement.lang === 'en' && /[一-鿿]/.test(document.body.innerText.replace('中文', '')))
    problems.push('untranslated');
  return problems;
}

async function engineering(send, site, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  const viewport = narrow => narrow ? { width: 390, height: 844, mobile: true, deviceScaleFactor: 2 }
    : { width: 1280, height: 800, mobile: false, deviceScaleFactor: 1 };
  const { width, height } = viewport(mobile);
  await send('Emulation.setDeviceMetricsOverride', viewport(mobile));
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await navigate(www + '/?lang=en');
  const entry = 'a.card[href="/engineering/index.html?lang=en"]';
  await wait('document.querySelector(\'' + entry + ' .name\')?.textContent === "Machines & Bridges"');
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
  await click(entry);
  await wait('document.querySelector("canvas[data-renderer=webgl]") && document.querySelector("#motor").ariaPressed === "false"');
  assert.equal(await evaluate('document.documentElement.lang'), 'en');
  assert.equal(await evaluate('document.querySelector("h1").textContent'), 'Machines & Bridges');
  await click('[data-lang=zh]');
  await evaluate('void (window.workshopCanvas = document.querySelector("canvas"))');
  const text = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').textContent');
  const active = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').ariaPressed');
  const select = name => click('[data-station=' + name + ']');
  async function layout() {
    const check = await send('Runtime.evaluate', {
      expression: 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))',
      awaitPromise: true
    });
    assert.ok(!check.exceptionDetails);
    assert.deepEqual(await evaluate('[...(' + inspect + ')(), ...(' + inspectText + ')()]'), []);
    await wait('true');
  }
  async function gesture(from, to) {
    const rect = await evaluate('workshopCanvas.getBoundingClientRect().toJSON()');
    const point = ([x,y]) => ({ x: rect.left + x * rect.width, y: rect.top + y * rect.height });
    if (mobile) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(from)] });
      if (to) await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(to)] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', buttons: 1, ...point(from) });
      if (to) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', button: 'left', buttons: 1, ...point(to) });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, ...point(to || from) });
    }
  }
  const range = (name, value) => evaluate(`(() => {
    const el = document.getElementById('${name}');
    el.value = ${value};
    el.dispatchEvent(new Event('input', {bubbles: true}));
  })()`);

  await layout();
  assert.equal(await text('h1'), '机械与桥梁');
  assert.equal(await evaluate('document.querySelector("details").open'), false);
  await click('#mute');
  assert.equal(await active('#mute'), 'true');
  await click('#mute');
  await click('#motor');
  assert.equal(await active('#motor'), 'true');
  await gesture(mobile ? [.24,.73] : [.32,.65], mobile ? [.24,.61] : [.31,.43]);
  assert.equal(await active('#motor'), 'false');
  assert.equal(await text('#ratio'), '2:1');
  await click('#driver button:last-child');
  await click('#driven button:first-child');
  assert.equal(await text('#ratio'), '1:3');
  const direction = () => evaluate('document.querySelector("#direction .driven").classList.contains("reverse")');
  const before = await direction();
  await click('#idler');
  assert.notEqual(await direction(), before);
  await click('[data-lang=en]');
  assert.equal(await text('#ratio'), '1:3');
  await layout();
  await click('#reset');

  await select('bridges');
  await layout();
  await click('#clear');
  await click('#structure button:first-child');
  await gesture([.5,.48]);
  assert.equal(await text('#load'), '1 / 2');
  await click('#arrows');
  assert.equal(await active('#arrows'), 'false');
  await click('#arrows');
  await click('#add');
  await click('#add');
  assert.equal(await text('#load'), '3 / 2');
  assert.equal(await evaluate('document.querySelector("#repair").hidden'), false);
  await layout();
  await click('#repair');
  await click('#structure button:nth-child(2)');
  assert.equal(await text('#load'), '0 / 4');
  await click('#structure button:last-child');
  for (let i = 0; i < 6; i++) await click('#add');
  assert.equal(await text('#load'), '6 / 5');
  await click('#remove');
  assert.equal(await text('#load'), '5 / 5');

  await select('engine');
  await click('[data-lang=zh]');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#strokes span")].map(s => s.textContent)'),
    ['吸气', '压缩', '做功', '排气']);
  await layout();
  await click('[data-lang=en]');
  await layout();
  const degrees = await text('#degrees');
  await gesture(mobile ? [.30,.62] : [.416,.61], mobile ? [.38,.53] : [.46,.48]);
  await wait('document.querySelector("#degrees").textContent !== ' + JSON.stringify(degrees));
  await range('throttle', 78);
  await wait('document.querySelector("#rpm").textContent === "75"');
  await wait('document.querySelector("#strokes [aria-current]").textContent === "Power"', 300);
  await click('#run');
  await wait('document.querySelector("#rpm").textContent === "0"');

  await select('catapult');
  await layout();
  const hits = () => evaluate('[...document.querySelectorAll("#targets .hit")].map(s => s.textContent)');
  await range('angle', 65);
  assert.equal(await text('output[for=angle]'), '65°');
  await range('angle', 45);
  for (const [mass, index] of [[1, 1], [3, 2], [5, 3]]) {
    await click('#mass button:nth-child(' + mass + ')');
    if (mass === 1) {
      await gesture(mobile ? [.13,.61] : [.177,.52], mobile ? [.03,.77] : [.1,.8]);
    } else await click('#fire');
    if (mass === 3) {
      // Reframe mid-flight, then return to the original layout after impact.
      await wait('Number(document.querySelector("#distance").textContent) > 0');
      await send('Emulation.setDeviceMetricsOverride', viewport(!mobile));
      await layout();
    }
    await wait('document.querySelector("#targets span:nth-child(' + index + ')").classList.contains("hit")', 350);
    assert.match(await text('#badge'), /Direct Hit!/);
    await wait('!document.querySelector("#fire").disabled', 350);
    if (mass === 3) {
      const distance = await text('#distance');
      assert.ok(Number(distance) > 0);
      assert.deepEqual(await hits(), ['Near', 'Mid']);
      await send('Emulation.setDeviceMetricsOverride', viewport(mobile));
      await layout();
      assert.deepEqual(await hits(), ['Near', 'Mid']);
      assert.equal(await text('#distance'), distance);
      assert.match(await text('#badge'), /Direct Hit!/);
    }
  }
  await select('engine');
  await select('catapult');
  assert.deepEqual(await hits(), ['Near', 'Mid', 'Far']);
  await click('#reset');
  assert.deepEqual(await hits(), []);
  assert.equal(await text('#distance'), '0.0');
  await click('#mass button:nth-child(2)');
  await range('angle', 25);
  await click('#fire');
  await wait('document.querySelector("#targets span:nth-child(2)").classList.contains("hit")', 350);
  await wait('!document.querySelector("#fire").disabled', 350);
  assert.deepEqual(await hits(), ['Near', 'Mid']);
  const measured = await text('#distance');
  assert.ok(Number(measured) > 8);
  await gesture(mobile ? [.13,.61] : [.177,.52]);
  await layout();
  assert.equal(await text('#distance'), measured);
  assert.match(await text('#badge'), /Direct Hit!/);
  await click('#reset');
  await click('[data-lang=zh]');
  assert.equal(await text('#fire span'), '蓄力并发射');
  await click('#mass button:first-child');
  await range('angle', 60);
  await click('#fire');
  await wait('document.querySelector("#targets span:first-child").classList.contains("hit")', 350);
  assert.match(await text('#badge'), /命中目标/);
  await wait('!document.querySelector("#fire").disabled', 350);
  await click('summary');
  await layout();
  for (const name of ['engine', 'gears', 'bridges', 'catapult', 'gears']) await select(name);
  await layout();
  console.log('Machines & Bridges passed on ' + width + ' × ' + height);
}

run(engineering, 45000).catch(error => { console.error(error); process.exitCode = 1; });
