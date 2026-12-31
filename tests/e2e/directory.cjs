// LUCCA_SITE=site node tests/e2e/directory.cjs [screenshot-directory [--mobile|--desktop] [subject...]]
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

const entries = {
  home: ['/index.html', 'document.querySelectorAll("main section").length === 10'],
  guwen: ['/guwen/index.html', 'document.querySelector(".book-row")'],
  en: ['/en/index.html', 'document.querySelector("#list a")'],
  decodable: ['/en/decodable/index.html', 'document.querySelector("#stages .book")'],
  ai: ['/ai/index.html', 'document.querySelector("main a.item")'],
  history: ['/history/index.html', 'document.querySelector("#boot-loader")?.hidden'],
  astro: ['/astro/index.html', 'document.querySelector("#loader")?.hidden'],
  astrophysics: ['/astrophysics/index.html#falcon', 'document.querySelector("#lab[data-active=falcon] canvas")'],
  subjects: ['/subjects/index.html', 'document.querySelector("main .card")'],
  cs: ['/cs/index.html', 'document.querySelector("#stage[data-view]:not([data-view=loading])")'],
  reflex: ['/pinyin/reflex/index.html', 'document.querySelector("main h1")'],
  writing: ['/writing/index.html', 'document.querySelector("#choices button")'],
  drill: ['/drill/index.html', 'document.querySelector("#question[data-status=ready]") && document.querySelector("#world[data-renderer]")'],
  'phonics-rules': ['/phonics-rules/index.html', 'document.querySelector("#island button") && document.querySelector("#world[data-renderer]")'],
};
const destinations = [...Object.keys(entries), 'geometry', 'biology', 'body', 'chemistry', 'earth', 'optics', 'flight', 'music'];
const shots = process.argv[2];
const args = process.argv.slice(3);
const viewport = ['--mobile', '--desktop'].includes(args[0]) ? args.shift() : null;
const subjects = args.length ? args : destinations;
for (const subject of subjects) assert.ok(destinations.includes(subject), 'Unknown subject ' + subject);

async function directory(send, reader, www, mobile) {
  if (viewport && (viewport === '--mobile') !== mobile) return;
  const { navigate, wait, evaluate } = controls(send);
  const width = mobile ? 390 : 1280, height = mobile ? 844 : 800;
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  // Avoid continuous background drawing while checking the first screen.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const subject of subjects) {
    const [page, ready] = entries[subject] || ['/' + subject + '/index.html'];
    await navigate(www + page);
    await wait('location.pathname === ' + JSON.stringify(page.split('#')[0]) + ' && document.readyState === "complete"');
    const renderer = subject === 'geometry' ? '2d' : 'webgl';
    if (ready) await wait(ready, 500);
    if (subject === 'home') {
      for (const key of ['guwen', 'en', 'decodable', 'ai', 'writing', 'drill', 'phonics-rules']) {
        const href = entries[key][0];
        assert.ok(await evaluate(`document.querySelector('main a.card[href="${href}"]') !== null`), href);
      }
      // A generic UI font can swallow missing Chinese glyphs before fallback.
      const family = await evaluate('getComputedStyle(document.querySelector("[data-lang=zh]")).fontFamily');
      assert.match(family, /Lucca Han.*system-ui/);
    } else if (!ready) {
      const canvas = 'canvas[data-renderer="' + renderer + '"]';
      await wait(`[...document.querySelectorAll('${canvas}')].some(c => c.clientWidth > 100 && c.clientHeight > 100)`, 500);
      if (subject === 'biology') await wait('document.querySelector("canvas[data-model=cell]")', 500);
      if (subject === 'body') await wait('document.querySelector("#lab[data-anatomy]")', 500);
    }
    // Let the final type and drawing pass reach the compositor before measuring.
    await send('Runtime.evaluate', {
      expression: 'document.fonts.ready.then(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))',
      awaitPromise: true,
    });
    const stats = await evaluate(`({
      http: performance.getEntriesByType('navigation')[0].responseStatus,
      // A stable scrollbar gutter can make the page narrower than the viewport.
      overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      textEntry: document.querySelectorAll('input:not([type=range],[type=checkbox],[type=radio],[type=button],[type=hidden],[type=file]),textarea,[contenteditable=true],[role=textbox]').length,
      text: (${inspectText})(),
      renderers: [...document.querySelectorAll('canvas[data-renderer]')].filter(c =>
        c.checkVisibility() && c.width > 100 && c.height > 100).map(c => {
        if (c.dataset.renderer === '2d') {
          const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          return pixels.some((value, i) => value !== pixels[i % 4]) ? '2d' : 'blank';
        }
        const gl = c.getContext('webgl2');
        return gl && !gl.isContextLost() && gl.getError() === gl.NO_ERROR ? 'webgl' : 'error';
      }),
    })`);
    if (shots) {
      fs.mkdirSync(shots, {recursive: true});
      const file = 'local-' + subject + (mobile ? '-mobile' : '') + '.png';
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path.join(shots, file), Buffer.from(data, 'base64'), {flag:'wx'});
    }
    await wait('document.readyState === "complete"');
    console.log(width, subject, JSON.stringify(stats));
    assert.equal(stats.http, 200);
    assert.equal(stats.overflow, 0);
    // The history timeline and reader can have search fields outside exercises.
    if (subject !== 'history' && subject !== 'guwen') assert.equal(stats.textEntry, 0);
    assert.deepEqual(stats.text, []);
    if (!ready) assert.ok(stats.renderers.includes(renderer));
  }
}
run(directory, 90000).catch(error => {console.error(error); process.exitCode = 1;});
