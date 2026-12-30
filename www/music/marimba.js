import { notes, barLength } from './music-core.js';
import { T, box, board, roundedPath, group, cylinder, screw, ring, ball, shade, decal, glow, tau, wake,
  finish, ink, wood, oak, walnut, brass, bronze, texture, spring, impact } from './stage3d.js';
import { reduced } from './ui.js';

export const stains = {
  '-5': '#42a088', '-6': '#548fb9', 1: '#eb6348', 2: '#f39537', 3: '#f4c73b',
  4: '#8fbd58', 5: '#30b69c', 6: '#409ecd', 7: '#7773cb', 8: '#e6688d',
};
// At phone scale this leaves a full 44 CSS pixels of wood per bar.
const span = 9.6;
const barY = 2.265, thickness = .325, headRadius = .35;
const contactY = barY + thickness / 2 + headRadius;
const gripY = 3.4, handleLength = 3;

function mallet(root, side, split) {
  const arm = group(root);
  const shaft = group(arm);
  shaft.rotation.order = 'YXZ';
  const yarn = texture(256, 256, (c, w, h) => {
    c.fillStyle = '#fff9ee';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 24000; i++) {
      c.fillStyle = i % 3 ? '#3c12071a' : '#ffffff55';
      c.fillRect(Math.random() * w, Math.random() * h, 3, 1);
    }
  });
  const felt = finish(side === 1 ? 0x0d7970 : 0xd34732, { map: yarn, roughness: .96 });
  const head = ball(arm, felt, 0, 0, 0, headRadius);
  head.material.bumpMap = yarn;
  head.material.bumpScale = .018;
  const handle = (mat, z, r, length, base) => {
    cylinder(shaft, mat, 0, 0, z, r, length, base).rotation.x = Math.PI / 2;
  };
  handle(oak, 1.59, .098, 2.78, .068);
  handle(walnut, 2.41, .125, 1.07, .115);
  for (const z of [.39, 1.86, 2, 2.82, 2.96]) handle(brass, z, z < 1 ? .108 : .13, z < 1 ? .15 : .054);
  const grip = ball(shaft, walnut, 0, 0, handleLength, .12);
  const rest = side * (split ? 1.38 : 2.12);
  const restZ = split ? .1 : -1.32;
  if (split) shaft.scale.setScalar(.46);
  return {
    x: rest, z: restZ,
    pose(now, still) {
      const t = this.elapsed?.(now) ?? 10;
      // The sound, head contact and initial bar velocity share t = 0.
      const amount = still || t < 0 ? 0 : 1 - spring(t - .055, 12, 9);
      const rebound = .68 * Math.sin(Math.min(Math.PI, Math.max(0, t) * 18));
      arm.position.set(rest + (this.x - rest) * amount,
        3.12 + amount * (contactY - 3.12 + rebound),
        restZ + amount * (this.z - restZ));
      // Pivot at the player's grip so the head can rebound without lifting
      // the entire handle out of the frame on the outermost notes.
      shaft.rotation.x = Math.asin((arm.position.y - gripY) / (handleLength * shaft.scale.z));
      shaft.rotation.y = side * ((split ? 1.82 : 2.13) + amount * (.35 + this.x * side * .15));
    },
    tip: arm, grip,
  };
}

function ruler(root, degrees) {
  const rail = group(root, 0, .53, 2.59);
  rail.rotation.x = .28;
  box(rail, walnut, 9.98, .32, .94, 0, 0, 0, .1);
  box(rail, oak, 9.88, .22, .9, 0, .11, 0, .075);
  box(rail, brass, 9.62, .05, .699, 0, .222, 0, .023);
  const map = texture(2048, 160, (c, w, h) => {
    c.textAlign = 'center';
    c.fillStyle = '#613711';
    const cell = w / degrees.length;
    degrees.forEach((note, i) => {
      const cx = cell * (i + .5);
      c.font = 'bold 57px Georgia, serif';
      c.fillText(notes[note].ratio.join(':'), cx, 72);
      c.font = 'bold 42px system-ui, sans-serif';
      c.fillText(Math.round(100 * barLength(note)) + '%', cx, 125);
      for (let j = 0; j < 10; j++) {
        const x = (i + j / 10) * cell;
        const len = j % 5 === 0 ? 22 : 10;
        c.fillRect(x, 0, 3, len);
        c.fillRect(x, h - len, 3, len);
      }
    });
  });
  decal(rail, map, span, .68, 0, .252, 0);
  for (const x of [-4.68, 4.68]) screw(rail, x, .25, 0, .072);
}

function stand(root, degrees, length) {
  shade(root, 13.4, 6.8, .05, .003, .52, .43);
  for (const side of [-1, 1]) {
    const x = side * 4.75;
    box(root, walnut, .57, .28, 5.18, x, .24, .34, .123);
    box(root, brass, .54, .061, 5.07, x, .37, .34, .03);
    box(root, oak, .5, .24, 5, x, .51, .34, .088);
    for (const z of [-1.78, 2.16]) {
      cylinder(root, bronze, x, .084, z, .28, .165);
      shade(root, 1.52, 1.41, x, .008, z, .76);
    }
    const end = length(side === -1 ? degrees[0] : degrees.at(-1));
    const depth = .54 * end + .77;
    box(root, oak, .45, .45, depth, x, 1.875, 0, .103);
    box(root, walnut, .47, .095, depth, x, 1.7, 0, .043);
    for (const s of [-1, 1]) {
      const z = s * end * .27;
      cylinder(root, walnut, x, 1.13, z, .19, 1.18, .22);
      for (const y of [.65, .77, 1.55]) cylinder(root, brass, x, y, z, .245, .075);
      screw(root, x + side * .135, 2.113, z, .09);
    }
  }
  for (const s of [-1, 1]) {
    const a = length(degrees[0]) * .27 * s, b = length(degrees.at(-1)) * .27 * s;
    const beam = group(root, 0, 1.9, (a + b) * .5);
    beam.rotation.y = Math.atan((a - b) / 8.15);
    box(beam, walnut, 9.42, .344, .42, 0, 0, 0, .087);
    box(beam, oak, 9.43, .16, .444, 0, .02, 0);
    box(beam, brass, 9.32, .064, .364, 0, .19, 0, .025);
  }
  ruler(root, degrees);
}

export function marimba(degrees, strike, split = false) {
  const root = new T.Group();
  const targets = {};
  // On the narrowest phones mirror the two rows of keys on a single
  // shortened frame. Both banks use the same physical length scale.
  const width = split ? 1.53 : span / degrees.length;
  const gap = degrees.length === 8 && !split ? .016 : .036;
  const length = note => 5.34 * barLength(note);
  const arms = [-1, 1].map(side => mallet(root, side, split));
  const frame = group(root);
  stand(frame, degrees, length);
  const bars = degrees.map((note, i) => {
    const len = split ? 1.98 * barLength(note) / barLength(degrees[0]) : length(note);
    const x = split ? (i % 4 - 1.5) * width : (i + .5) * width - span / 2;
    const z = split ? (i < 4 ? -1.08 : .99) : 0;
    // Keep the longer bass bars' resonators behind the markings on the front rail.
    const tube = group(root, x, 1.944, z + Math.min(len, length(1)) * .367);
    const depth = 1.55 * barLength(note) ** 2 / barLength(degrees[0]) ** 2;
    cylinder(tube, brass, 0, -depth / 2, 0, .32, depth);
    for (const dy of [-.07, -depth + .082]) {
      cylinder(tube, bronze, 0, dy, 0, .333, .07);
      ring(tube, brass, 0, dy, 0, .33, .024);
    }

    const assembly = group(root, x, barY, z);
    const mat = wood(stains[note]);
    mat.roughness = .38;
    const slat = box(assembly, mat, len, thickness, width - gap, 0, 0, 0, .105);
    slat.rotation.y = Math.PI / 2;
    targets[note] = slat;
    for (const z of [-.277 * len, .277 * len]) {
      cylinder(assembly, walnut, 0, .169, z, .124, .03);
      screw(assembly, 0, .185, z, .091);
    }
    const map = texture(256, 173, (c, w, h) => {
      c.textAlign = 'center';
      c.font = 'bold 118px Georgia,serif';
      c.fillStyle = '#fffcdb86';
      c.fillText(notes[note].name, w / 2, h * .75 + 4);
      c.fillStyle = '#472816';
      c.fillText(notes[note].name, w / 2, h * .75);
    });
    decal(assembly, map, .88, split ? .56 : .81, 0, .166, split ? 0 : .14);
    const bright = ink(0xfff6a6);
    bright.transparent = true;
    bright.depthWrite = false;
    const strikeZ = split ? z : .18;
    const pulse = ring(root, bright, x, 2.5, strikeZ, .5, .027);
    const halo = glow(root, 0xffbb29, x, 2.56, strikeZ, 2.6);
    return { note, assembly, mat, pulse, halo, len, x, z, strikeZ };
  });
  const marker = ring(root, ink(0xfff6ac), 0, 2.473, 0, .192, .028);
  let next = 0, cued;
  return {
    root, targets, split,
    view(aspect) {
      if (split) {
        frame.scale.set(.64, 1, .79);
        return { w: 6.89, h: 5.96, tilt: 1.28, y: 1.65, z: .17 };
      }
      const compact = aspect < 1.45;
      // Tuck the supports under the end bars without narrowing the playing surface.
      frame.scale.x = compact ? .955 : 1;
      return { w: compact ? 10.08 : 11.2, h: compact ? 7.52 : 7.65, tilt: compact ? .885 : .702, turn: compact ? 0 : -.1, y: 1.81, z: -.16 };
    },
    touch(key, finger) { strike(Number(key), finger); },
    pick2D(x, y) {
      for (const { note, rect } of bars) {
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return String(note);
      }
    },
    cue(note) {
      cued = bars.find(item => item.note === note);
      marker.visible = !!cued;
      if (cued) marker.position.set(cued.x, 2.481, cued.z - .277 * cued.len);
      wake();
    },
    hit(note, onset) {
      const bar = bars.find(item => item.note === note);
      const arm = arms[next];
      next = 1 - next;
      arm.elapsed = bar.elapsed = impact(onset);
      arm.x = bar.x;
      arm.z = bar.strikeZ;
      wake();
      if (reduced.matches) setTimeout(wake, 230);
    },
    pose(now, still) {
      let active = false;
      for (const arm of arms) arm.pose(now, still);
      for (const bar of bars) {
        const t = bar.elapsed?.(now) ?? 10;
        const dip = still || t < 0 ? 0 : Math.exp(-10 * t) * Math.sin(36 * t);
        const strength = t < 0 ? 0 : still ? Number(t < .22) : Math.max(0, 1 - t / .54);
        bar.assembly.position.y = barY - .212 * dip;
        bar.assembly.rotation.x = .037 * dip;
        bar.mat.emissive.setHex(0xff9417).multiplyScalar(strength * .62);
        bar.halo.visible = bar.pulse.visible = strength > 0;
        bar.halo.material.opacity = .68 * strength;
        bar.pulse.position.y = 2.5 + (still ? 0 : t * 1.39);
        bar.pulse.scale.setScalar(still ? .75 : .33 + 2.45 * t);
        bar.pulse.material.opacity = strength;
        active ||= t < .82;
      }
      return active;
    },
    paint(c, points, project) {
      const [left, base] = project(-5, .35, 2.5 * frame.scale.z);
      const unit = (project(5, .35, 2.5 * frame.scale.z)[0] - left) / 10;
      function slab(x, y, w, h, color) {
        c.fillStyle = color;
        roundedPath(c, x, y, w, h, 5);
        c.fill();
      }
      const frameWidth = 10 * unit * frame.scale.x;
      const frameLeft = left + (10 * unit - frameWidth) / 2;
      board(c, frameLeft, points[1][1] - unit, frameWidth, base - points[1][1] + unit, '#925127');
      board(c, frameLeft, base - .34 * unit, frameWidth, .62 * unit, '#ffd681');
      for (const [index, bar] of bars.entries()) {
        const { note, len, pulse } = bar;
        const [x, y] = points[note];
        const h = len * unit * (split ? .95 : .73), w = (width - gap) * unit;
        bar.rect = { x: x - w / 2, y: y - h / 2, w, h };
        const metal = c.createLinearGradient(x - unit * .27, y, x + unit * .27, y);
        ['#b87a36','#ffe397','#db9738','#9c561f','#f1c163'].forEach((color, j) => metal.addColorStop(j / 4, color));
        slab(x - unit * .27, y, unit * .54, base - .43 * unit - y, metal);
        slab(bar.rect.x, bar.rect.y + 5, w, h, '#6a351c');
        board(c, bar.rect.x, bar.rect.y, w, h, pulse.visible ? '#ffe696' : stains[note]);
        if (bar === cued) {
          roundedPath(c, bar.rect.x + 3, bar.rect.y + 3, w - 6, h - 6, 5);
          c.lineWidth = 4;
          c.strokeStyle = '#fff7b3';
          c.stroke();
        }
        c.fillStyle = '#38200d';
        c.textAlign = 'center';
        c.font = 'bold ' + unit * .4 + 'px Georgia,serif';
        c.fillText(notes[note].name, x, y + .14 * unit);
        c.fillStyle = '#fff5b2';
        for (const k of [-1,1]) {
          c.beginPath();
          c.arc(x,y + k * h * .3,.09 * unit,0,tau);
          c.fill();
        }
        c.fillStyle = '#4f2e13';
        c.font = 'bold ' + unit * .34 + 'px Georgia,serif';
        const labelX = split ? frameLeft + frameWidth * (index + .5) / bars.length : x;
        c.fillText(notes[note].ratio.join(':'), labelX, base + .077 * unit);
      }
      for (const [i, arm] of arms.entries()) {
        const [x, y] = project(...arm.tip.position.toArray());
        const end = arm.grip.getWorldPosition(new T.Vector3());
        c.lineCap = 'round';
        c.strokeStyle = '#a15a25';
        c.lineWidth = .21 * unit;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(...project(end.x, end.y, end.z));
        c.stroke();
        c.fillStyle = i ? '#18796a' : '#b33f2a';
        c.beginPath();
        c.arc(x, y, unit * .36, 0, tau);
        c.fill();
      }
    },
  };
}
