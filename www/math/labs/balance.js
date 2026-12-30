import { balances, solve, weights, imbalance, isolated, splitFactor, operate, clamp, ease } from '../math-core.js';
import { t, el, span, note, choices, button, row, reduced } from '../ui.js';
import { THREE, studio, material, texture, wood, group, mesh, box } from '../studio.js';

const pieces = ['x', 1, 2, 5];
const capacity = 8;

function turned(parent, mat, profile, x = 0, y = 0) {
  return mesh(parent, new THREE.LatheGeometry(profile.map(v => new THREE.Vector2(...v)), 64), mat, x, y);
}

function makeScale(scene) {
  const brass = material(0xd69b48, { metalness: .76, roughness: .29 });
  const bright = material(0xf3c775, { metalness: .64, roughness: .26 });
  const bronze = material(0x784522, { metalness: .62, roughness: .39 });
  const enamel = material(0x174639, { metalness: .32, roughness: .36 });
  const oak = wood('#bb7140', '#522514'), walnut = wood('#744025', '#2a130b');
  const maple = wood('#f0b567', '#8f4c18');
  const axle = (p, mat, x, y, z, radius, depth) => {
    const m = mesh(p, new THREE.CylinderGeometry(radius, radius, depth, 48), mat, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const ring = (p, mat, x, y, z, radius, width) =>
    mesh(p, new THREE.TorusGeometry(radius, width, 8, 48), mat, x, y, z);
  const sphere = (p, mat, x, y, z, r) => mesh(p, new THREE.SphereGeometry(r, 20, 14), mat, x, y, z);
  const rod = (p, mat, x, y, z, r) => {
    const end = new THREE.Vector3(x, y, z);
    const m = mesh(p, new THREE.CylinderGeometry(r, r, end.length(), 10), mat, x/2, y/2, z/2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.normalize());
  };
  for (const x of [-1.5, 1.5]) {
    for (const z of [-.68, .68]) {
      const foot = turned(scene, bronze, [[.2, 0], [.24, .1], [.19, .23]], x);
      foot.position.z = z;
    }
  }
  box(scene, walnut, 4.22, .24, 2.25, 0, .27, 0, .09);
  box(scene, brass, 4.13, .07, 2.16, 0, .415, 0, .028);
  box(scene, oak, 4.06, .32, 2.1, 0, .6, 0, .1);
  box(scene, bronze, 1.12, .25, .045, 0, .59, 1.06, .02);
  box(scene, bright, 1.03, .19, .04, 0, .59, 1.09, .015);
  for (const x of [-.42, .42]) sphere(scene, bronze, x, .59, 1.11, .045);
  turned(scene, brass, [[0,.75],[.94,.75],[.93,.87],[.72,.95],[.72,1.06],[.58,1.09],
    [.42,1.3],[.4,1.46],[.27,1.57],[.23,3.84],[.33,3.99],[.33,4.11],[.22,4.16],[.19,5.6],[0,5.64]]);
  turned(scene, enamel, [[.33,1.62],[.3,1.72],[.235,3.66],[.31,3.8]]);
  for (const [y, r] of [[1.05,.74],[1.48,.46],[1.62,.35],[3.75,.33],[4,.37],[5.58,.22]]) {
    ring(scene, bright, 0, y, 0, r, .04).rotation.x = Math.PI / 2;
  }
  sphere(scene, brass, 0, 5.86, 0, .18);

  const beam = group(scene, 0, 5.32, .18);
  const arm = 3.58;
  box(beam, brass, 2 * arm, .27, .32, 0, 0, 0, .07);
  for (const s of [-1,1]) {
    box(beam, enamel, 3.05, .15, .04, s * 1.97, 0, .159, .019);
    for (let i = 1; i <= 12; i++) {
      box(beam, bright, .022, i % 4 ? .061 : .117, .02, s * (.51 + i * .235), -.02, .18, .008);
    }
    axle(beam, brass, s * arm, 0, 0, .234, .45);
    axle(beam, bronze, s * arm, 0, .235, .142, .05);
    sphere(beam, bright, s * arm, 0, .26, .085);
  }
  axle(beam, bronze, 0, 0, .08, .5, .34);
  axle(beam, brass, 0, 0, .28, .45, .14);
  ring(beam, bright, 0, 0, .36, .381, .028);
  axle(beam, enamel, 0, 0, .36, .317, .04);
  sphere(beam, bright, 0, 0, .39, .148);
  const needle = mesh(beam, new THREE.ConeGeometry(.1, 1.2, 8), bright, 0, -.95, .37);
  needle.rotation.z = Math.PI;

  const faces = new Map();
  function badge(parent, key, size, y, z) {
    if (!faces.has(key)) {
      const map = texture(c => {
        c.fillStyle = key === 'x' ? '#a3351f' : '#fce1a0';
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = key === 'x' ? '#fff6e2' : '#452812';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = key === 'x' ? 'italic bold 242px Georgia, serif' : 'bold 202px sans-serif';
        c.fillText(key, 128, key === 'x' ? 111 : 139);
      });
      faces.set(key, new THREE.MeshBasicMaterial({ map }));
    }
    mesh(parent, new THREE.CircleGeometry(size, 48), faces.get(key), 0, y, z);
    ring(parent, brass, 0, y, z, size, .025);
  }
  function crate(parent) {
    const g = group(parent);
    for (const s of [-1, 1]) {
      box(g, oak, 1.19, 1.07, .13, 0, .535, s * .475);
      box(g, oak, .13, 1.07, .84, s * .53, .535, 0);
    }
    box(g, walnut, 1.08, .13, 1, 0, .07, 0);
    for (const x of [-.52,.52]) {
      box(g, maple, .155, 1.06, 1.16, x, .54, 0);
      for (const y of [.16, .92]) sphere(g, bronze, x, y, .58, .038);
    }
    for (const y of [.088,.99]) box(g, maple, .91, .125, 1.14, 0, y, 0);
    const seal = group(g, 0, .54, .595);
    badge(seal, 'x', .366, 0, 0);
    const lid = group(g, 0, 1.07, -.56);
    box(lid, maple, 1.28, .15, 1.18, 0, .075, .56);
    for (const x of [-.49,.49]) box(lid, brass, .09, .18, 1.2, x, .08, .56);
    return { g, lid, seal };
  }
  function weight(parent, k) {
    const g = group(parent);
    turned(g, brass, [[0,0],[.51,0],[.52,.12],[.48,.17],[.452,.81],[.41,.92],[.21,.99],
      [.16,1.04],[.16,1.18],[.26,1.2],[.26,1.31],[.21,1.37],[0,1.37]]);
    ring(g, bright, 0, .13, 0, .491, .029).rotation.x = Math.PI/2;
    ring(g, bronze, 0, .9, 0, .408, .022).rotation.x = Math.PI/2;
    badge(g, String(k), .303, .53, .49);
    g.scale.setScalar(k === 5 ? 1.08 : k === 2 ? .94 : .82);
    return { g };
  }

  const pans = [-1, 1].map(s => {
    const pan = group(beam, s * arm, -.25, 0);
    ring(pan, bronze, 0, -.05, 0, .14, .036);
    const joint = group(pan, 0, -.15, 0);
    for (const [x,z] of [[-1.82,.4],[1.82,.4],[0,-1.86]]) {
      rod(joint, bronze, x, -3.35, z, .029);
      sphere(joint, bright, x, -3.35, z, .09);
    }
    const tray = group(pan, 0, -3.6, 0);
    turned(tray, brass, [[0,-.29],[.83,-.29],[1.26,-.22],[1.6,-.1],[1.86,.08],
      [1.89,.14],[1.81,.15],[1.62,.025],[1.5,0],[0,0]]);
    ring(tray, bright, 0, .135, 0, 1.86, .06).rotation.x = Math.PI / 2;
    ring(tray, bronze, 0, -.237, 0, 1.075, .038).rotation.x = Math.PI / 2;
    const pool = new Map(), coins = [];
    for (let i = 0; i < 5; i++) coins.push(box(tray, bright, .44, .44, .44, 0, 0, 0, .055));
    let active;
    function load(items) {
      pool.forEach(({ g }) => { g.visible = false; });
      active = null;
      items.forEach((key, i) => {
        const id = key + '-' + items.slice(0, i).filter(v => v === key).length;
        if (!pool.has(id)) pool.set(id, key === 'x' ? crate(tray) : weight(tray, key));
        const item = pool.get(id);
        if (key === 'x') active = item;
        const { g } = item;
        const count = Math.min(4, items.length - (i >= 4 ? 4 : 0));
        const spacing = Math.min(1.29, (items.length > 4 ? 2.95 : 3.52) / count);
        const scale = Math.min(1, spacing / 1.3);
        if (!g.userData.size) g.userData.size = g.scale.x;
        g.scale.setScalar(scale * g.userData.size);
        g.position.set((i % 4 - (count - 1) / 2) * spacing, 0, items.length > 4 ? (i < 4 ? -.58 : .64) : .22);
        g.visible = true;
        if (item.lid) { item.lid.rotation.x = 0; item.seal.scale.setScalar(1); }
      });
    }
    function reveal(n, progress, pulse) {
      if (active) {
        active.lid.rotation.x = ease(Math.min(1, progress * 1.6)) * -2.5;
        active.seal.scale.setScalar(pulse);
      }
      coins.forEach((coin, i) => {
        coin.visible = progress > .3 && i < n;
        if (!coin.visible) return;
        const p = ease(clamp((progress - .3 - .055 * i) / .47, 0, 1));
        const top = i >= 3;
        const col = i % 3 - (top ? (n - 4) / 2 : 1);
        coin.position.set(col * .57 * p, 1.1 + (top ? 1.51 : .9) * p, .5);
        coin.scale.setScalar(p);
        coin.rotation.y = p * .32;
      });
    }
    return { pan, load, reveal };
  });
  return { beam, pans };
}

function expression([boxes, units]) {
  return [(boxes ? (boxes === 1 ? '' : String(boxes)) + 'x' : ''), units || !boxes ? String(units) : '']
    .filter(Boolean).join(' + ');
}

export function balance({ stage, controls, state, read, hint, insight }) {
  insight(t('两边拿走一样重的东西，天平还是平的。', 'Take the same weight off both sides and the scale stays level.'),
    t('称出箱子有多重、算找零，或算桥墩要撑住多大的力。', 'Find a parcel’s weight, work out change or check the load on a bridge pier.'));
  const { scene, camera, frame, contact, draw } = studio(stage);
  contact(0, 5.7, 3.7, .28);
  for (const x of [-3.58, 3.58]) contact(x, 4.5, 4.4, .1);
  camera.position.set(0, 8.25, 26);
  camera.lookAt(0, 3.04, 0);
  const { beam, pans } = makeScale(scene);
  let angle = 0, speed = 0, target = 0, pulse = 0, lid = state.open ? 1 : 0;
  let solved, free, x;
  const actions = el('div', 'stack');
  const puzzles = choices('puzzles', ['1', '2', '3', '4', t('自由摆放', 'Free play')], state.puzzle || 0, start);
  controls.append(span(t('选择谜题', 'Choose a puzzle'), 'label'), puzzles, el('hr'), actions);
  function start(i) {
    state.puzzle = i;
    state.pans = balances[i] ?? [[1, 0], [0, 3]];
    state.items = [['x'], [2, 1]];
    state.tool = 0;
    state.remove = false;
    state.open = false;
    lid = 0;
    setup();
  }
  function setup() {
    free = state.puzzle === 4;
    x = free ? 3 : solve(balances[state.puzzle]);
    update(free);
  }
  function perform(action) {
    if (action === 'open') state.open = true;
    else {
      const result = operate(state.pans, action);
      if (!result) return;
      state.pans = result;
      speed = .18;
    }
    update();
  }
  function tools() {
    const items = choices('tool', pieces.map(String), state.tool, i => {
      state.tool = i;
      update();
    });
    const operation = choices('operation', [t('放上去', 'Add'), t('拿下来', 'Remove')], +state.remove, i => {
      state.remove = Boolean(i);
      update();
    });
    actions.replaceChildren(note(t('这里 x 重 3。选好东西，再点左盘或右盘。', 'Here x weighs 3. Pick a piece, then tap a pan.')),
      operation, items, row(...[t('左盘', 'Left pan'), t('右盘', 'Right pan')].map((name, i) =>
        button('pan-' + i, name, () => tap(i), 'primary action'))));
  }
  function canChange(items) {
    return state.remove ? items.includes(pieces[state.tool]) : items.length < capacity;
  }
  function tap(side) {
    if (!free) {
      if (solved) perform('open');
      else perform(['unit', 'box', 'split'].find(a => operate(state.pans, a)));
      return;
    }
    const items = state.items[side];
    if (!canChange(items)) return;
    const piece = pieces[state.tool];
    if (state.remove) items.splice(items.lastIndexOf(piece), 1);
    else items.push(piece);
    state.pans = state.items.map(list => [list.filter(k => k === 'x').length,
      list.reduce((sum, k) => sum + (k === 'x' ? 0 : k), 0)]);
    state.open = false;
    lid = 0;
    update();
  }
  function update(resetTools = false) {
    const focused = actions.contains(document.activeElement) ? document.activeElement : null;
    if (resetTools) tools();
    const diff = imbalance(state.pans, x);
    target = clamp(diff * .041, -.218, .218);
    if (!solved && isolated(state.pans, x)) pulse = 0;
    solved = !free && isolated(state.pans, x);
    const [left, right] = state.pans.map(expression);
    read(span(left, left.includes('x') ? 'red' : ''), span(diff ? (diff > 0 ? '>' : '<') : '=', 'green'),
      span(right, right.includes('x') ? 'red' : ''));
    pans.forEach(({ load }, i) => {
      const [boxes, units] = state.pans[i];
      load(free ? state.items[i] : [...Array(boxes).fill('x'), ...weights(units)]);
    });
    if (free) {
      state.items.forEach((list, i) => {
        actions.querySelector('#pan-' + i).disabled = !canChange(list);
      });
      const full = state.items.some(list => list.length === capacity);
      const status = !diff ? t('两边一样重', 'Both sides weigh the same') : diff > 0 ?
        t('左边更重', 'The left side is heavier') : t('右边更重', 'The right side is heavier');
      hint(status + (full ? t(' · 每盘最多 8 件', ' · 8 pieces per pan') : ''), 'level');
    } else if (solved) {
      actions.replaceChildren(note(state.open ? t('数数金方块，看看猜对了吗？', 'Count the gold cubes. Did you guess right?') :
        t('只剩一个箱子了，打开看看！', 'One box is left. Peek inside!')));
      if (!state.open) {
        actions.append(button('open', t('点开箱子', 'Open Box'), () => perform('open'), 'action reward', 'open'));
        hint(t('点一点箱子', 'Tap the box'));
      } else {
        const next = state.puzzle + 1;
        actions.append(button('next', next === 4 ? t('自由摆放', 'Free play') : t('下一个谜题', 'Next puzzle'),
          () => puzzles.children[next].click(), 'action primary', 'play'));
        hint(t('箱子里有 ' + x + ' 个金方块！', x + ' gold cubes inside!'), 'box');
      }
    } else {
      actions.replaceChildren(note(t('想知道一个箱子有多重？让左盘只剩一个箱子。', 'How heavy is a box? Leave just one box on the left.')));
      const n = splitFactor(state.pans);
      const ops = [
        ['unit', t('两边同减 1', 'Take 1 off both pans'), 'minus'],
        ['box', t('两边同减 x', 'Take x off both pans'), 'box'],
        ['split', t('两边同时平分', 'Split both pans') + (n > 1 ? ' ÷ ' + n : ''), 'split'],
      ];
      let primary = true;
      for (const [act, label, glyph] of ops) {
        const b = button(act, label, () => perform(act), 'action', glyph);
        b.disabled = !operate(state.pans, act);
        if (!b.disabled && primary) { b.classList.add('primary'); primary = false; }
        actions.append(b);
      }
      hint(t('点一下托盘，两边一起拿走', 'Tap a pan to take from both sides'));
    }
    if (focused && (!focused.isConnected || focused.disabled)) {
      const same = actions.querySelector('#' + focused.id + ':enabled');
      const next = free && actions.querySelector('[id^="pan-"]:enabled');
      (same || next || actions.querySelector('button:enabled')).focus();
    }
    stage.invalidate();
  }
  if (state.pans) setup();
  else start(0);
  stage.canvas.addEventListener('click', e => {
    const ratio = e.offsetX / stage.width;
    if (Math.abs(ratio - .5) > .08) tap(ratio < .5 ? 0 : 1);
  });
  stage.render(dt => {
    frame(12.35, 6.88);
    if (reduced()) { angle = target; speed = 0; }
    else {
      for (let i = 0; i < 8; i++) {
        speed += ((target - angle) * 85 - speed * 9) * dt / 8;
        angle += speed * dt / 8;
      }
    }
    beam.rotation.z = angle;
    if (state.open) lid = reduced() ? 1 : Math.min(1, lid + dt * 1.3);
    pulse += dt;
    const pulsing = solved && !state.open && !reduced() && pulse < 7;
    pans.forEach(({ pan, reveal }, i) => {
      pan.rotation.z = -angle;
      reveal(state.pans[i][0] === 1 ? x : 0, lid, pulsing ? 1 + .12 * Math.sin(pulse * 4) ** 2 : 1);
    });
    draw();
    return pulsing || (state.open && lid < 1) || Math.abs(speed) + Math.abs(target - angle) > .0005;
  });
}
