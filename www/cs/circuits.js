import { clamp, ease, lerp, spring } from './bench.js';
import { bulb, counter, gear, lightPeg, plaque, toggle, track } from './parts.js';

const C = window.CSCore;

export function lamps(b) {
  const { portrait, state, root } = b;
  const w = portrait ? 6.03 : 11.5, h = portrait ? 8.8 : 6.42;
  b.base(w, h);
  const cy = h / 2 - (portrait ? .84 : .87);
  const count = counter(b, 0, cy, .01, portrait ? .81 : .93, 2, state.number);
  // Pinstriping and insulator screws on either side of the counter.
  for (const side of [-1, 1]) {
    const end = w / 2 - .88;
    for (let k = -1; k <= 1; k++) {
      const length = end - 1.19 - Math.abs(k) * (portrait ? .27 : .54);
      b.box(root, b.brass, side * (length / 2 + 1.18), cy + .118 * k, .034, length, .035, .032, .016);
    }
    b.box(root, b.gold, side * (end + .17), cy, .049, .145, .145, .052, .022).rotation.z = Math.PI / 4;
  }
  const units = C.WEIGHTS.map((weight, i) => {
    const x = portrait ? (i % 3 - 1) * 1.76 : (i - 2.5) * 1.72;
    const y = portrait ? 1.38 - Math.floor(i / 3) * 3.64 : -.26;
    const sy = y - (portrait ? 1.025 : 1.29);
    const on = () => Number(!!(state.number & weight));
    const lit = bulb(b, x, y, portrait ? .72 : .90);
    let power = on();
    lit(power);
    const pulse = track(b, [
      [x + .18, sy + .13, .06], [x + .36, sy + .4, .11], [x + .39, (sy + y) / 2, .13],
      [x + .28, y - .35, .10], [x, y - .12, .13],
    ]);
    const flip = toggle(b, x, sy, portrait ? .68 : .97, 'bit:' + weight, on);
    b.target('bit:' + weight, root, x, y + (portrait ? .78 : .96), .42, 1.4, portrait ? 1.62 : 2.02);
    const ty = sy - (portrait ? .77 : 1.04);
    plaque(b, root, weight, x, ty, .02, portrait ? .88 : 1.12, portrait ? .445 : .59);
    b.target('bit:' + weight, root, x, ty, .11, 1.25, .6);
    let previous = power;
    return () => {
      const next = on();
      if (next === previous) return;
      previous = next;
      const from = power;
      flip();
      b.tween(pulse, .56, p => {
        pulse((p - .09) / .64, next);
        power = lerp(from, next, ease(clamp((p - .58) / .42, 0, 1)));
        lit(power);
      });
    };
  });
  b.sync = () => {
    count(state.number);
    units.forEach(sync => sync());
  };
}

export function pixels(b) {
  const { root, state } = b;
  b.pitch = .17;
  b.base(7.69, 7.43);
  b.box(root, b.brass, 0, 0, .04, 6.63, 6.68, .1, .22);
  b.box(root, b.teal, 0, 0, .09, 6.51, 6.56, .084, .17);
  const rows = Array.from({ length: 8 }, (_, row) => {
    const y = (3.5 - row) * .79;
    const led = lightPeg(b, root, -3.52, y, .01, .105, 0xffac22);
    b.label(root, row + 1, 3.54, y, .02, .27, .32, '#fff4d3');
    const pegs = Array.from({ length: 8 }, (_, col) => {
      const x = (col - 3.5) * .79;
      const peg = lightPeg(b, root, x, y, .13, .348);
      b.target('draw:' + (row * 8 + col), root, x, y, .295, .79, .79, { cursor: 'crosshair' });
      return peg;
    });
    return () => {
      led(row === state.row);
      pegs.forEach((set, i) => set(state.pixels[row] & (128 >> i)));
    };
  });
  b.sync = () => rows.forEach(update => update());
  b.sync();
}

export function gates(b) {
  const { root, portrait, state } = b;
  const unary = state.gate === 'not', half = state.gate === 'half';
  b.base(portrait ? 6.12 : 10.83, portrait ? 8.6 : 6.24);
  const dim = portrait ? 1 : 1.12;
  const block = b.group(root, 0, portrait ? -.22 : -.05, .01);
  block.scale.setScalar(dim);
  b.shade(block, .1, -.12, 0, 5.7, 5.75);
  b.box(block, b.bronze, 0, 0, .11, 3.21, 2.9, .24, .28, .09);
  b.box(block, b.gold, 0, 0, .235, 3.16, 2.85, .12, .24);
  b.box(block, b.teal, 0, 0, .286, 3.02, 2.71, .15, .19);
  for (const x of [-1.32, 1.32]) for (const y of [-1.14, 1.14]) b.screw(block, x, y, .367, .074);
  plaque(b, block, half ? 'A + B' : state.gate.toUpperCase(), 0, .87, .368, 1.91, .67);
  const kinds = ['and', 'or', 'not', 'xor', 'half'];
  const nextGate = kinds[(kinds.indexOf(state.gate) + 1) % kinds.length];
  b.target('gate:' + nextGate, block, 0, 0, .55, 3.2, 2.9);

  const inputs = state.inputs.slice(0, unary ? 1 : 2).map((v, i) => {
    const dir = unary ? 0 : i * 2 - 1;
    const x = portrait ? dir * 1.46 : -3.64;
    const y = portrait ? -2.76 : -dir * 1.36 + .08;
    const flip = toggle(b, x, y, portrait ? .96 : 1.17, 'input:' + i, () => state.inputs[i]);
    plaque(b, root, 'AB'[i], portrait ? x : x - 1.09, portrait ? y - 1.025 : y, .02, .72, .57);
    const pulse = track(b, portrait
      ? [[x, y, .1], [x, -2.24, .09], [dir * .93, -1.99, .11], [dir * .85, -1.52, .12]]
      : [[x, y, .1], [-2.86, y, .11], [-2.49, y - Math.sign(y) * .1, .15],
        [-2.22, y * .55, .12], [-1.58, y * .55, .12]]);
    return { flip, pulse };
  });

  const wheels = [-1, 1].map((side, i) => {
    const cog = gear(b, block, side * .54, -.105, .4, .565);
    const relay = b.group(block, side * .98, -.94, .47);
    const pin = lightPeg(b, block, side * .3, -.94, .37, .144, 0xffb812);
    b.box(relay, b.copper, -side * .34, 0, 0, .74, .106, .093);
    b.screw(relay, 0, 0, .084, .121);
    b.ball(relay, b.gold, -side * .68, 0, .012, .087);
    const set = v => {
      cog.rotation.z = (i ? .26 : 0) - side * v * Math.PI / 3;
      relay.rotation.z = -side * (1 - v) * .41;
      pin(v > .55);
    };
    const value = () => unary && i ? state.outputs[0] : state.inputs[i];
    let position = value();
    set(position);
    return () => {
      const from = position, to = value();
      return p => {
        position = lerp(from, to, spring(p));
        set(position);
      };
    };
  });

  const outputs = state.outputs.map((bit, i) => {
    const dir = half ? 1 - i * 2 : 0;
    const x = portrait ? dir * 1.25 : 3.63;
    const y = portrait ? 1.84 : dir * 1.39 - .56;
    const scale = portrait ? .92 : half ? .84 : 1.16;
    const light = bulb(b, x, y, scale);
    light(bit);
    const pulse = track(b, portrait
      ? [[dir * .83, 1.07, .125], [dir * .88, 1.46, .125], [x, 1.63, .104], [x, y, .08]]
      : [[1.46, .64 * dir, .13], [2.16, .64 * dir, .1], [2.62, y, .1], [x, y, .1]]);
    const labels = document.documentElement.lang === 'en' ? ['Sum', 'Carry', 'OUT'] : ['本位', '进位', '输出'];
    const label = labels[half ? i : 2];
    if (portrait) plaque(b, root, label, x + (i ? -.98 : .98), y + .25, .01, 1.04, .46);
    else plaque(b, root, label, x, y - (half ? .68 : .9), .01, 1.37, .52);
    return { pulse, light };
  });

  b.sync = action => {
    if (action !== 'input') return;
    inputs.forEach(input => input.flip());
    const turns = wheels.map(wheel => wheel());
    b.tween('relay', .94, p => {
      inputs.forEach(({ pulse }, i) => pulse((p - .04) * 2.5, state.inputs[i]));
      turns.forEach(turn => turn(clamp((p - .33) * 2.85, 0, 1)));
      outputs.forEach(({ pulse, light }, i) => {
        pulse((p - .56) * 2.55, state.outputs[i]);
        if (p > .88) light(state.outputs[i]);
      });
    });
  };
}
