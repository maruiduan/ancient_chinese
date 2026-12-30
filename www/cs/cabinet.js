import * as T from '/shared/three/three.module.js';
import { ease, lerp, clamp } from './bench.js';
import { lightPeg } from './parts.js';

const C = window.CSCore;

function token(star) {
  const shape = new T.Shape();
  if (star) {
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 ? .224 : .499, a = Math.PI * i / 5;
      shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * radius, Math.cos(a) * radius);
    }
  } else {
    shape.moveTo(-.112, -.423);
    for (const [x, y] of [[.112, -.423], [.112, .047], [.345, .047], [0, .451], [-.345, .047], [-.112, .047]]) {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape, { depth: .116, bevelThickness: .071, bevelSize: .047, bevelSegments: 3 });
}

export function search(b) {
  const { portrait, root, state } = b;
  const dw = portrait ? 1.64 : 2.54, dh = 1.788;
  const width = 4 * dw + .991, height = 4 * dh + 1.064;
  b.pitch = .135;
  b.base(width, height);
  // Deep compartments between the shelves. All hinges turn out of the
  // recess so even the adjacent door can still be selected.
  b.box(root, b.edge, 0, 0, .044, width - .79, height - .81, .088, .08);
  for (const sign of [-1, 1]) {
    b.box(root, b.walnut, 0, sign * (height / 2 - .25), .167, width + .1, .441, .615, .087, .08);
    b.box(root, b.brass, 0, sign * (height / 2 - .263), .471, width - .08, .051, .039);
    b.box(root, b.walnut, sign * (width / 2 - .23), 0, .19, .353, height - .56, .411, .068);
    for (const side of [-1, 1]) b.screw(root, side * (width / 2 - .259), sign * (height / 2 - .25), .508, .106);
  }
  for (const k of [-1, 0, 1]) {
    b.box(root, b.walnut, k * dw, 0, .257, .116, 4 * dh + .33, .365);
    b.box(root, b.walnut, 0, k * dh, .258, 4 * dw + .33, .141, .373);
  }
  const star = b.mesh(root, token(true),
    b.finish(0xffcc32, { metalness: .6, roughness: .23, emissive: 0xff9d02, emissiveIntensity: .53 }), 0, 0, .25);
  const arrow = b.mesh(root, token(false), b.gold, 0, 0, .25);
  const light = b.halo(root, 0, 0, .74, 2.307, 0xffbb24);
  const green = b.finish(0x076663);
  const doors = Array.from({ length: 16 }, (_, i) => {
    const n = i + 1, x = (i % 4 - 1.5) * dw, y = (1.5 - Math.floor(i / 4)) * dh;
    const w = dw - .166, h = dh - .187;
    const recess = b.box(root, green, x, y, .113, w, h, .073, .062);
    const pivot = b.group(root, x - w / 2, y, .391);
    const face = b.group(pivot, w / 2, 0, 0);
    const front = b.own(b.cherry.clone());
    const rim = b.own(b.walnut.clone());
    const enamel = b.own(b.ivory.clone());
    const golden = b.own(b.brass.clone());
    b.box(face, rim, 0, 0, 0, w, h, .219, .081, .05);
    b.box(face, front, 0, 0, .103, w - .083, h - .091, .115, .067);
    for (const sign of [-1, 1]) {
      b.disk(face, golden, -w / 2 + .019, sign * .446, .145, .062, .298).rotation.x = 0;
    }
    const frameW = portrait ? .839 : 1.124;
    const labelX = portrait ? -.119 : -.057;
    b.box(face, golden, labelX, .158, .194, frameW + .11, .833, .101, .119);
    b.box(face, enamel, labelX, .158, .239, frameW, .722, .082, .082);
    b.label(face, n, labelX, .164, .285, frameW - .06, .628);
    const handle = w / 2 - (portrait ? .194 : .31);
    b.disk(face, b.bronze, handle, .087, .182, .157, .11);
    b.disk(face, golden, handle, .087, .278, .088, .13);
    b.ball(face, golden, handle, .087, .376, .145, .145, .111);
    const hint = lightPeg(b, face, 0, -.46, .156, .104, 0xffb521);
    const lock = b.group(face, 0, -.45, .352);
    b.box(lock, golden, 0, 0, 0, w - .218, .166, .123, .044);
    for (const side of [-1, 1]) b.box(face, b.bronze, side * (w / 2 - .261), -.45, .25, .192, .314, .198, .045);

    function open() { return state.hunt.found ? n === state.hunt.low : n === state.hunt.guess; }
    function locked() { return n < state.hunt.low || n > state.hunt.high; }
    b.target('guess:' + n, root, x, y, .599, dw - .043, dh - .043, { disabled: () => locked() || state.hunt.found });
    let swing = Number(open()), bolt = Number(locked() && !open());
    function apply(angle, fraction) {
      swing = angle;
      bolt = fraction;
      pivot.rotation.y = -angle * 1.619;
      lock.scale.x = Math.max(.001, fraction);
      lock.position.x = (w - .43) * (1 - fraction) / 2;
      front.color.copy(b.cherry.color).lerp(b.edge.color, fraction * .84);
      enamel.color.copy(b.ivory.color).lerp(b.walnut.color, fraction * .59);
      rim.color.copy(b.walnut.color).lerp(b.edge.color, fraction);
      golden.color.copy(b.brass.color).lerp(b.bronze.color, fraction * .81);
    }
    function sync(instant) {
      const from = swing, fromBolt = bolt;
      const to = Number(open()), toBolt = Number(locked() && !open());
      const mid = C.middle(state.hunt) === n && !state.hunt.found;
      const lastMiss = state.hunt.found && state.hunt.guess === n && !to;
      hint(mid);
      recess.material = to || lastMiss ? green : b.edge;
      if (instant) {
        b.motions.delete(face);
        apply(to, toBolt);
      } else if (lastMiss) {
        // A comparison can identify the final door without touching it.
        // Still swing the tapped door open before sliding its bolt home.
        b.tween(face, 1.46, p => {
          const turn = ease(clamp(p * 4, 0, 1)) - ease(clamp((p - .5) * 3.6, 0, 1));
          apply(turn, ease(clamp((p - .75) * 4, 0, 1)));
        });
      }
      else b.tween(face, .62, p => {
        const turn = ease(clamp(p * 1.47, 0, 1));
        const slide = ease(clamp((p - .21) / .79, 0, 1));
        apply(lerp(from, to, turn), lerp(fromBolt, toBolt, slide));
      });
    }
    return { x, y, sync };
  });

  function sync(action) {
    const { found, guess, low, direction } = state.hunt;
    if (action === 'language') return;
    const instant = !action || !guess;
    doors.forEach(door => door.sync(instant));
    arrow.visible = !!guess && !found;
    star.visible = light.visible = found;
    b.motions.delete('reveal');
    b.motions.delete(arrow);
    if (!guess) return;
    const selected = doors[(found ? low : guess) - 1];
    const prize = found ? star : arrow;
    arrow.rotation.z = direction === 1 ? 0 : Math.PI;
    if (found && direction && !instant) {
      const miss = doors[guess - 1];
      arrow.position.set(miss.x, miss.y, .216);
      arrow.scale.setScalar(1);
      arrow.visible = true;
      b.tween(arrow, .78, p => {
        arrow.position.z = .216 + .446 * Math.sin(Math.PI * p);
        arrow.visible = p < 1;
      });
    }
    const reveal = p => {
      const amount = ease(clamp((p - .4) / .6, 0, 1));
      prize.position.set(selected.x, selected.y, .205 + amount * .55);
      prize.scale.setScalar(.4 + .6 * amount);
      light.position.set(selected.x, selected.y, .728);
      light.material.opacity = amount * .7;
    };
    reveal(instant ? 1 : 0);
    if (!instant) b.tween('reveal', .652, reveal);
  }
  b.sync = sync;
  sync();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  b.tick = time => {
    if (!state.hunt.found || reduced) return false;
    star.rotation.y = time * 2.42;
    star.rotation.z = Math.sin(time * 4) * .121;
    return true;
  };
}
