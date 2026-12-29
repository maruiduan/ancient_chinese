// node tests/e2e/subjects.cjs /tmp/stage-p1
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
  await click('[data-hall]');
  await wait('document.querySelectorAll(".card").length === 18');
  await click('[data-room="forces"]');
  assert.equal(await evaluate('document.querySelectorAll(".card").length'), 4);
  await click('[data-room=""]');
  assert.deepEqual(await evaluate(`performance.getEntriesByType('resource')
    .filter(r => /[.]glb|stage[.]js|three[.]module/.test(r.name)).map(r => r.name)`), []);

  const ids = await evaluate('Array.from(document.querySelectorAll(".card"), a => a.hash)');
  for (const hash of ids) {
    await click('a[href="' + hash + '"]');
    await wait('document.querySelector("fieldset:enabled") && document.querySelector("canvas")');
    const values = await evaluate(`(() => {
      window.savedCanvas = document.querySelector('canvas');
      for (const el of document.querySelectorAll('fieldset input, select')) {
        if (el.type === 'checkbox') el.click();
        else {
          el.value = el.max || 'moon';
          el.dispatchEvent(new Event('input', { bubbles:true }));
        }
      }
      for (const button of document.querySelectorAll('fieldset button')) button.click();
      return Array.from(document.querySelectorAll('fieldset input, select'), el => [el.value, el.checked]);
    })()`);
    await click('#lang');
    assert(await evaluate('savedCanvas === document.querySelector("canvas")'), hash);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('fieldset input, select'),
      el => [el.value, el.checked])`), values, hash);
    await click('#reveal');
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
  await send('Page.reload');
  await wait('document.querySelector(".score")?.textContent === "★ 18 / 18"');
  console.log('Science Halls passed', mobile ? 'phone' : 'tablet');
}

run(subjects).catch(error => { console.error(error); process.exitCode = 1; });
