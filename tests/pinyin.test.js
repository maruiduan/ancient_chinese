"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createHash } = require("node:crypto");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const source = read("tools/pinyin/src/app.js");

function game(context = {}, setup = "") {
  const window = { LuccaMC: { WART: {} } };
  const sandbox = vm.createContext({ window, document: { querySelectorAll: () => [] }, performance, ...context });
  for (const file of fs.readdirSync(path.join(__dirname, "../www/pinyin"))) {
    if (/^(data|chars)\..+\.js$/.test(file)) vm.runInContext(read("www/pinyin/" + file), sandbox);
  }
  vm.runInContext(source.replace("init();\n})();", () => `
    S = blank();
    ${setup}
    window.test = { S, validSave, record, buildPlacement, speak, speakWord, stopSpeech,
      setGame(game) { G = game; }, judge, advance, clearQuestion, later, repeat,
      setAudio(audio, load) { AC = audio; loadBuf = load; }
    };
  })();`), sandbox);
  return window.test;
}

test("published pinyin script matches its source and hash", () => {
  const name = "app." + createHash("sha256").update(source).digest("hex").slice(0, 12) + ".js";
  assert.ok(read("www/pinyin/index.html").includes('src="' + name + '"'));
  assert.equal(read("www/pinyin/" + name), source);
});

test("published pinyin stylesheet matches its source and hash", () => {
  const css = read("tools/pinyin/src/app.css");
  const name = "app." + createHash("sha256").update(css).digest("hex").slice(0, 12) + ".css";
  assert.ok(read("www/pinyin/index.html").includes('href="' + name + '"'));
  assert.equal(read("www/pinyin/" + name), css);
});

test("Camp restores CSS sizing when a fitted prompt is reused for Hanzi or a picture", () => {
  for (const type of ["p", "i"]) {
    const prompt = { style: { fontSize: "48px" }, classList: { add() {} } };
    const document = {
      querySelector: s => s === "#qPrompt" ? prompt : { style: {} },
      querySelectorAll: () => [],
    };
    game({ document, type }, `
      A = { ch: CHAPTERS[0], i: 0, hearts: 3 };
      campQuestion = () => ({ type, c: "马", k: "ma3", pic: "horse", opts: [] });
      WART.horse = spriteURL = () => "";
      loadBuf = async () => {};
      later = () => {};
      nextCampQ();
    `);
    assert.equal(prompt.className, type === "p" ? "q-prompt hz" : "q-prompt pic");
    assert.equal(prompt.style.fontSize, "");
  }
});

test("self-grading cannot finish a choice question or change its score", () => {
  const g = game();
  for (const t of ["i", "p", "f"]) {
    const q = { t, k: "ma1", done: false, t0: 1 };
    g.setGame({ q, ok: 0 });
    g.judge(true);
    g.judge(false);
    assert.equal(q.done, false);
    assert.equal(g.S.items.ma1, undefined);
  }
});

test("picture keydown ignores self-grading and still answers with keys 1–4", () => {
  const buttons = [{}, {}, {}, {}];
  let keydown;
  const document = {
    addEventListener(type, handler) { if (type === "keydown") keydown = handler; },
    querySelector: s => s === "#modal" ? { hidden: true } : { classList: { add() {} } },
    querySelectorAll: s => s === "#ores .ore" ? buttons : [],
  };
  // Register the production listener without booting the canvas and audio UI.
  const listener = source.slice(source.indexOf("document.addEventListener('keydown'"),
    source.indexOf("document.addEventListener('visibilitychange'"));
  const g = game({ document }, `
    cur = "play";
    judge = () => { throw new Error("picture question called judge"); };
    breakOre = () => {};
    speakQ = async () => {};
    ${listener}
  `);
  for (const right of buttons.keys()) {
    const q = { t: "i", k: "shi2", word: { w: "时钟", ks: ["shi2", "zhong1"] },
      opts: buttons.map((_, i) => ({ right: i === right })), done: false, t0: 1 };
    const round = { q, ok: 0, learned: [] };
    g.setGame(round);
    keydown({ key: "Enter" });
    keydown({ key: "ArrowRight" });
    assert.equal(q.done, false);
    assert.equal(round.ok, 0);
    keydown({ key: String(right + 1) });
    assert.equal(q.done, true);
    assert.equal(round.ok, 1);
  }
});

test("pinyin validates nested progress before use", () => {
  const g = game();
  g.record("ma1", true, 1500, true);
  g.S.place = { list: g.buildPlacement(), idx: 0, done: false, res: [] };
  g.S.conf["ma1>ma5"] = 2;
  assert.ok(g.validSave(g.S));
  for (const bad of [{ chars: { "<invalid>": { n: 1, c: 1, k: "ma1", last: 1 } } },
    { conf: { "ma1>*<invalid>": 2 } }, { weak: { i: ["<invalid>"], f: [], t: [] } },
    { settings: { size: 5000 } }, { items: { ma1: { ...g.S.items.ma1, lv: 4 } } },
    { place: { ...g.S.place, idx: -1 } }, { days: [] }]) {
    assert.equal(g.validSave({ ...g.S, ...bad }), false);
  }
});

test("later playback wins and stopping a word stops every scheduled source", async () => {
  const g = game(), starts = [], stops = [];
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  g.setAudio({ currentTime: 0, createBufferSource: () => ({
    connect() {}, start() { starts.push(this.buffer.key); }, stop() { stops.push(this.buffer.key); },
  }) }, key => key === "slow" ? pending : { key, duration: 1 });
  const slow = g.speak("slow");
  await g.speakWord(["one", "two", "three"]);
  resolve({ key: "slow", duration: 1 });
  await slow;
  g.stopSpeech();
  assert.deepEqual(starts, ["one", "two", "three"]);
  assert.deepEqual(stops, starts);
});

test("leaving a round cancels timers and stale callbacks cannot run in another question or round", () => {
  const pending = new Set();
  const add = fn => { pending.add(fn); return fn; };
  const cancel = fn => pending.delete(fn);
  const g = game({ setTimeout: add, clearTimeout: cancel, setInterval: add, clearInterval: cancel });
  const round = { pos: 0, q: {} };
  g.setGame(round);
  g.advance();
  g.repeat(() => assert.fail("stale interval"), 70);
  g.later(() => assert.fail("stale callback"), 1500);
  const queued = [...pending];
  g.clearQuestion();
  assert.equal(pending.size, 0);
  round.q = {};
  queued.forEach(fn => fn());
  g.setGame({ pos: 0, q: {} });
  queued.forEach(fn => fn());
});

test("fluency accepts a generated replacement task and rejects invalid nested fields", () => {
  const html = read("www/pinyin-fluency/index.html");
  const textContent = html.split('id="curriculum" type="application/json">')[1].split("</script>")[0];
  const src = html.split('<script type="module">')[1].split("</script>")[0];
  const context = { document: { documentElement: {}, getElementById() { return { textContent }; } }, localStorage: { getItem() {}, setItem() {} } };
  vm.runInNewContext(src.slice(0, src.indexOf("function adaptDiagnostic")) + `
    const q = taskSpec("en_magic_a", "replace");
    const t = { ...q, id:uid(), help:0, errors:[], tries:0, solved:false, created:1, transfer:true,
      selected:[], cuts:[], typed:"", matched:[], pairs:[], buckets:[[],[]], activeCard:null, audioReady:false };
    prepareTask(t); assignEvidence(t);
    S.active = { id:uid(), region:"en1", mode:"practice", queue:[q], index:0, started:1, results:[], stage:0, task:t };
    globalThis.fixture = { S, validSave };
  `, context);
  const { S, validSave } = context.fixture;
  assert.equal(S.active.task.mechanic, "replace");
  assert.ok(validSave(S));
  for (const bad of [{ choices: ['a', 'e', '"<invalid>'] }, { parts: [false] }, { errors: [{}] },
    { buckets: [[42], []] }, { changeIndex: 999 }, { typed: "x".repeat(1025) }]) {
    assert.equal(validSave({ ...S, active: { ...S.active, task: { ...S.active.task, ...bad } } }), false);
  }
  assert.ok(html.includes('data-char="${esc(c)}"'));
});
