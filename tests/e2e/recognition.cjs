// node tests/e2e/recognition.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

async function recognition(send, _reader, www, mobile) {
  const { navigate, wait, evaluate } = controls(send);
  const [width, height] = mobile ? [390, 844] : [1280, 800];
  await navigate('about:blank');
  await wait('location.href === "about:blank"');
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });

  async function tap(selector, index = 0) {
    const point = await evaluate(`(() => {
      const button = document.querySelectorAll('${selector}')[${index}];
      button.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = button.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (document.elementFromPoint(x, y)?.closest('button') !== button) throw Error('Covered choice');
      return { x, y };
    })()`);
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  async function choices(selector) {
    await wait(`document.fonts.status === 'loaded' && document.querySelector('${selector}')`);
    assert.equal(await evaluate(`document.querySelectorAll(
      'textarea, [contenteditable=true], input:not([type=file]), .keyboard, [data-act=keyboard], [data-act=key]'
    ).length`), 0);
    assert.equal(await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'), 0);
    const labels = await evaluate(`[...document.querySelectorAll('${selector}')].map(b => {
      const r = b.getBoundingClientRect();
      if (r.width < 44 || r.height < 44 || r.left < 0 || r.right > innerWidth ||
          b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1)
        throw Error('Small or clipped choice ' + b.innerText);
      return b.innerText.trim();
    })`);
    assert.equal(labels.length, 4);
    assert.equal(new Set(labels).size, labels.length);
    return labels;
  }

  await navigate(www + '/pinyin/reflex/index.html');
  await wait('document.querySelector("[data-act=write]")');
  await tap('[data-act=write][data-val="2"]');
  await choices('[data-act=choice]');
  await tap('[data-act=choice]');
  await wait('JSON.parse(localStorage.getItem("lucca_pinyin_reflex_v21"))?.today?.count === 1');

  await navigate(www + '/pinyin-fluency/index.html');
  await wait('document.querySelector("#modal .welcome-title")', 400);
  // Headless hosts need not have speech voices. Only stub the audio completion.
  await evaluate('Dragonword.audio.material = async () => true');
  for (const [skill, material, mode, answer] of [
    ['py_mark', 'pys_578', 'dictate', 'shuǐ'],
    ['en_sh', 'enw_171', 'dictate', 'ship'],
    ['en_sh', 'enw_171', 'order', 'sh · i · p'],
  ]) {
    await evaluate(`Dragonword.startQuest(Dragonword.db.skills.find(s => s.id === '${skill}').region,
      'practice', [Dragonword.taskSpec('${skill}', '${mode}', '${material}')])`);
    await wait('Dragonword.ui.task.audioReady');
    const selector = '[data-act=chooseSpelling]';
    const labels = await choices(selector);
    assert.ok(labels.includes(answer), labels.join(', '));
    await tap(selector, labels.indexOf(answer));
    await wait('Dragonword.ui.task.solved');
    assert.equal(await evaluate('Dragonword.state.attempts.at(-1).result'), 'independent');
    assert.ok(await evaluate('Dragonword.validSave(Dragonword.state)'));
  }
  console.log(width, height, 'Pinyin and English choice exercises passed');
}

run(recognition, 60000).catch(error => { console.error(error); process.exitCode = 1; });
