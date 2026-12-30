// node tests/e2e/music.cjs /tmp/stage-music
'use strict';
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');
const { inspectText } = require('./layout-overlaps.cjs');

// Observe real browser sources and envelopes without replacing the audio graph.
function observe() {
  const sound = window.sound = { contexts: 0, active: 0, starts: 0 };
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      super(...args);
      sound.contexts++;
      sound.context = this;
    }
    createGain() {
      const node = super.createGain();
      sound.master ??= node.gain;
      sound.lastGain = node.gain;
      return node;
    }
  };
  for (const proto of [OscillatorNode.prototype, AudioBufferSourceNode.prototype]) {
    const original = proto.start;
    proto.start = function (...args) {
      sound.active++;
      sound.starts++;
      this.addEventListener('ended', () => sound.active--);
      return original.apply(this, args);
    };
    const stop = proto.stop;
    proto.stop = function (time) {
      sound.lastStop = time;
      return stop.call(this, time);
    };
  }
  document.addEventListener('securitypolicyviolation', e => console.error(e.effectiveDirective, e.blockedURI));
}

function issues() {
  const errors = [];
  if (document.documentElement.scrollWidth > innerWidth) errors.push('horizontal overflow');
  const lab = document.querySelector('article:not([hidden])');
  const instrument = lab.querySelector('.instrument').getBoundingClientRect();
  const panel = lab.querySelector('.panel').getBoundingClientRect();
  const details = lab.querySelector('details');
  if (innerWidth === 390 && (instrument.top > 180 || instrument.height < 320)) {
    errors.push('phone instrument starts too low or is too small');
  }
  if (Math.max(instrument.bottom, panel.bottom) > innerHeight) errors.push('play controls below the fold');
  if (lab.querySelectorAll('details').length !== 1 || details.open ||
      details.getBoundingClientRect().top < Math.max(instrument.bottom, panel.bottom)) {
    errors.push('expected one closed disclosure below the controls');
  }
  if (Array.from(lab.querySelectorAll('p')).some(p => p.checkVisibility())) errors.push('visible prose');
  for (const target of document.querySelectorAll('button, [role=button], input, select, a, summary')) {
    if (target.closest('[hidden]')) continue;
    const box = target.getBoundingClientRect();
    if (box.width < 44 || box.height < 44 || box.x < 0 || box.right > innerWidth + .5) {
      errors.push((target.id || target.textContent || target.getAttribute('aria-label')) +
        ' has invalid bounds ' + [box.x, box.width, box.height]);
    }
    if (target.dataset.track) {
      // The bounding box of a wedge can include parts of the other ring.
      // A 44 px contact centered on its dot must land entirely on this pad.
      const dot = target.nextElementSibling.getBoundingClientRect();
      for (let i = 0; i < 24; i++) {
        const angle = Math.PI * i / 12;
        const x = dot.x + dot.width / 2 + 22 * Math.cos(angle);
        const y = dot.y + dot.height / 2 + 22 * Math.sin(angle);
        if (document.elementFromPoint(x, y) !== target) {
          errors.push('small hit area for ' + target.getAttribute('aria-label'));
          break;
        }
      }
    }
  }
  return errors;
}

async function music(send, site, www, mobile) {
  const { navigate, evaluate, wait, click } = controls(send);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + observe + ')()' });
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride',
    { width, height, mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const layout = async label => {
    await evaluate('scrollTo(0,0)');
    await wait('document.fonts.status === "loaded"');
    const problems = await evaluate('[...(' + inspectText + ')(), ...(' + issues + ')()]');
    assert.deepEqual(problems, [], label + ' ' + problems.join(', '));
  };
  const content = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').textContent');
  const learn = async (lab, lang) => {
    const selector = '#' + lab + ' details';
    const summary = selector + ' summary';
    assert.equal((await content(summary)).trim(), lang === 'en' ? 'Learn more' : '小知识');
    await click(summary);
    assert.ok(await evaluate(`document.querySelector('${selector}').open && document.querySelector('${summary} svg').checkVisibility()`));
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('${selector} h3')].map(h => h.innerText)`),
      lang === 'en' ? ['The math in the music', 'What is this good for?'] : ['音乐里的数学', '这能用来干嘛？']);
    assert.ok(await evaluate(`[...document.querySelectorAll('${selector} p')].filter(p =>
      p.checkVisibility() && p.innerText.length > 10 && /[一-鿿]/.test(p.innerText) === ${lang === 'zh'}).length === 2`));
    assert.deepEqual(await evaluate('(' + inspectText + ')()'), []);
    await click(summary);
  };
  const labels = () => evaluate('[...document.querySelectorAll(".key")].map(key => key.getAttribute("aria-label"))');
  const polygons = () => evaluate(`['drum','block'].map(track =>
    document.querySelector('#chords polygon.' + track)?.points.length ?? 0)`);
  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const touch = (type, touchPoints) => send('Input.dispatchTouchEvent', { type, touchPoints });
  const center = selector => evaluate(`(() => {
    const el = document.querySelector('${selector}');
    el.scrollIntoView({block:'center', behavior:'instant'});
    const r = el.getBoundingClientRect();
    return {x:r.x + r.width/2, y:r.y + r.height/2};
  })()`);
  async function gesture(first, last) {
    const start = await center(first);
    const end = last ? await center(last) : start;
    if (mobile) {
      await touch('touchStart', [start]);
      if (last) {
        await touch('touchMove', [end]);
        // Release at rest. Chrome can treat an instant lift as a fling and consume the next tap.
        await delay(150);
      }
      await touch('touchEnd', []);
    } else {
      const mouse = (type, pos) => send('Input.dispatchMouseEvent', {
        type, ...pos, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1,
      });
      await mouse('mousePressed', start);
      if (last) await mouse('mouseMoved', end);
      await mouse('mouseReleased', end);
    }
  }
  const stop = async () => {
    await click('#stop');
    await wait('sound.active === 0');
  };
  await size(mobile ? 390 : 1440, mobile ? 844 : 900);
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
  await navigate(www + '/music/index.html?lang=zh');
  await wait('document.querySelectorAll(".key").length === 8');
  await layout('landing');
  await learn('xylophone', 'zh');
  assert.equal((await labels()).at(-1), '高音 Do');
  await click('#mute');
  assert.equal(await evaluate('sound.contexts'), 0);
  await gesture('[data-note="5"]');
  await wait('sound.context?.state === "running" && sound.starts >= 3');
  assert.equal(await evaluate('sound.master.value'), 0);
  assert.equal(await content('#ratio'), 'Sol = 3:2');
  assert.equal(await content('#count'), '0 / 42');
  // Chrome can stop evaluating a gain node between notes. Check that
  // unmuting while idle restores the level on the very next strike.
  await wait('sound.active === 0');
  await click('#mute');
  assert.equal(await evaluate('document.querySelector("#mute").ariaPressed'), 'false');
  await gesture('[data-note="1"]');
  await wait('sound.master.value > 0');
  assert.match(await content('#vibration-hint'), /高音 Do/);
  await wait('document.querySelector("#progress").value === 1');
  await gesture('[data-note="1"]');
  assert.equal(await evaluate('document.querySelector(".key.cued").dataset.note'), '5');
  await evaluate('document.querySelector(".key.cued").focus()');
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : '',
    });
  }
  assert.equal(await content('#count'), '3 / 42');
  await click('#restart-song');
  assert.equal(await content('#count'), '0 / 42');
  // Hold the clock still to inspect a queued strike and simulate a browser
  // that denies resume until the first touch ends.
  await stop();
  await evaluate('sound.context.suspend()');
  await wait('sound.context.state === "suspended"');
  await evaluate(`sound.context.resume = () => Promise.reject(new Error('Waiting for pointerup'));
    window.addEventListener('pointerup', () => delete sound.context.resume, { capture: true, once: true })`);
  await click('#listen');
  assert.equal(await evaluate('sound.active'), 3, 'the first mallet is queued on the suspended clock');
  assert.equal(await evaluate('sound.lastGain.value'), 0);
  await click('#stop');
  assert.equal(await evaluate('sound.lastStop'), await evaluate('sound.context.currentTime'));
  const suspendedStarts = await evaluate('sound.starts');
  await gesture('[data-note="5"]', '[data-note="8"]');
  await wait('sound.context.state === "running"');
  assert.equal(await evaluate('sound.starts'), suspendedStarts + 3, 'only the initial mallet should sound');
  await click('[data-song=tigers]');
  await gesture('#listen');
  await wait('document.querySelector("#progress").value >= 2');
  await stop();
  assert.equal(await content('#count'), '0 / 32');
  await gesture('[data-note="1"]');
  assert.doesNotMatch(await content('#vibration-hint'), /高音 Do|Do′/);
  await click('[data-lang=en]');
  assert.doesNotMatch(await content('#vibration-hint'), /High Do|Do′/);
  await click('[data-lang=zh]');
  await click('[data-song=jasmine]');
  await layout('folk song');
  await click('[data-scale=pentatonic]');
  assert.equal(await evaluate('document.querySelectorAll(".key").length'), 6);
  const before = await evaluate('sound.starts');
  await gesture('[data-note="1"]','[data-note="8"]');
  await wait('sound.starts >= ' + (before + 18));
  assert.equal(await content('#ratio'), 'Do′ = 2:1');
  assert.match(await content('#xylophone details #vibration-hint'), /七成那么长/);
  assert.equal((await labels()).at(-1), '高音 Do（高宫）');
  await click('[data-lang=en]');
  assert.match(await content('h1'), /Music/);
  assert.equal(await evaluate('localStorage.getItem("lucca-lang")'), 'en');
  await layout('pentatonic');
  await learn('xylophone', 'en');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".key small")].map(el => el.textContent)'),
    ['Gong','Shang','Jue','Zhi','Yu','High Gong']);
  assert.deepEqual(await labels(), ['Do (Gong)','Re (Shang)','Mi (Jue)','Sol (Zhi)','La (Yu)','High Do (High Gong)']);
  await click('[data-song=jasmine]');
  assert.deepEqual((await labels()).slice(0, 2), ['Low Sol (Low Zhi)', 'Low La (Low Yu)']);
  await layout('English pentatonic with low notes');
  await click('[data-lab=rhythm]');
  await layout('rhythm');
  await learn('rhythm', 'en');
  assert.equal(await evaluate('document.querySelector("#wheel").getAttribute("role")'), 'group');
  assert.deepEqual(await polygons(), [3,8]);
  assert.equal(await content('#drum-fraction'), '3/8');
  await gesture('[data-track=drum][data-index="0"]');
  assert.equal(await content('#drum-fraction'), '2/8');
  assert.match(await content('#rhythm details #unit'), /2\/8/);
  await gesture('[data-track=block][data-index="0"]');
  assert.equal(await content('#block-fraction'), '7/8');
  assert.deepEqual(await polygons(), [2,7]);
  for (const n of [4,6,12]) {
    await click('[data-slices="' + n + '"]');
    assert.equal(await evaluate('document.querySelectorAll("[data-track]").length'), 2*n);
    await layout(n + ' slices');
  }
  await click('[data-groove=march]');
  assert.deepEqual(await polygons(), [2,2]);
  await click('[data-groove=cross]');
  assert.equal(await content('#block-fraction'), '4/12');
  assert.deepEqual(await polygons(), [3,4]);
  const angle = 'document.querySelector("#hand").transform.baseVal.getItem(0).angle';
  await motion('reduce');
  await gesture('#play-rhythm');
  await wait(angle + ' !== 0');
  assert.equal(await evaluate(angle + ' % 30'), 0, 'the hand snaps to one of twelve slices');
  await motion('no-preference');
  await wait(angle + ' % 30 !== 0');
  await evaluate('const tempo = document.querySelector("#tempo"); tempo.value = 156; tempo.dispatchEvent(new Event("input"))');
  assert.equal(await content('#speed'), '156 BPM');
  await click('#play-rhythm');
  await wait('sound.active === 0');
  await click('#clear');
  assert.equal(await content('#drum-fraction'), '0/12');
  assert.deepEqual(await polygons(), [0,0]);
  const pads = ['[data-track=drum][data-index="0"]', '[data-track=drum][data-index="1"]'];
  const taps = await evaluate('sound.starts');
  await gesture(...pads);
  assert.equal(await content('#drum-fraction'), '2/12');
  assert.equal(await evaluate('sound.starts'), taps + 6, 'one drum strike per painted slice');
  await gesture(...pads);
  assert.equal(await content('#drum-fraction'), '0/12');
  await click('[data-groove=waltz]');
  assert.deepEqual(await polygons(), [0,2]);
  await click('#play-rhythm');
  await wait('sound.active > 0');
  await click('[data-lab=waves]');
  await wait('sound.active === 0');
  await layout('waves');
  await learn('waves', 'en');
  assert.ok(await evaluate('Math.abs(document.querySelector("#plot").width - document.querySelector("#plot").getBoundingClientRect().width * devicePixelRatio) < 1'));
  if (mobile) {
    const pad = await center('[data-pair="5"]');
    const starts = await evaluate('sound.starts');
    await click('#waves summary'); // Give the page room to scroll.
    await touch('touchStart', [pad]);
    await touch('touchMove', [{ x: pad.x + 3, y: pad.y - 60 }]);
    await touch('touchMove', [{ x: pad.x + 4, y: pad.y - 120 }]);
    await touch('touchEnd', []);
    await wait('scrollY > 0');
    assert.match(await content('#wave-ratio'), /2:1/);
    assert.equal(await evaluate('sound.starts'), starts, 'scrolling over a pad stays silent');
    await click('#waves summary');
    const tap = await center('[data-pair="5"]');
    await touch('touchStart', [tap]);
    await touch('touchCancel', []);
    assert.equal(await evaluate('sound.starts'), starts, 'a canceled touch stays silent');
    await touch('touchStart', [tap]);
    assert.equal(await evaluate('sound.starts'), starts, 'a touch waits for a tap or horizontal drag');
    await touch('touchEnd', []);
    assert.match(await content('#wave-ratio'), /3:2/);
    assert.equal(await evaluate('sound.starts'), starts + 2, 'one preview on release');
  }
  const notes = await evaluate('sound.starts');
  await gesture('[data-pair="4"]', '[data-pair="3"]');
  assert.equal(await evaluate('sound.starts'), notes + 4, 'preview both intervals during a slide');
  assert.match(await content('#wave-ratio'), /5:4/);
  assert.equal((await content('#play-waves')).trim(), 'Play');
  await wait('sound.active === 0');
  await motion('reduce');
  await evaluate(`const ctx = document.querySelector('#plot').getContext('2d');
    const clear = ctx.clearRect.bind(ctx);
    let draws = 0;
    ctx.clearRect = (...args) => { draws++; clear(...args); }`);
  await gesture('#play-waves');
  await wait('sound.active === 2');
  await click('#mute');
  await wait('sound.master.value === 0 && sound.active === 2');
  await click('#mute');
  await wait('sound.master.value > 0 && sound.active === 2');
  const [draws, time] = await evaluate('[draws, sound.context.currentTime]');
  await wait('sound.context.currentTime > ' + (time + .12));
  assert.equal(await evaluate('draws'), draws, 'reduced motion keeps the plot still while audio plays');
  await motion('no-preference');
  await wait('draws > ' + (draws + 1));
  await click('[data-pair="5"]');
  assert.match(await content('#wave-ratio'), /3:2/);
  await click('[data-pair="2"]');
  assert.match(await content('#wave-ratio'), /9:8.*32\.7 Hz/);
  await layout('beating');
  await evaluate('const b = document.querySelector("#note-b"); b.value = "0"; b.dispatchEvent(new Event("change"))');
  await wait('sound.active === 1');
  await stop();
  assert.equal(await evaluate('sound.contexts'), 1);
  await click('[data-pair="8"]');
  await click('[data-lang=zh]');
  await layout('八度');
  await learn('waves', 'zh');
  await click('[data-lab=rhythm]');
  await layout('华尔兹');
  await learn('rhythm', 'zh');
  await click('[data-lab=xylophone]');
  await click('[data-song=star]');
  await click('[data-lang=en]');
  await layout('Twinkle');
  assert.deepEqual(await labels(), ['Do','Re','Mi','Fa','Sol','La','Si','High Do']);
  assert.doesNotMatch(await content('#keys'), /\p{Script=Han}/u);
  if (!mobile) {
    await size(1180,820);
    for (const lang of ['zh','en']) {
      await click('[data-lang=' + lang + ']');
      for (const lab of ['xylophone','rhythm','waves']) {
        await click('[data-lab=' + lab + ']');
        await layout('1180 ' + lang + ' ' + lab);
      }
    }
  }
  await navigate(www + '/music/#rhythm');
  await wait('document.querySelector("#rhythm:not([hidden]) [data-track]") && document.documentElement.lang === "en"');
  assert.equal(await evaluate('sound.contexts'), 0);
  // DevTools leaves the target hidden when thawed, so freeze only after
  // all tests that require an interactive, foreground tab are complete.
  if (mobile) {
    await gesture('#play-rhythm');
    await wait('sound.active > 0');
    await send('Page.setWebLifecycleState', { state: 'frozen' });
    await send('Page.setWebLifecycleState', { state: 'active' });
    await wait('document.querySelector("#play-rhythm").textContent.trim() === "Play" && sound.active === 0');
  }
  await send('Page.removeScriptToEvaluateOnNewDocument', {identifier});
  console.log('Music labs passed', mobile ? '390×844' : '1440×900 and 1180×820');
}

run(music, 30000).catch(error => { console.error(error); process.exitCode = 1; });
