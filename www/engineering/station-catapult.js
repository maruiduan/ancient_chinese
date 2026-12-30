import * as C from '../shared/physics/cannon-es.js';
import { T, tau, radians, clamp, group, landscape } from './models.js';
import { sound } from './audio.js';
import { t } from './i18n.js';

const g = 9.81, pivot = -5.65, height = 1.77, armLength = 1.92, radius = .204;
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
  const base = group(root, pivot, 0, 0);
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
    screw(base, 0, height, z + .19);
  }
  disk(base, iron, .142, 1.47, 0, height, 0);
  for (const z of [-.346, .346]) {
    for (let i = -2; i <= 2; i++) ring(base, brass, .164, .032, 0, height, z + i * .06);
  }
  const stop = group(base, 0, height);
  for (const z of [-.37, .37]) box(stop, teal, .795, .118, .124, .407, 0, z);
  disk(stop, gold, .108, .98, .8, 0, 0);
  const arm = group(base, 0, height);
  box(arm, walnut, 2.72, .205, .234, .416, 0, 0, .042);
  box(arm, oak, 2.58, .102, .242, .433, 0, 0);
  for (const x of [-.88, -.28, .281, 1.45]) box(arm, brass, .119, .252, .283, x, 0, 0);
  const cup = group(arm, armLength - .046, 0, 0);
  const scoop = new T.SphereGeometry(.311, 24, 12, 0, tau, Math.PI / 2, Math.PI / 2);
  const shell = mesh(cup, scoop, parts.material(0xa64921, { side: T.DoubleSide }));
  shell.scale.y = .76;
  ring(cup, brass, .306, .038, 0, 0, 0).rotation.x = Math.PI / 2;
  // Hang the basket outside the A-frame so the individual weights stay visible.
  disk(arm, iron, .076, 1.27, -.87, 0, .56);
  const basket = group(arm, -.87, 0, 1.16);
  disk(basket, gold, .105, .72, 0, 0, 0);
  for (const s of [-1, 1]) {
    rod(basket, iron, .029, [0,0,.34], [s * .42,-.38,.34]);
    box(basket, bronze, .066, .266, .68, s * .461, -.322, 0);
  }
  box(basket, iron, 1, .098, .72, 0, -.445, 0);
  const weights = [];
  for (let i = 0; i < 5; i++) {
    const weight = group(basket);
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
    const blocks = [];
    const color = flags[i];
    const shade = shadow(root, 3.1, 1.85, center, 0, 0);
    function block(x, y, w, h, finish, d = .82) {
      const node = group(root, center + x, y, 0);
      box(node, finish, w, h, d, 0, 0, 0, .035);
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
    cyl(flag, walnut, .036, .828, 0, .5, 0, 10);
    cyl(flag, brass, .064, .093, 0, .914, 0, 10);
    const shape = new T.Shape();
    shape.moveTo(0, 0); shape.lineTo(.655, -.137); shape.lineTo(0, -.407); shape.closePath();
    mesh(flag, new T.ExtrudeGeometry(shape, { depth: .05, bevelEnabled: false }), color, 0, .862, 0);
    return { center, blocks, shade };
  });
  function collide(p) {
    return towers.findIndex((tower, i) => !hits.has(i) && tower.blocks.some(({ node, half }) => {
      const dx = Math.max(0, Math.abs(p.x - node.position.x) - half.x);
      const dy = Math.max(0, Math.abs(p.y - node.position.y) - half.y);
      return dx * dx + dy * dy <= radius * radius;
    }));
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
        body.velocity.set(.55 * kick + (p.x - tower.center) * 1.65, 3 + .35 * kick, 4 * spread);
        body.angularVelocity.set(6 * spread, 3 * Math.random(), -kick);
      }
      world.addBody(body);
      active.push({ node, body });
    }
  }
  return {
    collide, topple,
    step(dt) {
      world.step(1 / 120, dt, 40);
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
  let hit = -1, elapsed = 0, shot, distance = 0, prior;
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
    let vx = 0, vy = 0;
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
      badge(hit >= 0 ? t('命中目标！', 'Direct Hit!') + '  ★' : '');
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
      time = draw = distance = 0;
      hit = -1;
      aim();
      elapsed = 0;
    }
    on(slider, 'input', () => { angle = Number(slider.value); aim(); });
    weights.forEach((b, i) => on(b, 'click', () => { mass = i + 1; aim(); }));
    on($('#fire'), 'click', () => begin('pull'));
    function release() {
      phase = 'swing';
      time = 0;
      sound('release');
    }
    function land(index) {
      const speed = phase === 'flight' ? shot.vx : vx;
      hit = index;
      phase = 'fall';
      time = 0;
      if (index >= 0) {
        targets.topple(index, ball.position, speed);
        sound('clatter');
        settle = 3.4;
      } else sound('thud');
      vx = speed * (index >= 0 ? -.32 : .24);
      vy = index >= 0 ? 2.35 : Math.abs(shot.vy - g * elapsed) * .32;
      refresh();
    }
    function fly(dt) {
      // Sample the exact parabola in short intervals so even a slow frame
      // cannot step across the thinnest battlement.
      const end = Math.min(shot.time, elapsed + dt);
      while (elapsed < end) {
        elapsed = Math.min(end, elapsed + 1 / 120);
        ball.position.copy(shot.position(elapsed));
        distance = ball.position.x - shot.start.x;
        const index = targets.collide(ball.position);
        if (index >= 0 || elapsed === shot.time) { land(index); break; }
      }
      trace(shot, elapsed);
      $('#distance').textContent = distance.toFixed(1);
    }
    function fall(dt) {
      // A short shot can still strike the base of a tower on the rebound.
      while (dt > 0) {
        const step = Math.min(dt, 1 / 120);
        dt -= step;
        ball.position.x += vx * step;
        ball.position.y += vy * step - g * step * step / 2;
        vy -= g * step;
        if (ball.position.y < radius) {
          ball.position.y = radius;
          vy *= -.36;
          vx *= .72;
        }
        if (hit < 0) {
          const index = targets.collide(ball.position);
          if (index >= 0) { land(index); break; }
        }
      }
      if (time >= .88) {
        phase = 'ready';
        // The studio renders this update even when it is the last frame.
        ball.position.copy(tip(arm));
        refresh();
      }
    }
    return {
      responsiveView(compact) {
        return { w: compact ? 14.47 : 16.86, h: 8.73, y: 3.08, x: -.22,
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
            else { phase = 'ready'; refresh(); }
          }
        };
      },
      update(dt) {
        time += dt;
        if (phase === 'pull') {
          draw = Math.min(1, time * 1.68);
          if (draw === 1) { sound('gear'); release(); }
        }
        if (phase === 'swing' && time >= .196) {
          shot = trajectory(angle, mass, draw);
          phase = 'flight';
          time = elapsed = 0;
        }
        if (phase === 'ready' || phase === 'hand' || phase === 'pull' || phase === 'swing') {
          const pulled = phase === 'ready' ? 0 : draw;
          const swing = phase === 'swing' ? 1 - (time / .196) ** 2 : 1;
          arm = endAngle() + (drawn - endAngle()) * pulled * swing;
          ball.position.copy(tip(arm));
          if (!shot) {
            const preview = trajectory(angle, mass, pulled || 1);
            trace(preview, Math.min(.64, preview.time));
          }
        } else {
          arm = endAngle();
          if (phase === 'flight') fly(dt);
          else fall(dt);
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
