import * as C from '../shared/physics/cannon-es.js';
import { T, tau, radians, clamp, group, landscape } from './models.js';
import { sound } from './audio.js';
import { t } from './i18n.js';

const g = 9.81, pivot = -5.65, height = 1.77, armLength = 1.92, radius = .204;
const tick = 1 / 120;
const distances = [-.35, 2.9, 6.15];
const flags = [0xc73b21, 0x008975, 0xf5a013];

function tip(angle) {
  return new T.Vector3(pivot + armLength * Math.cos(angle), height + armLength * Math.sin(angle), 0);
}

// A torsion spring supplies a base energy. For a fixed draw the additional
// energy from the falling basket is proportional to the number of weights.
export function trajectory(degrees, mass, draw = 1) {
  const a = radians(degrees), start = tip(Math.PI / 2 + a);
  const speed = Math.sqrt((37 + 15.6 * mass) * draw);
  const vx = speed * Math.cos(a), vy = speed * Math.sin(a);
  const time = (vy + Math.sqrt(vy * vy + 2 * g * (start.y - radius))) / g;
  const position = t => new T.Vector3(start.x + vx * t, start.y + vy * t - g * t * t / 2, 0);
  return { start, vx, vy, time, position };
}

function courtyard(root, parts) {
  const { box, mesh, cyl, shadow, material, maple, walnut } = parts;
  const pine = landscape(root, parts, 1.28);
  const grass = material(0x91b864, { roughness: .95 });
  box(root, grass, 60, .32, 46, 0, -.166, 14, 0);
  const stone = [0xe2b88a, 0xd6ae83, 0xe6c398, 0xf1d5a5];
  for (let i = -9; i <= 9; i++) {
    const x = i * 1.79;
    for (let j = 0; j < 3; j++) {
      box(root, stone[(i * i + j) % 4], 1.78, .44, .62, x + .895 * (j % 2), j * .452 + .21, -3.73, .042);
    }
    box(root, 0xf0d4a9, 1.78, .17, .76, x, 1.426, -3.73);
    box(root, 0xe3bc8b, .88, .48, .61, x, 1.742, -3.73, .04);
    if (i % 3) pine(root, x, 0, -4.85, 1.56 + .62 * Math.sin(i * 3.8));
  }
  const leaves = new T.IcosahedronGeometry(1, 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (8.16 + i * 1.58), z = -2.66 + i * .78;
      const h = 1.8 + (i % 2) * 1.12;
      cyl(root, walnut, .18, h, x, h / 2, z, 10, .105);
      const bush = mesh(root, leaves, i % 2 ? 0x76a552 : 0x548545, x, h, z);
      bush.scale.set(.89, 1.06, .92);
      shadow(root, 3, 1.6, x, .01, z);
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = (i * 8.95 % 19) - 9;
    const z = i % 3 ? -2.8 + Math.cos(i) * .39 : 3.9 + Math.cos(i) * .53;
    mesh(root, leaves, i % 2 ? 0x63994a : 0xb4c553, x, .036, z).scale.set(.36, .19, .27);
    if (i % 2) cyl(root, 0xffd33e, .094, .11, x, .23, z, 6);
  }
  // Inlaid half-metre divisions along the firing lane.
  for (let i = 0; i <= 30; i++) {
    const d = i % 2 ? .16 : .34;
    box(root, i % 2 ? maple : 0xfff5c1, .045, .017, d, -7 + i / 2, .006, 1.76 + d / 2, .005);
  }
}

function launcher(root, parts) {
  const { box, disk, ring, cyl, mesh, screw, rod, bar, brass, gold, bronze, walnut, oak, red, teal, iron, shadow } = parts;
  const machine = group(root, pivot, 0, 0);
  const base = group(machine);
  base.name = 'Launcher frame';
  shadow(base, 4.87, 2.6, 0, 0, 0);
  for (const z of [-.54, .54]) {
    box(base, walnut, 3.02, .249, .255, 0, .416, z);
    box(base, brass, 2.93, .045, .28, 0, .55, z);
    for (const s of [-1, 1]) {
      const x = s * 1.04;
      bar(base, oak, .23, .24, [x, .533, z], [0, height, z]);
      disk(base, iron, .384, .23, x, .38, z * 1.4);
      disk(base, red, .318, .25, x, .38, z * 1.4);
      ring(base, brass, .26, .039, x, .38, z * 1.4 + .128);
      disk(base, brass, .141, .28, x, .38, z * 1.4, 8);
      screw(base, x, .38, z * 1.4 + .16);
      box(base, walnut, .194, .18, 1.01, x, .41, 0);
    }
    disk(base, bronze, .25, .3, 0, height, z);
    disk(base, gold, .164, .36, 0, height, z, 8);
    if (z < 0) screw(base, 0, height, z + .19);
  }
  disk(base, iron, .142, 1.72, 0, height, .125);
  for (const z of [-.346, .346]) {
    for (let i = -2; i <= 2; i++) ring(base, brass, .164, .032, 0, height, z + i * .06);
  }
  const stop = group(machine, 0, height);
  for (const z of [-.37, .37]) box(stop, teal, .795, .118, .124, .407, 0, z);
  disk(stop, gold, .108, .98, .8, 0, 0);
  const arm = group(machine, 0, height);
  box(arm, walnut, 2.1, .205, .234, .726, 0, 0, .042);
  box(arm, oak, 2.04, .102, .242, .703, 0, 0);
  for (const x of [-.28, .281, 1.45]) box(arm, brass, .119, .252, .283, x, 0, 0);
  const cup = group(arm, armLength - .046, 0, 0);
  const scoop = new T.SphereGeometry(.311, 24, 12, 0, tau, Math.PI / 2, Math.PI / 2);
  const shell = mesh(cup, scoop, parts.material(0xa64921, { side: T.DoubleSide }));
  shell.scale.y = .76;
  ring(cup, brass, .306, .038, 0, 0, 0).rotation.x = Math.PI / 2;
  // Drive the short crank from the main pivot outside the A-frame. Its pin
  // never sweeps through a brace and the tray hangs beyond the wheel hubs.
  const crank = group(arm, 0, 0, .895);
  box(crank, walnut, .8, .2, .17, -.4, 0, 0);
  disk(crank, bronze, .18, .19, 0, 0, 0);
  disk(crank, gold, .13, .205, 0, 0, 0, 8);
  screw(crank, 0, 0, .107);
  disk(crank, brass, .118, .205, -.8, 0, 0);
  disk(crank, iron, .076, .64, -.8, 0, .265).name = 'Basket axle';
  const basket = group(crank, -.8, 0, .5);
  basket.name = 'Counterweight basket';
  disk(basket, gold, .094, .74, 0, 0, 0);
  const tray = group(basket, 0, -.17, 0);
  for (const s of [-1, 1]) {
    for (const z of [-.34, .34]) rod(basket, iron, .029, [0,0,z], [s * .42,-.55,z]);
    box(tray, bronze, .066, .266, .68, s * .461, -.322, 0);
  }
  box(tray, iron, 1, .098, .72, 0, -.445, 0);
  const weights = [];
  for (let i = 0; i < 5; i++) {
    const weight = group(tray);
    box(weight, brass, .152, .44, .58, 0, -.176, 0, .022);
    box(weight, gold, .116, .064, .609, 0, -.075, 0);
    weights.push(weight);
  }
  return (rotation, angle, mass) => {
    stop.rotation.z = radians(90 + angle) - .264;
    arm.rotation.z = rotation;
    cup.rotation.z = -rotation;
    basket.rotation.z = -rotation;
    weights.forEach((part, i) => {
      part.visible = i < mass;
      part.position.x = (i - (mass - 1) / 2) * .172;
    });
  };
}

function castles(root, parts, hits) {
  const { box, disk, cyl, mesh, maple, walnut, oak, brass, shadow } = parts;
  const world = new C.World({ gravity: new C.Vec3(0, -g, 0), allowSleep: true });
  Object.assign(world.defaultContactMaterial, { friction: .54, restitution: .32 });
  const ground = new C.Body({ shape: new C.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);
  const active = [];
  const towers = distances.map((center, i) => {
    if (hits.has(i)) return null;
    const tower = group(root);
    tower.name = 'Castle ' + (i + 1);
    const blocks = [], solids = [];
    const color = flags[i];
    const shade = shadow(root, 3.1, 1.85, center, 0, 0);
    function block(x, y, w, h, finish, d = .82) {
      const node = group(tower, center + x, y, 0);
      solids.push(box(node, finish, w, h, d, 0, 0, 0, .035));
      const half = new C.Vec3(w / 2, h / 2, d / 2);
      blocks.push({ node, half });
      return node;
    }
    for (const s of [-1, 1]) {
      block(.537 * s, .225, .478, .45, oak);
      block(.537 * s, .664, .478, .428, maple);
    }
    block(0, .999, 1.57, .242, walnut, .94);
    let target, flag;
    for (let j = -1; j <= 1; j++) {
      const piece = block(.501 * j, 1.365, .5, .49, oak);
      if (j) box(piece, walnut, .149, .283, .027, 0, .016, .411, .012);
      const top = block(.59 * j, 1.897, .341, .26, color, .72);
      if (!j) { target = piece; flag = top; }
    }
    block(0, 1.689, 1.639, .158, maple, .912);
    flag.name = 'Castle flag ' + (i + 1);
    for (let j = 0; j < 3; j++) disk(target, j === 1 ? 0xfff8cf : color, .357 - .116 * j, .045, 0, 0, .496 + .044 * j);
    solids.push(cyl(flag, walnut, .036, .72, 0, .44, 0, 10));
    solids.push(cyl(flag, brass, .064, .093, 0, .8, 0, 10));
    const corners = [new T.Vector2(0, 0), new T.Vector2(.48, -.153), new T.Vector2(0, -.39)];
    const cloth = mesh(flag, new T.ExtrudeGeometry(new T.Shape(corners), { depth: .05, bevelEnabled: false }), color, 0, .748, 0);
    // Only standing castles are targets. Cache their solid bounds and the
    // actual triangular pennant so a shot can skim its sloping edge.
    tower.updateMatrixWorld(true);
    const bounds = solids.map(part => new T.Box3().setFromObject(part));
    const pennant = new T.Triangle(...corners.map(({ x, y }) => cloth.localToWorld(new T.Vector3(x, y, 0))));
    return { center, blocks, shade, bounds, pennant };
  });
  const closest = new T.Vector3();
  function collide(p) {
    return towers.findIndex((tower, i) => !hits.has(i) && (
      tower.bounds.some(box => box.distanceToPoint(p) <= radius) ||
      tower.pennant.closestPointToPoint(p, closest).distanceTo(p) <= radius
    ));
  }
  function topple(index, impact, speed) {
    const tower = towers[index];
    hits.add(index);
    tower.shade.visible = false;
    for (const { node, half } of tower.blocks) {
      const p = node.position;
      // Inset the collision boxes slightly inside the beveled blocks so the
      // solver lets touching pieces separate on the first impact step.
      const body = new C.Body({
        mass: 8 * half.x * half.y * half.z, shape: new C.Box(half.scale(.99)),
        position: new C.Vec3(p.x, p.y, p.z), angularDamping: .24, linearDamping: .24
      });
      const kick = speed / (1 + p.distanceTo(impact));
      // Release the two supporting columns in opposite directions. Even a
      // weak rebound should drop the lintel instead of sliding an intact tower.
      if (p.y < .88) {
        body.velocity.set(.55 * kick, 1.4, 3.8 * Math.sign(p.x - tower.center));
      } else {
        const spread = Math.random() - .5;
        body.velocity.set(.55 * kick + (p.x - tower.center) * 1.65, 3 + .35 * Math.abs(kick), 4 * spread);
        body.angularVelocity.set(6 * spread, 3 * Math.random(), -kick);
      }
      world.addBody(body);
      active.push({ node, body });
    }
  }
  return {
    collide, topple,
    step(dt) {
      world.step(tick, dt, 40);
      for (const { node, body } of active) {
        node.position.copy(body.position);
        node.quaternion.copy(body.quaternion);
      }
    }
  };
}

function trail(root, parts, faint) {
  const material = parts.own(new T.MeshBasicMaterial({
    color: faint ? 0x72634e : 0xc44b25, transparent: faint, opacity: faint ? .39 : 1, toneMapped: false
  }));
  const dots = new T.InstancedMesh(new T.SphereGeometry(faint ? .055 : .069, 12, 8), material, 51);
  dots.count = 0;
  parts.own(dots);
  parts.own(dots.geometry);
  dots.frustumCulled = false;
  root.add(dots);
  const matrix = new T.Matrix4();
  return (shot, elapsed) => {
    const count = Math.min(51, Math.floor(elapsed / .043) + 1);
    dots.count = count;
    for (let i = 0; i < count; i++) {
      const point = shot.position(i * .043);
      dots.setMatrixAt(i, matrix.makeTranslation(point.x, point.y, point.z));
    }
    dots.instanceMatrix.needsUpdate = true;
  };
}

export function catapult({ $, pressed, badge }) {
  let angle = 45, mass = 3;
  const hits = new Set();
  let scored = false, elapsed = 0, shot, distance = 0, prior;
  return ({ root, parts, on }) => {
    courtyard(root, parts);
    const pose = launcher(root, parts);
    const targets = castles(root, parts, hits);
    const trace = trail(root, parts, false), previous = trail(root, parts, true);
    if (prior) previous(prior.shot, prior.elapsed);
    if (shot) trace(shot, elapsed);
    const ball = parts.ball(root, parts.material(0xc94621, { emissive: 0x842702, roughness: .26 }), radius);
    ball.name = 'Projectile';
    parts.glow(ball, 0xff7919, 1.14, 0, 0, 0).material.opacity = .58;
    const ring = parts.ring(ball, parts.gold, radius, .018, 0, 0, 0);
    ring.rotation.y = .91;
    const endAngle = () => radians(90 + angle);
    const drawn = radians(207);
    const status = [...$('#targets').children];
    const slider = $('#angle');
    const weights = [...$('#mass').children];
    let phase = 'ready', arm = endAngle(), time = 0, draw = 0, settle = 0;
    let vx = 0, vy = 0, pending = 0;
    function refresh() {
      const locked = phase !== 'ready';
      status.forEach((flag, i) => flag.classList.toggle('hit', hits.has(i)));
      slider.value = angle;
      slider.disabled = locked;
      slider.nextElementSibling.value = angle + '°';
      $('#fire').disabled = locked;
      weights.forEach((b, i) => {
        b.disabled = locked;
        b.ariaLabel = t('黄铜配重 ' + (i + 1) + ' 块', (i + 1) + ' brass weight' + (i ? 's' : ''));
        pressed(b, mass === i + 1);
      });
      badge(scored ? t('命中目标！', 'Direct Hit!') + '  ★' : '');
      $('#distance').textContent = distance.toFixed(1);
    }
    function aim() {
      if (shot) {
        prior = { shot, elapsed };
        previous(shot, elapsed);
      }
      shot = null;
      refresh();
    }
    function begin(next) {
      phase = next;
      time = draw = 0;
      refresh();
    }
    on(slider, 'input', () => { angle = Number(slider.value); aim(); });
    weights.forEach((b, i) => on(b, 'click', () => { mass = i + 1; aim(); }));
    on($('#fire'), 'click', () => begin('pull'));
    function release() {
      phase = 'swing';
      time = distance = 0;
      scored = false;
      aim();
      elapsed = 0;
      sound('release');
    }
    function land(index) {
      const speed = phase === 'flight' ? shot.vx : vx;
      phase = 'fall';
      time = 0;
      if (index >= 0) {
        scored = true;
        targets.topple(index, ball.position, speed);
        sound('clatter');
        settle = 3.4;
      } else sound('thud');
      vx = speed * (index >= 0 ? -.32 : .24);
      vy = index >= 0 ? 2.35 : Math.abs(shot.vy - g * elapsed) * .32;
      refresh();
    }
    function advanceBall(dt) {
      // Use the same short steps for the parabola and every rebound. A slow
      // frame must neither skip a block nor extend the time allowed to bounce.
      const flying = phase === 'flight';
      pending += dt;
      while (pending >= tick) {
        pending -= tick;
        if (flying) {
          elapsed = Math.min(shot.time, elapsed + tick);
          ball.position.copy(shot.position(elapsed));
          distance = ball.position.x - shot.start.x;
        } else {
          time += tick;
          ball.position.x += vx * tick;
          ball.position.y += vy * tick - g * tick * tick / 2;
          vy -= g * tick;
          if (ball.position.y < radius) {
            ball.position.y = radius;
            vy *= -.36;
            vx *= .72;
          }
        }
        const index = targets.collide(ball.position);
        if (index >= 0 || (flying && elapsed === shot.time)) {
          land(index);
          break; // Render the impact and carry any remaining time into the rebound.
        }
        if (!flying && time >= .88) {
          phase = 'ready';
          ball.position.copy(tip(arm));
          refresh();
          break;
        }
      }
      if (flying) {
        trace(shot, elapsed);
        $('#distance').textContent = distance.toFixed(1);
      }
    }
    return {
      responsiveView(compact) {
        return { w: compact ? 14.47 : 16.86, h: compact ? 8.73 : 9.3, y: 3.08, x: -.22,
          yaw: compact ? -.65 : -.078, pitch: compact ? .455 : .215,
          top: compact ? 62 : 0, bottom: compact ? 46 : 0 };
      },
      refresh,
      grab(p) {
        if (phase !== 'ready' || p.x < pivot - 3.22 || p.x > pivot + 1.21 || p.y < 0 || p.y > 4.56) return;
        begin('hand');
        return {
          move(q) {
            const next = clamp(Math.max(p.x - q.x, p.y - q.y) / 1.7, 0, 1);
            if (next === 1 && draw < 1) sound('gear');
            draw = next;
          },
          end(ok) {
            if (ok && draw > .07) release();
            else {
              phase = 'ready';
              if (shot) trace(shot, elapsed);
              refresh();
            }
          }
        };
      },
      update(dt) {
        if (phase === 'pull' || phase === 'swing') time += dt;
        if (phase === 'pull') {
          draw = Math.min(1, time * 1.68);
          if (draw === 1) { sound('gear'); release(); }
        }
        if (phase === 'swing' && time >= .196) {
          shot = trajectory(angle, mass, draw);
          phase = 'flight';
          time = elapsed = pending = 0;
          ball.position.copy(shot.start);
        }
        if (phase === 'ready' || phase === 'hand' || phase === 'pull' || phase === 'swing') {
          const pulled = phase === 'ready' ? 0 : draw;
          const swing = phase === 'swing' ? 1 - (time / .196) ** 2 : 1;
          arm = endAngle() + (drawn - endAngle()) * pulled * swing;
          ball.position.copy(tip(arm));
          if (!shot || pulled > 0) {
            const preview = trajectory(angle, mass, pulled || 1);
            trace(preview, Math.min(.64, preview.time));
          }
        } else {
          arm = endAngle();
          advanceBall(dt);
          ball.rotation.z -= 9 * dt;
        }
        pose(arm, angle, mass);
        if (settle > 0) {
          targets.step(dt);
          settle -= dt;
        }
        return (phase !== 'ready' && phase !== 'hand') || settle > 0;
      }
    };
  };
}
