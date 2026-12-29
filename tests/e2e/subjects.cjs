// node tests/e2e/subjects.cjs www
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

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
  const totalExhibits = 48;
  for (const [hall, room, roomCount, hallCount] of [['physics','forces',7,30], ['chemistry','matter',3,18]]) {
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
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("[data-hall] strong"), e=>e.textContent)'), ['★ 30 / 30','★ 18 / 18']);
  console.log('Science Halls passed', mobile ? 'phone' : 'tablet');
}

run(subjects).catch(error => { console.error(error); process.exitCode = 1; });
