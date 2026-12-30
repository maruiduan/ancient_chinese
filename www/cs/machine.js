import * as T from '/shared/three/three.module.js';
import { canvasMap, clamp, ease, lerp } from './bench.js';
import { lightPeg, packet, phase, plaque, push } from './parts.js';

const C = window.CSCore;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// One draw call for all 64 little glass squares. Even the background
// pixels are painted, so the two racers do exactly the same amount of work.
function matrix(b, parent, x, y, z, pitch) {
  const sites = Array.from({ length: 64 }, (_, i) =>
    [x + (i % 8 - 3.5) * pitch, y + (3.5 - Math.floor(i / 8)) * pitch, z]);
  const cells = b.instances(parent, b.finish(0xffffff, { roughness: .24 }),
    new T.BoxGeometry(.88 * pitch, .88 * pitch, .24 * pitch), sites);
  const off = new T.Color(0x113340), sky = new T.Color(0x007b84);
  const yellow = new T.Color(0xffc016).multiplyScalar(2.35);
  const coral = new T.Color(0xff3219).multiplyScalar(2.1);
  let picture, count;
  return (name, n = 64) => {
    if (name === picture && n === count) return;
    picture = name;
    count = n;
    sites.forEach((_, i) => {
      const on = C.PICTURES[name]?.[i >> 3] & (128 >> (i % 8));
      const color = on ? name === 'heart' ? coral : yellow : sky;
      cells.setColorAt(i, i < n && name ? color : off);
    });
    cells.instanceColor.needsUpdate = true;
  };
}

function monitor(b, x, y, scale, dark) {
  const g = b.group(b.root, x, y, .032);
  g.scale.setScalar(scale);
  b.shade(g, .12, -.42, .01, 7.34, 6.13);
  b.box(g, b.bronze, 0, -1.85, .158, 2.87, .62, .264, .218, .072);
  b.box(g, b.ivory, 0, -1.847, .275, 2.806, .536, .194, .182, .073);
  b.box(g, b.brass, 0, -1.702, .342, 1.036, .954, .31, .134);
  const head = b.group(g, 0, 0, .356);
  head.rotation.x = .127;
  b.box(head, b.teal, 0, 0, .041, 5.02, 3.425, .674, .398, .187);
  b.box(head, b.brass, 0, 0, .283, 5.027, 3.427, .194, .365, .071);
  b.box(head, b.ivory, 0, 0, .43, 4.991, 3.391, .356, .352, .137);
  const bezel = b.own(b.teal.clone());
  bezel.emissive.set(0x06ceaa);
  b.box(head, bezel, -.213, .029, .606, 4.121, 2.946, .122, .352);
  b.box(head, dark, -.213, .029, .658, 3.946, 2.814, .113, .306);
  const pixels = matrix(b, head, -.213, .029, .73, .304);
  const bloom = b.halo(head, -.213, .08, .84, 3.75, 0x17ffee);
  bloom.material.opacity = .183;
  const led = lightPeg(b, head, 2.094, -.985, .616, .141, 0x00ed82);
  for (let i = 0; i < 7; i++) b.box(head, b.bronze, 2.094, 1.028 - i * .175, .614, .326, .066, .031);
  b.disk(head, b.brass, 2.094, -.463, .663, .189, .132);
  b.box(head, b.ink, 2.094, -.463, .736, .045, .219, .021).rotation.z = -.76;
  b.target('part:screen', head, 0, 0, .777, 4.934, 3.312);
  return (name, active) => {
    led(!!name);
    bloom.visible = !!name;
    pixels(name);
    bezel.emissiveIntensity = active ? .91 : 0;
  };
}

function peripherals(b, x, y, mx, scale, dark) {
  const g = b.group(b.root, x, y, .033);
  g.scale.setScalar(scale);
  b.shade(g, .127, -.174, .008, 6.53, 2.735);
  b.box(g, b.teal, 0, 0, .105, 4.295, 1.598, .211, .203, .067);
  b.box(g, b.ivory, 0, 0, .203, 4.258, 1.528, .208, .183, .07);
  b.box(g, dark, 0, 0, .319, 4.003, 1.303, .091, .121);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) {
    if (i >= 7 && j > 0 || j === 2 && i > 1 && i < 6) continue;
    const space = i === 1 && j === 2;
    const cx = (i - 4.5 + (space ? 2 : 0)) * .394;
    b.box(g, !i ? b.gold : b.ivory, cx, (1 - j) * .406, .423, space ? 1.91 : .345, .351, .183, .063, .044);
  }
  const key = b.group(g, 1.368, -.207, .468);
  b.box(key, b.red, 0, 0, 0, 1.122, .749, .304, .115, .062);
  b.label(key, '↵', 0, 0, .159, .81, .576, '#ffffda');
  const locked = () => !b.state.screen;
  const type = push(b, 'key', key, 1.375, 1.046, .187, locked);
  b.target('key', g, 0, 0, .526, 4.28, 1.569, { disabled: locked });
  const mouse = b.group(b.root, mx, y, .257);
  b.shade(b.root, mx, y - .06, .017, 1.783, 2.537);
  b.ball(mouse, b.teal, 0, 0, -.097, .487, .751, .148);
  b.ball(mouse, b.ivory, 0, 0, 0, .477, .738, .352);
  b.box(mouse, dark, 0, .28, .308, .034, .486, .04).rotation.x = -.212;
  b.ball(mouse, b.copper, 0, .237, .342, .081, .175, .073);
  const click = push(b, 'mouse', mouse, 1.033, 1.496, .355, locked);
  return { key: type, mouse: click };
}

export function boot(b) {
  const { root, portrait, state } = b;
  const en = document.documentElement.lang === 'en';
  const bx = portrait ? 0 : -3.035, by = portrait ? -.702 : 0;
  const w = portrait ? 5.475 : 5.057, h = portrait ? 3.746 : 5.974;
  const sx = portrait ? 0 : 2.655, sy = portrait ? 2.995 : 1.181;
  const kx = portrait ? -.632 : 1.928, ky = portrait ? -3.525 : -2.061, mx = portrait ? 2.201 : 4.88;
  const px = -1.703, py = portrait ? -1.096 : -2.007;
  const dx = portrait ? -1.227 : -1.146, dy = portrait ? .677 : .039;
  const cx = 1.089, cy = portrait ? .685 : 1.423, ry = portrait ? -1.036 : -1.283;
  b.pitch = portrait ? .245 : .35;
  b.base(portrait ? 6.59 : 12.044, portrait ? 9.412 : 7.396);
  const board = b.group(root, bx, by, .03);
  const dark = b.finish(0x112933, { roughness: .22 });
  const chrome = b.finish(0xcedfe4, { map: b.brass.map, metalness: .8, roughness: .253 });
  const glass = b.finish(0x91d7e3, { transparent: true, opacity: .123, roughness: .097, depthWrite: false });
  const jade = b.finish(0x15554f, { roughness: .417 });
  const glow = b.finish(0xffca29, { emissive: 0xffb307, emissiveIntensity: 1.28 });
  b.shade(board, .101, -.086, 0, w * 1.5, h * 1.56);
  b.box(board, dark, 0, 0, .166, w, h, .341, .258, .1);
  b.box(board, chrome, 0, 0, .301, w + .03, h + .031, .193, .251);
  b.box(board, jade, 0, 0, .395, w - .244, h - .244, .121, .182);
  const printed = b.finish(0x459386, { metalness: .48 });
  // Copper pours and narrow printed traces are recessed under the buses.
  const traces = [];
  for (let j = 0; j < 11; j++) {
    const x = (j - 5) * .367;
    traces.push([x, 0, .458, .019, h - .742, .01], [0, x * .651, .458, w - .479, .019, .01]);
  }
  b.instances(board, printed, new T.BoxGeometry(), traces);
  for (const side of [-1, 1]) {
    b.box(board, chrome, side * (w / 2 - .078), 0, .743, .11, h - .265, .712, .051);
    b.box(board, chrome, 0, side * (h / 2 - .078), .743, w - .25, .111, .713, .052);
    for (const sign of [-1, 1]) {
      const ax = sign * (w / 2 - .195), ay = side * (h / 2 - .203);
      b.disk(board, b.brass, ax, ay, .774, .107, .789);
      b.screw(board, ax, ay, 1.172, .089);
    }
  }
  const pane = b.box(board, glass, 0, 0, 1.101, w, h, .095, .21);
  pane.castShadow = false;
  pane.renderOrder = 1;
  const gloss = b.decal(board, canvasMap(384, 384, (ctx, w, h) => {
    const shine = ctx.createLinearGradient(0, 0, w, h * .586);
    for (const [p, a] of [[0, .25], [.18, .05], [.181, .26], [.214, .26], [.215, 0],
      [.64, 0], [.641, .16], [.82, 0], [.96, 0], [1, .15]])
      shine.addColorStop(p, 'rgba(238,255,255,' + a + ')');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, w, h);
  }), 0, 0, 1.153, w - .136, h - .167);
  gloss.renderOrder = 2;

  const rings = {};
  function socket(id, x, y, width, height) {
    rings[id] = b.box(board, b.gold, x, y, .554, width, height, .167, .12);
    b.target('part:' + id, board, x, y, .926, width + .165, height + .116);
    return b.group(board, x, y, .623);
  }
  const disk = socket('disk', dx, dy, 1.712, portrait ? 1.532 : 1.909);
  b.box(disk, dark, 0, 0, .052, 1.622, portrait ? 1.438 : 1.813, .118, .092);
  const platter = b.group(disk, -.145, portrait ? .119 : .191, .156);
  b.disk(platter, chrome, 0, 0, 0, .54, .125);
  for (const r of [.274, .381, .479]) b.ring(platter, b.ivory, 0, 0, .064, r, .01);
  b.disk(platter, dark, 0, 0, .069, .173, .061);
  b.screw(platter, 0, 0, .114, .093);
  b.box(disk, b.gold, .379, -.004, .25, .635, .127, .114).rotation.z = -.647;
  b.screw(disk, .621, -.211, .316, .096);
  b.label(disk, en ? 'Disk' : '硬盘', 0, portrait ? -.522 : -.646, .126, 1.142, .355, '#fff6c4');

  const cpu = socket('cpu', cx, cy, 1.482, 1.386);
  b.box(cpu, dark, 0, 0, .046, 1.368, 1.297, .134, .098);
  b.box(cpu, chrome, 0, 0, .137, 1.222, 1.138, .157, .109);
  b.label(cpu, 'CPU', 0, 0, .219, 1.048, .484);
  for (let i = -3; i <= 3; i++) for (const side of [-1, 1]) {
    b.box(cpu, b.gold, .179 * i, side * .725, -.015, .087, .204, .116, .019);
    b.box(cpu, b.gold, side * .78, .167 * i, -.015, .196, .082, .116, .019);
  }
  const ram = socket('ram', cx, ry, 1.953, 1.085);
  b.box(ram, b.teal, 0, 0, .04, 1.852, .995, .136, .082);
  for (let i = 0; i < 4; i++) b.box(ram, dark, (i - 1.5) * .424, .192, .162, .367, .456, .135);
  for (let i = -7; i <= 7; i++) b.box(ram, b.gold, i * .116, -.475, .108, .068, .152, .038);
  b.label(ram, 'RAM', 0, -.228, .122, 1.055, .345, '#fff7d1');

  const fan = b.group(board, portrait ? -.472 : -1.124, portrait ? -1.1 : 1.929, .55);
  fan.scale.setScalar(portrait ? .484 : .742);
  b.disk(fan, dark, 0, 0, .064, .937, .212);
  b.ring(fan, chrome, 0, 0, .19, .897, .072);
  for (let i = 0; i < 8; i++) {
    const blade = b.group(fan);
    blade.rotation.z = i * Math.PI / 4;
    b.ball(blade, b.teal, .469, .144, .214, .347, .133, .082).rotation.z = .337;
  }
  b.disk(fan, chrome, 0, 0, .223, .271, .187);
  b.screw(fan, 0, 0, .333, .102);
  if (!portrait) for (let i = 0; i < 7; i++) {
    b.box(board, dark, .341 + i * .236, -2.223, .478, .103, .42, .103);
  }

  const base = b.group(board, px, py, .944);
  b.disk(base, dark, 0, 0, .032, .587, .457);
  const powerLight = b.ring(base, b.brass, 0, 0, .214, .529, .073);
  const cap = b.group(base, 0, 0, .319);
  b.disk(cap, b.red, 0, 0, 0, .47, .279, .428);
  b.ring(cap, b.red, 0, 0, .104, .399, .056);
  b.mesh(cap, new T.TorusGeometry(.23, .032, 8, 35, 5.027), b.ivory, 0, -.014, .144).rotation.z = 2.199;
  b.box(cap, b.ivory, 0, .157, .161, .066, .263, .043);
  const power = push(b, 'power', cap, 1.156, 1.161, .167);

  const screen = monitor(b, sx, sy, portrait ? .779 : 1.049, dark);
  const buttons = peripherals(b, kx, ky, mx, portrait ? .926 : 1.048, dark);
  const bus = (points, external = false) => {
    const mat = b.own((external ? b.copper : b.gold).clone());
    mat.emissive.set(0xff9606);
    mat.emissiveIntensity = 0;
    const path = b.wire(root, mat, points, external ? .07 : .056, 40);
    return { path, mat };
  };
  const cpuPin = [bx + cx, by + cy, .542], memoryPin = [bx + cx, by + ry, .546];
  const output = [sx, sy - .41, .276];
  const buses = {
    power: bus([[bx + px, by + py, .54], [bx + px, by + dy - .859, .545], [bx + dx, by + dy, .55]]),
    disk: bus([[bx + dx + .629, by + dy, .545], [bx - .082, by + dy, .547],
      [bx - .131, by + ry + .31, .547], [bx + .263, by + ry, .547]]),
    memory: bus([memoryPin, cpuPin]),
    cpu: bus(portrait ? [cpuPin, [1.827, by + cy + .059, .612], [1.947, 1.271, 1.242], [1.828, 1.902, .438], output]
      : [cpuPin, [-.811, 1.523, .75], [-.542, 1.655, 1.228], [-.032, 1.53, .51], output], true),
    ram: bus(portrait ? [memoryPin, [2.271, by + ry, .562], [2.351, .841, .652],
      [2.226, 1.251, 1.228], [2.161, 2.108, .292], output]
      : [memoryPin, [-.831, -.91, .794], [-.476, -.343, 1.211], [.034, .151, .552], output], true),
  };
  const inlet = portrait ? [[-.11, -2.571, 1.246], [-.06, -2.112, .578],
    [-.125, -.547, .563], cpuPin] : [[-.568, -1.22, 1.251], [-.939, .191, .613], cpuPin];
  buses.keyboard = bus(portrait ? [[kx, ky, .133], [kx - .468, ky + .806, .171],
    [-.551, ky + .919, .484], ...inlet] : [[kx, ky, .133], [-.16, ky + .311, .27],
    [-.39, ky + .484, .52], ...inlet], true);
  buses.mouse = bus([[mx, ky, .198], [mx, ky + .878, .103], [kx + .578, ky + .993, .215],
    [portrait ? .841 : .235, ky + 1.03, .244], ...inlet], true);

  const pulse = packet(b, root, .151);
  function route(seq) {
    if (seq.current === (seq.kind === 'power' ? 'ram' : 'cpu')) return buses.memory;
    return buses[seq.current];
  }
  b.sync = action => {
    if (action === 'power') power();
    buttons[action]?.();
    const seq = state.sequence, active = state.part || seq?.current;
    screen(state.screen, active === 'screen' || (!!state.screen && !active));
    powerLight.material = seq || state.screen ? glow : b.brass;
    for (const [id, rim] of Object.entries(rings)) rim.material = id === active ? glow : b.gold;
    for (const line of Object.values(buses)) line.mat.emissiveIntensity = seq && line === route(seq) ? .94 : 0;
  };
  b.sync();
  b.tick = time => {
    const seq = state.sequence;
    const line = seq && route(seq);
    const p = seq ? phase(seq, time) : 0;
    pulse(line?.path, p, line === buses.memory && seq.kind !== 'power');
    if (!seq) return false;
    if (!reduced()) {
      fan.rotation.z = -time * 9.3;
      if (seq.kind === 'power') platter.rotation.z = time * 6.283;
    }
    return true;
  };
}

// Both tracks have the same starting line, chequered finish and travel.
function track(b, x, from, to, scale, paint, dark) {
  const g = b.group(b.root, x, 0, .053);
  const h = to - from, cy = (from + to) / 2;
  b.box(g, b.brass, 0, cy, .046, 1.18 * scale, h + 1.439 * scale, .148, .193);
  b.box(g, dark, 0, cy, .129, 1.049 * scale, h + 1.343 * scale, .077, .153);
  for (const side of [-1, 1]) {
    b.box(g, b.ivory, side * .432 * scale, cy, .168, .029, h + .806 * scale, .021);
    for (let i = 1; i <= 8; i++) b.box(g, b.gold, side * .432 * scale, from + h * i / 9, .189, .107, .035, .026);
  }
  const checks = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
    if ((i + j) % 2) checks.push([(i - 3.5) * .107 * scale, to + (j - 1) * .107 * scale, .18]);
  }
  b.instances(g, b.ivory, new T.BoxGeometry(.107 * scale, .107 * scale, .016), checks);
  const trail = b.box(g, paint, 0, from, .177, .201 * scale, 1, .034);
  const car = b.group(g, 0, from, .233);
  car.scale.setScalar(scale);
  for (const side of [-1, 1]) for (const sign of [-1, 1]) {
    b.box(car, b.ink, side * .292, sign * .252, .077, .167, .292, .189, .052);
    b.box(car, dark, side * .292, sign * .252, .136, .133, .293, .132, .035);
  }
  b.box(car, paint, 0, 0, .125, .513, .918, .264, .129, .081);
  b.box(car, b.ivory, 0, .271, .259, .089, .324, .031);
  b.box(car, dark, 0, -.021, .278, .411, .373, .158, .109, .059);
  b.box(car, paint, 0, -.086, .35, .384, .17, .067);
  b.box(car, paint, 0, -.412, .299, .718, .129, .087);
  for (const side of [-1, 1]) b.ball(car, b.ivory, side * .162, .37, .246, .054);
  const finish = b.halo(car, 0, 0, .43, 2.432);
  const star = b.label(g, '★', 0, to - .954 * scale, .221, .8 * scale, .948 * scale, '#ffe471');
  return (p, won) => {
    car.position.y = from + h * p;
    trail.visible = p > 0;
    trail.scale.y = Math.max(.001, h * p);
    trail.position.y = from + h * p / 2;
    star.visible = finish.visible = won;
    finish.material.opacity = .59;
  };
}

function turbo(b, g, dark) {
  b.disk(g, b.bronze, 0, 0, .11, 1.586, .224);
  b.disk(g, dark, 0, 0, .231, 1.486, .135);
  b.ring(g, b.gold, 0, 0, .251, 1.505, .07);
  const rotor = b.group(g, 0, 0, .312);
  for (let i = 0; i < 14; i++) {
    const vane = b.group(rotor);
    vane.rotation.z = i * Math.PI / 7;
    b.box(vane, i % 2 ? b.copper : b.gold, 1.234, 0, 0, .369, .151, .125, .056).rotation.z = .489;
  }
  b.ring(g, b.gold, 0, 0, .304, 1.038, .063);
  b.disk(g, b.brass, 0, 0, .366, .928, .221, .842, 8);
  b.box(g, dark, 0, 0, .48, 1.268, 1.268, .189, .159);
  b.box(g, b.gold, 0, 0, .575, 1.051, 1.051, .222, .117, .079);
  b.label(g, '1', 0, 0, .69, .807, .851);
  const flare = b.halo(g, 0, 0, .789, 4.09);
  return (time, working) => {
    flare.visible = !!working;
    if (working && !reduced()) rotor.rotation.z = -time * 8.2;
    flare.material.opacity = .41;
  };
}

function lanes(b, g, dark) {
  b.box(g, b.brass, 0, 0, .127, 3.057, 3.057, .22, .138);
  b.box(g, dark, 0, 0, .238, 2.942, 2.942, .164, .115);
  const sites = Array.from({ length: 64 }, (_, i) => [(i % 8 - 3.5) * .351, (3.5 - (i >> 3)) * .351, .387]);
  b.instances(g, b.teal, new T.BoxGeometry(.307, .307, .149), sites);
  const cells = b.instances(g, b.finish(0xffffff), new T.BoxGeometry(.218, .218, .179), sites);
  const on = new T.Color(0x15ffcd).multiplyScalar(2.264), off = new T.Color(0x1cb3a6);
  const spark = b.halo(g, 0, 0, .537, 4.287, 0x00ffc3);
  return (parallel, running, count, elapsed) => {
    const active = running && (parallel ? elapsed < 740 : count < 16);
    spark.visible = active;
    spark.position.set(parallel ? 0 : sites[0][0], parallel ? 0 : sites[0][1], .537);
    spark.scale.setScalar(parallel ? 4.287 : 1.66);
    spark.material.opacity = parallel ? Math.max(0, 1 - Math.abs(elapsed - 300) / 440) : .779;
    sites.forEach((_, i) => cells.setColorAt(i, active && (parallel || !i) ? on : off));
    cells.instanceColor.needsUpdate = true;
  };
}

function scoreboard(b, x, y, size, dark) {
  const g = b.group(b.root, x, y, .02);
  g.scale.setScalar(size);
  b.box(g, b.brass, 0, 0, .13, 2.67, 2.477, .226, .216);
  b.box(g, dark, 0, 0, .251, 2.51, 2.322, .134, .153);
  const paint = matrix(b, g, 0, 0, .347, .264);
  const map = canvasMap(384, 320, () => {});
  const sum = b.decal(g, map, 0, 0, .388, 2.363, 1.978);
  const ctx = map.image.getContext('2d');
  const flash = b.halo(g, 0, 0, .481, 4.39, 0xffb914);
  let last;
  return (parallel, count, complete) => {
    flash.visible = complete;
    flash.material.opacity = .281;
    sum.visible = !parallel;
    paint('heart', parallel ? count : 0);
    if (parallel || last === count) return;
    last = count;
    ctx.clearRect(0, 0, 384, 320);
    ctx.fillStyle = '#ffdc6c';
    ctx.textAlign = 'center';
    ctx.font = 'bold 107px Arial, sans-serif';
    ctx.fillText(complete ? '= ' + count : count + ' + 1', 192, 143);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i < count ? '#72f3ca' : '#476a77';
      ctx.fillRect(38 + i % 8 * 39, 190 + (i >> 3) * 39, 32, 32);
    }
    map.needsUpdate = true;
  };
}

export function race(b) {
  const { root, portrait, state } = b;
  b.pitch = portrait ? .212 : .329;
  b.base(portrait ? 7.675 : 11.936, portrait ? 10.192 : 7.734);
  const dark = b.finish(0x142d3a, { metalness: .341 });
  const teal = b.finish(0x10b3a3, { metalness: .286, roughness: .215 });
  const x = portrait ? 2.217 : 3.632, y = portrait ? -.877 : -.935;
  const size = portrait ? .746 : .943;
  const engines = [], screens = [], cars = [];
  for (const side of [-1, 1]) {
    const cx = x * side;
    b.box(root, b.bronze, cx, portrait ? .492 : .017, .072, portrait ? 2.606 : 3.493, portrait ? 7.018 : 6.913, .117, .236);
    b.box(root, dark, cx, portrait ? .492 : .017, .133, portrait ? 2.488 : 3.368, portrait ? 6.888 : 6.803, .085, .197);
    const core = b.group(root, cx, y, .18);
    core.scale.setScalar(size);
    engines.push(side < 0 ? turbo(b, core, dark) : lanes(b, core, dark));
    screens.push(scoreboard(b, cx, portrait ? 2.411 : 1.982, portrait ? .868 : 1.017, dark));
    cars.push(track(b, side * (portrait ? .47 : .945), portrait ? -2.369 : -1.301,
      portrait ? 3.482 : 2.658, portrait ? .68 : 1.071, side < 0 ? b.gold : teal, dark));
    plaque(b, root, side < 0 ? 'CPU' : 'GPU', cx, portrait ? -2.54 : -2.971, .191, 1.834, .724);
  }
  const start = b.group(root, 0, portrait ? -3.883 : -2.888, .034);
  b.box(start, b.bronze, 0, 0, .136, 2.264, 1.331, .279, .482, .121);
  b.box(start, b.gold, 0, 0, .294, 2.158, 1.214, .114, .442);
  const key = b.group(start, 0, 0, .42);
  b.box(key, b.red, 0, 0, 0, 1.97, 1.031, .301, .383, .098);
  b.label(key, document.documentElement.lang === 'en' ? 'Race!' : '开跑', 0, 0, .161, 1.533, .543, '#fffbe0');
  const launch = push(b, 'race', key, 2.257, 1.331, .17);
  b.sync = action => { if (action === 'race') launch(); };
  b.tick = time => {
    const { race, sequence, task } = state;
    const elapsed = sequence ? Math.max(0, time * 1000 - sequence.start) : 0;
    const parallel = task === 'paint';
    engines[0](time, sequence && race.cpu < race.total);
    engines[1](parallel, !!sequence, race.gpu, elapsed);
    ['cpu', 'gpu'].forEach((id, i) => {
      const n = race[id], won = race.winner === id;
      screens[i](parallel, n, n === race.total);
      cars[i](n / race.total, won);
    });
    return !!sequence;
  };
}
