import { T, tau, clamp, group, link, bench } from './models.js';
import { crank } from './studio.js';
import { sound } from './audio.js';
import { t } from './i18n.js';

const moduleSize = .18;
export const pitchRadius = teeth => moduleSize * teeth / 2;
const drumRadius = .21;
const crateLow = .59, headroom = 1.04;

// All counts are even, so the tooth opposite angle zero also sits at a
// tooth centre. The next wheel starts half a pitch out of phase.
export function train(driver, driven, idler, turn) {
  return {
    middle: Math.PI / 8 - turn * driver / 8,
    output: idler ? turn * driver / driven : Math.PI / driven - turn * driver / driven
  };
}

// The tooth centre is at angle zero. Taper the flanks faster above the pitch
// circle and relieve the roots of small gears. The bevel stays inside the outline.
export function gearProfile(teeth) {
  const pitch = pitchRadius(teeth), step = tau / teeth;
  const shape = new T.Shape();
  const heights = [-1.1, -.75, -.36, 0, .34, .64, .86];
  const halfWidth = h => .229 - .148 * h - .4 * h * h / teeth;
  for (let i = 0; i < teeth; i++) {
    for (const side of [-1, 1]) {
      for (const h of (side < 0 ? heights : [...heights].reverse())) {
        const angle = step * (i + side * halfWidth(h));
        const r = pitch + h * moduleSize;
        const x = r * Math.cos(angle), y = r * Math.sin(angle);
        if (i === 0 && side < 0 && h === heights[0]) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
    }
  }
  shape.closePath();
  const spokes = teeth === 24 ? 8 : teeth === 8 ? 4 : 6;
  const rim = pitch - .36;
  for (let i = 0; i < spokes; i++) {
    const hole = new T.Path();
    const a = tau * (i + .5) / spokes;
    if (teeth <= 12) {
      const d = teeth === 8 ? .323 : .49;
      hole.absarc(d * Math.cos(a), d * Math.sin(a), teeth === 8 ? .089 : .157, 0, tau, true);
    } else {
      const outer = rim - .06, inner = pitch * .27;
      const end = Math.PI / spokes - .105;
      hole.absarc(0, 0, outer, a + end, a - end, true);
      hole.absarc(0, 0, inner, a - end * .56, a + end * .56, false);
    }
    shape.holes.push(hole);
  }
  return { shape, spokes, rim };
}

function gear(parent, parts, teeth, finish, x, y) {
  const { mesh, disk, ring, screw, brass, gold, bronze, iron } = parts;
  const wheel = group(parent, x, y, .26);
  const { shape, spokes, rim } = gearProfile(teeth);
  const profile = new T.ExtrudeGeometry(shape, {
    depth: .22, bevelSegments: 3, bevelSize: .017, bevelThickness: .018, bevelOffset: -.017, curveSegments: 10
  });
  mesh(wheel, profile, finish);
  disk(parent, bronze, .28, .14, x, y, .15);
  ring(wheel, gold, rim + .063, .023, 0, 0, .235);
  if (teeth >= 16) {
    ring(wheel, brass, rim - .006, .016, 0, 0, .238);
    for (let i = 0; i < spokes; i++) {
      const a = i * tau / spokes;
      screw(wheel, rim * .82 * Math.cos(a), rim * .82 * Math.sin(a), .24, .052);
    }
  }
  const hub = teeth > 12 ? rim * .29 : .23;
  disk(wheel, bronze, hub, .075, 0, 0, .25);
  ring(wheel, gold, hub - .035, .034, 0, 0, .282);
  disk(wheel, brass, hub - .04, .095, 0, 0, .298);
  disk(wheel, iron, .124, .12, 0, 0, .33, 6);
  screw(wheel, 0, 0, .39, .075);
  // A single ivory timing mark makes complete turns easy to count.
  disk(wheel, 0xffedb6, .048, 0.014, 0, rim + .12, .241);
  return wheel;
}

function board(root, parts, w, h, a, b) {
  const { oak, walnut, maple, wood, brass, bronze, iron, box, bar, screw, decal } = parts;
  const back = group(root, -w / 2, .39, 0);
  box(back, walnut, w, h, .37, w / 2, h / 2, -.22, .095);
  box(back, wood(0xcc8750), w - .26, h - .26, .08, w / 2, h / 2, -.04, .036);
  decal(back, w - .45, h - .45, w / 2, h / 2, .003, (ctx, width, height) => {
    const spacing = width * .42 / (w - .45);
    for (let x = width / 2 % spacing; x < width; x += spacing) {
      for (let y = height / 2 % spacing; y < height; y += spacing) {
        if (x < 7 || y < 7 || width - x < 7 || height - y < 7) continue;
        for (const [dy, color] of [[.05, '#ffdc8d'], [0, '#5a321c']]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, y + dy * spacing, spacing * .097, 0, tau);
          ctx.fill();
        }
      }
    }
  });
  for (const x of [.16, w - .16]) {
    box(back, brass, .046, h - .32, .02, x, h / 2, .012);
    for (const y of [.16, h - .16]) screw(back, x, y, .035, .097);
    box(back, walnut, .29, .12, 1.78, x, -.33, .29);
  }
  for (const y of [.16, h - .16]) box(back, brass, w - .32, .043, .02, w / 2, y, .01);
  const track = group(back, a.x, a.y, .04);
  const length = a.distanceTo(b) + 1.4;
  track.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  box(track, bronze, length, .28, .054, length / 2 - .7, 0, 0);
  box(track, iron, length - .09, .125, .03, length / 2 - .7, 0, .024);
  for (const y of [-.106, .106]) box(track, brass, length - .08, .038, .033, length / 2 - .7, y, .029);
  box(back, walnut, w + .52, .25, 2.15, w / 2, -.185, .26, .06);
  box(back, oak, w + .45, .12, 2.1, w / 2, -.06, .26, .04);
  box(back, maple, w + .38, .032, .026, w / 2, -.16, 1.335);
  for (const x of [.19, w - .19]) {
    bar(back, walnut, .22, .23, [x, .68, .09], [x, 0, .84]);
    box(back, brass, .32, .08, .65, x, .02, .8);
  }
  return back;
}

function hoist(parent, parts, b, pulley, ratio) {
  const { box, rod, disk, ring, screw, bar, oak, walnut, brass, gold, iron, bronze, decal } = parts;
  const cord = 0x582c17;
  // Even the largest strap reaches only .47 behind the cord. Keep the
  // whole lift in front of the driven hub (z = .69) on the narrow board.
  const z = 1.22;
  const spool = group(parent, b.x, b.y, z);
  const guide = group(parent, pulley.x, pulley.y, z);
  spool.name = 'Spool';
  guide.name = 'Pulley';
  disk(parent, bronze, .11, z - .6, b.x, b.y, (z + .6) / 2);
  disk(parent, brass, .093, z, pulley.x, pulley.y, z / 2);
  disk(parent, bronze, .19, .045, pulley.x, pulley.y, .045);
  for (const drum of [spool, guide]) {
    for (const offset of [-.16, .16]) {
      disk(drum, brass, .3, .055, 0, 0, offset);
      ring(drum, gold, .272, .021, 0, 0, offset + .02);
    }
    disk(drum, bronze, .19, .28, 0, 0, 0);
    disk(drum, iron, .125, .08, 0, 0, .19, 6);
    screw(drum, 0, 0, .224);
    disk(drum, bronze, .036, .012, .195, 0, .19);
  }
  for (let j = -2; j <= 2; j++) ring(spool, cord, drumRadius, .031, 0, 0, j * .057);
  ring(guide, cord, drumRadius, .031, 0, 0, 0);
  const normal = new T.Vector2(b.y - pulley.y, pulley.x - b.x).setLength(drumRadius);
  const tangent = p => [p.x + normal.x, p.y + normal.y, z];
  rod(parent, cord, .03, tangent(b), tangent(pulley));
  const x = pulley.x + drumRadius, high = pulley.y - headroom;
  const line = rod(parent, cord, .03, [0, 0, 0], [0, 1, 0]);
  const crate = group(parent, x, 1, z);
  crate.name = 'Crate';
  const size = .82 + .16 * Math.sqrt(ratio);
  crate.scale.setScalar(size);
  box(crate, walnut, 1, .74, .73);
  for (let i = -1; i <= 1; i++) box(crate, oak, .96, .224, .04, 0, i * .227, .373, .014);
  for (const side of [-1, 1]) {
    bar(crate, oak, .113, .05, [-.45, side * .31, .41], [.45, -side * .31, .41]);
    box(crate, bronze, .11, .78, .88, side * .434, 0, .012);
    for (const sy of [-1, 1]) screw(crate, side * .434, sy * .29, .452, .038);
    rod(crate, cord, .025, [side * .36, .39, 0], [0, .68, 0]);
  }
  ring(crate, gold, .093, .034, 0, .715, 0);
  box(crate, brass, .71, .33, .04, 0, 0, .451);
  box(crate, iron, .666, .286, .03, 0, 0, .478);
  decal(crate, .64, .27, 0, 0, .496, (ctx, w, h) => {
    ctx.fillStyle = '#fff2c6';
    ctx.font = 'bold 159px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.round(3 * ratio * 10) / 10 + ' kg', w / 2, h * .77, w * .91);
  });
  return (angle, lift) => {
    spool.rotation.z = guide.rotation.z = angle;
    crate.position.y = crateLow + (high - crateLow) * lift;
    link(line, [x, pulley.y, z], [x, crate.position.y + .74 * size, z]);
  };
}

export function gears({ $, pressed, transport }) {
  let driver = 12, driven = 24, idler = false, motor = false;
  let angle = 0, lift = .24, direction = -1;
  return ({ root, parts, compact, rebuild, on }) => {
    const { brass, gold, bronze, red, teal, box, bar, disk, ball, ring, screw, material } = parts;
    const r1 = pitchRadius(driver), r2 = pitchRadius(driven), ri = pitchRadius(8);
    const ratio = driven / driver, sign = idler ? 1 : -1;
    const slope = compact ? .8 : .12;
    const axis = new T.Vector2(Math.cos(slope), Math.sin(slope));
    const distance = r1 + r2 + (idler ? 2 * ri : 0);
    const a = new T.Vector2(r1 + .47, Math.max(r1 + .47, r2 + .47 - axis.y * distance, 1.53));
    const b = a.clone().addScaledVector(axis, distance);
    const middle = a.clone().addScaledVector(axis, r1 + ri);
    const h = Math.max(a.y + r1 + .47, b.y + r2 + .47, 3.64);
    const pulley = new T.Vector2(b.x + r2 + (compact ? (driven === 8 ? .23 : -.07) : .48), h - .52);
    const w = pulley.x + 1.09;
    bench(root, parts, w + .46, compact);
    const back = board(root, parts, w, h, a, b);
    const input = gear(back, parts, driver, red, a.x, a.y);
    const output = gear(back, parts, driven, teal, b.x, b.y);
    input.name = 'Driver';
    output.name = 'Driven';
    const idlerGear = idler && gear(back, parts, 8, brass, middle.x, middle.y);
    const wind = hoist(back, parts, b, pulley, ratio);
    const handle = group(input, 0, 0, .44);
    handle.rotation.z = -2.42 - slope;
    const arm = Math.max(.57, r1 * .73);
    bar(handle, brass, .233, .119, [0, 0, 0], [arm, 0, 0], .04);
    box(handle, gold, arm * .71, .053, .02, arm / 2, 0, .06);
    for (const x of [0, arm]) {
      disk(handle, brass, .174, .154, x, 0, 0);
      ring(handle, gold, .151, .018, x, 0, .076);
    }
    screw(handle, 0, 0, .08, .099);
    disk(handle, bronze, .098, .48, arm, 0, .29);
    disk(handle, gold, .155, .08, arm, 0, .391);
    const knob = ball(handle, material(0xb43115, { roughness: .23 }), .205, arm, 0, .61);
    knob.scale.z = .29;
    disk(handle, gold, .1, .053, arm, 0, .878);

    function refresh() {
      for (const [id, value] of [['driver', driver], ['driven', driven]]) {
        for (const button of $('#' + id).children) {
          pressed(button, Number(button.textContent) === value);
          button.ariaLabel = t(id === 'driver' ? '主动轮' : '从动轮', id === 'driver' ? 'Driver' : 'Driven') +
            ' ' + button.textContent + t(' 齿', ' teeth');
        }
      }
      pressed($('#idler'), idler);
      transport($('#motor'), motor, t('启动马达', 'Start motor'));
      const gcd = [24, 16, 12, 8, 4].find(n => !(driver % n || driven % n));
      $('#ratio').textContent = driven / gcd + ':' + driver / gcd;
      for (const [key, v] of [['speed', 1 / ratio], ['torque', ratio]]) {
        const bar = $('#' + key);
        bar.value = v;
        bar.nextElementSibling.textContent = Number(v.toFixed(2)) + '×';
        bar.ariaLabel = bar.previousElementSibling.textContent;
      }
      arrows();
    }
    function arrows() {
      $('#direction .driver').classList.toggle('reverse', direction > 0);
      $('#direction .driven').classList.toggle('reverse', direction * sign > 0);
    }
    for (const id of ['driver', 'driven']) {
      for (const button of $('#' + id).children) {
        on(button, 'click', () => {
          if (id === 'driver') driver = Number(button.textContent);
          else driven = Number(button.textContent);
          lift = .24;
          angle = 0;
          rebuild();
        });
      }
    }
    on($('#idler'), 'click', () => { idler = !idler; rebuild(); });
    on($('#motor'), 'click', () => { motor = !motor; refresh(); });

    const liftPerRadian = sign * drumRadius / (ratio * (pulley.y - headroom - crateLow));
    function turn(delta) {
      const nextLift = clamp(lift + delta * liftPerRadian, 0, 1);
      if (nextLift === lift) return;
      delta = (nextLift - lift) / liftPerRadian;
      lift = nextLift;
      if (Math.floor(angle * driver / tau) !== Math.floor((angle + delta) * driver / tau)) sound('gear');
      angle += delta;
      const next = Math.sign(delta);
      if (next && direction !== next) { direction = next; arrows(); }
    }
    return {
      view: { w: w + (compact ? 1.1 : 2.9), h: h + 1.46, y: h / 2 + .13,
        top: compact ? 77 : 0, bottom: compact ? 52 : 0, yaw: compact ? -.12 : -.24, pitch: .19 },
      refresh, depth: 1.24,
      grab(p) {
        const x = a.x - w / 2, y = a.y + .39;
        if (Math.hypot(p.x - x, p.y - y) > r1 + .66) return;
        motor = false;
        refresh();
        return crank(p, x, y, turn);
      },
      update(dt) {
        if (motor) {
          // The two end stops reverse the motor so the cord stays taut.
          if (lift >= 1) { direction = -sign; arrows(); }
          if (lift <= 0) { direction = sign; arrows(); }
          turn(direction * dt * 2.45);
        }
        const phases = train(driver, driven, idler, angle);
        input.rotation.z = slope + angle;
        if (idlerGear) idlerGear.rotation.z = slope + phases.middle;
        output.rotation.z = slope + phases.output;
        wind(output.rotation.z, lift);
        return motor;
      }
    };
  };
}
