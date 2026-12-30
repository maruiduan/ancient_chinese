// node tests/e2e/layout-overlaps.cjs www
'use strict';
const { run, controls } = require('./browser.cjs');
const { setTimeout: delay } = require('node:timers/promises');
const fs = require('node:fs');
const path = require('node:path');

// Runs in the page. Inspect each line separately, including below the fold.
// Ordinary scrolling is allowed. Hidden and clipped content is not.
function inspectText() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lines = [];
  const problems = [];
  for (let node; (node = walker.nextNode());) {
    const el = node.parentElement;
    if (!node.data.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    // A closed details element can still report ranges for its direct text.
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    const name = (el.id || el.className || el.localName) + ' “' + node.data.trim().slice(0, 32) + '”';
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) {
      if (!box.width || !box.height) continue;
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
        if (/hidden|clip/.test(style.overflowX)) {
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
        if (dx > 2 && dy > 2 && !el.contains(other.el) && !other.el.contains(el))
          problems.push(name + ' overlaps ' + other.name + ' by ' + Math.round(dx) + '×' + Math.round(dy));
      }
      lines.push({ name, box, el });
    }
  }
  return [...new Set(problems)];
}

async function layout(send, site, www, mobile) {
  if (mobile) return; // Drive all four device sizes in this session.
  const base = /^https?:/.test(process.argv[2]) ? process.argv[2].replace(/\/$/, '') : site;
  const { evaluate, navigate, click, wait } = controls(send);
  const audit = '(' + inspectText + ')()';
  const failures = [];
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const lang of ['zh', 'en']) {
    for (const [width, height] of [[390,844],[430,932],[820,1180],[1180,820]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
      const check = async view => {
        await delay(100);
        const key = lang + '-' + width + '-' + view;
        const issues = await evaluate(audit);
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
      const point = await evaluate(`(() => {
        const label = document.querySelector('.china-band [data-span=qin] span');
        label.scrollIntoView({block: 'center', behavior: 'instant'});
        const box = label.getBoundingClientRect();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      })()`);
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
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
      console.log(lang, width, height, 'checked');
    }
  }
  if (failures.length) throw Error('Layout failures in ' + failures.join(', '));
}
run(layout).catch(error => { console.error(error); process.exitCode = 1; });
