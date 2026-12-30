'use strict';
// node tests/e2e/fluency.cjs /path/to/staged/site
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

async function fluency(send, _guwen, www, larger) {
  const { evaluate, wait, click, navigate } = controls(send);
  const [width, height] = larger ? [430, 932] : [390, 844];
  // Leave the previous page before clearing storage so its unload save runs first.
  await navigate('about:blank');
  await wait('location.href === "about:blank"');
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: true, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await navigate(www + '/pinyin-fluency/index.html');
  await wait('document.querySelector("#modal .welcome-title")');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#modal :is(h1,h2,h3)")].map(h => h.tagName)'), ['H1', 'H2']);
  await click('#modal [data-act=fluency]');
  await wait('document.activeElement.matches("#modal .panel")');
  const tab = async (reverse = false) => {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent',
      { type, code: 'Tab', key: 'Tab', windowsVirtualKeyCode: 9, modifiers: reverse ? 8 : 0 });
  };
  await evaluate('document.querySelector("#modal a").focus()');
  await tab();
  assert.equal(await evaluate('document.activeElement.matches("details > summary")'), true);
  await tab();
  assert.equal(await evaluate('document.activeElement.dataset.act'), 'language');
  await tab(true);
  assert.equal(await evaluate('document.activeElement.matches("details > summary")'), true);
  await click('#modal [data-act=close]');
  for (const language of ['zh-CN', 'en']) {
    if (language === 'en') await click('.toolbar [data-act=language]');
    assert.equal(await evaluate('document.documentElement.lang'), language);
    assert.ok(await evaluate('document.querySelector("#regionLabel .pill").getBoundingClientRect().top > ' +
      'document.querySelector(".toolbar").getBoundingClientRect().bottom'), width + ' ' + language);
  }
  await click('.toolbar [data-act=settings]');
  const { root } = await send('DOM.getDocument');
  const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#quality' });
  const { nodes } = await send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  assert.equal(nodes[0].name.value, 'Graphics quality');
  console.log(width + 'x' + height + ' fluency checks passed');
}

run(fluency).catch(error => { console.error(error); process.exitCode = 1; });
