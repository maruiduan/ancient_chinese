'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const folder = path.resolve(__dirname, '../www/phonics');
const read = file => fs.readFileSync(path.join(folder, file), 'utf8');
const data = import('../www/phonics/data.js');

test('The rail always starts short and reversibly docks a silent final e', async () => {
  const { machines, pairs, select, model, actuate } = await data;
  assert.deepEqual(Object.keys(machines), ['magic-e', 'tumbler', 'vowel-teams', 'bossy-r']);
  assert.deepEqual(select(), select('magic-e', 0));
  assert.deepEqual(pairs.map(p => p.short), 'cap kit cub hop tap mat pin tub'.split(' '));
  assert.deepEqual(pairs.map(p => p.long), 'cape kite cube hope tape mate pine tube'.split(' '));
  for (const [i, { short, long }] of pairs.entries()) {
    const start = select('magic-e', i);
    assert.equal(model(start).word, short);
    assert.equal(start.active, false);
    const joined = actuate(start);
    assert.equal(joined.active, true);
    assert.equal(model(joined).word, long);
    assert.deepEqual(model(joined).tiles, [...short, 'e']);
    assert.equal(model(joined).vowel, 1);
    assert.deepEqual(actuate(joined), start);
  }
});

test('The six drum faces wrap both ways without ever spelling a guessed onset', async () => {
  const { families, select, model, actuate } = await data;
  const words = [
    'cat bat hat mat rat sat', 'cake bake lake make rake snake', 'light night right fight sight knight',
    'mop top hop pop shop stop', 'bug mug rug hug jug pug', 'sheep jeep beep sleep sweep deep',
  ];
  assert.deepEqual(families.map(f => f.label), '-at -ake -ight -op -ug -eep'.split(' '));
  for (const [i, { onsets, rime }] of families.entries()) {
    const expected = words[i].split(' ');
    assert.equal(onsets.length, 6);
    const start = select('tumbler', i);
    for (let turn = -14; turn <= 14; turn++) {
      const v = model(actuate(start, turn));
      const facet = (turn + 18) % 6;
      assert.equal(v.turn, turn);
      assert.equal(v.facet, facet);
      assert.equal(v.word, expected[facet]);
      assert.deepEqual(v.tiles, [onsets[facet], rime]);
      assert.equal(v.tiles.join(''), v.word);
    }
    assert.equal(model(start).word, expected[0]);
  }
});

test('Team and Bossy R bookends stay in order with one or two movable vowels', async () => {
  const { select, model, actuate, machines } = await data;
  for (const [name, words, middle] of [
    ['vowel-teams', 'rain train boat goat tree bee leaf seal moon spoon', 'ai ai oa oa ee ee ea ea oo oo'],
    ['bossy-r', 'car star fork corn fern bird surf curl', 'ar ar or or er ir ur ur'],
  ]) {
    assert.deepEqual(machines[name].map(w => w.label), words.split(' '));
    assert.deepEqual(machines[name].map(w => w.middle), middle.split(' '));
    for (const [i, word] of words.split(' ').entries()) {
      const state = select(name, i);
      const before = model(state), after = model(actuate(state));
      assert.equal(before.word, word);
      assert.equal(after.word, word);
      assert.equal(after.tiles.join(''), word);
      assert.equal(after.tiles.slice(after.vowel, after.vowel + 2).join(''), after.middle);
      assert.equal(after.twins, ['moon', 'spoon'].includes(word));
      assert.equal(before.active, false);
      assert.equal(after.active, true);
      assert.deepEqual(actuate(actuate(state)), state);
    }
  }
});

test('Release thresholds ignore wobbles, pull both ways and limit drum inertia', async () => {
  const { select, actuate, releaseSteps } = await data;
  for (const name of ['magic-e', 'vowel-teams', 'bossy-r']) {
    const off = select(name), on = actuate(off);
    assert.equal(releaseSteps(off, .24), 0);
    assert.equal(releaseSteps(off, .65), 1);
    assert.equal(releaseSteps(on, .81), 0);
    assert.equal(releaseSteps(on, .35), 1);
  }
  const wheel = actuate(select('tumbler'), 6);
  assert.equal(releaseSteps(wheel, 5.78), 0);
  assert.equal(releaseSteps(wheel, 6.92), 1);
  assert.equal(releaseSteps(wheel, 6.32, 12), 1);
  assert.equal(releaseSteps(wheel, 5.69, -12), -1);
  assert.equal(releaseSteps(wheel, 8.14, 500), 3);
});

test('WebGL startup survives a missing font and a stalled font load or ready promise', async ({ mock }) => {
  const { createStage } = await import('../www/phonics/stage3d.js');
  const pending = new Promise(() => {});
  const contexts = [];
  const canvas = { getContext(type) { contexts.push(type); return null; } };
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    global.document = { fonts: { async load() { throw Error('Font unavailable'); } } };
    await createStage(canvas, {});
    for (const load of [() => pending, async () => []]) {
      document.fonts = { load, ready: pending };
      const starting = createStage(canvas, {});
      await Promise.resolve();
      mock.timers.tick(1000);
      await starting;
    }
    assert.deepEqual(contexts, ['webgl2', 'webgl2', 'webgl2']);
  } finally { delete global.document; }
});

test('Every displayed word builds a finite 3D miniature and releases its resources', async () => {
  const { machines, select, model, actuate } = await data;
  const { miniature } = await import('../www/phonics/miniatures.js');
  const { release } = await import('../www/phonics/parts.js');
  const T = await import('../www/shared/three/three.module.js');
  const stand = new T.Group(), words = new Set();
  for (const [machine, choices] of Object.entries(machines)) {
    for (const [index, item] of choices.entries()) {
      let state = select(machine, index);
      for (let i = 0; i < (item.onsets?.length || 2); i++) {
        words.add(model(state).word);
        state = actuate(state);
      }
    }
  }
  assert.equal(words.size, 68);
  for (const word of words) {
    const { root, animate, size } = miniature(stand, word);
    assert.ok(size.toArray().every(n => n > .06 && n < 6), word);
    for (const live of [false, true]) {
      animate?.(1.1, live, .3);
      const bounds = new T.Box3().setFromObject(root, true);
      assert.ok(bounds.getSize(new T.Vector3()).toArray().every(n => n > .05 && n < 6), word);
    }
    const assets = new Set();
    root.traverse(node => {
      if (!node.isSprite && node.geometry) assets.add(node.geometry);
      if (node.material) assets.add(node.material);
      if (node.material?.map) assets.add(node.material.map);
    });
    assert.ok(assets.size >= 2);
    const freed = new Set();
    assets.forEach(asset => asset.addEventListener('dispose', () => freed.add(asset)));
    release(root);
    assert.equal(stand.children.length, 0);
    assert.equal(freed.size, assets.size, word);
  }
});

test('Releasing a machine frees its canvas once and keeps the shared sprite quad until teardown', async () => {
  const { group, glow, mesh, release } = await import('../www/phonics/parts.js');
  const T = await import('../www/shared/three/three.module.js');
  const scene = new T.Scene(), machine = group(scene);
  const map = new T.CanvasTexture({ width: 512, height: 512 });
  const material = new T.MeshBasicMaterial({ map });
  const geometry = new T.PlaneGeometry();
  mesh(machine, geometry, material);
  mesh(machine, geometry, material);
  const lamp = glow(scene, 0, 0, 0, 1);
  const spark = glow(machine, 0, 0, 0, 1);
  assert.equal(spark.geometry, lamp.geometry);
  const counts = [geometry, material, map, spark.material, spark.material.map, lamp.geometry].map(asset => {
    let count = 0;
    asset.addEventListener('dispose', () => count++);
    return () => count;
  });
  release(machine);
  assert.deepEqual(counts.map(count => count()), [1, 1, 1, 1, 1, 0]);
  assert.equal(map.image.width * map.image.height, 0);
  release(scene);
  assert.deepEqual(counts.map(count => count()), [1, 1, 1, 1, 1, 1]);
});

test('Audio retries interruptions, skips blocked impacts and replaces closed contexts', async () => {
  const { unlock, effect } = await import('../www/phonics/audio.js?lifecycle');
  const contexts = [];
  let starts = 0;
  class Audio {
    state = 'suspended';
    currentTime = 0;
    constructor() { contexts.push(this); }
    async resume() {
      if (this.blocked) throw Error('Denied');
      await Promise.resolve();
      this.state = 'running';
    }
    createOscillator() {
      return {
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect: gain => gain, start() { starts++; }, stop() {},
      };
    }
    createGain() {
      return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
  }
  try {
    global.window = { webkitAudioContext: Audio };
    const first = unlock();
    effect('wood');
    assert.equal(starts, 0);
    await first;
    assert.equal(starts, 2);
    contexts[0].state = 'interrupted';
    contexts[0].blocked = true;
    const denied = unlock();
    effect('wood');
    await denied;
    assert.equal(starts, 2);
    contexts[0].blocked = false;
    const stale = unlock();
    effect('click');
    const latest = unlock();
    effect('wood');
    await Promise.all([stale, latest]);
    assert.equal(contexts[0].state, 'running');
    assert.equal(starts, 4);
    contexts[0].state = 'closed';
    effect('wood');
    assert.equal(starts, 4);
    await unlock();
    effect('wood');
    assert.equal(contexts.length, 2);
    assert.equal(starts, 6);
  } finally { delete global.window; }
});

test('Disabled audio APIs and denied voice access do not break play', async () => {
  const { unlock, effect, speak, hush } = await import('../www/phonics/audio.js');
  try {
    for (const browser of [{}, {
      get AudioContext() { throw Error('Disabled'); },
      get speechSynthesis() { throw Error('Disabled'); },
    }]) {
      global.window = browser;
      unlock();
      effect('click');
      speak('cape');
      hush();
    }
    const spoken = [];
    global.window = {
      SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
      speechSynthesis: {
        cancel: () => spoken.length = 0,
        getVoices() { throw Error('Denied'); },
        speak: voice => spoken.push(voice),
      },
    };
    speak('cap');
    speak('cape', true);
    assert.deepEqual(spoken.map(v => [v.text, v.lang, v.rate]), [['cape', 'en-US', .55]]);
  } finally { delete global.window; }
});

test('Workshop is local, light and uses the single-storey print font for the tiles', () => {
  for (const file of fs.readdirSync(folder)) {
    const src = read(file);
    assert.doesNotMatch(src, /https?:\/\/|(?:href|src)=["']\/\/|@import|cdn\./i, file);
    assert.doesNotMatch(src, /[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u20E3]/u, file);
  }
  const html = read('index.html');
  assert.match(html, /<html lang="zh-CN" class="print">/);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(new Set(ids).size, ids.length);
  const stamp = createHash('sha256').update(read('../shared/print.css')).digest('hex').slice(0, 12);
  assert.ok(html.includes('/shared/print.css?v=' + stamp));
  assert.match(read('stage3d.js'), /from '\.\.\/shared\/three\/three\.module\.js'/);
  assert.match(read('stage3d.js'), /await document\.fonts\.load\(.*"Lucca Pinyin".*'ag'/);
  assert.match(read('mechanisms.js'), /ctx\.font = .*700 .*"Lucca Pinyin", sans-serif/);
  assert.match(read('style.css'), /font: 700 .*var\(--pinyin\)/);
});
