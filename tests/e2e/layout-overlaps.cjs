// node tests/e2e/layout-overlaps.cjs
'use strict';
const { run, controls } = require('./browser.cjs');
const { setTimeout: delay } = require('node:timers/promises');
const fs = require('node:fs');
const path = require('node:path');

// Runs in the page. Inspect each line separately, including below the fold.
// Ordinary scrolling is allowed. Hidden and clipped content is not.
function inspectText(panned) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lines = [];
  const problems = [];
  for (let node; (node = walker.nextNode());) {
    const el = node.parentElement;
    if (!node.data.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    // Chrome still reports line boxes for 1px screen-reader labels, such
    // as the accessible name of the icon-only reset button on narrow screens.
    if (el.offsetWidth === 1 && el.offsetHeight === 1 && getComputedStyle(el).clipPath === 'inset(50%)') continue;
    // A closed details element can still report ranges for its direct text.
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    const name = (el.id || el.className || el.localName) + ' “' + node.data.trim().slice(0, 32) + '”';
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) {
      if (!box.width || !box.height) continue;
      // Only the stage viewport may crop a dynasty that straddles its edge.
      // Still check the caption against the block and callouts against the stage.
      const period = panned && el.closest('.china-band span:not(.callout)')?.closest('.period');
      const edge = period && period.getBoundingClientRect();
      const band = period && period.parentElement.getBoundingClientRect();
      const cropped = edge && (edge.left < band.left || edge.right > band.right);
      let scrollable = false, left = -Infinity, right = Infinity, top = -Infinity, bottom = Infinity;
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const style = getComputedStyle(p);
        if (style.position === 'fixed') {
          top = Math.max(top, 0);
          bottom = Math.min(bottom, innerHeight);
        }
        if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
        if (/auto|scroll/.test(style.overflowX) && p.scrollWidth > p.clientWidth) scrollable = true;
        const r = p.getBoundingClientRect();
        if (cropped && p.matches('.stage')) scrollable = true;
        if (!(cropped && scrollable) && /hidden|clip/.test(style.overflowX)) {
          left = Math.max(left, r.left);
          right = Math.min(right, r.right);
        }
        if (/hidden|clip/.test(style.overflowY)) {
          top = Math.max(top, r.top);
          bottom = Math.min(bottom, r.bottom);
        }
      }
      // Horizontal strips can be swiped to reach the other entries.
      if (!scrollable) {
        left = Math.max(0, left);
        right = Math.min(innerWidth, right);
      }
      const cut = Math.max(left-box.left, box.right-right, top-box.top, box.bottom-bottom);
      if (cut > 2) problems.push(name + ' clipped by ' + Math.round(cut) + 'px');
      for (const other of lines) {
        const dx = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
        const dy = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
        if (dx > 2 && dy > 2)
          problems.push(name + ' overlaps ' + other.name + ' by ' + Math.round(dx) + '×' + Math.round(dy));
      }
      lines.push({ name, box });
    }
  }
  return [...new Set(problems)];
}

// Observe the real, uninterrupted transition from before application startup.
function watchFade() {
  const fade = window.loaderFade = { translucent: false, overlap: false, delay: null, childEnds: [] };
  // The gap can be shorter than a frame. Also verify transition timing
  // so that a dropped frame cannot mask two overlapping fades.
  document.addEventListener('transitionrun', event => {
    if (event.target.id !== 'loader' || event.propertyName !== 'opacity') return;
    const timing = el => el.getAnimations().find(a => a.transitionProperty === 'opacity')?.effect?.getComputedTiming();
    fade.delay = timing(event.target)?.delay;
    fade.childEnds = [...event.target.children].map(el => timing(el)?.endTime);
  });
  function sample() {
    const loader = document.querySelector('#loader');
    if (loader?.hidden) return;
    if (loader?.classList.contains('done')) {
      const opacity = +getComputedStyle(loader).opacity;
      if (opacity > 0 && opacity < 1) {
        fade.translucent = true;
        if ([...loader.children].some(el => +getComputedStyle(el).opacity > 0)) fade.overlap = true;
      }
    }
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}

function panDynasties(zoom) {
  const slider = document.querySelector('.zoom input');
  slider.value = zoom;
  slider.dispatchEvent(new Event('input'));
  const stage = document.querySelector('.stage');
  const band = stage.querySelector('.china-band');
  const world = stage.querySelector('.world-band');
  const top = world.offsetTop;
  const margins = band.style.marginBlock;
  const pills = [...band.querySelectorAll('.callout')];
  if (zoom === 1.5 && new Set(pills.map(el => Math.round(el.getBoundingClientRect().top))).size > 2)
    throw Error('Unexpected third row of dynasty callouts');
  let splitDate = false, edge = false;
  const previous = new Map();
  const steps = zoom < 2 ? 5 : zoom === 6 ? 22 : 50;
  for (let i = 0; i < steps; i++) {
    stage.dispatchEvent(new WheelEvent('wheel', { deltaX: zoom < 2 ? -17 : 17, cancelable: true }));
    if (world.offsetTop !== top || band.style.marginBlock !== margins) throw Error('Pan shifted world history at ' + zoom);
    const bounds = band.getBoundingClientRect();
    for (const block of band.querySelectorAll('.period')) {
      const label = block.querySelector('span');
      const r = block.getBoundingClientRect();
      const visible = Math.min(r.right, bounds.right) - Math.max(r.left, bounds.left);
      if (!label.matches('.callout, .vertical')) {
        const id = block.dataset.span;
        const last = previous.get(id);
        const current = { visible, text: label.textContent };
        previous.set(id, current);
        // Read entering blocks in reverse so the same pan checks both edges.
        if (last && visible !== last.visible) {
          const [wide, narrow] = visible < last.visible ? [last, current] : [current, last];
          if (narrow.text.length > wide.text.length)
            throw Error(`${id} label grew as its visible width shrank at ${zoom}× from “${wide.text}” to “${narrow.text}”`);
        }
      }
      if (visible < 15 && r.width >= 64) {
        edge = true;
        if (label.matches('.callout')) throw Error('Edge callout for ' + block.dataset.span);
      }
      if (label.querySelector('small')) {
        if (r.height < band.clientHeight) splitDate = true;
        if (label.getBoundingClientRect().height > r.height) throw Error('Date overflow in ' + block.dataset.span);
      }
    }
  }
  return { splitDate, edge };
}

async function layout(send, site, base, mobile) {
  if (mobile) return;
  const { evaluate, navigate, click, wait } = controls(send);
  const audit = '(' + inspectText + ')()';
  const failures = [];
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + watchFade + ')()' });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await navigate(base + '/astro/index.html');
  await wait('document.querySelector("#loader")?.hidden');
  const fade = await evaluate('window.loaderFade');
  const validTiming = Number.isFinite(fade.delay) && fade.delay > 0 && fade.childEnds.length > 0 &&
    fade.childEnds.every(end => Number.isFinite(end) && end > 0 && end <= fade.delay);
  if (!validTiming || !fade.translucent || fade.overlap) throw Error('Loader fade failed ' + JSON.stringify(fade));
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const lang of ['zh', 'en']) {
    for (const [width, height] of [[390,844],[430,932],[820,1180],[1180,820]]) {
      const touch = width !== 1180;
      await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 5 });
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
      const check = async (view, panned = false) => {
        await delay(100);
        const key = lang + '-' + width + '-' + view;
        const issues = await evaluate('(' + inspectText + ')(' + panned + ')');
        if (issues.length) {
          failures.push(key);
          console.error(key, issues.join('\n'));
        }
        if (process.env.LAYOUT_SHOTS) {
          const { data } = await send('Page.captureScreenshot');
          fs.writeFileSync(path.join(process.env.LAYOUT_SHOTS, 'codex-' + key + '.png'), Buffer.from(data, 'base64'));
        }
      };
      await navigate(base + '/history/index.html?lang=' + lang);
      await wait('document.querySelector("#boot-loader")?.hidden && document.querySelector(".stage")');
      if (width === 390 && lang === 'zh') {
        const probe = await evaluate(`(() => {
          const fixture = document.createElement('div');
          fixture.innerHTML = '<b>probe A</b><b>probe B</b><b style="width:5px;overflow:hidden">clipped</b>';
          for (const b of fixture.children) b.style.cssText += ';position:fixed;top:5px;left:5px';
          document.body.append(fixture);
          const issues = ${audit};
          fixture.remove();
          return issues;
        })()`);
        if (!probe.some(x => x.includes('probe B') && x.includes('overlaps') && x.includes('probe A')) ||
            !probe.some(x => x.includes('clipped” clipped by'))) throw Error('Layout detector self-test failed');
      }
      await check('river');
      await click('[data-preset=dynasties]');
      await wait('document.querySelector(".stage:not([aria-busy])")');
      await check('china');
      const count = await evaluate(`[...document.querySelectorAll('.china-band .period span')].filter(el =>
        el.textContent.trim() && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
        el.getBoundingClientRect().width > 0).length`);
      if (count !== 24) throw Error(lang + ' ' + width + ' has ' + count + ' dynasty labels');
      if (!await evaluate(`[...document.querySelectorAll('.china-band .callout')].every(el =>
        el.offsetHeight >= 44 && el.previousElementSibling.matches('.leader[aria-hidden=true]'))`))
        throw Error('Invalid callout height or leader');
      if (!touch && await evaluate("matchMedia('(pointer: coarse)').matches")) throw Error('Expected desktop pointer');
      for (const zoom of [1.5, 6, 18.3]) {
        await click('[data-preset=dynasties]');
        const result = await evaluate('(' + panDynasties + ')(' + zoom + ')');
        if (width === 390 && lang === 'zh' && zoom === 18.3 && (!result.edge || !result.splitDate))
          throw Error('Pan missed edge or split dates ' + JSON.stringify(result));
        await check('pan-' + zoom, true);
      }
      for (const era of [3, 5]) {
        await click('[data-era="' + era + '"]');
        await check('era-' + era, true);
      }
      await click('[data-preset=dynasties]');
      const point = await evaluate(`(() => {
        const label = document.querySelector('.china-band [data-span=qin] span');
        label.scrollIntoView({block: 'center', behavior: 'instant'});
        const box = label.getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      })()`);
      if (touch) {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        for (const type of ['mousePressed', 'mouseReleased'])
          await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      }
      await wait('location.hash === "#dynasty/qin" && document.querySelector(".dynasty")');
      await check('dynasty');
      for (const [route, selector] of [['calendar','.month'],['games','.game-modes'],['halls','#hall-loader[hidden]']]) {
        await evaluate('location.hash = ' + JSON.stringify(route));
        await wait('document.querySelector(' + JSON.stringify(selector) + ')');
        await check(route.split('/')[0]);
      }
      await navigate(base + '/astro/index.html?lang=' + lang);
      for (const id of ['overview','compare','ruler','tab-stars','tab-famous','tab-galaxy','tab-moon','tab-quiz']) {
        if (id !== 'overview') await click('[data-testid="' + id + '"]');
        await wait('window.__astro?.ready() && document.querySelector("#loader").hidden');
        await check('astro-' + id);
      }
      await navigate(base + '/astrophysics/index.html?lang=' + lang);
      await wait('document.querySelector("#speed") && document.querySelector("#reading dd")?.textContent');
      for (const id of ['orbits','stars','black-hole','eclipses-seasons','cosmic-scale']) {
        await click('[data-lab="' + id + '"]');
        await check('astrophysics-' + id);
        if (await evaluate('document.querySelectorAll("#modes button").length > 1')) {
          await click('#modes button:nth-child(2)');
          await check('astrophysics-' + id + '-second');
        }
      }
      console.log(lang, width, height, 'checked');
    }
  }
  if (failures.length) throw Error('Layout failures in ' + failures.join(', '));
}
module.exports = { inspectText };
if (require.main === module) run(layout, 60000).catch(error => { console.error(error); process.exitCode = 1; });
