import { T, tau, group, link, bench } from './models.js';
import { crank } from './studio.js';
import { sound } from './audio.js';
import { t } from './i18n.js';

const radius = .91, length = 2.7, shaftY = 2.16, headY = 6.58, wheelZ = -2.64;
const handleOffset = .51;
const cycle = 2 * tau;

export function motion(angle) {
  const phase = T.MathUtils.euclideanModulo(angle, cycle);
  const stroke = Math.floor(phase / Math.PI);
  const x = radius * Math.sin(phase);
  const y = radius * Math.cos(phase);
  // Fixed rod length gives the upper circle/slider intersection. The linked
  // rod's tilt from vertical is asin(x / length).
  const piston = y + Math.sqrt(length * length - x * x);
  const open = Math.sin(phase) ** 2;
  return { phase, stroke, x, y, piston, intake: stroke === 0 ? open : 0, exhaust: stroke === 3 ? open : 0 };
}

function stand(root, parts, compact) {
  const { box, rod, cyl, bar, disk, brass, bronze, iron, gold, teal, walnut, oak, steel, shadow } = parts;
  const base = group(root, 0, 0, -1.05);
  bench(root, parts, 5.95, compact);
  box(base, walnut, 5.7, .27, 5.22, 0, .153, 0, .09);
  box(base, brass, 5.6, .045, 5.13, 0, .274, 0);
  box(base, oak, 5.59, .151, 5.12, 0, .36, 0, .05);
  box(base, teal, 5.03, .068, 4.65, 0, .44, 0);
  for (const x of [-2.32, 2.32]) for (const z of [-2.1, 2.1]) {
    cyl(base, gold, .113, .069, x, .505, z, 6);
  }
  shadow(base, 4.6, 4.2, 0, .48, 0, .6);
  // Both shaft bearings lie behind the exposed crank web.
  for (const z of [-3.15, -1.09]) {
    box(root, iron, 1.85, .19, .61, 0, .57, z);
    for (const side of [-1, 1]) {
      bar(root, iron, .274, .36, [side * .71, .64, z], [side * .18, shaftY, z]);
      cyl(root, brass, .089, .105, side * .78, .694, z, 6);
    }
    disk(root, iron, .48, .47, 0, shaftY, z);
    disk(root, bronze, .35, .48, 0, shaftY, z);
    disk(root, brass, .299, .5, 0, shaftY, z);
  }
  disk(root, steel, .193, 3.18, 0, shaftY, -1.87);
  for (const side of [-1, 1]) {
    const x = 1.275 * side;
    box(root, iron, .67, .2, 1.35, x, .57, .02, .064);
    box(root, teal, .49, .17, 1.17, x, .737, .02);
    cyl(root, brass, .167, .32, x, .95, -.48);
    rod(root, iron, .106, [x, 1.02, -.48], [x, 3.62, -.48]);
    cyl(root, gold, .149, .189, x, 3.41, -.48);
    box(root, iron, .56, .2, 1.29, x, 3.58, .02);
    cyl(root, steel, .073, 3.14, x, 5.19, -.33);
    cyl(root, brass, .129, .21, x, 6.5, -.33, 6);
  }
}

function mechanism(root, parts) {
  const { box, disk, ring, bar, ball, screw, cyl, brass, gold, bronze, steel, iron, red, material } = parts;
  const fly = group(root, 0, shaftY, wheelZ);
  const rim = new T.ExtrudeGeometry(annulus(1.61, 1.282), {
    depth: .29, bevelThickness: .044, bevelSize: .048, bevelSegments: 4, curveSegments: 48
  });
  parts.mesh(fly, rim, brass, 0, 0, -.145);
  for (const z of [-.18, .18]) {
    ring(fly, gold, 1.58, .038, 0, 0, z);
    ring(fly, bronze, 1.348, .044, 0, 0, z);
    ring(fly, iron, 1.41, .017, 0, 0, z);
  }
  for (let i = 0; i < 8; i++) {
    const spoke = group(fly);
    spoke.rotation.z = i * tau / 8;
    box(spoke, brass, .183, 1.31, .18, 0, .687, 0, .053);
    screw(spoke, 0, 1.49, .196);
  }
  disk(fly, bronze, .424, .503, 0, 0, 0);
  disk(fly, gold, .368, .519, 0, 0, 0);
  disk(fly, red, .145, .28, 0, -1.472, .34);
  ball(fly, red, .176, 0, -1.472, handleOffset).name = 'Flywheel handle';
  const web = group(root, 0, shaftY);
  for (const z of [-.34, .342]) {
    disk(web, iron, .398, .213, 0, -.068, z);
    disk(web, brass, .456, .213, 0, -.641, z);
    disk(web, bronze, .305, .226, 0, -.641, z);
    disk(web, gold, .233, .235, 0, -.641, z);
    box(web, iron, .44, 1.21, .193, 0, .354, z, .045);
    disk(web, iron, .31, .192, 0, radius, z);
  }
  disk(web, steel, .204, .965, 0, radius, 0);
  disk(web, brass, .136, .109, 0, radius, .543, 6);
  disk(web, gold, .22, .065, 0, 0, .48);
  disk(web, bronze, .154, .083, 0, 0, .51, 6);
  const rod = group(root);
  box(rod, brass, .253, 1, .216, 0, 0, 0, .034);
  box(rod, bronze, .104, .8, .04, 0, 0, .105);
  disk(web, gold, .316, .286, 0, radius, 0);
  const piston = group(root);
  const aluminium = material(0xe8eff5, { metalness: .62, roughness: .34 });
  cyl(piston, aluminium, .872, .904, 0, .074, 0, 64);
  for (const y of [-.347, .176, .299, .424]) {
    cyl(piston, iron, .89, .049, 0, y, 0, 64);
    ring(piston, steel, .878, .019, 0, y + .038, 0).rotation.x = Math.PI / 2;
  }
  disk(piston, steel, .18, 1.78, 0, 0, 0);
  disk(piston, brass, .137, .066, 0, 0, .894, 6);
  screw(piston, 0, 0, .931);
  return pose => {
    fly.rotation.z = web.rotation.z = -pose.phase;
    piston.position.y = shaftY + pose.piston;
    link(rod, [pose.x, shaftY + pose.y, 0], [0, piston.position.y, 0]);
  };
}

function annulus(outer, inner) {
  const shape = new T.Shape();
  shape.absarc(0, 0, outer, 0, tau, false);
  const hole = new T.Path();
  hole.absarc(0, 0, inner, 0, tau, true);
  shape.holes.push(hole);
  return shape;
}

function cylinder(root, parts) {
  const { mesh, material, cyl, rod, ring, glow, iron, gold, steel, brass, bronze } = parts;
  const glass = material(0xbcebf6, { transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide,
    metalness: .23, roughness: .1 });
  const tube = mesh(root, new T.CylinderGeometry(1, 1, headY - 3.5, 72, 1, true), glass, 0, (headY + 3.5) / 2, 0);
  tube.renderOrder = 3;
  const reflection = material(0xffffff, { transparent: true, opacity: .43, depthWrite: false });
  for (const a of [-1.89, -.06, .035]) {
    mesh(root, new T.CylinderGeometry(1.01, 1.01, 2.79, 4, 1, true, a, a < -1 ? .096 : .036),
      reflection, 0, 5.08, 0).renderOrder = 4;
  }
  for (const y of [3.55, headY]) {
    for (const dy of [-.074, .074]) ring(root, gold, 1.018, .044, 0, y + dy, 0).rotation.x = Math.PI / 2;
    const collar = mesh(root, new T.ExtrudeGeometry(annulus(1.066, .935), {
      depth: .142, bevelEnabled: false, curveSegments: 36
    }), bronze, 0, y + .071, 0);
    collar.rotation.x = Math.PI / 2;
  }
  cyl(root, iron, 1.171, .223, 0, headY + .16, 0, 64);
  cyl(root, brass, 1.181, .079, 0, headY + .291, 0, 64);
  const valves = [];
  for (const s of [-1, 1]) {
    const x = s * .527;
    const m = material(s < 0 ? 0x3982a8 : 0xa1432b, { metalness: .26, roughness: .28 });
    const valve = group(root, x, headY, 0);
    valves.push(valve);
    cyl(valve, m, .287, .094, 0, -.063, 0, 36, .202);
    cyl(valve, steel, .065, 1.03, 0, .49, 0);
    cyl(valve, m, .207, .11, 0, .996, 0);
    cyl(valve, gold, .116, .062, 0, 1.08, 0, 6);
    const coils = Array.from({ length: 81 }, (_, i) => new T.Vector3(
      Math.cos(i * Math.PI / 8) * .13, i / 80, Math.sin(i * Math.PI / 8) * .13));
    valve.userData.spring = mesh(root, new T.TubeGeometry(new T.CatmullRomCurve3(coils), 80, .03, 6), steel, x, headY + .32, 0);
    const path = [[.75, .154], [1.48, .154], [1.75, .24], [1.86, .49], [1.86, .88]]
      .map(([u, v]) => new T.Vector3(s * u, headY + v, -.16));
    mesh(root, new T.TubeGeometry(new T.CatmullRomCurve3(path), 30, .167, 24), m);
    cyl(root, brass, .222, .09, s * 1.86, headY + .836, -.16);
    cyl(root, iron, .145, .02, s * 1.86, headY + .876, -.16);
  }
  cyl(root, 0xfff4d9, .114, .576, 0, headY + .544, .157);
  for (const y of [.48, .58, .68]) cyl(root, 0xfff4d9, .144, .046, 0, headY + y, .157);
  cyl(root, steel, .176, .145, 0, headY + .334, .157, 6);
  cyl(root, brass, .078, .106, 0, headY + .859, .157);
  rod(root, steel, .058, [0, headY - .107, .157], [0, headY + .04, .157]);
  const gas = material(0xffffff, { transparent: true, depthWrite: false, opacity: .39 });
  const charge = cyl(root, gas, .927, 1, 0, 0, 0, 56);
  charge.renderOrder = 1;
  const mist = glow(root, 0xffffff, 2.2, 0, 5.5, .53);
  const flash = glow(root, 0xffae22, 2.56, 0, headY - .19, .81);
  const spark = new T.PointLight(0xffbf47, 0, 3);
  spark.position.set(0, headY - .196, .42);
  root.add(spark);
  const palette = [0x69adcd, 0xe0a547, 0xe86427, 0x846f65];
  return (pose, ignition) => {
    const floor = shaftY + pose.piston + .526;
    charge.scale.y = headY - floor;
    charge.position.y = mist.position.y = (floor + headY) / 2;
    gas.color.setHex(palette[pose.stroke]);
    gas.emissive.copy(gas.color);
    gas.emissiveIntensity = pose.stroke === 2 ? 1.5 : .38;
    gas.opacity = pose.stroke === 3 ? .35 : .56;
    mist.material.color.copy(gas.color);
    mist.material.opacity = pose.stroke === 3 ? .07 : .6;
    mist.scale.y = Math.max(.44, charge.scale.y * 1.46);
    flash.material.opacity = ignition;
    spark.intensity = 8 * ignition;
    valves.forEach((valve, i) => {
      const lift = (i ? pose.exhaust : pose.intake) * .36;
      valve.position.y = headY - lift;
      valve.userData.spring.scale.y = .633 - lift;
    });
  };
}

export function engine({ $, transport }) {
  let angle = 1.5, throttle = 0, previous = 35;
  return ({ root, parts, compact, on }) => {
    stand(root, parts, compact);
    const move = mechanism(root, parts);
    const gas = cylinder(root, parts);
    let flash = 0, stroke = -1, handSpeed = 0, last = 0;
    const slider = $('#throttle');
    const speed = () => Math.round(throttle * .96);
    function refresh() {
      slider.value = throttle;
      slider.nextElementSibling.value = throttle + '%';
      transport($('#run'), throttle > 0, t('启动引擎', 'Start engine'));
    }
    function setThrottle(v) {
      throttle = v;
      handSpeed = 0;
      if (v) previous = v;
      refresh();
    }
    on(slider, 'input', () => setThrottle(Number(slider.value)));
    on($('#run'), 'click', () => setThrottle(throttle ? 0 : previous));
    function rotate(delta) {
      const before = Math.floor((angle - tau) / cycle);
      angle += delta;
      if (Math.floor((angle - tau) / cycle) > before) {
        flash = 1;
        sound('chug', throttle / 100);
      }
    }
    return {
      view: { w: 8.27, h: 9.32, x: -.53, y: 3.71, pitch: .17, yaw: -.605,
        top: compact ? 71 : 0, bottom: compact ? 57 : 25 },
      depth: wheelZ + handleOffset,
      refresh,
      grab(p) {
        if (Math.hypot(p.x, p.y - shaftY) > 2.22) return;
        setThrottle(0);
        last = performance.now();
        return crank(p, 0, shaftY, delta => {
          const now = performance.now();
          handSpeed = Math.round(Math.abs(delta) * 60000 / (tau * Math.max(16, now - last)));
          last = now;
          rotate(-delta);
        }, () => { handSpeed = 0; });
      },
      update(dt) {
        if (throttle) rotate(dt * tau * speed() / 60);
        const pose = motion(angle);
        move(pose);
        const ignition = pose.stroke === 2 ? flash : 0;
        gas(pose, ignition);
        flash = Math.max(0, ignition - dt * 5.3);
        if (handSpeed && performance.now() - last >= 120) handSpeed = 0;
        if (stroke !== pose.stroke) {
          stroke = pose.stroke;
          [...$('#strokes').children].forEach((node, i) => {
            if (i === stroke) node.setAttribute('aria-current', 'step');
            else node.removeAttribute('aria-current');
          });
        }
        $('#degrees').textContent = Math.floor(pose.phase * 360 / tau) + '°';
        $('#rpm').textContent = speed() || handSpeed;
        // A lit frame always needs a successor, even if this step consumed
        // the rest of the flash. Keep checking for a stationary hand, too.
        return Boolean(throttle || ignition || handSpeed);
      }
    };
  };
}
