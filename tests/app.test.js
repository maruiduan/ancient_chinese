'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { reader, storage } = require('./reader-harness.cjs');

test('a stale tab saving navigation preserves another tab read marker', () => {
  const shared = storage(), a = reader(shared), b = reader(shared);
  a.app.state.progress.learned['v01-01'] = 123;
  a.app.saveProgress();
  b.app.state.progress.last = 'v02-01';
  b.app.saveProgress();
  assert.equal(b.app.state.progress.learned['v01-01'], 123);
});

test('explicit removal survives a stale legacy tab and a reload', () => {
  const shared = storage({ 'gwgz-progress-v1': JSON.stringify({ learned: { 'v01-01': 123 } }) });
  const a = reader(shared), b = reader(shared);
  delete a.app.state.progress.learned['v01-01']; a.app.saveProgress();
  b.app.state.progress.last = 'v02-01'; b.app.saveProgress();
  assert.equal(shared.data.get('gwgz-progress-v2:learned:v01-01'), 'null');
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], undefined);
});

test('storage events synchronize fields without losing pending writes', () => {
  const shared = storage(), a = reader(shared), b = reader(shared);
  a.app.state.progress.font = 't'; a.app.saveProgress();
  b.window.listeners.storage({ key: 'gwgz-progress-v2:font' });
  assert.equal(b.app.state.progress.font, 't');
  shared.setItem = () => { throw new Error('QuotaExceededError'); };
  b.app.state.progress.learned['v02-01'] = 456; b.app.saveProgress();
  b.window.listeners.storage({ key: 'gwgz-progress-v2:font' });
  assert.equal(b.app.state.progress.learned['v02-01'], 456);
});

test('corrupt stored fields do not prevent startup', () => {
  const shared = storage({ 'gwgz-progress-v1': '{bad json', 'gwgz-progress-v2:font': '"t"',
    'gwgz-progress-v2:learned:v01-01': '{bad json' });
  assert.equal(reader(shared).app.state.progress.font, 't');
});

test('write denial preserves in-memory progress and still renders reading', async () => {
  const shared = storage(); shared.setItem = () => { throw new Error('QuotaExceededError'); };
  const t = reader(shared);
  t.context.fetch = async () => ({ ok: true, json: async () => ({ id: 'v01-01', volume: 1 }) });
  await t.app.showArticle('v01-01');
  assert.equal(t.context.rendered, 'v01-01');
  assert.equal(t.app.state.progress.last, 'v01-01');
  assert.match(t.get('app-notice').textContent, /未能保存/);
});

test('late JSON response body cannot overwrite a newer navigation', async () => {
  const t = reader(); let finishA, startA;
  const bodyA = new Promise(resolve => { finishA = resolve; });
  const startedA = new Promise(resolve => { startA = resolve; });
  t.context.fetch = async url => ({ ok: true, json: () => {
    if (url.includes('v01-01')) { startA(); return bodyA; }
    return Promise.resolve({ id: 'v01-02', volume: 1 });
  } });
  const pendingA = t.app.showArticle('v01-01'); await startedA;
  await t.app.showArticle('v01-02'); finishA({ id: 'v01-01', volume: 1 }); await pendingA;
  assert.equal(t.context.rendered, 'v01-02');
  assert.equal(t.app.state.progress.last, 'v01-02');
});

test('network failure presents a retry that can recover the same article', async () => {
  const t = reader(); t.app.state.catalog = { volumes: [] };
  t.context.location.hash = '#/read/v01-01';
  t.context.fetch = async () => { throw new Error('offline'); };
  await t.app.route();
  const error = t.get('main').children[0];
  assert.equal(error.role, 'alert');
  const retry = error.children.find(child => child.textContent === '重新载入');
  assert.ok(retry);
  t.context.fetch = async () => ({ ok: true, json: async () => ({ id: 'v01-01', volume: 1 }) });
  await retry.listeners.click();
  assert.equal(t.context.rendered, 'v01-01');
});

test('HTTP failure during boot produces a visible retry', async () => {
  const t = reader(); t.context.fetch = async () => ({ ok: false, status: 503 });
  await t.app.startBoot();
  assert.equal(t.get('main').children[0].role, 'alert');
});

test('missing audio in the real manifest never attempts an invented URL', async () => {
  const t = reader(); let plays = 0;
  t.app.state.audioManifest = { 'pù': 'pu4' };
  t.context.Audio = function () { plays += 1; };
  assert.equal(await t.app.playSyllable('cēn'), false);
  assert.equal(plays, 0);
  assert.match(t.get('app-notice').textContent, /暂无录音/);
});

test('existing audio is requested by its manifest key and play errors are visible', async () => {
  const t = reader(); let requested;
  t.app.state.audioManifest = { 'pù': 'pu4' };
  t.context.Audio = function (url) { requested = url; this.play = async () => { throw new Error('blocked'); }; };
  assert.equal(await t.app.playSyllable('pù'), false);
  assert.equal(requested, 'audio/pu4.ogg');
  assert.match(t.get('app-notice').textContent, /无法播放/);
});

test('upstream poem header toggles retain per-field progress and redraw the poem', () => {
  const t = reader();
  t.app.state.view = 'piece'; t.app.state.piece = { id: 'jingyesi' };
  t.get('tool-font').listeners.click();
  assert.equal(t.app.state.progress.font, 't');
  assert.equal(t.context.rendered, 'piece:jingyesi');
  t.get('tool-py').listeners.click();
  assert.equal(t.app.state.progress.pinyin, false);
  assert.equal(JSON.parse(t.localStorage.data.get('gwgz-progress-v2:pinyin')), false);
});

test('switching syllables does not report a cancelled older playback as a failure', async () => {
  const t = reader();
  t.app.state.audioManifest = { 'pù': 'pu4', 'shān': 'shan1' };
  let rejectFirst, firstStarted;
  const started = new Promise(resolve => { firstStarted = resolve; });
  t.context.Audio = function (url) {
    if (url === 'audio/pu4.ogg') {
      this.play = () => { firstStarted(); return new Promise((resolve, reject) => { rejectFirst = reject; }); };
      this.pause = () => rejectFirst(new Error('AbortError: play interrupted by pause'));
    } else {
      this.play = async () => {};
      this.pause = () => {};
    }
  };
  const first = t.app.playSyllable('pù');
  await started;
  assert.equal(await t.app.playSyllable('shān'), true);
  assert.equal(await first, false);
  assert.equal(t.get('app-notice').textContent, undefined);
});

test('only the latest requested syllable plays after a delayed manifest load', async () => {
  const t = reader();
  let finishManifest;
  t.context.fetch = () => new Promise(resolve => { finishManifest = resolve; });
  const played = [];
  t.context.Audio = function (url) {
    this.play = async () => { played.push(url); };
    this.pause = () => {};
  };
  const first = t.app.playSyllable('pù');
  const latest = t.app.playSyllable('shān');
  finishManifest({ ok: true, json: async () => ({ 'pù': 'pu4', 'shān': 'shan1' }) });
  assert.equal(await first, false);
  assert.equal(await latest, true);
  assert.deepEqual(played, ['audio/shan1.ogg']);
});

test('Shiji read markers survive reload and removal, Guwen resumes within its own catalog', async () => {
  const shared = storage(), a = reader(shared);
  for (const id of ['s001', 's130', 'v01-02', 'z01-01', 'l01-01', 'd01-01', 'h01-01']) {
    a.app.state.progress.learned[id] = 123;
  }
  a.app.saveProgress();
  const b = reader(shared);
  assert.equal(Object.keys(b.app.state.progress.learned).length, 7);
  delete b.app.state.progress.learned.s130;
  b.app.saveProgress();
  assert.equal(reader(shared).app.state.progress.learned.s130, undefined);
  b.context.fetch = async url => ({ ok: true, json: async () => ({ id: url.split('/').pop().split('.')[0], volume: 1 }) });
  await b.app.showArticle('v01-02');
  await b.app.showArticle('s001');
  const c = reader(shared);
  c.app.state.catalog = { articleCount: 2, volumes: [{ volume: 1, articles: [{ id: 'v01-01' }, { id: 'v01-02' }] }] };
  c.context.location.hash = '#/gwgz';
  await c.app.route();
  const children = c.get('main').children[0].children;
  assert.match(children[1].textContent, /已读 1 \/ 2/);
  assert.equal(children.find(el => el.className === 'resume').href, '#/read/v01-02');
});

test('only a single uninterrupted swipe outside tables and horizontal scrollers turns a page', () => {
  const t = reader(), events = t.get('main').listeners;
  const articles = [{ id: 's013' }, { id: 's014' }];
  Object.assign(t.app.state, { view: 'article', article: articles[0], shiji: { volumes: [{ articles }] } });
  const finger = { identifier: 1, clientX: 240, clientY: 80 };
  const start = (target = {}, touches = [finger]) => events.touchstart({ target, touches });
  const end = (identifier = 1) => events.touchend({ changedTouches: [{ ...finger, identifier, clientX: 50 }], touches: [] });
  for (const selector of ['.biao-scroll', 'table', '.verse-panel']) {
    start({ closest: selectors => selectors.split(', ').includes(selector) });
    end();
  }
  t.context.getComputedStyle = () => ({ overflowX: 'auto' });
  start({ parentElement: { clientWidth: 300, scrollWidth: 600 } });
  end();
  start(); events.touchcancel(); end();
  start(); start({}, [finger, { identifier: 2 }]); end(2); end();
  start(); t.window.listeners.touchstart({ touches: [finger, { identifier: 2 }] }); end();
  start(); end(2);
  assert.equal(t.context.location.hash, '');
  start(); end();
  assert.equal(t.context.location.hash, '#/read/s014');
});

function catalogReader() {
  const t = reader();
  const catalog = prefix => ({ articleCount: 2, volumes: [{ volume: 1, articles: [
    { id: prefix + '01-01', title: '春秋' }, { id: prefix + '01-02', title: '冬至' },
  ] }] });
  t.app.state.catalog = catalog('v');
  t.app.state.renjian = catalog('h');
  return t;
}

test('both catalog searches keep the same input and refresh only results during IME composition', async () => {
  for (const hash of ['#/gwgz', '#/rjch']) {
    const t = catalogReader();
    t.context.location.hash = hash;
    await t.app.route();
    const children = () => t.get('main').children[0].children;
    const input = children().find(el => el.className === 'catalog-search');
    for (const [value, composing] of [['chun', true], ['春', false], ['', false]]) {
      input.value = value;
      input.listeners.input({ isComposing: composing });
      assert.ok(children().includes(input));
      const results = children().at(-1);
      const list = hash === '#/gwgz' ? results.children.at(-1) : results;
      if (composing) assert.equal(list.children[0].className, 'catalog-empty');
      else if (value) assert.equal(list.children[0].children[1].textContent, '春秋');
      else if (hash === '#/gwgz') assert.equal(list.className, 'vol-rows');
      else assert.equal(list.children.length, 2);
    }
  }
});

test('author search includes every matching article past the first 40', async () => {
  const t = catalogReader(), catalog = require('../data/catalog.json');
  t.app.state.catalog = catalog;
  t.context.location.hash = '#/gwgz';
  await t.app.route();
  const children = t.get('main').children[0].children;
  const input = children.find(el => el.className === 'catalog-search');
  input.value = '左丘明';
  input.listeners.input();
  const matches = catalog.volumes.flatMap(v => v.articles).filter(a => a.author === input.value);
  assert.ok(matches.length > 40);
  assert.deepEqual(children.at(-1).children[0].children.map(a => a.href), matches.map(a => '#/read/' + a.id));
});

test('local book positions resume only for their owner and stay out of synced history', async () => {
  const shared = storage({ 'gwgz-session-v1': 'session' });
  for (const id of ['s001', 'z01-01', 'h01-01', 'd01-01', 'l01-01']) {
    function open(user) {
      shared.setItem('gwgz-user-v1', user.repeat(32));
      const t = reader(shared);
      t.context.setTimeout = fn => fn();
      Object.assign(t.app.state, { view: 'article', article: { id, title: { s: id } } });
      return t;
    }
    const t = open('a');
    t.app.beginReading();
    t.window.scrollY = 3200;
    t.window.listeners.scroll();
    assert.equal(t.app.historySnapshot().recent.length, 0);
    assert.equal(t.app.historyRev(), 0);
    for (const user of ['b', 'a']) {
      const next = open(user);
      next.context.sessionStorage.setItem('gwgz-resume', id);
      next.window.scrollTo = (x, y) => { next.window.scrollY = y; };
      next.app.beginReading();
      assert.equal(next.window.scrollY, user === 'a' ? 3200 : 0);
    }
    t.window.scrollY = 0;
    t.window.listeners.scroll();
    assert.equal(shared.getItem('gwgz-history-v1:' + 'a'.repeat(32) + ':y:' + id), null);
  }
});

test('continue and recent links restore saved offsets once, after fonts and layout', async () => {
  for (const hash of ['#/', '#/gwgz', '#/tang', '#/ci']) {
    const t = catalogReader(), kind = hash.slice(2), state = t.app.state;
    const poem = kind === 'tang' || kind === 'ci';
    const id = poem ? kind + ':spring' : 'v01-01';
    const title = { s: '春秋' };
    state.progress.last = 'v01-01';
    state.progress.collections[kind] = 'spring';
    state.collections[kind] = { title, pieces: [{ id: 'spring', title, author: { s: '作者' } }] };
    t.app.applyHistory({ recent: [{ id, at: Date.now(), title: title.s, y: 720 }] });
    t.context.location.hash = hash;
    await t.app.route();
    const children = t.get('main').children[0].children;
    const recent = children.find(el => el.className === 'recent-reads').children[1].children[0];
    recent.listeners.click();
    assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), id);
    t.context.sessionStorage.removeItem('gwgz-resume');
    const link = children.find(el => el.className === 'resume');
    link.listeners.click();
    assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), id);
    const frames = [], scrolls = [];
    let loaded;
    t.context.document.fonts = { ready: new Promise(resolve => { loaded = resolve; }) };
    t.context.requestAnimationFrame = fn => frames.push(fn);
    t.context.setTimeout = () => 0;
    t.window.scrollTo = (x, y) => scrolls.push(y);
    t.context.location.hash = link.href;
    t.context.fetch = async () => ({ ok: true, json: async () => ({ id, title, volume: 1 }) });
    await t.app.route();
    t.app.beginReading();
    assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), null);
    frames.shift()();
    t.window.listeners.scroll();
    assert.equal(frames.length, 0);
    loaded();
    await Promise.resolve();
    assert.deepEqual(scrolls, []);
    frames.shift()();
    assert.deepEqual(scrolls, [720]);
    await t.app.route();
    t.app.beginReading();
    assert.equal(frames.length, 0);
  }
});

test('only the active article and script can install faces from a late volume index', async () => {
  const t = catalogReader(), urls = [], faces = new Set();
  const paths = id => ({ s: 'css/fonts/kai/' + id + '-s.0123456789ab.woff2',
    t: 'css/fonts/kai/' + id + '-t.0123456789ab.woff2', title: 'css/fonts/title/s0-0.123456789abc.woff2' });
  let finish;
  const delayed = new Promise(resolve => { finish = resolve; });
  t.window.ASSET_URLS = { 'css/fonts/index/s0.json': 'css/fonts/index/s0.123456789abc.json' };
  t.context.fetch = async url => { urls.push(url); return { ok: true, json: () => delayed }; };
  t.context.document.fonts = faces;
  t.window.FontFace = t.context.FontFace = class {
    constructor(family, source, options) { Object.assign(this, { family, source, options }); }
    async load() { return this; }
  };
  t.app.selectReadingFonts('s001');
  t.app.selectReadingFonts('s002');
  t.app.state.progress.font = 't';
  t.app.selectReadingFonts('s002');
  finish({ s001: paths('s001'), s002: paths('s002') });
  await new Promise(setImmediate);
  assert.deepEqual(urls, ['css/fonts/index/s0.123456789abc.json']);
  assert.equal(faces.size, 2);
  assert.ok([...faces].every(face => face.options.display === 'swap'));
  assert.ok([...faces].some(face => face.source.includes(paths('s002').t)));
  assert.ok([...faces].some(face => face.source.includes(paths('s002').title)));
  t.app.clearReadingFonts();
  assert.equal(faces.size, 0);
});

test('a script toggle keeps each unchanged font face registered', async () => {
  for (const shared of [true, false]) {
    const t = reader(), faces = new Set();
    const s = 'css/fonts/kai/t001-s.0123456789ab.woff2';
    const paths = { s, t: shared ? s : s.replace('-s.', '-t.'), title: 'css/fonts/title/t0-0.0123456789ab.woff2' };
    t.context.fetch = async () => ({ ok: true, json: async () => ({ t001: paths }) });
    t.context.document.fonts = faces;
    t.window.FontFace = t.context.FontFace = class {
      constructor(family, source) { Object.assign(this, { family, source }); }
      async load() { return this; }
    };
    t.app.selectReadingFonts('t001', 'tang');
    await new Promise(setImmediate);
    const title = [...faces].find(face => face.family === 'Lucca Title');
    const kai = [...faces].find(face => face.family === 'Lucca Kai');
    t.app.state.progress.font = 't';
    t.app.selectReadingFonts('t001', 'tang');
    assert.ok(faces.has(title));
    await new Promise(setImmediate);
    assert.equal(faces.size, 2);
    assert.ok(faces.has(title));
    assert.equal(faces.has(kai), shared);
    assert.ok([...faces].some(face => face.source.includes(paths.t)));
  }
});

test('late lesson fonts balance prose and anchor the character reached after the skeleton', async () => {
  const t = reader(), main = t.get('main'), faces = new Set(), breaks = [];
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  t.context.fetch = async () => ({ ok: true, json: async () => ({
    xiaoshitan: { s: 'css/fonts/kai/xiaoshitan-s.0123456789ab.woff2', title: 'css/fonts/title/ke-0.0123456789ab.woff2' },
  }) });
  t.context.document.fonts = faces;
  t.window.FontFace = t.context.FontFace = class {
    async load() { await pending; return this; }
  };
  t.app.selectReadingFonts('xiaoshitan', 'ke');
  await new Promise(setImmediate);
  const chars = Array.from({ length: 7 }, (_, i) => ({
    getBoundingClientRect: () => ({ top: 70 + (faces.size ? 18 : 0), bottom: i < 6 ? 100 : 150 }),
    closest: () => null, before: br => breaks.push([i, br.className]),
  }));
  const body = { classList: { contains: name => name === 'prose' } };
  main.querySelector = selector => selector === '.body' ? body : null;
  main.querySelectorAll = selector => {
    if (selector === '.body .zi') return chars;
    if (selector === '.body.prose .orig') return [{ querySelectorAll: () => chars }];
    return [];
  };
  t.get('.top').getBoundingClientRect = () => ({ bottom: 52 });
  Object.assign(t.window, { scrollY: 400, innerHeight: 800, scrollTo(x, y) { this.scrollY = y; } });
  release();
  await new Promise(setImmediate);
  assert.deepEqual(breaks, [[3, 'balance']]);
  assert.equal(t.window.scrollY, 418);
});

function readerWithResume(readyState, mode, requested) {
  const t = catalogReader();
  t.context.document.readyState = readyState;
  t.window.history = { scrollRestoration: mode };
  t.window.scrollTo = (x, y) => { t.window.scrollY = y; };
  t.localStorage.setItem('gwgz-history-v1:y:z01-01', '3200');
  t.context.sessionStorage.setItem('gwgz-resume', requested);
  t.context.location.hash = '#/read/z01-01';
  t.context.fetch = async () => ({ ok: true, json: async () => ({ id: 'z01-01', volume: 1 }) });
  return t;
}

test('resume suppresses catalog scrolling whether load fires before or after the article arrives', async () => {
  for (const loadFirst of [true, false]) {
    const t = readerWithResume('interactive', 'auto', 'z01-01'), frames = [];
    t.context.requestAnimationFrame = fn => frames.push(fn);
    const opening = t.app.route();
    assert.equal(t.app.state.article, null);
    assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), 'z01-01');
    function finishLoad() {
      assert.equal(t.window.history.scrollRestoration, 'manual');
      t.context.document.readyState = 'complete';
      t.window.listeners.load();
      // Chrome can replay the previous page's scroll after the load handler returns.
      assert.equal(t.window.history.scrollRestoration, 'manual');
    }
    if (loadFirst) finishLoad();
    await opening;
    t.app.beginReading();
    if (!loadFirst) finishLoad();
    while (frames.length) frames.shift()();
    assert.equal(t.window.scrollY, 3200);
    assert.equal(t.window.history.scrollRestoration, 'auto');
  }
});

test('resume leaves completed loads, manual restoration and unrelated routes alone', async () => {
  for (const [readyState, mode, requested] of [
    ['complete', 'auto', 'z01-01'], ['interactive', 'manual', 'z01-01'], ['interactive', 'auto', 'z01-02'],
  ]) {
    const t = readerWithResume(readyState, mode, requested);
    await t.app.route();
    t.app.beginReading();
    assert.equal(t.window.scrollY, requested === 'z01-01' ? 3200 : 0);
    assert.equal(t.window.listeners.load, undefined);
    assert.equal(t.window.history.scrollRestoration, mode);
  }
});

test('resume waits for a late font index and keeps a new position on immediate navigation', async () => {
  const t = catalogReader(), scrolls = [];
  const id = 'z01-01', key = 'gwgz-history-v1:y:' + id;
  let finish;
  const delayed = new Promise(resolve => { finish = resolve; });
  t.context.fetch = async () => ({ ok: true, json: () => delayed });
  t.window.FontFace = class {};
  t.context.document.fonts = { ready: Promise.resolve() };
  t.context.document.documentElement = { scrollHeight: 20000 };
  t.window.innerHeight = 844;
  t.window.scrollTo = (x, y) => { t.window.scrollY = y; scrolls.push(y); };
  t.localStorage.setItem(key, '720');
  t.context.sessionStorage.setItem('gwgz-resume', id);
  Object.assign(t.app.state, { view: 'article', article: { id } });
  t.app.selectReadingFonts(id);
  t.app.beginReading();
  await new Promise(setImmediate);
  assert.deepEqual(scrolls, []);
  finish({}); // An unavailable font must also allow the fallback layout to settle.
  await new Promise(setImmediate);
  assert.deepEqual(scrolls, [720]);
  t.window.scrollY = 3200;
  t.window.listeners.scroll();
  t.context.location.hash = '#/';
  await t.app.route();
  assert.equal(t.localStorage.getItem(key), '3200');
});

test('leaving before the scroll event saves only movement in the open article', async ({ mock }) => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const id = 'z01-01', key = 'gwgz-history-v1:y:' + id;
  for (const [start, end, expected] of [[0, 3200, '3200'], [3200, 0, null], [0, 0, '720'], [3200, 3200, '720']]) {
    const t = catalogReader();
    Object.assign(t.app.state, { view: 'article', article: { id } });
    t.app.beginReading();
    if (start) {
      t.window.scrollY = start;
      t.window.listeners.scroll();
      mock.timers.tick(400);
      assert.equal(t.localStorage.getItem(key), String(start));
    }
    t.localStorage.setItem(key, '720'); // Another tab made progress.
    t.window.scrollY = end; // hashchange runs before Chrome delivers this scroll.
    t.context.location.hash = '#/';
    await t.app.route();
    assert.equal(t.localStorage.getItem(key), expected, start + ' to ' + end);
  }
});

test('a late font load cannot override manual scrolling or navigation', async () => {
  for (const action of ['scroll', 'navigate', 'next']) {
    const t = catalogReader();
    t.context.setTimeout = () => 0;
    t.context.sessionStorage.setItem('gwgz-resume', 'v01-01');
    t.app.applyHistory({ recent: [{ id: 'v01-01', at: Date.now(), title: '春秋', y: 820 }] });
    let loaded;
    t.context.document.fonts = { ready: new Promise(resolve => { loaded = resolve; }) };
    const scrolls = [];
    t.window.scrollTo = (x, y) => scrolls.push(y);
    Object.assign(t.app.state, { view: 'article', article: { id: 'v01-01', title: { s: '春秋' } } });
    t.app.beginReading();
    if (action === 'scroll') {
      t.window.scrollY = 200;
      t.window.listeners.scroll();
    } else if (action === 'next') {
      t.app.state.article = { id: 'v01-02', title: { s: '冬至' } };
      t.app.beginReading();
    } else {
      t.context.location.hash = '#/';
      await t.app.route();
    }
    loaded();
    await Promise.resolve();
    assert.deepEqual(scrolls, []);
  }
});

test('changing reading IDs drops a clamped resume and cancels the previous scroll save', ({ mock }) => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const t = catalogReader();
  t.window.innerHeight = 844;
  t.context.document.documentElement = { scrollHeight: 844 };
  t.localStorage.setItem('gwgz-history-v1:y:s001', '720');
  t.context.sessionStorage.setItem('gwgz-resume', 's001');
  Object.assign(t.app.state, { view: 'article', article: { id: 's001' } });
  t.app.beginReading(); // The saved offset is clamped to zero.
  t.window.listeners.scroll();
  t.app.state.article = { id: 'v01-02', volume: 1, title: { s: '冬至' } };
  t.app.beginReading();
  mock.timers.tick(0);
  assert.ok(t.app.historySnapshot().read['v01-02']);
  t.context.document.documentElement.scrollHeight += 500;
  t.window.scrollY = 125;
  mock.timers.tick(400);
  assert.equal(t.app.historySnapshot().recent[0].y, 0);
});

test('a fractional offset and a shorter page preserve the resume until the reader scrolls', ({ mock }) => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const t = catalogReader(), id = 'v01-01';
  t.window.innerHeight = 844;
  t.context.document.documentElement = { scrollHeight: 1844 };
  t.window.scrollTo = (x, y) => { t.window.scrollY = y; };
  t.app.applyHistory({ recent: [{ id, title: '春秋', at: Date.now(), y: 1000 }] });
  t.context.sessionStorage.setItem('gwgz-resume', id);
  Object.assign(t.app.state, { view: 'article', article: { id, volume: 1, title: { s: '春秋' } } });
  t.app.beginReading();
  function scroll(y) {
    t.window.scrollY = y;
    t.window.listeners.scroll();
    mock.timers.tick(400);
  }
  scroll(999.5);
  assert.equal(t.app.historySnapshot().read[id], undefined);
  t.context.document.documentElement.scrollHeight -= 64;
  scroll(936);
  assert.equal(t.app.historySnapshot().read[id], undefined);
  scroll(800);
  scroll(936);
  assert.ok(t.app.historySnapshot().read[id]);
});

test('per-account progress keeps the signed-in reader\'s earlier marks and isolates other accounts', () => {
  const A = 'a'.repeat(32), B = 'b'.repeat(32);
  const shared = storage({ 'gwgz-session-v1': 'tok', 'gwgz-user-v1': A,
    'gwgz-progress-v2:learned:v01-01': '123', 'gwgz-progress-v2:learned:s005': '99' });
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], 123);
  assert.equal(reader(shared).app.state.progress.learned['s005'], 99);
  shared.setItem('gwgz-user-v1', B);
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], undefined);
  shared.removeItem('gwgz-session-v1');
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], 123);
});

test('hub renders before the last book arrives, then shows its own progress', async () => {
  const t = catalogReader();
  const requests = [];
  let finish;
  const book = new Promise(resolve => { finish = resolve; });
  t.app.state.progress.last = 's001';
  t.app.state.progress.learned.s001 = 1;
  t.context.fetch = async path => {
    requests.push(path);
    return { ok: true, json: () => {
      if (path === 'data/shiji.json') return book;
      if (path === 'data/catalog.json') return t.app.state.catalog;
      return { books: [] };
    } };
  };
  await t.app.startBoot();
  const resume = () => t.get('main').children[0].children.find(el => el.className === 'resume');
  assert.equal(resume(), undefined);
  assert.deepEqual(requests, ['data/catalog.json', 'data/books.json', 'data/shiji.json']);
  finish({ volumes: [{ articles: [{ id: 's001', title: '五帝本纪' }, { id: 's002' }] }] });
  await new Promise(setImmediate);
  assert.equal(resume().href, '#/read/s001');
  assert.equal(resume().children[0].children[2].textContent, '史记 · 已读 1 / 2');
  resume().listeners.click();
  assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), 's001');
});

test('poem text is independent of notes and late notes cannot replace the next poem', async () => {
  const t = catalogReader();
  let finish;
  const delayed = new Promise(resolve => { finish = resolve; });
  const title = { s: '诗' };
  t.app.state.collections.tang = { title, pieces: ['one', 'two'].map(id => ({ id, title })) };
  t.context.fetch = async path => {
    if (path.endsWith('/two.notes.json')) throw new Error('notes offline');
    return { ok: true, json: () => path.endsWith('/one.notes.json') ? delayed : { lines: [] } };
  };
  t.context.location.hash = '#/tang/one';
  await t.app.route();
  assert.equal(t.context.rendered, 'piece:one');
  t.context.location.hash = '#/tang/two';
  await t.app.route();
  finish({ meta: { author: 'first' } });
  await new Promise(setImmediate);
  assert.equal(t.context.rendered, 'piece:two');
  assert.equal(t.app.state.notes, null);
});

test('catalog navigation supersedes a slow book and optional details can fail independently', async () => {
  const t = catalogReader();
  let finish;
  const book = new Promise(resolve => { finish = resolve; });
  t.context.fetch = async path => {
    if (path === 'data/zztj.json') return { ok: true, json: () => book };
    if (path.includes('v01-01')) return { ok: true, json: () => ({ id: 'v01-01', volume: 1 }) };
    if (path.endsWith('provenance.json')) return { ok: true, json: () => ({ pieces: {} }) };
    throw new Error('optional file offline');
  };
  t.context.location.hash = '#/zztj/1';
  const pending = t.app.route();
  t.context.location.hash = '#/read/v01-01';
  await t.app.route();
  finish({ volumes: [] });
  await pending;
  assert.equal(t.context.rendered, 'v01-01');
  assert.equal(t.app.state.view, 'article');
  assert.ok(t.app.state.provenance);
  assert.equal(t.app.state.glossSources, null);
});
