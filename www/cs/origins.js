import * as T from '/shared/three/three.module.js';
import { canvasMap, clamp, ease, lerp, spring } from './bench.js';
import { counter, gear, lightPeg, plaque } from './parts.js';

const C = window.CSCore;

export function abacus(b) {
  const { root, portrait, state } = b;
  const w = portrait ? 7.1 : 12.4;
  b.pitch = portrait ? .17 : .27;
  b.base(w, 8.82);
  // Recess the rods into a light beech bed under the walnut rails.
  const bed = b.finish(0xffdda5, { map: b.walnut.map, roughness: .68 });
  b.box(root, b.edge, 0, 0, .03, w - 1.04, 7.49, .1, .18);
  b.box(root, bed, 0, 0, .066, w - 1.24, 7.3, .08, .12);
  for (const side of [-1, 1]) {
    b.box(root, b.walnut, side * (w / 2 - .38), 0, .18, .53, 7.95, .44, .1, .08);
    b.box(root, b.walnut, 0, side * 3.96, .18, w - .24, .72, .56, .18, .095);
    for (const sign of [-1, 1]) b.screw(root, sign * (w / 2 - .39), side * 3.96, .468, .113);
  }
  const beam = 1.02;
  b.box(root, b.walnut, 0, beam, .36, w - .44, .77, .71, .089, .07);
  b.box(root, b.brass, 0, beam, .724, w - .59, .048, .022);
  const red = b.finish(0xd34624, { map: b.cherry.map, roughness: .28 });
  const amber = b.finish(0xf3a031, { map: b.cherry.map, roughness: .29 });
  const jade = b.finish(0x16847a, { map: b.cherry.map, roughness: .27 });
  const rods = state.digits.map((_, rod) => {
    const x = (rod - 1.5) * (w - 1.21) / 4;
    const rail = b.disk(root, b.brass, x, 0, .49, .084, 7.49);
    rail.rotation.x = 0;
    for (const y of [-3.55, .59, 1.46, 3.56]) b.disk(root, b.bronze, x, y, .49, .138, .16).rotation.x = 0;
    plaque(b, root, 10 ** (3 - rod), x, 3.96, .472, portrait ? 1.15 : 1.54, .53);
    const display = counter(b, x, beam, .735, .61, 1, state.digits[rod]);
    const parts = [];
    function location(bead, digit) {
      if (!bead) return digit >= 5 ? 1.83 : 3.14;
      return (bead <= digit % 5 ? .184 : -1.019) - .705 * (bead - 1);
    }
    function slideTo(digit, fraction = 1, origins) {
      parts.forEach((part, j) => {
        const y = location(j, digit);
        part.position.y = origins ? lerp(origins[j], y, fraction) : y;
      });
    }
    function settle() {
      const positions = parts.map(p => p.position.y);
      const digit = state.digits[rod];
      b.tween(parts, .22, p => slideTo(digit, 1 - (1 - p) ** 2, positions));
      display(digit);
    }
    for (let j = 0; j < 5; j++) {
      const bead = b.group(root, x, location(j, state.digits[rod]), .49);
      parts.push(bead);
      const width = portrait ? .636 : 1;
      const turned = b.shared('bead', () => new T.LatheGeometry(
        [[.12, -.331], [.49, -.331], [.66, -.29], [.93, -.155], [1, -.05], [1, .05],
          [.93, .155], [.66, .29], [.49, .331], [.12, .331]].map(([r, y]) => new T.Vector2(r * width, y)), 40));
      const mat = j === 0 ? red : rod % 2 ? amber : jade;
      b.mesh(bead, turned, mat, 0, 0, 0).scale.z = .34 / width;
      const band = b.ring(bead, b.gold, 0, 0, 0, width, .017);
      band.rotation.x = Math.PI / 2;
      band.scale.y = .34 / width;
      const action = 'bead:' + (5 * rod + j);
      let start, initial;
      b.target(action, bead, 0, 0, .3, 2.12 * width, .704, {
        cursor: 'ns-resize',
        start({ local }) {
          b.motions.delete(parts);
          start = local.y;
          initial = parts.map(p => p.position.y);
        },
        drag({ local }) {
          const delta = local.y - start;
          const next = C.slideBead(state.digits, rod, j, j ? delta > 0 : delta < 0);
          if (next[rod] !== state.digits[rod]) {
            slideTo(next[rod], clamp(Math.abs(delta) / (j ? 1.203 : 1.31), 0, 1), initial);
          } else slideTo(state.digits[rod]);
        },
        end({ dy, moved }, cancel) {
          if (cancel || (moved && Math.abs(dy) < 5)) settle();
          else b.dispatch(action, moved ? (j ? dy < 0 : dy > 0) : undefined);
        },
      });
    }
    return settle;
  });
  b.sync = () => rods.forEach(settle => settle());
}

export function card(b) {
  const { root, portrait, state } = b;
  const cx = portrait ? -.53 : -1.76, pitch = portrait ? .806 : 1.056;
  const width = 5 * pitch + .48, yPin = portrait ? .29 : .8;
  const gap = portrait ? .84 : .727, top = yPin - .39;
  const bodyH = 4 * gap + .44;
  b.pitch = portrait ? .18 : .29;
  b.base(portrait ? 6.86 : 10.95, portrait ? 8.98 : 6.6);

  const feeder = b.group(root, cx, top, .026);
  b.box(feeder, b.brass, 0, -bodyH / 2, .061, width + .4, bodyH + .25, .12, .12);
  b.box(feeder, b.ink, 0, -bodyH / 2, .117, width - .04, bodyH + .1, .05);
  for (const side of [-1, 1]) {
    b.box(feeder, b.gold, side * (width / 2 + .082), -bodyH / 2, .19, .135, bodyH, .18);
  }
  const sheet = b.group(feeder, 0, 0, .175);
  const paper = b.finish(0xffedbd);
  const shape = new T.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2 - .32, 0);
  shape.lineTo(width / 2, -.32);
  shape.lineTo(width / 2, -bodyH);
  shape.lineTo(-width / 2, -bodyH);
  shape.closePath();
  const punches = Array.from({ length: 20 }, (_, i) => {
    const x = (i % 5 - 2) * pitch, y = -(.22 + (.5 + Math.floor(i / 5)) * gap);
    const r = .219;
    const hole = new T.Path();
    hole.absarc(x, y, r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const plug = b.disk(sheet, paper, x, y, 0, r, .026);
    const print = b.ring(sheet, b.bronze, x, y, .019, r, .012);
    const dot = b.disk(sheet, b.bronze, x, y, .017, .027, .005);
    b.target('punch:' + i, sheet, x, y, .03, pitch, gap,
      { disabled: () => state.feed > 0 && state.feed < 5 });
    return on => {
      plug.visible = print.visible = dot.visible = !on;
    };
  });
  b.mesh(sheet, new T.ExtrudeGeometry(shape, { depth: .026, bevelEnabled: false, curveSegments: 12 }),
    paper, 0, 0, -.013);
  for (let j = 0; j < 2; j++) {
    for (let i = -7; i <= 7; i++) b.box(sheet, b.edge, i * width / 18, j ? -bodyH + .125 : -.12, .016, .071, .077, .008, .012);
  }
  // The card moves into the space below the covered reader. Five pins
  // descend through the holes as each row reaches the brass crossbar.
  const housingHeight = portrait ? 3.47 : 1.82;
  const back = yPin + housingHeight / 2 + .12;
  b.box(root, b.brass, cx, back, .294, width + .53, housingHeight, .14, .18);
  b.box(root, b.teal, cx, back, .364, width + .37, housingHeight - .13, .1, .125);
  b.box(root, b.bronze, cx, yPin + .325, .51, width + .54, .41, .23, .09);
  b.box(root, b.gold, cx, yPin + .34, .629, width + .53, .29, .12);
  for (const side of [-1, 1]) b.screw(root, cx + side * (width / 2 + .08), yPin + .34, .7);
  const pins = Array.from({ length: 5 }, (_, i) => {
    const x = cx + (i - 2) * pitch;
    const lamp = lightPeg(b, root, x, yPin + (portrait ? 1.015 : 1.12), .441, pitch * .326, 0xffa015);
    const pin = b.group(root, x, yPin, .531);
    b.disk(pin, b.gold, 0, .085, 0, .091, .49, .084).rotation.x = 0;
    b.ball(pin, b.brass, 0, -.16, 0, .108);
    return { pin, lamp };
  });

  const px = portrait ? cx : 3.14, py = portrait ? 2.81 : 1.27;
  const unit = portrait ? .404 : .57;
  b.box(root, b.brass, px, py, .495, unit * 5.62, unit * 4.62, .145, .137);
  b.box(root, b.ink, px, py, .556, unit * 5.35, unit * 4.35, .106, .086);
  const tiles = Array.from({ length: 20 }, (_, i) => {
    const x = px + (i % 5 - 2) * unit, y = py + (1.5 - Math.floor(i / 5)) * unit;
    return b.box(root, b.teal, x, y, .621, unit * .921, unit * .921, .119, .072);
  });
  const lit = b.finish(0xffc92b, { emissive: 0xff7805, emissiveIntensity: .8 });
  const lx = portrait ? 2.58 : px, ly = portrait ? -.93 : -1.64;
  b.box(root, b.brass, lx, ly, .106, .88, 2.35, .2, .36);
  b.box(root, b.ink, lx, ly, .182, .49, 2.15, .14, .24);
  const arm = b.group(root, lx, ly, .23);
  b.disk(arm, b.gold, 0, 0, .637, .115, 1.34);
  b.ball(arm, b.red, 0, 0, 1.29, .36);
  b.ring(arm, b.gold, 0, 0, 1.295, .359, .022);
  b.label(root, '↓', portrait ? lx : lx + .87, portrait ? ly - 1.47 : ly, .03, .61, .71, '#fff2ba');
  const busy = () => state.feed > 0 && state.feed < 5;
  b.target('feed', root, lx, ly, .81, 1.16, 2.92, {
    disabled: busy, cursor: 'ns-resize',
    start() { b.motions.delete(arm); },
    drag({ dy }) { arm.rotation.x = clamp(-.691 + dy / 77, -.691, .79); },
    end(g, cancel) {
      if (!cancel) b.dispatch('feed');
      else arm.rotation.x = -.691;
    },
  });

  function show(row) {
    const grid = C.decodeCard(state.card);
    tiles.forEach((tile, i) => {
      const r = Math.floor(i / 5);
      tile.material = r < row && grid[r][i % 5] ? lit : b.teal;
    });
    pins.forEach(({ lamp }, i) => lamp(row && grid[row - 1][i]));
  }
  const offset = n => n > 0 && n < 5 ? .61 + gap * (n - .5) : 0;
  sheet.position.y = offset(state.feed);
  b.sync = action => {
    C.decodeCard(state.card).flat().forEach((bit, i) => punches[i](bit));
    const n = state.feed;
    if (action === 'feed' || action === 'read') {
      const from = sheet.position.y;
      if (n === 1) {
        show(0);
        const angle = arm.rotation.x;
        b.tween(arm, .608, p => {
          arm.rotation.x = p < .38 ? lerp(angle, .73, ease(p / .38)) : lerp(.73, -.691, spring((p - .38) / .62));
        });
      } else show(n - 1); // Commit the previous row even on a dropped frame.
      b.tween(sheet, .451, p => {
        sheet.position.y = lerp(from, offset(n), ease(Math.min(1, 1.87 * p)));
        if (p > .57 && n <= 4) show(n);
        const pressure = n <= 4 ? Math.sin(Math.PI * clamp((p - .5) * 2, 0, 1)) : 0;
        pins.forEach(({ pin }, i) => {
          pin.position.z = .531 - pressure * (state.card[n - 1] & (16 >> i) ? .31 : .125);
        });
      });
    } else if (action !== 'language') {
      b.motions.delete(arm);
      arm.rotation.x = -.691;
      b.motions.delete(sheet);
      sheet.position.y = offset(n);
      pins.forEach(({ pin }) => { pin.position.z = .531; });
      show(Math.min(n, 4));
    }
  };
  b.sync();
}

function reel(b, x, y, radius) {
  const g = b.group(b.root, x, y, .099);
  g.scale.setScalar(radius);
  b.shade(g, .081, -.075, -.05, 3, 3);
  b.disk(g, b.bronze, 0, 0, .1, 1, .23);
  b.disk(g, b.ivory, 0, 0, .24, .94, .16);
  for (let r = .55; r < .94; r += .072) b.ring(g, b.brass, 0, 0, .324, r, .009);
  const spokes = b.group(g, 0, 0, .407);
  b.ring(spokes, b.gold, 0, 0, 0, .934, .091);
  for (let i = 0; i < 3; i++) {
    const bar = b.box(spokes, b.brass, 0, 0, 0, 1.91, .179, .134);
    bar.rotation.z = Math.PI * i / 3;
  }
  b.disk(spokes, b.teal, 0, 0, .065, .374, .172);
  b.ring(spokes, b.gold, 0, 0, .145, .336, .033);
  b.screw(spokes, 0, 0, .156, .168);
  return spokes;
}

export function turing(b) {
  const { root, portrait, state } = b;
  const w = portrait ? 6.78 : 11.4, h = portrait ? 8.65 : 6.728;
  b.base(w, h);
  b.pitch = portrait ? .195 : .31;
  const cy = portrait ? -.342 : -.313, pitch = portrait ? .735 : 1.22;
  const rx = portrait ? 1.49 : 3.68, ry = portrait ? 2.33 : 1.598, r = portrait ? 1.21 : 1.08;
  const reels = [-1, 1].map(side => {
    const x = side * rx;
    const ribbon = b.box(root, b.ivory, x + side * (.82 * r - .04), (ry + cy) / 2, .182, .51, ry - cy, .066);
    ribbon.rotation.z = side * .104;
    return reel(b, x, ry, r);
  });
  const span = w - .78;
  b.box(root, b.brass, 0, cy, .18, span, 1.506, .26, .119);
  b.box(root, b.ink, 0, cy, .296, span - .194, 1.352, .221);
  // The toothed rollers carry a continuous strip. Repeat its sprocket
  // holes as it scrolls, with the printed cells travelling the same distance.
  const perforations = canvasMap(160, 128, ctx => {
    ctx.fillStyle = '#fff1ce';
    ctx.fillRect(0, 0, 160, 128);
    ctx.fillStyle = '#b6936a';
    ctx.fillRect(0, 0, 2, 128);
    ctx.fillStyle = '#795335';
    for (const y of [11, 117]) for (let x = 16; x < 160; x += 32) ctx.fillRect(x - 5, y - 4, 10, 8);
  });
  perforations.wrapS = T.RepeatWrapping;
  perforations.repeat.x = span / pitch;
  b.decal(root, perforations, 0, cy, .417, span, 1.197);
  const tape = b.group(root, 0, cy, .448);
  const center = (state.tape.tape.length - 1) / 2, digitWidth = .578;
  const rollerX = span * .48, rollerRadius = .142;
  const digits = Array.from(state.tape.tape, (_, i) =>
    ['0', '1'].map(char => b.label(tape, char, (i - center) * pitch, 0, 0, digitWidth, .85)));
  const head = b.group(root, 0, cy, .532);
  const frame = Math.min(.919, .902 * pitch);
  for (const side of [-1, 1]) {
    b.disk(root, b.gold, side * rollerX, cy, .456, rollerRadius, 1.445).rotation.x = 0;
    b.box(root, b.brass, side * rollerX, cy + .859, .335, .358, .458, .468);
    b.disk(root, b.gold, 0, cy + side * .773, .547, .066, span - .234).rotation.set(0, 0, Math.PI / 2);
    b.box(head, b.gold, side * frame / 2, 0, 0, .083, 1.065, .165, .034);
    b.box(head, b.brass, 0, side * .588, 0, frame + .16, .163, .229);
  }
  b.box(head, b.teal, 0, .913, .056, frame + .44, .53, .394, .125, .073);
  b.disk(head, b.brass, 0, .914, .244, .162, .074);
  b.ball(head, b.red, 0, .914, .27, .112);
  b.box(head, b.red, 0, -.711, .071, .278, .278, .097).rotation.z = Math.PI / 4;

  const cx = portrait ? 1.39 : 3.72, crankY = portrait ? -2.684 : -2.043;
  const unit = portrait ? 1.18 : .88;
  const mount = b.group(root, cx, crankY, .047);
  mount.scale.setScalar(unit);
  b.disk(mount, b.edge, 0, 0, .093, 1.021, .185);
  b.disk(mount, b.brass, 0, 0, .203, .96, .185);
  b.disk(mount, b.teal, 0, 0, .304, .857, .082);
  b.ring(mount, b.gold, 0, 0, .359, .839, .032);
  b.label(mount, '↻', -.246, .25, .357, .951, .951, '#ffe4a0');
  const crank = b.group(mount, 0, 0, .443);
  b.box(crank, b.gold, .426, 0, 0, 1.279, .327, .158, .152, .069);
  b.disk(crank, b.bronze, 0, 0, .057, .248, .232);
  b.screw(crank, 0, 0, .172, .136);
  b.disk(crank, b.brass, .902, 0, .329, .123, .643);
  b.ball(crank, b.red, .902, 0, .749, .313, .313, .44);
  b.ring(crank, b.gold, .902, 0, .706, .316, .027);
  b.screw(crank, .902, 0, 1.181, .083);
  const origin = -.64;
  crank.rotation.z = origin;
  const wheel = gear(b, root, portrait ? -2.04 : -3.55, crankY, .171, portrait ? .699 : .847, 14);
  const second = gear(b, root, portrait ? -.98 : -2.293, crankY, .171, portrait ? .453 : .526, 9);
  const readSteps = counter(b, portrait ? -1.48 : 0, portrait ? -1.589 : crankY, .042,
    portrait ? .521 : .873, 2, state.tape.steps);

  function travel(index, word) {
    const offset = (index - center) * pitch;
    tape.position.x = -.413 * offset;
    perforations.offset.x = .5 - span / (2 * pitch) - tape.position.x / pitch;
    // A carry can extend the word. Hide cells that have rolled off the strip.
    digits.forEach((pair, i) => {
      const visible = Math.abs(tape.position.x + pair[0].position.x) < rollerX - rollerRadius - digitWidth / 2;
      pair.forEach((mesh, bit) => { mesh.visible = visible && word[i] === String(bit); });
    });
    head.position.x = tape.position.x + offset;
    reels.forEach(reel => { reel.rotation.z = -tape.position.x / r; });
  }
  let before = state.tape, angle;
  travel(before.head, before.tape);
  const bearing = p => Math.atan2(p.y - crankY, p.x - cx);
  b.target('step', root, cx, crankY, .97, 2.53 * unit, 2.53 * unit, {
    cursor: 'grab', disabled: () => state.tape.halted || state.running,
    start({ local }) { angle = bearing(local); },
    drag({ local, moved }) {
      const next = bearing(local);
      if (moved && !b.motions.has(crank)) {
        crank.rotation.z += Math.atan2(Math.sin(next - angle), Math.cos(next - angle));
      }
      angle = next;
    },
    end(g, cancel) {
      const current = state.tape;
      if (!cancel) b.dispatch('step');
      if (current === state.tape && !b.motions.has(crank)) crank.rotation.z = origin;
    },
  });
  b.sync = () => {
    if (before === state.tape) return;
    const prev = before, next = state.tape;
    before = next;
    readSteps(next.steps);
    if (!next.steps) {
      b.motions.delete(crank);
      crank.rotation.z = origin;
      head.position.z = .532;
      head.scale.y = 1;
      wheel.rotation.z = second.rotation.z = 0;
      travel(next.head, next.tape);
      return;
    }
    // Commit the prior write even if a fast second step skipped its stamp.
    travel(prev.head, prev.tape);
    const from = crank.rotation.z;
    const rotation = from - origin;
    const turn = 2 * Math.PI;
    const direction = Math.abs(rotation) > .08 ? Math.sign(rotation) : -1;
    const to = origin + direction * turn * Math.max(1, Math.ceil(Math.abs(rotation) / turn));
    b.tween(crank, .611, p => {
      const progress = ease(p);
      crank.rotation.z = p < 1 ? lerp(from, to, progress) : origin;
      wheel.rotation.z = (next.steps - 1 + progress) * Math.PI * .43;
      second.rotation.z = -wheel.rotation.z * 14 / 9;
      head.position.z = .532 - .079 * Math.sin(Math.PI * Math.min(1, p * 2));
      head.scale.y = 1 - .192 * Math.sin(Math.PI * Math.min(1, p * 2));
      const index = lerp(prev.head, next.head, ease(clamp((p - .48) / .51, 0, 1)));
      travel(index, p < .25 ? prev.tape : next.tape);
    });
  };
}
