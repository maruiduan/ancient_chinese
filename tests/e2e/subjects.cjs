// node tests/e2e/subjects.cjs www
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

async function checkOrbit(send, evaluate, wait, hash) {
  // Let the model settle so its own animation cannot pass the drag check.
  const { x, y, step } = await evaluate(`(() => {
    savedCanvas.scrollIntoView({block:'center', behavior:'instant'});
    const rect = savedCanvas.getBoundingClientRect();
    let previous, stable = 0;
    window.stillFrame = null;
    requestAnimationFrame(function settle() {
      const frame = sample();
      stable = frame && frame === previous ? stable + 1 : 0;
      previous = frame;
      if (stable >= 4) window.stillFrame = frame;
      else requestAnimationFrame(settle);
    });
    return {x:rect.left+rect.width*.38, y:rect.top+rect.height/2, step:rect.width*.04};
  })()`);
  await wait('window.stillFrame');
  const mouse = (type, i) => send('Input.dispatchMouseEvent', {
    type, x:x+i*step, y, button:'left', buttons:type === 'mouseReleased' ? 0 : 1,
    clickCount:type === 'mouseMoved' ? 0 : 1,
  });
  await mouse('mousePressed', 0);
  for (let i = 1; i <= 6; i++) await mouse('mouseMoved', i);
  await mouse('mouseReleased', 6);
  await evaluate(`window.afterDrag = null;
    requestAnimationFrame(() => requestAnimationFrame(() => window.afterDrag = sample()))`);
  await wait('window.afterDrag');
  assert.notEqual(await evaluate('afterDrag'), await evaluate('stillFrame'), 'OrbitControls drag ' + hash);
}

async function subjects(send, guwen, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  const resize = (width, height) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: true,
  });
  await resize(...(mobile ? [390, 844] : [1180, 820]));
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await navigate(www + '/subjects/index.html?lang=' + (mobile ? 'en' : 'zh'));
  await wait('document.querySelector("[data-hall]")');
  await evaluate(`window.addEventListener('securitypolicyviolation', e =>
    console.error('CSP', e.effectiveDirective, e.blockedURI))`);
  let stars = 0;
  const totalExhibits = 70;
  for (const [hall, room, roomCount, hallCount] of [['physics','forces',9,40], ['chemistry','matter',5,30]]) {
    await click('[data-hall="' + hall + '"]');
    await wait('document.querySelectorAll(".card").length === ' + hallCount);
    await click('[data-room="' + room + '"]');
    assert.equal(await evaluate('document.querySelectorAll(".card").length'), roomCount);
    await click('[data-room=""]');
    if (!stars) assert.deepEqual(await evaluate(`performance.getEntriesByType('resource')
      .filter(r => /[.]glb|stage[.]js|three[.]module/.test(r.name)).map(r => r.name)`), []);

    const ids = await evaluate('Array.from(document.querySelectorAll(".card"), a => a.hash)');
    for (const hash of ids) {
      await click('a[href="' + hash + '"]');
      await wait('document.querySelector("fieldset:enabled") && document.querySelector("canvas")');
      await evaluate(`(() => {
        window.savedCanvas = document.querySelector('canvas');
        const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
        window.sample = () => {
          ctx.drawImage(savedCanvas,0,0,96,72);
          const pixels = new Uint32Array(ctx.getImageData(0,0,96,72).data.buffer);
          return new Set(pixels).size > 10 && pixels.reduce((a,b)=>Math.imul(a^b,16777619),1);
        };
        window.beforeFrame = null;
        requestAnimationFrame(()=>window.beforeFrame = sample());
      })()`);
      await wait('beforeFrame && savedCanvas.getContext("webgl2")');
      if (hash === ids[0]) {
        await checkOrbit(send, evaluate, wait, hash);
        await click('#reset');
        await evaluate('window.beforeFrame = null; requestAnimationFrame(() => window.beforeFrame = sample())');
        await wait('beforeFrame');
      }
      const language = await evaluate('document.documentElement.lang');
      const values = await evaluate(`(() => {
        for (const el of document.querySelectorAll('fieldset input, select')) {
          if (el.type === 'checkbox') el.click();
          else {
            el.value = el.options ? el.options[el.options.length-1].value :
              el.value === el.max ? el.min : el.max;
            el.dispatchEvent(new Event('input', { bubbles:true }));
          }
        }
        for (const button of document.querySelectorAll('fieldset button')) button.click();
        return Array.from(document.querySelectorAll('fieldset input, select'), el => [el.value, el.checked]);
      })()`);
      await evaluate(`window.changed = false;
        requestAnimationFrame(function check(){
          const frame = sample();
          if (frame && frame !== beforeFrame) window.changed = true;
          else requestAnimationFrame(check);
        })`);
      await wait('window.changed');
      await click('#lang');
      assert.notEqual(await evaluate('document.documentElement.lang'), language, hash);
      assert(await evaluate('savedCanvas === document.querySelector("canvas")'), hash);
      assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('fieldset input, select'),
        el => [el.value, el.checked])`), values, hash);
      await click('#reveal');
      assert.equal(await evaluate('document.querySelector(".score").textContent'), '★ ' + (++stars) + ' / ' + totalExhibits);
      await click('summary');
      await click('#reset');
      const fits = 'document.documentElement.scrollWidth <= innerWidth && document.querySelector(".viewport").offsetHeight >= ';
      assert(await evaluate(fits + 320), hash);
      if (!mobile) {
        await resize(820, 1180);
        assert(await evaluate(fits + 420), hash);
        await resize(1180, 820);
      }
      await click('.pager a');
      await wait('document.querySelector(".card") && !document.querySelector("canvas")');
    }
    await click('main a[href="#tree"]');
    await wait('document.querySelector("[data-hall]")');
    assert.equal(await evaluate(`document.querySelector("[data-hall=${hall}] strong").textContent`), `★ ${hallCount} / ${hallCount}`);
  }
  await send('Page.reload');
  await wait('document.querySelector(".score")?.textContent === "★ ' + totalExhibits + ' / ' + totalExhibits + '"');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("[data-hall] strong"), e=>e.textContent)'), ['★ 40 / 40','★ 30 / 30']);
  console.log('Science Halls passed', mobile ? 'phone' : 'tablet');
}

run(subjects).catch(error => { console.error(error); process.exitCode = 1; });
