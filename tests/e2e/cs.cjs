// node tests/e2e/cs.cjs
'use strict';
const assert = require('node:assert/strict');
const { run, controls } = require('./browser.cjs');

// Run inside Chrome. Compare rendered line boxes, including wrapped text,
// against one another and unrelated controls. Inspect below the fold too.
function inspect(width, height, language) {
  const issues = new Set();
  const root = document.documentElement;
  const boxes = [];
  if (root.lang !== language || innerWidth !== width || innerHeight !== height)
    issues.add('unexpected language or dimensions ' + [root.lang, innerWidth, innerHeight]);
  if (root.scrollWidth > root.clientWidth) issues.add('page overflow ' + root.scrollWidth);
  const controls = 'a, button, summary, input';
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    (!el.closest('details:not([open])') || el.closest('summary'));
  const name = el => el.dataset.act || el.id || el.localName;
  function record(el, rect, label, line) {
    if (!rect.width || !rect.height) return;
    if (rect.left < -0.5 || rect.right > root.clientWidth + 0.5) issues.add(label + ' outside viewport');
    for (let p = line ? el : el.parentElement; p && p !== document.body; p = p.parentElement) {
      const style = getComputedStyle(p);
      const bounds = p.getBoundingClientRect();
      const contain = p.matches(controls + ', .bench, section, article, .signal, table, .note, .circuit');
      if ((contain || /clip|hidden/.test(style.overflowX)) &&
          (rect.left < bounds.left - 1 || rect.right > bounds.right + 1))
        issues.add(label + ' clipped horizontally in ' + name(p));
      if ((contain || /clip|hidden/.test(style.overflowY)) &&
          (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1))
        issues.add(label + ' clipped vertically in ' + name(p));
    }
    for (const other of boxes) {
      if ((!line && el.contains(other.el)) || (!other.line && other.el.contains(el))) continue;
      const dx = Math.min(rect.right, other.rect.right) - Math.max(rect.left, other.rect.left);
      const dy = Math.min(rect.bottom, other.rect.bottom) - Math.max(rect.top, other.rect.top);
      if (dx > 0.1 && dy > 0.1) issues.add(label + ' overlaps ' + other.label + ' by ' + dx.toFixed(1) + '×' + dy.toFixed(1));
    }
    boxes.push({ el, rect, label, line });
  }

  for (const el of document.querySelectorAll(controls)) {
    if (!visible(el)) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 44 || box.height < 44) issues.add(name(el) + ' small target ' + box.width + '×' + box.height);
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) issues.add(name(el) + ' overflow');
    record(el, box, name(el), false);
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node; (node = walker.nextNode());) {
    const el = node.parentElement;
    if (!node.data.trim() || !visible(el)) continue;
    // Range reports the unclipped text bounds even for screen-reader-only content.
    if (el.id === 'live-status') {
      if (el.offsetWidth > 1 || el.offsetHeight > 1 || getComputedStyle(el).clipPath === 'none')
        issues.add('live status is not visually hidden');
      continue;
    }
    range.selectNodeContents(node);
    for (const box of range.getClientRects())
      record(el, box, name(el) + ' “' + node.data.trim().slice(0, 32) + '”', true);
  }
  return [...issues];
}

async function exercise(send, _site, base, mobile) {
  const { click, evaluate, navigate, wait } = controls(send);
  const act = id => click('[data-act="' + id + '"]');
  const actWithRandom = (id, value) => evaluate(`(() => {
    const random = Math.random;
    try {
      Math.random = () => ${value};
      document.querySelector('[data-act="${id}"]').click();
    } finally { Math.random = random; }
  })()`);
  const count = selector => evaluate('document.querySelectorAll(' + JSON.stringify(selector) + ').length');
  const content = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').textContent.trim()');
  const status = () => content('#live-status');
  const tab = async name => {
    await click('[data-testid="tab-' + name + '"]');
    assert.equal(await count('[data-lab="' + name + '"][aria-pressed=true]'), 1);
  };
  // At 390px test both a phone and a narrow desktop with a scrollbar.
  const sizes = mobile ? [[390, 844], [430, 932], [820, 1180]] : [[1180, 820], [1440, 900], [390, 844]];
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-color-scheme', value: 'dark' },
    { name: 'prefers-reduced-motion', value: mobile ? 'reduce' : 'no-preference' },
  ] });
  if (mobile) {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, mobile, deviceScaleFactor: 1 });
    await navigate(base + '/?lang=en');
    const card = 'a.card[href="/cs/index.html"]';
    await wait('document.querySelector(' + JSON.stringify(card) + ') && document.documentElement.lang === "en"');
    assert.equal(await count(card), 1);
    assert.equal(await content(card + ' .name'), 'Computing Hall');
    await click(card);
    await wait('document.querySelector("#decimal") && document.documentElement.lang === "en"');
  }
  for (const [width, height] of sizes) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
    for (const lang of ['zh', 'en']) {
      const key = [mobile ? 'touch' : 'desktop', width, height, lang].join(' ');
      const locale = lang === 'en' ? 'en' : 'zh-CN';
      const audit = '(' + inspect + ')(' + [width, height, JSON.stringify(locale)].join(',') + ')';
      let views = 0;
      const check = async state => {
        // browser.cjs checks captured console, page, HTTP and network errors on each wait.
        await wait('document.readyState === "complete" && document.fonts.status === "loaded"');
        const issues = await evaluate(audit);
        assert.deepEqual(issues, [], key + ' ' + state + '\n' + issues.join('\n'));
        if (lang === 'en') assert.doesNotMatch(await evaluate('document.querySelector("main").innerText'), /[一-鿿]/);
        views++;
      };

      await evaluate('window.oldDocument = true');
      await navigate(base + '/cs/index.html?lang=' + lang);
      await wait('!window.oldDocument && document.querySelector("#decimal") && document.fonts.status === "loaded"');
      assert.equal(await count('html.print:not(.auto-paper) a[href="/"]'), 1);
      assert.equal(await evaluate('getComputedStyle(document.body).backgroundColor'), 'rgb(251, 248, 240)');
      assert.equal(await count('#library details:not([open])'), 5);
      assert.equal(await count('[data-lab]'), 4);
      assert.equal(await count('[data-mode]'), 4);
      assert.equal(await count('[data-lang=' + lang + '][aria-pressed=true]'), 1);
      assert.equal(await count('button[type=button][data-lang]'), 2);
      assert.equal(await count('[aria-live=polite]'), 1);
      assert.equal(await count('main > #live-status.sr-only[aria-live=polite][aria-atomic=true]'), 1);
      await evaluate('window.originalStatus = document.getElementById("live-status"); void 0');
      if (width === 1180 && lang === 'zh') {
        // The clipped region must still be exposed to assistive technology.
        const { result } = await send('Runtime.evaluate', { expression: 'window.originalStatus' });
        const { nodes } = await send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
        assert.equal(nodes[0].ignored, false);
        const property = name => nodes[0].properties.find(p => p.name === name)?.value.value;
        assert.equal(property('live'), 'polite');
        assert.equal(property('atomic'), true);
        await evaluate(`(() => {
          const extra = document.body.appendChild(document.createElement('button'));
          extra.click();
          extra.remove();
        })()`);
      }
      assert.equal(await content('#decimal'), '13');
      assert.equal(await content('#binary'), '001101');
      assert.equal(await content('#formula'), '8 + 4 + 1 = 13');
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".blocks")].map(x=>x.children.length)'), [32, 16, 8, 4, 2, 1]);
      await check('lamps');
      if (mobile && width === 390 && lang === 'zh') {
        const point = await evaluate(`(() => {
          const rect = document.querySelector('[data-bit="32"] .switch').getBoundingClientRect();
          return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        })()`);
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await wait('document.querySelector("#decimal").textContent === "45"');
        const probe = await evaluate(`(() => {
          const p = document.createElement('div');
          p.innerHTML = '<b>first</b><b>second</b><b style="width:4px;overflow:hidden">cropped</b>';
          for (const item of p.children) item.style.cssText += ';position:fixed;top:1px;left:1px';
          document.body.append(p);
          const issues = ${audit};
          p.remove();
          return issues;
        })()`);
        assert(probe.some(x => x.includes('second') && x.includes('overlaps') && x.includes('first')));
        assert(probe.some(x => x.includes('cropped') && x.includes('clipped')));
      }

      await act('reset');
      assert.equal(await content('#decimal'), '0');
      for (const weight of [1, 2, 4]) await act('bit:' + weight);
      assert.equal(await content('#decimal'), '7');
      assert.match(await status(), /(?:十进制|Decimal) 7\b/);
      await act('carry');
      assert.equal(await count('.column.flipped'), 4);
      assert.equal(await content('#decimal'), '8');
      assert.match(await status(), lang === 'zh' ? /十进制 8.*1、2、4、8/ : /Decimal 8.*1, 2, 4, 8/);
      await check('carry');
      for (const weight of [32, 16, 4, 2, 1]) await act('bit:' + weight);
      assert.equal(await content('#decimal'), '63');
      await check('maximum');
      await act('carry');
      assert.equal(await content('#binary'), '000000');
      assert.equal(await count('.column.flipped'), 6);
      assert.match(await status(), /回到 0|wraps to 0/);
      await act('random');
      assert.notEqual(await content('#decimal'), '0');

      await act('mode:puzzles');
      await act('hint');
      assert.match(await content('.feedback'), /8 \+ 4 \+ 1 = 13/);
      await check('make hint');
      for (const weight of [8, 4, 1]) await act('bit:' + weight);
      assert.equal(await count('.stamp'), 1);
      await check('make solved');
      await act('next');
      assert.equal(await count('.stamp'), 0);
      await act('puzzle:read');
      assert.equal(await count('.answers button'), 4);
      await act('hint');
      assert.equal(await content('.feedback'), (lang === 'zh' ? '把亮着的灯加起来：' : 'Add the lit lamps: ') + '16 + 4 + 1');
      assert.equal(await status(), await content('.feedback'));
      await check('read hint');
      await click('.answers button:not([data-act="answer:21"])');
      assert.match(await content('.feedback'), /再数数看|Try counting/);
      assert.equal(await status(), await content('.feedback'));
      await check('read');
      await act('answer:21');
      assert.equal(await count('.stamp'), 1);
      assert.match(await status(), /16 \+ 4 \+ 1 = 21/);
      await act('puzzle:carry');
      await act('bit:1');
      await act('check');
      assert.equal(await count('.stamp'), 0);
      await check('predict');
      for (const weight of [2, 4, 8]) await act('bit:' + weight);
      await act('check');
      assert.equal(await count('.stamp'), 1);
      assert.equal(await count('.flipped'), 4);
      assert.match(await content('.equation'), /000111.*001000/);
      assert.match(await content('.stamp'), /7 \+ 1 = 8/);
      await check('carry solved');
      await actWithRandom('next', 0.9); // From 7 to 63, with no dark lamp to find.
      assert.equal(await count('.bank .lit'), 6);
      await act('hint');
      await act('check');
      assert.match(await content('.feedback'), /回到 0|wraps back to 0/);
      assert.equal(await status(), await content('.feedback'));
      await check('carry overflow');

      await act('mode:pixels');
      const patterns = new Set();
      for (const preset of ['heart', 'smiley', 'rocket', 'cat']) {
        await act('picture:' + preset);
        patterns.add(await content('.bytes'));
      }
      assert.equal(patterns.size, 4);
      assert.equal(await count('button.pixel'), 64);
      await check('cat');
      await act('draw:clear');
      await act('draw:0');
      assert.equal(await content('.bytes code'), '10000000');
      assert.equal(await content('.bytes b'), '128');
      await act('draw:63');
      assert.equal(await content('.byte-preview code'), '00000001 = 1');
      assert.equal(await content('.bytes [aria-current=true] span'), '8');
      assert.match(await status(), /(?:第 8 行|Row 8) 0 0 0 0 0 0 0 1 = 1/);
      await act('draw:63');
      await act('draw:invert');
      assert.equal(await content('.bytes code'), '01111111');
      assert.equal(await count('.pixel[aria-pressed=true]'), 63);
      await check('invert');

      await act('mode:telegraph');
      await act('word:LUCCA');
      assert.equal(await count('.signal'), 5);
      assert.equal(await content('.beacons'), '01100');
      await check('five-bit');
      await act('width:8');
      assert.equal(await content('.beacons'), '01001100');
      await evaluate('document.querySelector("#word").focus();document.querySelector("#word").select()');
      await send('Input.insertText', { text: 'a@z' });
      assert.equal(await evaluate('document.querySelector("#word").value'), 'AZ');
      await evaluate('document.querySelector("#word").select()');
      await send('Input.imeSetComposition', { text: 'ni', selectionStart: 2, selectionEnd: 2 });
      assert.equal(await evaluate('document.querySelector("#word").value'), 'ni');
      assert.equal(await content('.signal strong'), 'A');
      await send('Input.insertText', { text: '你b' });
      assert.equal(await evaluate('document.querySelector("#word").value'), 'B');
      assert.equal(await count('.signal'), 1);
      assert.equal(await content('.signal strong'), 'B');
      await evaluate('document.querySelector("#word").select()');
      await send('Input.insertText', { text: 'abcdefghijk' });
      assert.equal(await count('.signal'), 8);
      assert.equal(await content('.beacons'), '01000001');
      await check('eight-bit');
      await act('word:HI');
      // Record the actual transitions in Chrome so a busy runner cannot miss a letter between polls.
      const firstLetter = await evaluate(`(() => {
        const message = document.getElementById('message');
        window.played = '';
        const observer = new MutationObserver(() => {
          const active = message.querySelector('.sending strong');
          if (active) window.played += active.textContent;
          else observer.disconnect();
        });
        observer.observe(message, { childList: true });
        document.getElementById('send').click();
        return message.querySelector('.sending strong')?.textContent;
      })()`);
      assert.equal(firstLetter, 'H');
      if (width === 390 || width === 1180) {
        await wait('!document.querySelector(".sending")');
        assert.equal(await evaluate('window.played'), 'HI');
      }
      await check('telegraph');
      await tab('gates');
      await act('input:0');
      assert.equal(await content('#gate-result'), '1 AND 0 = 0');
      await check('AND');
      await act('gate:or');
      assert.equal(await content('#gate-result'), '1 OR 0 = 1');
      assert.equal(await count('.circuit .lit'), 1);
      await check('OR');
      await act('gate:not');
      assert.equal(await count('.contact'), 1);
      assert.equal(await content('#gate-result'), 'NOT 1 = 0');
      assert.equal(await count('.truth tbody tr'), 2);
      await check('NOT');
      await act('gate:half');
      await act('input:1');
      assert.equal(await content('#gate-result'), '1 + 1 = 10');
      assert.equal(await status(), await content('#gate-result'));
      assert.equal(await count('.truth tr[aria-current=true]'), 1);
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".truth th")].map(th => th.textContent)'),
        lang === 'zh' ? ['A', 'B', '进位', '本位'] : ['A', 'B', 'Carry', 'Sum']);
      assert.equal((await content('.truth tr[aria-current=true]')).replace(/\s/g, ''), '1110');
      assert.equal(await count('.circuit .bulb'), 2);
      assert.equal(await count('.circuit .flow'), 3);
      await check('half-adder');

      await tab('origins');
      const plates = new Set();
      for (let i = 0; i < 8; i++) {
        await act('stop:' + i);
        plates.add(await evaluate('document.querySelector(".plate").innerHTML'));
        await click('#deep-dive summary');
        assert.equal(await count('#deep-dive[open] p'), 2);
        await check('stop ' + i);
      }
      assert.equal(plates.size, 8);
      await click('#deep-dive summary');
      const tape = () => evaluate('[...document.querySelectorAll(".square")].map(c=>c.textContent).join("")');
      assert.equal(await tape(), '___10110___');
      await act('cell:3');
      assert.equal(await tape(), '___00110___');
      await act('step');
      assert.equal(await content('#steps'), '1');
      assert.match(await status(), /第 1 步|Step 1/);
      assert.ok((await status()).includes(await content('#state')));
      assert.equal(await count('.rules [aria-current=true]'), 1);
      assert.equal(await count('[data-cell]:enabled'), 0);
      assert.equal(await tape(), '___10110___');
      await act('rewind');
      assert.equal(await tape(), '___00110___');
      await act('play');
      await wait('document.querySelector("#steps").textContent === "1"');
      await act('play');
      assert.equal(await count('[data-act=step]:enabled'), 1);
      const halt = async state => {
        const done = await evaluate(`(() => {
          const step = document.querySelector("[data-act=step]");
          for(let i = 0; i < 100 && !step.disabled; i++) step.click();
          return document.querySelector("#state").dataset.state;
        })()`);
        assert.equal(done, state);
        assert.ok((await status()).includes(await content('#state')));
        assert.equal(await count('[data-act=play]:disabled'), 1);
      };
      await halt('halt');
      assert.equal(await tape(), '___11001___');
      await act('program:inc');
      await halt('halt');
      assert.equal(await tape(), '___11000___');
      await check('increment halted');
      await act('program:palindrome');
      await act('step');
      await check('seek');
      await halt('yes');
      await check('symmetric');
      await act('rewind');
      await act('cell:7');
      await halt('no');
      await check('asymmetric');

      await tab('search');
      assert.match(await content('#question'), /32/);
      for (let step = 1; step <= 6; step++) {
        await act('reply:1');
        assert.equal(await content('#remaining'), String(64 >> step));
        assert.ok((await status()).includes(await content('#question')));
        assert.ok((await status()).includes(lang === 'zh' ? `已猜 ${step} 次` : `Steps ${step}.`));
        assert.equal(await count('.numbers .out'), 64 - (64 >> step));
        assert.equal(await count('.decisions .b1'), step);
        if (step === 1 || step === 6) await check('halving ' + step);
      }
      assert.equal(await content('.winner'), '64');
      assert.equal(await content('#turns'), '6');
      await act('restart');
      await act('reply:-1');
      assert.equal(await content('#remaining'), '31');
      assert.equal(await count('.decisions .b0'), 1);
      await act('reply:0');
      assert.equal(await content('.winner'), '16');
      await actWithRandom('player:you', 0.5); // Pick 33 so the first guess is always wrong.
      assert.equal(await count('.numbers button:enabled'), 64);
      await evaluate('document.querySelector(\'[data-act="guess:1"]\').focus()');
      await act('guess:1');
      assert.equal(await content('#turns'), '1');
      assert.equal(await evaluate('document.activeElement.dataset.act'), 'middle');
      assert.match(await status(), /比 1 大|Higher than 1/);
      await act('restart');
      await check('your guess');
      for (let i = 0; i < 6 && await count('[data-act=middle]'); i++) await act('middle');
      assert.equal(await count('.winner'), 1);
      assert.equal(await content('#remaining'), '1');
      await check('found');

      await tab('binary');
      await act('mode:lamps');
      await act('reset');
      await act('bit:16');
      for (let i = 0; i < 5; i++) await click('#reading-' + i + ' summary');
      assert.equal(await count('#reading-3 h3'), 8);
      assert.equal(await count('#reading-4 a[href^="https://"]'), 5);
      await check('library');
      const other = lang === 'en' ? 'zh' : 'en';
      await click('[data-lang=' + other + ']');
      assert.equal(await evaluate('new URL(location.href).searchParams.get("lang")'), other);
      assert.equal(await evaluate('document.documentElement.lang'), other === 'zh' ? 'zh-CN' : 'en');
      assert.equal(await content('#decimal'), '16');
      assert.equal(await count('#library details[open]'), 5);
      await click('[data-lang=' + lang + ']');
      assert.equal(await evaluate('window.originalStatus === document.getElementById("live-status")'), true);
      await check('language restored');
      console.log(key, views + ' layouts passed');
    }
  }
  await wait('document.readyState === "complete"');
}

run(exercise).catch(error => { console.error(error); process.exitCode = 1; });
