import * as T from '/shared/three/three.module.js';
import { clamp, ease, lerp } from './bench.js';
import { bulb, lightPeg, phase, plaque, push, toggle } from './parts.js';

const C = window.CSCore;

// A cutaway. The front edge of the gate is set back so the thin channel
// immediately below the oxide remains visible from the studio camera.
export function transistor(b) {
  const { root, portrait, state } = b;
  const en = document.documentElement.lang === 'en';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  b.pitch = portrait ? .32 : .45;
  b.base(portrait ? 6.6 : 10.8, portrait ? 8.85 : 6.45);
  const cx = portrait ? 0 : -1.29, cy = portrait ? -.02 : .54;
  const scale = portrait ? .9 : 1.13;
  const die = b.group(root, cx, cy, .02);
  die.scale.setScalar(scale);
  const silicon = b.finish(0x3f6587, { roughness: .22, metalness: .47 });
  const facet = b.finish(0x71b6c3, { roughness: .16, metalness: .5 });
  const silver = b.finish(0xdce4e7, { metalness: .78, roughness: .24, map: b.brass.map });
  const oxide = b.finish(0xe3fbff, { roughness: .18 });
  const well = b.finish(0x195a74, { emissive: 0x007788 });
  const glass = b.finish(0x92e7f7, { transparent: true, opacity: .19, roughness: .14, depthWrite: false });
  b.shade(die, .1, -.08, 0, 9.2, 5.55);
  b.box(die, b.bronze, 0, 0, .10, 5.96, 3.05, .21, .23, .081);
  b.box(die, b.gold, 0, 0, .22, 5.86, 2.96, .13, .18);
  b.box(die, silicon, 0, 0, .47, 5.75, 2.85, .45, .14, .07);
  b.box(die, facet, 0, 0, .642, 5.76, 2.86, .056, .13);
  b.box(die, glass, 0, 0, .81, 5.7, 2.81, .26, .12, .05).castShadow = false;
  const atoms = [];
  for (let j = -3; j <= 3; j++) for (let i = -7; i <= 7; i++) {
    if (j !== -3 || i > -6) atoms.push([i * .368 + .092 * (j % 2), j * .372, .744]);
  }
  b.instances(die, facet, new T.SphereGeometry(.061, 10, 8), atoms);
  b.label(die, 'Si', -2.37, -1.1, .96, .54, .38, '#edfbff');
  for (const side of [-1, 1]) {
    const x = side * 2.01;
    b.box(die, well, x, .04, .826, 1.28, 1.75, .319, .155);
    b.box(die, b.gold, x, .315, 1.01, 1.26, 1.23, .155, .13);
    b.box(die, silver, x, .315, 1.14, 1.21, 1.18, .229, .12, .083);
    b.label(die, side < 0 ? (en ? 'Source' : '源极') : (en ? 'Drain' : '漏极'),
      x, .34, 1.256, 1.02, .386);
    for (const sign of [-1, 1]) b.box(die, b.gold, x + sign * .32, -.34, 1.025, .11, .33, .08);
    b.screw(die, x, .73, 1.255, .072);
    b.disk(die, b.brass, side * 2.73, .46, .909, .126, .36);
    b.screw(die, side * 2.73, .46, 1.09, .092);
  }

  const field = b.finish(0x16bfa9, { metalness: .24, emissive: 0x00d9ac });
  b.box(die, oxide, 0, .125, .98, 2.59, 1.36, .12, .07);
  b.label(die, 'SiO₂', 0, -.354, 1.044, .92, .296);
  b.box(die, field, 0, .35, 1.095, 2.38, .921, .126, .09);
  b.box(die, b.copper, 0, .35, 1.22, 2.24, .817, .21, .109, .061);
  b.box(die, b.gold, 0, .35, 1.329, 2.12, .699, .066, .095);
  b.label(die, en ? 'Gate' : '栅极', 0, .36, 1.368, 1.52, .482);

  const channel = b.finish(0x0f344a, { emissive: 0x00eaff });
  b.box(die, channel, 0, -.677, .904, 3.46, .296, .138, .064);
  const electron = b.finish(0xc5f6ff, { emissive: 0x9cffff, emissiveIntensity: 2.4 });
  const flow = b.group(die, 0, -.676, 1.025);
  const charges = Array.from({ length: 9 }, () => {
    const e = b.group(flow);
    b.ball(e, electron, 0, 0, 0, .081);
    b.halo(e, 0, 0, .04, .66, 0x23faff);
    return e;
  });
  const sparks = Array.from({ length: 8 }, (_, i) => {
    const spark = b.box(flow, electron, 0, 0, 0, .138, .028, .03, .012);
    spark.rotation.z = i * Math.PI / 4;
    return spark;
  });

  const lx = portrait ? 0 : 3.58, ly = portrait ? 2.03 : -.075;
  const lamp = bulb(b, lx, ly, portrait ? .94 : 1.26);
  const sy = portrait ? -2.82 : -1.915;
  const flip = toggle(b, cx, sy, portrait ? 1.41 : 1.24, 'voltage', () => state.voltage);
  b.target('voltage', die, 0, .33, 1.38, 2.4, 1.32);
  const pathX = cx + scale * 2.73, pathY = cy + .46 * scale;
  const terminal = (x, y) => {
    b.disk(root, b.ink, x, y, .09, .205, .162);
    b.disk(root, b.gold, x, y, .198, .168, .117);
    b.screw(root, x, y, .26, .115);
  };
  const tx = cx - (portrait ? 2.28 : 2.97);
  terminal(tx, sy);
  terminal(lx + (portrait ? 2.28 : .05), portrait ? ly : sy);
  b.wire(root, b.copper, [
    [cx - 2.73 * scale, pathY, scale], [tx - .37, pathY, .95], [tx - .46, cy - .22, .34],
    [tx - .39, sy + .38, .155], [tx, sy, .15], [cx, sy, .123],
  ], .066);
  b.wire(root, b.copper, portrait ? [
    [pathX, pathY, scale], [2.75, pathY + .15, .68], [2.72, ly - .3, .184], [2.28, ly, .165], [lx, ly, .1],
  ] : [
    [pathX, pathY, scale], [pathX + .55, pathY, .84], [lx - .58, ly + .15, .145], [lx, ly, .093],
  ], .074);
  b.wire(root, b.copper, portrait ? [
    [cx, sy, .13], [2.25, sy, .11], [2.69, sy + .55, .14], [2.83, .03, .14],
    [2.31, 1.57, .127], [0, ly, .122],
  ] : [[cx, sy, .13], [lx - .7, sy, .142], [lx + .05, sy, .17], [lx, ly, .138]], .054);
  b.wire(die, b.gold, [[.36, (sy - cy) / scale, .115], [.84, -1.65, .35],
    [1.05, -1.37, .978], [1.08, -.37, 1.19], [1.018, .02, 1.23]], .039);
  const lightX = cx + (portrait ? 1.43 : 1.35);
  b.disk(root, b.bronze, lightX, sy, .114, .276, .207);
  const led = lightPeg(b, root, lightX, sy, .215, .252, 0x0cffbf);
  b.box(root, b.bronze, cx - 1.52, sy, .114, 1.1, .562, .219, .135);
  plaque(b, root, '−   +', cx - 1.52, sy, .216, 1.11, .58);
  let power = state.voltage;
  function set(level) {
    power = level;
    channel.emissiveIntensity = level * .67;
    field.emissiveIntensity = level * 1.75;
    well.emissiveIntensity = level * .72;
    flow.visible = level > .3;
    lamp(ease(clamp(1.7 * level - .7, 0, 1)));
    led(level > .4);
  }
  set(power);
  b.sync = action => {
    if (action !== 'voltage') return;
    flip();
    const from = power, to = Number(C.transistor(state.voltage).conducting);
    b.tween('channel', .33, p => set(lerp(from, to, ease(p))));
  };
  b.tick = time => {
    if (!flow.visible) return false;
    charges.forEach((e, i) => {
      const p = ((reduced ? 0 : time * .735) + i / charges.length) % 1;
      e.position.set(-2 + 4 * p, .35 * (2 * p - 1) ** 8, .035 * Math.sin(23 * p));
      e.scale.setScalar(Math.min(1, p * 12, (1 - p) * 12));
    });
    sparks.forEach((spark, i) => {
      const a = spark.rotation.z, p = (time * 3.1 + i * .36) % 1;
      spark.visible = !reduced;
      spark.position.set(1.95 + Math.cos(a) * (.1 + .34 * p), .1 + Math.sin(a) * (.1 + .34 * p), .12 + .26 * p);
      spark.scale.setScalar(1 - p);
    });
    return !reduced;
  };
}

// The high level is a filled amber bead. A blue ring marks the time slot
// of a zero, so even 0000 can be followed all the way to the receiver.
export function signal(b) {
  const { root, portrait, state } = b;
  const en = document.documentElement.lang === 'en';
  b.pitch = portrait ? .22 : .33;
  b.base(portrait ? 6.55 : 10.68, portrait ? 8.65 : 7.12);
  const bank = portrait ? 2.73 : 2.21;
  const gap = portrait ? 1.056 : 1.4;
  const edge = portrait ? 2.69 : 4.52;
  const slate = b.finish(0x193e50, { metalness: .32, roughness: .24 });
  const dark = b.finish(0x10242b);
  const amber = b.finish(0xffb521, { emissive: 0xff9307, emissiveIntensity: .69 });
  const aqua = b.finish(0x38cbee, { emissive: 0x33ddff, emissiveIntensity: .83 });
  const panelWidth = portrait ? 5.41 : 7.51;
  function panel(y, color) {
    b.shade(root, .1, y, .018, panelWidth * 1.59, 3.56);
    b.box(root, b.bronze, 0, y, .114, panelWidth, 1.967, .234, .231, .083);
    b.box(root, b.gold, 0, y, .251, panelWidth - .07, 1.941, .126, .199);
    b.box(root, color, 0, y, .327, panelWidth - .21, 1.803, .157, .15);
    for (const side of [-1, 1]) for (const sign of [-1, 1])
      b.screw(root, side * (panelWidth / 2 - .29), y + sign * .657, .41, .073);
  }
  panel(bank, slate);
  panel(-bank, b.teal);
  const path = b.wire(root, b.copper, [
    [-panelWidth * .35, -bank, .236], [-edge, -bank + .4, .256], [-edge, -.657, .314],
    [-edge + .224, -.094, .34], [-edge * .735, 0, .326], [0, 0, .326],
    [edge * .735, 0, .326], [edge, .25, .335], [edge, bank - .43, .16], [panelWidth * .37, bank, .224],
  ], .089, 94);
  for (const side of [-1, 1]) {
    b.disk(root, b.bronze, edge * side, side * .826, .123, .222, .227);
    b.disk(root, b.ivory, edge * side, side * .826, .263, .155, .108);
    b.ring(root, b.gold, edge * side, side * .826, .325, .143, .044);
  }

  const pitch = portrait ? 1.646 : 2.79;
  const stages = [-1, 0, 1].map((side, i) => {
    const x = side * pitch;
    const g = b.group(root, x, 0, .032);
    g.scale.setScalar(portrait ? .879 : 1.014);
    const glow = b.halo(g, 0, .15, .56, 2.57);
    b.box(g, b.brass, 0, 0, .114, 1.571, 1.621, .244, .159, .074);
    b.box(g, slate, 0, 0, .257, 1.46, 1.52, .15, .137);
    for (const sign of [-1, 1]) {
      b.box(g, b.gold, sign * .567, 0, .384, .311, .536, .137);
      b.screw(g, sign * .579, 0, .461, .084);
    }
    b.box(g, b.ivory, 0, .314, .379, .746, .224, .129);
    const gate = b.box(g, b.copper, 0, .481, .435, .621, .282, .149);
    const channel = b.box(g, dark, 0, 0, .436, .878, .205, .156);
    b.label(g, i + 1, 0, -.454, .341, .492, .483, '#ffffda');
    return (bead, on) => {
      const distance = bead ? Math.abs(bead.position.x - x) : Infinity;
      const lit = distance < pitch * .48 && Math.abs(bead.position.y) < .68;
      gate.material = lit ? (on ? amber : aqua) : b.copper;
      channel.material = lit && on ? amber : dark;
      glow.visible = lit;
      glow.material.color.set(on ? 0xff9311 : 0x00aaff);
      glow.material.opacity = .66 * (1 - clamp(distance / pitch, 0, 1));
    };
  });

  const inputs = C.pulses(state.signal).map(({ weight }, i) => {
    const x = (i - 2) * (portrait ? .913 : 1.32) - (portrait ? .065 : 0);
    const w = portrait ? .77 : 1.088;
    b.label(root, weight, x, -bank + .548, .409, .62, .41, '#ffefbd');
    b.box(root, dark, x, -bank - .17, .417, w + .115, 1.12, .146, .156);
    const cap = b.group(root, x, -bank - .17, .564);
    const key = b.box(cap, b.ivory, 0, 0, 0, w, .991, .289, .141, .075);
    const digit = [0, 1].map(bit => b.label(cap, bit, 0, 0, .148, .573, .786));
    const action = 'pulse:' + weight;
    const strike = push(b, action, cap, w + .134, 1.42, .156);
    const cue = b.halo(root, x, -bank + .464, .549, gap * 1.14);
    let last;
    return (active, animate) => {
      const on = !!(state.signal & weight);
      digit[0].visible = !on;
      digit[1].visible = on;
      key.material = on ? amber : b.ivory;
      cue.visible = active;
      if (animate && last !== on) strike();
      last = on;
    };
  });
  const sx = portrait ? 1.895 : 2.64, sr = portrait ? .492 : .635;
  b.disk(root, b.gold, sx, -bank, .466, sr + .079, .144);
  b.disk(root, dark, sx, -bank, .525, sr + .026, .121);
  const send = b.group(root, sx, -bank, .656);
  b.disk(send, b.red, 0, 0, 0, sr, .311, sr * .927);
  b.ring(send, b.red, 0, 0, .143, sr * .846, .044);
  b.label(send, en ? 'Send' : '发', 0, 0, .168, 1.51 * sr, sr * .93, '#fff8dd');
  const transmit = push(b, 'send', send, sr * 2.18, sr * 2.28, .179);
  const receivers = Array.from({ length: 4 }, (_, i) => {
    const x = (i - 1.5) * gap;
    const peg = lightPeg(b, root, x, bank + .208, .421, portrait ? .409 : .466, 0xffa517);
    const ring = b.ring(root, aqua, x, bank + .208, .524, portrait ? .385 : .439, .031);
    const labels = ['·', '0', '1'].map(ch => b.label(root, ch, x, bank - .508, .412, .528, .535, '#fff8ce'));
    return bit => {
      peg(bit === '1');
      ring.visible = bit === '0';
      labels.forEach((label, i) => { label.visible = i === (bit == null ? 0 : Number(bit) + 1); });
    };
  });

  const bead = b.group(root);
  const one = b.ball(bead, amber, 0, 0, .313, .186);
  const zero = b.ring(bead, aqua, 0, 0, .313, .17, .064);
  const flare = b.halo(bead, 0, 0, .3, 1.6);
  b.sync = action => {
    if (action === 'send') transmit();
    inputs.forEach((input, i) => input(state.sequence?.index === i, action === 'pulse' || action === 'preset'));
    receivers.forEach((set, i) => set(state.received[i]));
  };
  b.sync();
  b.tick = time => {
    const seq = state.sequence;
    bead.visible = !!seq;
    if (seq) {
      const pulse = seq.packets[seq.index];
      path.getPointAt(phase(seq, time), bead.position);
      one.visible = !!pulse.bit;
      zero.visible = !pulse.bit;
      flare.material.color.set(pulse.bit ? 0xff9518 : 0x00bfff);
      flare.material.opacity = pulse.bit ? .97 : .66;
      stages.forEach((gate, i) => gate(bead, pulse.gates[i]));
    } else stages.forEach(gate => gate(null, false));
    return !!seq;
  };
}
