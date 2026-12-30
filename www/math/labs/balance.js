import { balances, solve, weights, imbalance, isolated, splitFactor, operate, clamp } from '../math-core.js';
import { t, el, span, choices, button, row, reduced } from '../ui.js';
import { sound } from '../sound.js';
import { pieces, scaleView } from '../scale.js';

const capacity = 8;
function expression([boxes, units]) {
  return [(boxes ? (boxes === 1 ? '' : String(boxes)) + 'x' : ''), units || !boxes ? String(units) : '']
    .filter(Boolean).join(' + ');
}

export function balance({ stage, controls, state, read, hint, insight }) {
  let angle = 0, speed = 0, goal = 0, pulse = 2, lid = state.open ? 1 : 0;
  let held, drag, target = -1, solved;
  const lift = [0,0], impulse = [0,0];
  stage.maxDelta = .25;
  const view = scaleView(stage, step);
  const actions = el('div', 'stack');
  const puzzles = choices('puzzles', ['1', '2', '3', '4', t('自由摆放', 'Free play')], state.puzzle ?? 0, start);
  controls.append(puzzles, actions);
  const free = () => state.puzzle === balances.length;

  function start(i) {
    state.puzzle = i;
    state.pans = balances[i] ?? [[1,0], [0,3]];
    state.x = free() ? 3 : solve(state.pans);
    state.tool = 0;
    state.remove = false;
    state.open = false;
    lid = 0;
    unpack();
    setup();
  }
  function unpack() {
    state.items = state.pans.map(([boxes, units]) => [...Array(boxes).fill('x'), ...weights(units)]);
  }
  function setup() {
    const focus = actions.contains(document.activeElement) && document.activeElement.id;
    if (free()) {
      insight(t('把砝码拖上托盘，重的一边就会沉下去。', 'Drag a weight onto a pan and watch the heavier side dip.'),
        t('当天平变平，你就称出了小箱子的重量！', 'When the pans line up, you can weigh the little box!'));
      const tools = choices('tool', pieces.map(String), state.tool, i => { state.tool = i; update(); });
      const operation = choices('operation', [t('放上去', 'Add'), t('拿下来', 'Remove')], +state.remove, i => {
        state.remove = !!i;
        update();
      });
      actions.replaceChildren(tools, operation, row(...[t('左盘', 'Left pan'), t('右盘', 'Right pan')].map((name, i) =>
        button('pan-' + i, name, () => tap(i), 'primary action'))));
    } else {
      insight(t('两边拿走一样重的东西，天平还是平的。', 'Take the same weight off both sides and the scale stays level.'),
        t('试试只留下一个箱子，看看它有多重！', 'Leave just one box on the left to find out how heavy it is!'));
    }
    update();
    if (free() && focus) {
      (actions.querySelector('#' + focus + ':enabled') || actions.querySelector('[id^="pan-"]:enabled'))?.focus();
    }
  }
  function impact(side, key) {
    const weight = key === 'x' ? state.x : key;
    sound.brass(weight);
    const kick = 1.8 + .43 * weight;
    impulse[side] = -kick;
    speed += (side ? -1 : 1) * kick * .14;
  }
  function perform(action) {
    if (action === 'open') {
      state.open = true;
      sound.wood();
    } else {
      const result = operate(state.pans, action);
      if (!result) return;
      state.pans = result;
      unpack();
      impact(0, action === 'box' ? 'x' : 1);
      impulse[1] = impulse[0];
    }
    update();
    if (solved && !state.open) celebrate();
  }
  function celebrate() {
    pulse = 0;
    sound.level();
  }
  function canChange(items) {
    return state.remove ? items.includes(pieces[state.tool]) : items.length < capacity;
  }
  function tap(side) {
    if (!free()) {
      if (solved) { if (!state.open) perform('open'); }
      else perform(['unit', 'box', 'split'].find(a => operate(state.pans, a)));
      return;
    }
    const list = state.items[side];
    if (!canChange(list)) return;
    const key = pieces[state.tool];
    if (state.remove) transfer({ side, key, index: list.lastIndexOf(key) }, -1);
    else transfer({ side:-1, key }, side);
  }
  // Leave the equation untouched until a drop commits. Entering free play
  // by dragging keeps the current puzzle's box mass and all its pieces.
  function transfer({ side, index, key }, dest) {
    if (side === dest || (dest >= 0 && state.items[dest].length >= capacity)) return;
    if (side >= 0) state.items[side].splice(index, 1);
    if (dest >= 0) state.items[dest].push(key);
    const wasLevel = goal === 0;
    state.pans = state.items.map(list => [list.filter(k => k === 'x').length,
      list.reduce((sum, k) => sum + (k === 'x' ? 0 : k), 0)]);
    impact(dest >= 0 ? dest : 1-side, key);
    selectTool(key);
    if (!wasLevel && goal === 0) celebrate();
  }
  function selectTool(key) {
    state.open = false;
    lid = 0;
    state.tool = pieces.indexOf(key);
    if (!free()) {
      state.puzzle = balances.length;
      Array.from(puzzles.children).forEach((b,i) => b.setAttribute('aria-pressed', i === state.puzzle));
      setup();
      return;
    }
    actions.querySelectorAll('.tool button').forEach((b,i) => b.setAttribute('aria-pressed', i === state.tool));
    actions.querySelectorAll('.operation button').forEach((b,i) => b.setAttribute('aria-pressed', i === +state.remove));
    update();
  }
  function update() {
    const focused = actions.contains(document.activeElement) ? document.activeElement : null;
    const diff = imbalance(state.pans, state.x);
    goal = clamp(diff * .052, -.218, .218);
    solved = !free() && isolated(state.pans, state.x);
    const [left, right] = state.pans.map(expression);
    read(span(left, left.includes('x') ? 'red' : ''), span(diff ? (diff > 0 ? '>' : '<') : '=', 'green'),
      span(right, right.includes('x') ? 'red' : ''));
    view.load(state.items);
    if (free()) {
      state.items.forEach((list, i) => {
        actions.querySelector('#pan-' + i).disabled = !canChange(list);
      });
      hint('x = ' + state.x + (state.items.some(list => list.length === capacity) ?
        t(' · 每盘最多 8 件', ' · 8 per pan') : t(' · 拖出托盘就拿走', ' · Drag off to remove')), 'drag');
    } else if (solved) {
      if (!state.open) {
        actions.replaceChildren(button('open', t('点开箱子', 'Open box'), () => perform('open'), 'action reward', 'open'));
        hint(t('打开看看', 'Peek inside'));
      } else {
        const next = state.puzzle + 1;
        actions.replaceChildren(button('next', next === 4 ? t('自由摆放', 'Free play') : t('下一个', 'Next'),
          () => puzzles.children[next].click(), 'action primary', 'play'));
        hint(t(state.x + ' 个金方块', state.x + ' gold cubes'), 'box');
      }
    } else {
      actions.replaceChildren();
      const n = splitFactor(state.pans);
      const ops = [
        ['unit', t('两边同减 1', 'Both pans − 1'), 'minus'],
        ['box', t('两边同减 x', 'Both pans − x'), 'box'],
        ['split', t('两边平分', 'Split both pans') + (n > 1 ? ' ÷ ' + n : ''), 'split'],
      ];
      let primary = true;
      for (const [act, label, glyph] of ops) {
        const b = button(act, label, () => perform(act), 'action', glyph);
        b.disabled = !operate(state.pans, act);
        if (!b.disabled && primary) { b.classList.add('primary'); primary = false; }
        actions.append(b);
      }
      hint(t('点盘同减 · 拖砝码自由摆放', 'Tap to solve · Drag to play'), 'drag');
    }
    if (focused && (!focused.isConnected || focused.disabled)) {
      const same = actions.querySelector('#' + focused.id + ':enabled');
      const next = free() && actions.querySelector('[id^="pan-"]:enabled');
      (same || next || actions.querySelector('button:enabled'))?.focus();
    }
    stage.invalidate();
  }
  if (state.pans) setup();
  else start(0);

  stage.drag((x,y) => {
    const p = view.point(x,y);
    if (!p) return false;
    held = { x, y, pan:view.panAt(p), item:view.pick(p) };
  }, (x,y) => {
    if (!held?.item || (!drag && Math.hypot(x-held.x,y-held.y) < 5)) return;
    const p = view.point(x,y);
    if (!p) return;
    drag = { ...held.item, ...p };
    target = view.panAt(drag);
  }, cancelled => {
    if (!cancelled && held) {
      if (drag) transfer(drag, target);
      else if (held.item?.side === -1) {
        state.remove = false;
        selectTool(held.item.key);
        sound.wood();
      } else if (held.pan >= 0) tap(held.pan);
    }
    held = drag = null;
    target = -1;
  });

  function step(dt) {
    const instant = reduced();
    const before = angle;
    for (let left = dt; left > 0; left -= 1/120) {
      const h = Math.min(left, 1/120);
      speed += ((goal-angle)*89 - speed*9.5)*h;
      angle += speed*h;
      for (let i = 0; i < 2; i++) {
        impulse[i] -= (lift[i]*310 + impulse[i]*13)*h;
        lift[i] += impulse[i]*h;
      }
    }
    if (instant || Math.abs(speed)+Math.abs(goal-angle) < .0005) { angle = goal; speed = 0; }
    if (!instant && Math.round(before*17) !== Math.round(angle*17)) sound.tilt();
    if (instant || impulse.every((v,i) => Math.abs(v)+Math.abs(lift[i]) < .001)) {
      impulse.fill(0);
      lift.fill(0);
    }
    if (state.open) lid = instant ? 1 : Math.min(1, lid + dt * 1.3);
    pulse = instant ? 2 : pulse + dt;
    return { angle, lift, drag, target, lid, value:state.x, balanced: !goal,
      pulse: pulse < 2 ? 1 + .19*Math.sin(pulse*6)**2*(1-pulse/2) : 1,
      moving: pulse < 2 || (state.open && lid < 1) || angle !== goal || !!speed || impulse.some(Boolean) };
  }
}
