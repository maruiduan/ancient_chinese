import { DO, frequency, notes, scales, sample } from './music-core.js';
import { reduced } from './ui.js';
import { T, group, board, mesh, box, cylinder, screw, ball, ring, shade, decal, texture, glow,
  ink, finish, brass, bronze, walnut, spruce, oak, enamel, tau, wake, spring, seconds, touchRadius } from './stage3d.js';

const nut = -4.1, span = 8.2, stringY = 1.65, stringZ = 1;
const notches = scales.major.map(note => DO / frequency(note));
const xAt = fraction => nut + span * fraction;
const soot = finish(0x412011);
const coral = 0xb4442c, turquoise = 0x057a78;

function soundhole(root) {
  const hole = group(root, -2.21, 1.192, .91);
  cylinder(hole, soot, 0, 0, 0, .822, .024, .822, 64);
  const roses = texture(512, 512, (c, w) => {
    c.translate(w / 2, w / 2);
    const g = c.createRadialGradient(6, 30, 0, 0, 0, 246);
    g.addColorStop(0, '#442619');
    g.addColorStop(.74, '#24140b');
    g.addColorStop(.75, '#8d4d20');
    g.addColorStop(.795, '#401b08');
    g.addColorStop(.8, '#fad37a');
    g.addColorStop(.84, '#fbdeb0');
    g.addColorStop(.85, '#19504d');
    g.addColorStop(1, '#183935');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 250, 0, tau);
    c.fill();
    for (let i = 0; i < 36; i++) {
      c.rotate(tau / 36);
      c.fillStyle = i % 2 ? '#f4b348' : '#ffefd7';
      c.beginPath();
      c.moveTo(0, 209);
      c.lineTo(14, 226);
      c.lineTo(0, 242);
      c.lineTo(-14, 226);
      c.fill();
    }
  });
  decal(hole, roses, 2.34, 2.34, 0, .036, 0);
  for (const r of [.86, 1.13, 1.195]) ring(hole, r === 1.13 ? brass : walnut, 0, .021, 0, r, .024);
  const light = glow(hole, 0xffb431, 0, .16, 0, 2.42);
  light.visible = false;
  return light;
}

function soundbox(root) {
  shade(root, 14.6, 6.58, .08, .006, 1.12, .68);
  for (const x of [-4.46, 4.46]) for (const z of [-.37, 2.38]) {
    cylinder(root, bronze, x, .162, z, .24, .26, .295);
    ring(root, brass, x, .104, z, .266, .042);
    shade(root, 2.5, 2, x, .009, z, .63);
  }
  box(root, walnut, 10.64, .28, 3.91, 0, .354, 1, .123);
  box(root, brass, 10.54, .077, 3.81, 0, .506, 1);
  box(root, walnut, 10.48, .464, 3.757, 0, .758, 1, .138);
  box(root, brass, 10.58, .076, 3.858, 0, .964, 1);
  box(root, oak, 10.68, .2, 3.93, 0, 1.074, 1, .085);
  box(root, walnut, 10.38, .048, 3.66, 0, 1.166, 1);
  box(root, spruce, 10.28, .044, 3.55, 0, 1.178, 1);
  const light = soundhole(root);
  for (const x of [-4.82, 4.82]) {
    for (const z of [-.44, 2.46]) screw(root, x, 1.212, z, .087);
  }
  box(root, walnut, .322, .426, 1.53, nut, 1.363, stringZ, .104);
  box(root, brass, .18, .122, 1.58, nut, 1.581, stringZ);
  for (const x of [-4.77, 4.81]) {
    cylinder(root, bronze, x, 1.302, 1, .31, .259);
    cylinder(root, brass, x, 1.56, 1, .16, .442);
    for (const y of [1.49, 1.57, 1.65]) ring(root, spruce, x, y, 1, .162, .027);
  }
  screw(root, -4.77, 1.786, 1, .194);
  const peg = group(root, 4.81, 1.813, 1);
  box(peg, enamel, .342, .31, 1.267, 0, .115, 0, .131);
  box(peg, brass, .362, .126, .51, 0, .232, 0);
  screw(peg, 0, .305, 0, .095);
  box(root, brass, .74, .033, .036, -4.434, stringY, 1);
  // Two rows of engraved fractions leave space for the nearest high notes.
  box(root, walnut, 4.87, .092, 1.124, 2.066, 1.206, 2.024);
  box(root, brass, 4.76, .051, 1.02, 2.066, 1.269, 2.024);
  const gauge = texture(1536, 334, (c, w, h) => {
    c.fillStyle = '#523014';
    notches.forEach((f, i) => {
      const x = (xAt(f) - 2.066) * w / 4.76 + w / 2;
      c.fillRect(x - 3, 0, 6, i % 2 ? 158 : 50);
    });
    for (let i = 0; i < 60; i++) c.fillRect((.315 + 4.1 * i / 60) * w / 4.76, h - 36, 3, 36);
  });
  decal(root, gauge, 4.76, 1.02, 2.066, 1.304, 2.024);
  const labels = decal(root, texture(1536, 334, (c, w) => {
    c.fillStyle = '#392719';
    c.font = 'bold 95px Georgia,serif';
    c.textAlign = 'center';
    notches.forEach((f, i) => {
      const x = (xAt(f) - 2.066) * w / 4.76 + w / 2;
      const [n, d] = notes[scales.major[i]].ratio;
      c.fillText(d + '/' + n, x, i % 2 ? 264 : 146);
    });
  }), 4.76, 1.02, 2.066, 1.305, 2.024);
  for (const z of [.42, 1.49]) box(root, bronze, 4.64, .112, .1, 2.048, 1.263, z);
  return { peg, light, labels };
}

function bridgeFret(root) {
  const bridge = group(root, xAt(1), stringY, stringZ);
  box(bridge, bronze, .53, .21, 1.465, 0, -.285, -.14, .067);
  box(bridge, brass, .354, .353, 1.445, 0, -.194, -.14, .072);
  box(bridge, brass, .14, .06, 1.47, 0, -.004, -.14, .029);
  cylinder(bridge, brass, 0, .02, -.633, .199, .22, .241);
  const grip = ball(bridge, enamel, 0, .252, -.633, .29, .243);
  ring(bridge, brass, 0, .234, -.633, .284, .024);
  screw(bridge, 0, .488, -.633, .085);
  const cursor = mesh(bridge, new T.ConeGeometry(.139, .27, 3), ink(0xb3331d), 0, -.309, .623);
  cursor.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const arrow = mesh(bridge, new T.ConeGeometry(.104, .175, 3), ink(0x954926), side * .442, .19, -.647);
    arrow.rotation.z = -side * Math.PI / 2;
  }
  return { bridge, grip };
}

// Each strip reuses a single vertex buffer, including the translucent area
// under the curve. Its two sides follow the sample and its local tangent.
function ribbon(root, color, thickness, count, opacity = 1, area = false, dashed = false) {
  const geo = new T.PlaneGeometry(1, 1, count, 1);
  // Each sample interval has two triangles. Leave gaps in the B trace.
  if (dashed) geo.setIndex(Array.from(geo.index.array).filter((_, i) => Math.floor(i / 6) % 15 < 10));
  const mat = new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: opacity !== 1,
    opacity, depthWrite: opacity === 1 });
  const strip = mesh(root, geo, mat);
  strip.frustumCulled = false;
  const pos = geo.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  return (x, y, z, length, values) => {
    strip.visible = !!values;
    if (!values) return;
    for (let i = 0; i <= count; i++) {
      const u = x + length * i / count;
      const v = y + values[i];
      const grad = (values[Math.min(count, i + 1)] - values[Math.max(0, i - 1)]) * count / (2 * length);
      const dy = thickness / Math.hypot(1, grad), dx = -grad * dy;
      pos.setXYZ(i, u + dx, v + dy, z);
      pos.setXYZ(i + count + 1, u - dx, area ? y : v - dy, z);
    }
    pos.needsUpdate = true;
  };
}

const traceSteps = 540, stringSteps = 144;
function waveTank(root) {
  const grid = texture(1280, 288, (c, w, h) => {
    c.strokeStyle = '#a1683340';
    c.lineWidth = 2;
    for (let i = 0; i <= 16; i++) {
      c.beginPath();
      c.moveTo(i * w / 16, 18);
      c.lineTo(i * w / 16, h - 18);
      c.stroke();
    }
    c.strokeStyle = '#78421599';
    c.setLineDash([10, 8]);
    c.beginPath();
    c.moveTo(0, h / 2);
    c.lineTo(w, h / 2);
    c.stroke();
  });
  const board = decal(root, grid, 9.46, 2.82, 0, 0, -.38);
  board.rotation.x = 0;
  const first = ribbon(root, coral, .031, traceSteps);
  const second = ribbon(root, turquoise, .031, traceSteps, 1, false, true);
  const sum = ribbon(root, 0x444a99, .052, traceSteps);
  const area = ribbon(root, 0x746dd8, .001, traceSteps, .18, true);
  return (values, y, compare) => {
    board.position.y = y;
    board.scale.y = y > 4 ? 1.5 : 1;
    first(-4.73, y, -.34, 9.46, values[0]);
    second(-4.73, y, -.325, 9.46, compare && values[1]);
    sum(-4.73, y, -.31, 9.46, compare && values[2]);
    area(-4.73, y, -.36, 9.46, compare && values[2]);
  };
}

export function monochord(change, pluck) {
  const root = new T.Group();
  const { peg, light, labels } = soundbox(root);
  const { bridge, grip } = bridgeFret(root);
  const tank = waveTank(root);
  const wire = ribbon(root, 0xfffbcd, .023, stringSteps);
  const outline = ribbon(root, 0x6c3411, .054, stringSteps);
  const envelope = ribbon(root, 0x009e92, .001, stringSteps, .36, true);
  const standing = ribbon(root, 0x05796a, .032, stringSteps);
  const shimmer = ribbon(root, 0x39eac9, .098, stringSteps, .29);
  const tail = box(root, bronze, 1, .032, .035, 0, stringY, stringZ, 0);
  const targets = { bridge: grip };
  // A transparent picking volume follows the string as the bridge travels.
  const pick = new T.MeshBasicMaterial({ visible: false });
  targets.string = box(root, pick, 1, .85, .92, 0, stringY, stringZ, 0);
  targets.fret = box(bridge, pick, .49, .45, 1.58, 0, -.19, -.095, 0);
  const nodes = Array.from({ length: 4 }, () => {
    const node = group(root, 0, stringY, stringZ);
    ball(node, ink(0xfff8b1), 0, 0, 0, .098);
    ring(node, brass, 0, 0, 0, .12, .023).rotation.x = -.62;
    glow(node, 0xffc035, 0, 0, 0, .58);
    return node;
  });
  const values = [0, 1, 2].map(() => new Float32Array(traceSteps + 1));
  const vibration = new Float32Array(stringSteps + 1);
  const lobes = new Float32Array(stringSteps + 1);
  let pair, mode, length = 1, target = 1, from = 1;
  let moved = -10, started = -10, playing = false, traceY, scale, paintedBridge;
  let highlightTimer;
  function clearHighlight() {
    clearTimeout(highlightTimer);
    light.visible = false;
  }
  // The physical picking volume shrinks with the instrument. Measure the
  // distance to the wire's projected segments in CSS pixels in either view.
  function nearString(x, y, project) {
    const [left, top] = project(nut, stringY, stringZ);
    const [right, bottom] = project(xAt(length), stringY, stringZ);
    const rise = project(nut, stringY + 1, stringZ)[1] - top;
    const dx = (right - left) / stringSteps;
    let u = left, v = top;
    for (let i = 1; i <= stringSteps; i++) {
      const next = top + (bottom - top) * i / stringSteps + rise * vibration[i];
      const dy = next - v;
      const t = T.MathUtils.clamp(((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy), 0, 1);
      if (Math.hypot(x - u - t * dx, y - v - t * dy) <= touchRadius + 1) return true;
      u += dx;
      v = next;
    }
    return false;
  }
  return {
    root, targets, drag: true,
    view(aspect, width) {
      const compact = aspect < 1.35;
      scale = compact ? .93 : .59;
      traceY = compact ? 4.98 : 3.96;
      const view = { w: 11.66, h: 7.06, tilt: compact ? .762 : .628, y: compact ? 1.84 : 1.4 };
      // Keep just the graduations on smaller instruments. The full set
      // of fractions is also printed on the length buttons below.
      labels.visible = Math.min(width / view.w, width / aspect / view.h) >= 54;
      return view;
    },
    cursor(key) { return key === 'string' ? 'pointer' : key ? 'ew-resize' : ''; },
    priority(x, y, { bridge: [gx, gy], fret: [fx, fy] }, ray, fallback, project) {
      // Include every part of the moving bridge (both arrows, grip, foot
      // and pointer) before testing the overlapping string volume.
      if (!fallback && ray.intersectObject(bridge, true).length) return 'bridge';
      const bottom = fallback ? gy + paintedBridge.height : fy;
      const center = fallback ? gx : (gx + fx) / 2;
      const v = Math.max(gy, Math.min(bottom, y));
      if (Math.hypot(x - center, y - v) <= 26 ||
          (fallback && Math.hypot(x - gx, y - gy) <= paintedBridge.radius)) return 'bridge';
      if (nearString(x, y, project)) return 'string';
    },
    rebase(stroke, x, project) {
      if (stroke.first === 'string') return;
      stroke.cursor = 'grabbing';
      stroke.x = x;
      stroke.initial = target;
      stroke.pixels = project(xAt(1), stringY, stringZ)[0] - project(nut, stringY, stringZ)[0];
    },
    touch(key, stroke, x) {
      if (stroke.first === 'string') {
        if (!stroke.last) pluck(stroke.pointerId);
        return;
      }
      if (!stroke.dragging && Math.abs(x - stroke.x) <= 6) return;
      stroke.dragging = true;
      const fraction = stroke.initial + (x - stroke.x) / stroke.pixels;
      const closest = notches.reduce((a, b) => Math.abs(a - fraction) < Math.abs(b - fraction) ? a : b);
      if (Math.abs(closest - target) > .0001) change(notches.indexOf(closest) + 1, stroke.pointerId);
    },
    tune(next, harmonic) {
      mode = harmonic;
      pair = next;
      if (DO / pair.hzA !== target) {
        from = length;
        target = DO / pair.hzA;
        moved = seconds();
      }
      wake();
    },
    excite(sustain) {
      playing = sustain;
      started = seconds();
      clearHighlight();
      // A stationary flash acknowledges even a silent pluck. Repeated
      // plucks extend the same light without starting an animation loop.
      if (!sustain && reduced.matches) {
        light.visible = true;
        highlightTimer = setTimeout(() => {
          light.visible = false;
          wake();
        }, 300);
      }
      wake();
    },
    stop() {
      clearHighlight();
      playing = false;
      started = -10;
      wake();
    },
    pose(now, still) {
      const t = now - started, slide = now - moved;
      length = still || slide > .44 ? target : from + (target - from) * spring(slide, 34, 20);
      const x = xAt(length);
      bridge.position.x = x;
      peg.rotation.y = (1 - length) * 7 - .44;
      tail.position.x = (4.81 + x) / 2;
      tail.scale.x = 4.81 - x;
      targets.string.position.x = (x + nut) / 2;
      targets.string.scale.x = span * length - .45;
      const energy = still ? 0 : playing ? 1 : t < 2.1 ? Math.exp(-1.8 * t) : 0;
      // Slow the audio clock for the eye. The spatial sine has exactly
      // mode half-wavelengths between the fixed nut and the sliding bridge.
      const phase = energy ? t * mode / 124 : 0;
      const amplitude = Math.cos(tau * phase * pair.hzA);
      for (let i = 0; i <= stringSteps; i++) {
        const wave = Math.sin(Math.PI * mode * i / stringSteps);
        vibration[i] = .26 * wave * amplitude * energy;
        // Even the .098-wide glow clears the 1.20 soundboard at the trough.
        lobes[i] = .30 * wave * (1 - energy + energy * amplitude);
      }
      outline(nut, stringY, stringZ - .011, x - nut, vibration);
      wire(nut, stringY, stringZ + .008, x - nut, vibration);
      standing(nut, stringY, stringZ, x - nut, lobes);
      shimmer(nut, stringY, stringZ - .015, x - nut, lobes);
      envelope(nut, stringY, stringZ, x - nut, lobes);
      nodes.forEach((node, i) => {
        node.visible = i <= mode;
        node.position.x = nut + i * (x - nut) / mode;
      });
      for (let i = 0; i <= traceSteps; i++) {
        const [a, b, sum] = sample(pair, phase + pair.period * i / traceSteps);
        values[0][i] = scale * a;
        values[1][i] = scale * b;
        values[2][i] = scale * sum;
      }
      tank(values, traceY, pair.hzB > 0);
      return playing || t < 2.1 || slide < .44;
    },
    paint(c, handles, project) {
      const [left, top] = project(-5.32, 1.1, -.86);
      const [right, bottom] = project(5.32, .42, 2.91);
      const unit = (right - left) / 10.64;
      board(c, left, top, right - left, bottom - top, '#684932');
      board(c, left + 2, top + 2, right - left - 4, bottom - top - 10, '#e4cca4');
      for (const f of notches) {
        const [u] = project(xAt(f), 1.3, 2);
        c.fillStyle = '#7d421e';
        c.fillRect(u, bottom - .8 * unit, 2, .36 * unit);
      }
      c.beginPath();
      c.ellipse(left + unit * 3.16, (top + bottom) / 2, unit, unit * .72, 0, 0, tau);
      c.fillStyle = light.visible ? '#ffbf42' : '#4c270f';
      c.fill();
      c.strokeStyle = '#ad671b';
      c.lineWidth = 5;
      c.stroke();
      const [x, y] = handles.bridge;
      paintedBridge = { height: unit * 1.7, radius: .28 * unit };
      c.fillStyle = '#9e531a';
      c.fillRect(x - 6, y, 12, paintedBridge.height);
      c.fillStyle = '#0e7463';
      c.beginPath();
      c.arc(x, y, paintedBridge.radius, 0, tau);
      c.fill();
      function trace(samples, width, start, height, z, color, weight = 3) {
        c.beginPath();
        c.strokeStyle = color;
        c.lineWidth = weight;
        samples.forEach((v, i) => c.lineTo(...project(start + width * i / (samples.length - 1), height + v, z)));
        c.stroke();
      }
      trace(lobes, span * length, nut, stringY, stringZ, '#117f75');
      trace(vibration, span * length, nut, stringY, stringZ, '#fff5da');
      for (const node of nodes) if (node.visible) {
        c.beginPath();
        c.arc(...project(...node.position.toArray()), .109 * unit, 0, tau);
        c.fillStyle = '#fff5aa';
        c.fill();
      }
      trace(values[0], 9.46, -4.73, traceY, -.3, '#b4442c', 2);
      if (pair.hzB) {
        c.setLineDash([7, 4]);
        trace(values[1], 9.46, -4.73, traceY, -.3, '#057a78', 2);
        c.setLineDash([]);
        trace(values[2], 9.46, -4.73, traceY, -.3, '#444a99', 4);
      }
    },
  };
}
