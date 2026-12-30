'use strict';
// node tests/e2e/reader-fonts.cjs /path/to/staged/site
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

// Place one line just inside the marked width and its partner just outside.
// Exercise the real resize handler, including a mark without a cached anchor.
function checkCouplet(count) {
  const body = document.querySelector('.body.verse');
  body.style.width = (count * 40 + 50) + 'px';
  const line = (width, marked) => {
    const chars = ('<button class="zi" style="width:' + width + 'px">月</button>').repeat(count);
    return '<p class="orig verse-line with-py"><span class="verse-text">' + chars + '</span>' +
      (marked ? '<button class="famous-mark at-end"></button>' : '') + '</p>';
  };
  const fit = (first, second) => {
    body.innerHTML = line(first, false) + line(second, true);
    window.dispatchEvent(new Event('resize'));
    return [...body.children].map(row => {
      const br = row.querySelector('br.verse-break');
      return [br ? [...row.querySelector('.verse-text').children].indexOf(br) : 0,
        parseFloat(getComputedStyle(row).paddingRight)];
    });
  };
  return [fit(41, 40), fit(40, 41), fit(40, 40)];
}

async function verify(send, origin, www, mobile) {
  const { wait, navigate, click, evaluate } = controls(send);
  await send('Emulation.setDeviceMetricsOverride',
    { width: mobile ? 390 : 1440, height: mobile ? 844 : 900, mobile, deviceScaleFactor: 1 });
  await send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' });
  await send('DOM.enable');
  await send('CSS.enable');
  // Check the actual outlines selected by Chrome, including fallback, instead
  // of assuming the first family in getComputedStyle rendered the text.
  async function rendered(selector, name) {
    const { root } = await send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
    const { fonts } = await send('CSS.getPlatformFontsForNode', { nodeId });
    assert.ok(fonts.some(f => f.isCustomFont && f.postScriptName === name && f.glyphCount > 0),
      selector + ' expected ' + name + ', got ' + JSON.stringify(fonts));
  }
  const requests = () => evaluate(`performance.getEntriesByType('resource')
    .filter(r => r.name.endsWith('.woff2')).map(r => new URL(r.name).pathname)`);
  await navigate(origin + '/');
  await wait('document.querySelectorAll(".book-row").length === 9 && document.fonts.status === "loaded"');
  await rendered('.book-row strong', 'LuccaTitle-Regular');
  assert.deepEqual(await requests(), [await evaluate('new URL(document.querySelector("link[as=font]").href).pathname')]);
  assert.ok(await evaluate('document.querySelector("nav.book-list")?.getAttribute("aria-label") === "书目"'));
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await wait('document.documentElement.dataset.theme === "dark"');
  const paper = 'getComputedStyle(document.body).backgroundColor';
  await evaluate('document.documentElement.removeAttribute("data-theme")');
  assert.equal(await evaluate(paper), 'rgb(32, 32, 29)');
  await click('#theme-toggle');
  assert.equal(await evaluate(paper), 'rgb(251, 248, 240)');
  assert.equal(await evaluate('document.querySelector(\'meta[name="theme-color"][media*="dark"]\').content'), '#fbf8f0');
  await click('#theme-toggle');
  await click('#theme-toggle');
  await send('Emulation.setEmulatedMedia', { features: [] });

  await evaluate('location.hash = "#/read/s001"');
  const ready = `document.querySelector('.body .py-ruby') && document.fonts.status === 'loaded' &&
    ['Lucca Kai', 'Lucca Title', 'Lucca Pinyin'].every(name => Array.from(document.fonts)
      .some(f => f.family.replaceAll('"', '') === name && f.status === 'loaded'))`;
  await wait(ready);
  await rendered('.reader h1', 'LuccaTitle-Regular');
  await rendered('.body .zi', 'LuccaKai-Regular');
  await rendered('.py-ruby', 'LuccaPinyin-Regular');
  assert.equal((await requests()).length, 4);
  await click('.author-card');
  await wait('document.querySelector("#author-detail:not([hidden])")?.innerText.includes("子长")');
  await click('.author-card');
  await click('.body .zi');
  await wait('document.querySelector("#popup-title") && document.fonts.status === "loaded"');
  await rendered('#popup-title', 'LuccaKai-Regular');
  await click('.close-x');

  if (mobile) {
    assert.ok(await evaluate(`(() => {
      const buttons = [...document.querySelectorAll('#read-tools button')];
      return buttons.length === 4 && buttons.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44) &&
        getComputedStyle(document.querySelector('#read-tools .tool-seg')).display === 'flex' &&
        getComputedStyle(buttons[0]).fontSize === getComputedStyle(buttons[1]).fontSize &&
        getComputedStyle(buttons[0], '::after').content === 'none';
    })()`), 'mobile controls must have full touch targets and a single script label');
    await evaluate('document.documentElement.style.fontSize = "24px"');
    assert.ok(await evaluate(`(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      return box('#crumb a:last-child').right <= box('.crumb').right + 1 &&
             box('#read-tools').top >= box('.crumb').bottom && document.documentElement.scrollWidth <= innerWidth;
    })()`), 'enlarged reading controls should wrap without clipping the breadcrumb');
    await evaluate('document.documentElement.style.fontSize = ""');
  }

  for (const route of ['read/s001', 'tang/jingyesi', 'tang/t236', 'ci/c001']) {
    if (route !== 'read/s001') {
      const previous = await evaluate('document.title');
      await evaluate('location.hash = ' + JSON.stringify('#/' + route));
      await wait('document.title !== ' + JSON.stringify(previous) + ' && ' + ready);
    }
    const bad = await evaluate(`(() => {
      const boxes = new Map();
      for (const ruby of document.querySelectorAll('.body .py-ruby')) {
        const r = ruby.getBoundingClientRect(), cell = ruby.parentNode, c = cell.getBoundingClientRect();
        const row = Math.round(c.top);
        if (r.left < c.left - .1 || r.right > c.right + .1 || r.left < (boxes.get(row) || 0) ||
            r.bottom > c.top + parseFloat(getComputedStyle(cell).paddingTop) || c.right > innerWidth + 1)
          return cell.textContent;
        boxes.set(row, r.right);
      }
      return '';
    })()`);
    assert.equal(bad, '', route + ' misplaced ruby ' + bad);
    if (route === 'tang/t236') {
      for (const count of [5, 7]) {
        const cut = count === 5 ? 2 : 4;
        assert.deepEqual(await evaluate('(' + checkCouplet + ')(' + count + ')'), [
          [[cut, 0], [0, 46]], [[0, 0], [cut, 0]], [[0, 46], [0, 46]],
        ]);
      }
    }
  }
  await click('#tool-font');
  await wait("document.querySelector('article[lang=zh-Hant]') && " + ready);
  await rendered('.body .zi', 'LuccaKai-Regular');
  await click('#tool-py');
  const previousLoad = await evaluate('performance.timeOrigin');
  await navigate(origin + '/?reading=plain#/ci/c001');
  await wait('performance.timeOrigin !== ' + previousLoad +
    ' && document.querySelector("article[lang=zh-Hant] .body .zi") && document.fonts.status === "loaded"');
  assert.equal(await evaluate('document.querySelectorAll(".py-ruby").length'), 0);
  assert.ok(!(await requests()).some(url => url.includes('/latin/')));
  await click('#tool-py');
  await evaluate('location.hash = "#/read/s117"');
  await wait(`document.querySelector('.body .zi[data-han="𡾊"]') && ` + ready);
  await rendered('.body .zi[data-han="𡾊"]', 'LuccaRare-Regular');
  assert.equal(await evaluate('document.querySelector(\'.body .zi[data-han="𡾊"]\').textContent'), '𡾊');
  await evaluate('location.hash = "#/"');
  // A preloaded face can be registered before Chrome lays out the new heading.
  await wait(`document.querySelector('.resume h2')?.offsetWidth && document.fonts.status === 'loaded' &&
    [...document.fonts].some(f => f.family.includes('Lucca Title') && f.status === 'loaded')`);
  await rendered('.resume h2', 'LuccaTitle-Regular');
  assert.ok(await evaluate(`![...document.fonts].some(f => f.family.includes('Lucca Kai'))`));
  for (const [route, selector] of [['shiji', '.shiji-item b'], ['gwgz', '.resume h2'], ['gwgz/1', '.piece .title']]) {
    await evaluate('location.hash = ' + JSON.stringify('#/' + route));
    await wait(`document.querySelector('${selector}')?.offsetWidth && document.fonts.status === 'loaded'`);
    await rendered(selector, 'LuccaTitle-Regular');
    await rendered('main h1', 'LuccaTitle-Regular');
  }
  if (mobile) {
    await evaluate('location.hash = "#/read/z19-01"');
    await wait('document.querySelector(".crumb.long") && ' + ready);
    assert.equal(await evaluate('document.querySelector(".brand").offsetWidth'), 0);
    await evaluate('document.querySelector(".top").style.width = "360px"');
    assert.ok(await evaluate(`(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      return box('.brand').width > 0 && box('#read-tools').top >= box('.crumb').bottom &&
        getComputedStyle(document.querySelector('#crumb a:last-child'), '::before').display !== 'none' &&
        box('#crumb a:last-child').right <= box('.crumb').right + 1;
    })()`), 'a long breadcrumb should regain the brand and separator once tools wrap');
    await evaluate('document.querySelector(".top").style.width = ""');
    await evaluate('location.hash = "#/read/s016"');
    await wait('document.querySelector(".biao-tabs button") && ' + ready);
    assert.ok(await evaluate(`[...document.querySelectorAll('.biao-tabs button')].every(b => b.offsetHeight >= 44) &&
      getComputedStyle(document.querySelector('.biao thead th')).fontSize === getComputedStyle(document.querySelector('table.biao')).fontSize`));
  }
  await send('CSS.disable');
  await send('DOM.disable');
  await navigate('about:blank');
  await wait('location.href === "about:blank"');
  console.log(mobile ? 'Mobile' : 'Desktop', 'reader font checks passed');
}

run(verify).catch(error => { console.error(error); process.exitCode = 1; });
