import * as T from '/shared/three/three.module.js';
import { clamp, ease, lerp, spring } from './bench.js';
import { lightPeg, packet, phase } from './parts.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function housing(b, w, h, slate, silver) {
  const shell = b.group(b.root);
  b.box(shell, slate, 0, 0, -.279, w + 2.17, h + 2.17, .51, .34, .099);
  b.box(shell, b.gold, 0, 0, -.131, w + 2.22, h + 2.22, .097, .27);
  b.box(shell, b.ivory, 0, 0, .033, w + 2.19, h + 2.19, .281, .29, .087);
  b.box(shell, b.brass, 0, 0, .176, w + 1.07, h + 1.07, .067, .183);
  b.box(shell, slate, 0, 0, .201, w + .95, h + .95, .073, .158);
  // Each lead bends down to its silver foot. Gold bonds arch back up
  // from ceramic pads to the edge of the silicon.
  for (let side = 0; side < 4; side++) {
    const rail = b.group(shell);
    rail.rotation.z = side * Math.PI / 2;
    const len = side % 2 ? h : w, edge = (side % 2 ? w : h) / 2;
    const count = Math.floor(len / .414);
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * (len + .38) / count;
      b.box(rail, b.gold, x, edge + 1.252, -.157, .237, .593, .105, .026);
      b.box(rail, silver, x, edge + 1.527, -.329, .235, .132, .431, .045).rotation.x = .28;
      b.box(rail, b.gold, x, edge + 1.708, -.566, .226, .39, .119, .046);
      b.box(rail, b.brass, x, edge + .75, .204, .176, .48, .057, .037);
      b.wire(rail, b.gold, [[x, edge + .735, .228], [x, edge + .589, .46],
        [x * .965, edge + .25, .673], [x * .906, edge - .047, .523]], .032);
    }
    b.disk(rail, b.gold, len / 2 + .722, edge + .732, .178, .2, .052);
    b.disk(rail, side ? slate : b.red, len / 2 + .722, edge + .732, .206, .128, .032);
  }
  return shell;
}

function spreader(b, w, h, silver) {
  const lid = b.group(b.root);
  const face = b.group(lid, 0, -h / 2);
  const brushed = b.finish(0xabc3c6, { metalness: .74, roughness: .32, map: b.brass.map });
  b.box(face, b.bronze, 0, 0, 0, w + .145, h + .145, .19, .211, .069);
  b.box(face, silver, 0, 0, .105, w + .1, h + .1, .225, .218, .079);
  b.box(face, brushed, 0, 0, .219, w - .245, h - .266, .071, .145);
  b.box(face, silver, 0, 0, .271, w - .44, h - .46, .103, .129);
  // Enamel inlay with the workshop robot and an engraved wordmark.
  const badge = b.group(face, 0, .88, .33);
  b.box(badge, b.gold, 0, 0, .029, 1.921, 1.47, .08, .3);
  b.box(badge, b.teal, 0, 0, .075, 1.803, 1.347, .093, .267);
  b.box(badge, b.ivory, 0, .039, .132, 1.39, .916, .068, .19);
  for (const side of [-1, 1]) {
    b.box(badge, b.ink, side * .346, .121, .182, .105, .241, .046);
    b.box(badge, b.gold, side * 1.006, 0, .095, .18, .509, .151, .08);
    for (let i = -1; i <= 1; i++) {
      const len = w / 2 - 1.66 - Math.abs(i) * .175;
      b.box(badge, brushed, side * (1.29 + len / 2), .155 * i, .012, len, .047, .029);
    }
  }
  b.wire(badge, b.ink, [[-.146, -.116, .173], [0, -.21, .173], [.146, -.116, .173]], .036);
  b.box(badge, b.bronze, 0, .785, .06, .077, .308, .106);
  b.ball(badge, b.red, 0, .945, .103, .118);
  b.label(face, 'LUCCA', 0, -.367, .331, 3.361, .732, '#203e46');
  b.label(face, 'C P U', 0, -.923, .33, 1.8, .349, '#21444a');
  const grip = b.group(face, 0, -h / 2 + .536, .325);
  b.box(grip, b.gold, 0, 0, .065, 1.811, .752, .154, .286);
  b.box(grip, b.teal, 0, 0, .158, 1.663, .647, .154, .259);
  for (const side of [-1, 1]) {
    b.box(grip, b.ivory, side * .143, 0, .242, .414, .09, .043).rotation.z = -side * .697;
    for (let i = 0; i < 3; i++) b.box(grip, b.gold, side * (.464 + i * .094), 0, .237, .034, .328, .038);
  }
  return lid;
}

// Hundreds of contacts, insulating strips and gates, batched by finish.
// Their row and column lines are fixed. Only the channel colours change.
function matrix(b, w, h, slate) {
  const g = b.group(b.root, 0, 0, .56);
  const nx = b.portrait ? 8 : 14, ny = b.portrait ? 12 : 8;
  const dx = (w - .205) / nx, dy = (h - .205) / ny;
  b.box(g, b.brass, 0, 0, .021, w, h, .092, .077);
  b.box(g, slate, 0, 0, .073, w - .053, h - .053, .077, .052);
  const sites = [], pads = [], traces = [];
  for (let i = 0; i < nx; i++) {
    const x = (i - (nx - 1) / 2) * dx;
    traces.push([x, 0, .118, .013, h - .094, .014]);
    for (let j = 0; j < ny; j++) {
      const y = (j - (ny - 1) / 2) * dy;
      if (!i) traces.push([0, y, .114, w - .094, .016, .014]);
      sites.push([x, y, 0]);
      for (const d of [-1, 1]) pads.push([x + d * dx * .319, y, .182]);
    }
  }
  b.instances(g, b.gold, new T.BoxGeometry(), traces);
  function layer(mat, width, height, z, depth) {
    const cells = b.instances(g, mat, new T.BoxGeometry(width * dx, height * dy, depth), sites);
    cells.position.z = z;
    return cells;
  }
  layer(b.teal, .894, .792, .139, .035);
  layer(b.ivory, .42, .46, .181, .014);
  layer(b.copper, .33, .33, .2, .029);
  b.instances(g, b.gold, new T.BoxGeometry(dx * .177, dy * .574, .046), pads);
  const channels = layer(b.finish(0xffffff, { roughness: .19 }), .61, .19, .165, .02);
  const on = new T.Color(0x33ffff).multiplyScalar(2.6), off = new T.Color(0x122f49);
  const lights = Array.from({ length: 7 }, () => b.halo(g, 0, 0, .225, dx * 2.47, 0x2bfff1));
  function sparkle(time) {
    const wave = Math.floor(time * 12) % 17;
    let lit = 0;
    sites.forEach(([x, y], i) => {
      const step = (i % ny + Math.floor(i / ny) * 3 - wave + 17) % 17;
      channels.setColorAt(i, step < 4 ? on : off);
      if (!step && lit < lights.length) lights[lit++].position.set(x, y, .225);
    });
    lights.forEach((light, i) => { light.visible = i < lit; });
    channels.instanceColor.needsUpdate = true;
  }
  sparkle(0);
  return { g, sparkle };
}

export function chip(b) {
  const { state, root, portrait } = b;
  const w = portrait ? 4.98 : 6.82, h = portrait ? 6.57 : 4.95;
  const mw = portrait ? 1.831 : 2.673, mh = portrait ? 2.302 : 1.45;
  b.pitch = portrait ? .285 : .41;
  const shade = b.group(root);
  b.shadow(w + 2.13, h + 2.13, shade);
  b.width = w + 3.89;
  b.height = h + 3.65;
  const silver = b.finish(0xe4e7e5, { map: b.brass.map, metalness: .73, roughness: .302 });
  const slate = b.finish(0x102f43, { metalness: .41, roughness: .26 });
  const bright = b.finish(0xffe979, { emissive: 0xffb32c, emissiveIntensity: 1.71 });
  const shell = housing(b, w, h, slate, silver);
  const lid = spreader(b, w, h, silver);
  const die = b.group(root);
  b.box(die, b.gold, 0, 0, .332, w, h, .269, .152, .044);
  b.box(die, slate, 0, 0, .46, w - .109, h - .109, .115, .115);
  const grid = matrix(b, mw, mh, slate);
  const bw = w * .5 - .76, bh = (h - mh) * .5 - .453;
  const x = w / 4, y = (h + mh) / 4 - .017;
  const blocks = [
    ['cu', 'CU', -x, y, 0x147d74], ['registers', 'REG', x, y, 0x7954ac],
    ['alu', 'ALU', x, -y, 0xc74a1b], ['cache', 'L1/L2', -x, -y, 0x2460ac],
  ].map(([id, name, cx, cy, color], index) => {
    const g = b.group(die, cx, cy, .529);
    const enamel = b.finish(color, { emissive: color, roughness: .25, metalness: .19 });
    const rim = b.box(g, b.brass, 0, 0, .064, bw, bh, .134, .121);
    b.box(g, enamel, 0, 0, .16, bw - .105, bh - .098, .174, .092);
    const lines = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) {
      const px = (i - 4) * (bw - .33) / 9;
      const bar = [.06 + (i % 3) * .033, .075, .061 + (i % 2) * .06, .122][index];
      lines.push([px, (j ? -1 : 1) * (bh / 2 - .172), .25, (bw - .73) / 9, bar, .031]);
    }
    b.instances(g, b.gold, new T.BoxGeometry(), lines);
    b.label(g, name, 0, .006, .254, bw - .356, Math.min(.607, bh - .49), '#fffbe0');
    const light = b.halo(g, 0, -bh / 2, .258, bw * .934, 0xffc449);
    b.target('block:' + id, g, 0, 0, .28, bw + .19, bh + .154,
      { disabled: () => state.zoom !== 'blocks' });
    return active => {
      const selected = active === id;
      light.visible = selected;
      light.material.opacity = .49;
      rim.material = selected ? bright : b.brass;
      enamel.emissiveIntensity = selected ? .24 : .062;
      const from = g.position.z, to = selected ? .626 : .529;
      b.tween(g, .26, p => { g.position.z = lerp(from, to, spring(p)); });
    };
  });
  const displayX = -(w + mw) / 4;
  const space = (w - mw) / 2;
  const gap = (space - .373) / 2;
  b.box(die, b.teal, displayX, 0, .562, space - .341, mh - .072, .086, .102);
  const leds = Array.from({ length: 4 }, (_, i) => {
    const px = displayX + (i % 2 - .5) * gap, py = (i < 2 ? 1 : -1) * mh * .24;
    const peg = lightPeg(b, die, px, py + .089, .609, Math.min(gap * .295, .175), 0xffaa11);
    b.label(die, 8 >> i, px, py - (portrait ? .226 : .197), .612, .244, .265, '#fff4c7');
    return peg;
  });
  // Parallel pinstripes mark the bus, the moving lights follow its centre.
  const right = -displayX;
  const runs = {
    cu: [[-x + bw / 2, y], [x - bw / 2, y]],
    registers: [[right, y - bh / 2], [right, -y + bh / 2]],
    alu: [[x - bw / 2, -y], [-x + bw / 2, -y]],
    cache: [[displayX, -y + bh / 2], [displayX, -mh * .396]],
  };
  const paths = {};
  for (const [id, [[x1, y1], [x2, y2]]] of Object.entries(runs)) {
    for (const offset of [-2, -1, 0, 1, 2]) {
      const dx = x1 === x2 ? offset * .084 : 0, dy = y1 === y2 ? offset * .084 : 0;
      b.wire(die, b.gold, [[x1 + dx, y1 + dy, .571], [x2 + dx, y2 + dy, .571]], offset ? .019 : .034);
    }
    // Let the packet clear the raised rims at each end of the trace.
    const ux = Math.sign(x2 - x1), uy = Math.sign(y2 - y1);
    paths[id] = new T.CatmullRomCurve3([
      new T.Vector3(x1 - ux * .5, y1 - uy * .374, .927),
      new T.Vector3(x1, y1, .876),
      new T.Vector3(x2, y2, .793),
      new T.Vector3(x2 + ux * .5, y2 + uy * .374, .834),
    ]);
  }
  const pulse = packet(b, die, .129);
  b.target('block:array', grid.g, 0, 0, .217, mw + .115, mh + .061, { disabled: () => state.zoom !== 'blocks' });
  b.target('zoom:blocks', grid.g, 0, 0, .219, mw, mh, { disabled: () => state.zoom !== 'array' });

  // First peel up the front lip, then draw the camera towards the actual
  // die. The layers behind the focal plane retract as the lens moves in.
  const focus = b.focus = {};
  const levels = { whole: 0, blocks: 1, array: 2 };
  let level, grip;
  function frame(value) {
    level = value;
    const open = Math.min(1, value), micro = Math.max(0, value - 1);
    const lift = ease(Math.min(1, open * 1.85));
    lid.visible = open < .797;
    lid.rotation.x = -lift * 1.162;
    lid.position.set(0, h / 2 + open ** 2 * h * .65, .976 + lift * .762);
    const retract = ease(clamp((open - .35) / .65, 0, 1));
    shell.position.z = -retract * 1.45;
    shell.scale.setScalar(1 - .52 * retract);
    shell.visible = open < 1;
    die.position.z = -1.5 * micro;
    die.scale.setScalar(1 - .8 * micro);
    die.visible = micro < 1;
    shade.scale.set(lerp(w + 2.13 * (1 - open), mw, micro) / (w + 2.13),
      lerp(h + 2.13 * (1 - open), mh, micro) / (h + 2.13), 1);
    shade.position.z = .764 * open + .325 * micro;
    const mid = portrait ? 1.64 : 1.652;
    focus.zoom = lerp(1, mid, open) * lerp(1, portrait ? 2.84 : 3.22, micro);
    focus.x = focus.y = 0;
    focus.z = lerp(.31, .65, open) + .066 * micro;
  }
  function zoom() {
    b.motions.delete('zoom');
    const from = level, to = levels[state.zoom];
    if (from === to || reduced()) frame(to);
    else b.tween('zoom', .77, p => frame(lerp(from, to, ease(p))));
  }
  b.target('zoom:blocks', lid, 0, -h / 2, .387, w, h, {
    disabled: () => state.zoom !== 'whole', cursor: 'ns-resize',
    start() { b.motions.delete('zoom'); grip = level; },
    drag({ dy }) { frame(clamp(grip - dy / 238, 0, .68)); },
    end({ moved, dx, dy }, cancel) {
      const tap = !moved || Math.hypot(dx, dy) < 20;
      if (cancel || (!tap && dy > -18)) zoom();
      else b.dispatch('zoom:blocks');
    },
  });
  frame(levels[state.zoom]);
  b.sync = action => {
    if (['zoom', 'block', 'run'].includes(action)) zoom();
    const active = state.sequence?.current || state.block || (state.result ? 'cache' : '');
    blocks.forEach(show => show(active));
    leds.forEach((set, i) => set(state.result && state.sum.bits[i] === '1'));
  };
  b.sync();
  b.tick = time => {
    const seq = state.sequence;
    pulse(paths[seq?.current], seq ? clamp((phase(seq, time) - .34) * 1.57, 0, 1) : 0);
    const sparkle = level > 1 && !reduced();
    if (sparkle) grid.sparkle(time);
    return !!seq || sparkle;
  };
}
