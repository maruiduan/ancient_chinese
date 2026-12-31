"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

async function island(storage = new Map()) {
  const html = fs.readFileSync(path.join(__dirname, "../www/pinyin-fluency/index.html"), "utf8");
  const textContent = html.split('id="curriculum" type="application/json">')[1].split("</script>")[0];
  const src = html.split('<script type="module">')[1].split("</script>")[0];
  const frames = new Set(), elements = new Map(), timers = new Set(), downloads = [];
  function element() {
    return { style: {}, listeners: {}, dataset: {}, append() {}, remove() {}, setAttribute() {},
      addEventListener(type, fn) { this.listeners[type] = fn; },
      setPointerCapture(id) { this.capture = id; },
    };
  }
  function get(selector) {
    if (selector === "#modal.open") return get("#modal").open ? get("#modal") : null;
    if (selector === "#modal .panel") return null;
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  }
  get("#modal").classList = { toggle(key, on) { get("#modal")[key] = on; } };
  get("#toast").classList = { add() {}, remove() {} };
  const buttons = Array.from(html.matchAll(/<button data-move="(\w+)"/g),
    ([, move]) => ({ ...element(), dataset: { move } }));
  get("#movePad").querySelectorAll = () => buttons;
  const document = { ...element(), documentElement: {}, getElementById: () => ({ textContent }), querySelector: get, createElement: element };
  const window = element();
  // Exercise the shipped scene, camera, stations and collision code without a GPU.
  const THREE = await import("../www/shared/three/three.module.js");
  class WebGLRenderer {
    shadowMap = {};
    count = 0;
    setSize() {}
    setPixelRatio() {}
    render() { this.count++; }
  }
  const context = { window, document, performance, innerWidth: 390, innerHeight: 844, devicePixelRatio: 2,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    THREE: { ...THREE, WebGLRenderer },
    setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout(fn) { timers.delete(fn); },
    requestAnimationFrame(fn) { frames.add(fn); return fn; }, cancelAnimationFrame(fn) { frames.delete(fn); },
  };
  vm.runInNewContext(src.slice(0, src.indexOf("\nrenderHUD();")) + `
    world = new IslandWorld(THREE);
    globalThis.app = { world, UI, AudioEngine, showPage, closePanel, setModalOpen, exportSave, importSave, validSave,
      setLanguage, flStart, flReveal, flRecord, get round() { return flRun; } };
  `, context);
  context.download = (name, text) => downloads.push({ name, data: JSON.parse(text) });
  context.app.world.clock.getDelta = () => 0.04;
  function tick() {
    for (const fn of [...frames]) { frames.delete(fn); fn(); }
  }
  return Object.assign(context.app, { document, window, get, frames, tick, timers, downloads,
    up: buttons.find(b => b.dataset.move === "ArrowUp") });
}

test("exports and backups carry both stores, including self-rated practice and observed checks", async () => {
  const storage = new Map(), g = await island(storage);
  g.setLanguage("en");
  g.showPage("fluency");
  for (const mode of ["practice", "test"]) {
    g.get("#fl-observer").checked = true;
    g.flStart(mode);
    for (let i = 0; i < g.round.cards.length; i++) {
      g.flReveal();
      g.flRecord("correct");
    }
  }
  g.exportSave();
  const { fluency, ...adventure } = g.downloads[0].data;
  const key = "dragonword-isles-pinyin-fluency-v1";
  assert.deepEqual(fluency, JSON.parse(storage.get(key)));
  assert.ok(Object.keys(fluency.train).length);
  assert.equal(Object.keys(fluency.seenTransfer).length, 4);
  assert.deepEqual(fluency.results.map(r => [r.mode, r.coach]), [["practice", false], ["test", true]]);

  const file = data => new Blob([JSON.stringify(data)]);
  await g.importSave(file({ ...adventure, stars: 7 }));
  assert.match(g.downloads[1].name, /^dragonword-before-import-/);
  assert.deepEqual(g.downloads[1].data, g.downloads[0].data);
  assert.deepEqual(JSON.parse(storage.get(key)), fluency);
  const fresh = new Map(), other = await island(fresh);
  await other.importSave(file(g.downloads[0].data));
  assert.deepEqual(JSON.parse(fresh.get(key)), fluency);
  assert.deepEqual(JSON.parse(fresh.get("dragonword-isles-v1")), adventure);
  other.exportSave();
  assert.deepEqual(other.downloads.at(-1).data, g.downloads[0].data);
  const reloaded = await island(fresh);
  assert.equal(reloaded.document.documentElement.lang, "en");
  reloaded.exportSave();
  assert.deepEqual(reloaded.downloads[0].data.fluency, fluency);

  const round = fluency.results[0], item = round.items[0];
  for (const bad of [{ version: 2 }, { train: [] }, { seenTransfer: { unknown: true } },
    { train: { [item.id]: { level: 3, due: 1, miss: false } } }, { results: [{ ...round, coach: 1 }] },
    { results: [{ ...round, items: [{ ...item, ms: -1 }] }] }]) {
    const data = { ...adventure, fluency: { ...fluency, ...bad } };
    assert.equal(g.validSave(data), false);
    await g.importSave(file(data));
  }
  assert.equal(g.downloads.length, 2);
  assert.equal(JSON.parse(storage.get("dragonword-isles-v1")).stars, 7);
  assert.deepEqual(JSON.parse(storage.get(key)), fluency);
});

test("a failed fluency write restores the previous adventure and keeps both in memory", async () => {
  const storage = new Map(), g = await island(storage);
  g.exportSave();
  const original = g.downloads[0].data;
  const before = storage.get("dragonword-isles-v1");
  storage.set = (key, value) => {
    if (key === "dragonword-isles-pinyin-fluency-v1") throw new Error("quota");
    return Map.prototype.set.call(storage, key, value);
  };
  const changed = { ...original, stars: 5, fluency: { ...original.fluency, seenTransfer: { pyc_0: true } } };
  assert.ok(g.validSave(changed));
  await g.importSave(new Blob([JSON.stringify(changed)]));
  assert.equal(storage.get("dragonword-isles-v1"), before);
  g.exportSave();
  assert.deepEqual(g.downloads.at(-1).data, original);
});

test("only the last wrong choice is marked, and only the example uses Pinyin in feedback", async () => {
  const { UI, document, get } = await island();
  const click = dataset => document.listeners.click({ target: { closest: () => ({ dataset }) } });
  await click({ act: "practiceMaterial", skill: "py_yw", mech: "rule" });
  const options = UI.task.ruleOptions;
  for (const [index, option] of options.entries()) {
    if (option.correct) continue;
    await click({ act: "ruleAnswer", index });
    const panel = get("#modal").innerHTML;
    assert.equal(panel.match(/class="[^"]*\bwrong\b[^"]*"/g)?.length, 1);
    assert.match(panel, new RegExp(`wrong" data-act="ruleAnswer" data-index="${index}"`));
    assert.doesNotMatch(panel, /class="feedback error"[^<]*<span class="py">/);
  }
  await click({ act: "ruleAnswer", index: options.findIndex(o => o.correct) });
  assert.doesNotMatch(get("#modal").innerHTML, /\bwrong\b/);
  assert.match(get("#modal").innerHTML, /class="feedback success">✓ <span class="py">[^<]+<\/span> · /);
});

test("phonics, tone marks and blending use single taps on complete choices", async () => {
  const storage = new Map(), { UI, AudioEngine, document, get, validSave } = await island(storage);
  const click = dataset => document.listeners.click({ target: { closest: () => ({ dataset }) } });
  const save = () => JSON.parse(storage.get("dragonword-isles-v1"));
  AudioEngine.material = async () => true;
  for (const [skill, mech, id, answer, dimension] of [
    ["en_sh", "dictate", "enw_171", "ship", "spelling"],
    ["py_mark", "dictate", "pys_578", "shuǐ", "spelling"],
    ["py_mark", "dictate", "pys_72", "ma", "spelling"],
    ["py_words", "dictate", "pyw_935", "nǐ hǎo", "spelling"],
    ["en_sh", "order", "enw_171", "sh · i · p", "blending"],
    ["py_three", "order", "pys_31", "b · i · ān", "blending"],
  ]) {
    await click({ act: "practiceMaterial", skill, mech, id });
    const choices = UI.task.wordChoices, index = choices.indexOf(answer);
    assert.equal(new Set(choices).size, 4);
    assert.ok(index >= 0);
    if (answer === "shuǐ") assert.ok(choices.includes("shǔi"));
    if (answer === "ship") assert.ok(choices.every(o => o.length >= 3 && o.length <= 5));
    if (answer === "sh · i · p") assert.ok(choices.includes("i · sh · p"));
    const panel = get("#modal").innerHTML;
    assert.doesNotMatch(panel, /<input|<textarea|contenteditable|keyboard|键盘|data-act="(tile|key|backspace|checkTask)"/i);
    assert.equal(panel.match(/data-act="chooseSpelling"/g).length, 4);
    assert.ok(validSave(save()));
    assert.ok(!("typed" in save().active.task));
    const retry = answer === "shuǐ";
    if (retry) {
      await click({ act: "chooseSpelling", index: choices.indexOf("shǔi") });
      assert.match(get("#modal").innerHTML, /class="option wrong"/);
      assert.equal(UI.task.solved, false);
      assert.equal(UI.task.errors[0], "error_mark");
    }
    await click({ act: "chooseSpelling", index });
    assert.equal(UI.task.solved, true);
    assert.equal(UI.task.result, retry ? "hinted" : "independent");
    assert.equal(save().attempts.at(-1).dimension, dimension);
    assert.ok(validSave(save()));
  }
});

test("legacy unfinished spelling and tile tasks resume as choices without losing mistakes or progress", async () => {
  const g = await island();
  const click = dataset => g.document.listeners.click({ target: { closest: () => ({ dataset }) } });
  g.AudioEngine.material = async () => true;
  for (const mech of ["order", "dictate"]) {
    await click({ act: "practiceMaterial", skill: "en_sh", mech, id: "enw_171" });
    const answer = mech === "order" ? "sh · i · p" : "ship";
    await click({ act: "chooseSpelling", index: g.UI.task.wordChoices.findIndex(o => o !== answer) });
    g.exportSave();
    const save = g.downloads.at(-1).data, task = save.active.task;
    const corrupt = structuredClone(save);
    delete corrupt.active.task.selected;
    assert.equal(g.validSave(corrupt), false);
    corrupt.active.task.selected = [];
    corrupt.active.task.wordChoices.fill("invalid");
    assert.equal(g.validSave(corrupt), false);
    delete task.wordChoices;
    task.typed = mech === "order" ? "" : "shi";
    if (mech === "order") {
      task.bank = task.parts.map((text, id) => ({ text, id }));
      task.selected = [0];
    }
    assert.ok(g.validSave(save));
    await g.importSave(new Blob([JSON.stringify(save)]));
    await click({ act: "resume" });
    const t = g.UI.task;
    assert.equal(t.id, task.id);
    assert.ok(!("typed" in t) && !("bank" in t));
    assert.equal(t.wordChoices.length, 4);
    assert.equal(t.tries, 1);
    assert.equal(t.errors.length, 1);
    await click({ act: "chooseSpelling", index: t.wordChoices.indexOf(answer) });
    assert.equal(t.result, "hinted");
    g.exportSave();
    assert.ok(g.validSave(g.downloads.at(-1).data));
  }
});

test("atlas navigation and close cancel search and ignore stale callbacks", async () => {
  const { UI, showPage, closePanel, get, document, timers } = await island();
  for (const leave of [() => showPage("settings"), closePanel, () => showPage("atlas")]) {
    showPage("atlas", { track: "en", tab: "library" });
    const target = { id: "atlasSearch", value: "cat", selectionStart: 3, isConnected: true };
    document.listeners.input({ target });
    assert.equal(timers.size, 1);
    const [queued] = timers;
    leave();
    assert.equal(timers.size, 0);
    const panel = get("#modal").innerHTML;
    if (UI.page === "atlas") target.isConnected = false;
    queued();
    assert.equal(get("#modal").innerHTML, panel);
  }
});

test("touch movement reaches the quest station and releases independently of the keyboard", async () => {
  const { world, tick, up, get, window } = await island();
  const station = world.interactives.find(obj => obj.userData.action === "begin");
  assert.equal(world.player.distanceTo(station.position), 10);
  const pointer = { pointerId: 4, button: 0 };
  up.listeners.pointerdown(pointer);
  assert.equal(up.capture, 4);
  for (let i = 0; i < 7; i++) tick();
  up.listeners.pointerup(pointer);
  const stopped = world.player.clone();
  tick();
  assert.ok(stopped.equals(world.player));
  let action;
  world.act = name => { action = name; };
  assert.equal(get("#useNearby").disabled, false);
  get("#useNearby").listeners.click();
  assert.equal(action, "begin");
  for (const type of ["pointercancel", "lostpointercapture"]) {
    up.listeners.pointerdown(pointer);
    up.listeners[type](pointer);
    tick();
    assert.ok(stopped.equals(world.player));
  }
  window.listeners.keydown({ code: "KeyW", target: {}, preventDefault() {} });
  up.listeners.pointerdown(pointer);
  up.listeners.pointerup(pointer);
  tick();
  assert.ok(world.player.z < stopped.z);
  window.listeners.keyup({ code: "KeyW" });

  // The map is now slightly closer, but directly tapping the station still works.
  action = null;
  world.scene.updateMatrixWorld();
  world.camera.updateMatrixWorld();
  const center = station.children[0].getWorldPosition(new world.T.Vector3()).project(world.camera);
  const tap = { ...pointer, clientX: (center.x + 1) * 195, clientY: (1 - center.y) * 422 };
  world.canvas.releasePointerCapture = () => {};
  world.canvas.listeners.pointerdown(tap);
  world.canvas.listeners.pointerup(tap);
  assert.equal(action, "begin");
});

test("modal and hidden pages stop rendering, but delivery and returning to the world resume once", async () => {
  const { world, UI, document, tick, frames, showPage, closePanel, setModalOpen, up, get } = await island();
  tick();
  up.listeners.pointerdown({ pointerId: 3, button: 0 });
  showPage("fluency");
  tick();
  assert.equal(world.renderer.count, 1);
  assert.equal(frames.size, 0);
  assert.equal(world.touchKeys.size, 0);
  document.hidden = true;
  document.listeners.visibilitychange();
  closePanel();
  assert.equal(frames.size, 0);
  document.hidden = false;
  document.listeners.visibilitychange();
  document.listeners.visibilitychange();
  tick();
  assert.equal(world.renderer.count, 2);
  assert.equal(frames.size, 1);
  document.hidden = true;
  document.listeners.visibilitychange();
  assert.equal(frames.size, 0);
  showPage("settings");
  document.hidden = false;
  document.listeners.visibilitychange();
  tick();
  assert.equal(world.renderer.count, 2);
  UI.page = "quest";
  UI.delivery = true;
  setModalOpen(false);
  tick();
  assert.equal(get("#movePad").hidden, true);
  assert.equal(world.renderer.count, 3);
});
