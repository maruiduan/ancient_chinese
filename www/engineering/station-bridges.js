import { T, tau, group, link, landscape } from './models.js';
import { sound } from './audio.js';
import { t } from './i18n.js';

const half = 4.3, level = 3.65, capacities = [2, 4, 5];

function canyon(root, parts) {
  const { box, cyl, mesh, own, material, shadow } = parts;
  const pine = landscape(root, parts, 2.53);
  const stone = new T.IcosahedronGeometry(1, 0);
  const strata = [0xcf8962, 0xe6a771, 0xe0a16c, 0xf0bf87, 0xd89869];
  for (const side of [-1, 1]) {
    const bank = group(root);
    bank.rotation.y = side < 0 ? Math.PI : 0;
    for (let i = 0; i < 5; i++) {
      for (let j = -1; j <= 1; j++) {
        const inset = Math.sin(i * 3 + j * 2) * .14 - .13 * (4 - i);
        box(bank, strata[i], 10, .75, 3.08, 9.26 + inset, .025 + i * .732, j * 3, .145);
      }
    }
    box(bank, 0x94ae58, 11, .29, 9, 10.16, 3.49, 0, .14);
    box(bank, 0xeec28b, 1.15, .65, 2.24, 4.69, 3.08, 0, .065);
    box(bank, 0xb5754d, 1.22, .18, 2.29, 4.7, 3.33, 0);
    box(bank, 0xffd99c, 9, .057, 1.85, 9.31, 3.64, 0);
    for (const [x, z, size] of [[5.3,-1.72,1.03],[6.4,-2.9,1.67],[8,-2.3,1.25],[4.9,-3.4,.73],[7,2.2,1.02],[8.6,3,1.4],[9.5,-3,1.62]]) {
      pine(bank, x, 3.61, side * z, size * (side > 0 ? .96 : 1.12));
    }
    for (let i = 0; i < 14; i++) {
      const x = 3.15 + .5 * Math.cos(i * 31 + side);
      const z = Math.sin(i * 9.7) * 4.6;
      const boulder = mesh(bank, stone, strata[i % 5], x, .035, z);
      boulder.scale.set(.4 + .27 * Math.sin(i), .38 + .18 * Math.cos(i), .44);
      shadow(bank, 1.3, .8, x, 0, z);
    }
    for (let i = 0; i < 8; i++) {
      const x = 4.78 + i * .36, z = side * (1.45 + .8 * Math.sin(i * i) ** 2);
      const bush = mesh(bank, stone, i % 2 ? 0x719947 : 0xb6bd52, x, 3.68, z);
      bush.scale.set(.31, .18 + .15 * Math.cos(i), .31);
    }
  }
  const river = material(0x329dc3, { roughness: .28, metalness: .12 });
  box(root, river, 33, .28, 30, 0, -.14, 4, 0);
  const ripple = own(new T.MeshBasicMaterial({ color: 0xe2fbff, transparent: true, opacity: .74 }));
  const glints = [];
  for (let i = 0; i < 42; i++) {
    const item = cyl(root, ripple, .09, .006, Math.sin(i * 5.17) * 3.2, .014, -5 + i * .36, 8);
    item.scale.set(1.4 + (i * 7.36 % 4), 1, .62);
    glints.push(item);
  }
  return glints;
}

function truck(root, parts, i) {
  const { box, disk, brass, iron, steel, maple, walnut } = parts;
  const p = group(root);
  p.name = 'Truck ' + (i + 1);
  const color = [0xdb452a, 0xf2a829, 0x228578, 0x568ac1, 0xd87029, 0xb64649][i];
  box(p, iron, 1, .145, .59, 0, .21, 0);
  box(p, color, .42, .55, .62, .25, .5, 0, .052);
  box(p, 0x74c8dc, .42, .21, .645, .28, .598, 0);
  box(p, color, .46, .095, .678, .25, .771, 0);
  box(p, color, .17, .2, .61, .45, .375, 0);
  box(p, steel, .09, .09, .676, .515, .224, 0);
  box(p, walnut, .575, .32, .56, -.252, .44, 0);
  for (let j = 0; j < 3; j++) box(p, maple, .159, .23, .51, -.437 + j * .18, .588, 0);
  for (const s of [-1, 1]) {
    box(p, color, .592, .24, .058, -.25, .452, .295 * s);
    box(p, brass, .05, .09, .11, .547, .385, s * .219);
    for (const x of [-.311, .312]) {
      disk(p, 0x252429, .157, .144, x, .157, .328 * s, 20);
      disk(p, brass, .083, .151, x, .157, .334 * s, 20);
    }
  }
  return p;
}

// A lit, outlined 3D arrow pair sitting just in front of a structural member.
function forces(parent, parts, compression, size) {
  const { mesh, glow, own } = parts;
  const pair = group(parent);
  const color = compression ? 0xe34221 : 0x008376;
  const fill = own(new T.MeshBasicMaterial({ color, toneMapped: false }));
  const outline = own(new T.MeshBasicMaterial({ color: 0xfff8cd }));
  const shape = new T.Shape();
  shape.moveTo(-.45, -.066);
  for (const [x, y] of [[.127,-.066],[.127,-.19],[.45,0],[.127,.19],[.127,.066],[-.45,.066]]) shape.lineTo(x, y);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { depth: .045, bevelEnabled: false });
  for (const s of [-1, 1]) {
    const arrow = group(pair, s * .556);
    arrow.rotation.z = (s === 1) === compression ? Math.PI : 0;
    glow(arrow, color, 1.3, 0, 0, -.025).material.opacity = .32;
    mesh(arrow, geo, outline).scale.set(1.17, 1.54, 1);
    mesh(arrow, geo, fill, 0, 0, .052);
  }
  pair.scale.setScalar(size);
  return pair;
}

function structure(root, parts, type) {
  const { bar, box, disk, oak, walnut, brass, gold, red, teal } = parts;
  const members = [], arrows = group(root);
  const count = 24, step = 2 * half / count;
  function beam(m, w, d, a, b) {
    const part = bar(root, m, w, d, a, b);
    members.push(bend => link(part, [a[0], a[1] + bend(a[0]), a[2]], [b[0], b[1] + bend(b[0]), b[2]]));
    return part;
  }
  function pin(x, y, z) {
    const part = disk(root, gold, .089, .077, x, y, z, 12);
    members.push(bend => { part.position.y = y + bend(x); });
  }
  function mark(compression, x, y, slope, size) {
    const arrow = forces(arrows, parts, compression, size);
    arrow.position.set(x, y, 1.135);
    members.push(bend => {
      arrow.position.y = y + bend(x);
      arrow.rotation.z = Math.atan(slope + bend(x + .5) - bend(x - .5));
    });
  }
  const arch = x => level - .47 - 2.26 * (x / half) ** 2;
  for (let i = 0; i < count; i++) {
    const x = -half + step * (i + .5);
    const plank = box(root, i % 2 ? oak : 0xd9954d, step, .16, 1.99, x, level - .08, 0, .016);
    members.push(bend => {
      plank.position.y = level - .08 + bend(x);
      plank.rotation.z = Math.atan(bend(x + .5) - bend(x - .5));
    });
  }
  for (const z of [-.87, .87]) {
    for (let i = 0; i < count; i++) {
      const x = -half + step * i, next = x + step;
      beam(type === 2 ? teal : walnut, .23, .2, [x, level - .24, z], [next, level - .24, z]);
      if (type === 1) {
        beam(i % 2 ? 0xde9861 : 0xefba81, .36, .25, [x, arch(x), z], [next, arch(next), z]);
        if (i % 3 === 0 && i !== 12) beam(walnut, .16, .17, [x, arch(x), z], [x, level - .25, z]);
      }
    }
    if (type === 1) {
      beam(walnut, .16, .17, [half, arch(half), z], [half, level - .25, z]);
      for (const x of [-half, half]) box(root, 0xc58c57, .68, .63, .6, x, arch(x) - .24, z);
    }
    if (type === 2) {
      const bottom = level - .22, top = level + 1.4, run = half / 4;
      for (let i = 0; i <= 8; i++) {
        const x = -half + run * i, y = i % 2 ? top : bottom;
        if (i < 8) beam(oak, .17, .165, [x, y, z], [x + run, i % 2 ? bottom : top, z]);
        if (i % 2 && i < 7) beam(red, .197, .2, [x, top, z], [x + 2 * run, top, z]);
        pin(x, y, z + .11);
        if (i % 2 && z > 0) beam(brass, .089, .09, [x, top, -z], [x, top, z]).name = 'Truss crossbar';
      }
    }
    for (const x of [-half, half]) box(root, brass, .38, .31, .39, x, level - .34, z);
  }
  if (type === 0) {
    mark(true, 0, level + .043, 0, 1.19);
    mark(false, 0, level - .46, 0, 1.19);
  } else if (type === 1) {
    for (const s of [-1, 1]) mark(true, s * 2.25, arch(2.25), -s * .55, 1);
    mark(false, 0, level - .21, 0, 1);
  } else {
    mark(true, 0, level + 1.425, 0, 1.03);
    mark(false, 0, level - .23, 0, 1.03);
    for (const s of [-1, 1]) mark(true, s * 3.76, level + .6, -s * 1.5, .66);
  }
  return { arrows, bend: f => members.forEach(update => update(f)) };
}

export function bridges({ $, pressed, badge }) {
  let type = 2, load = 1, show = true, sag = 0;
  return ({ root, parts, compact, rebuild, on }) => {
    const glints = canyon(root, parts);
    const bridge = structure(root, parts, type);
    const vehicles = Array.from({ length: 6 }, (_, i) => truck(root, parts, i));
    const capacity = capacities[type];
    // Lower trucks from under the truss, leaving room for deck tilt and wobble.
    const dropScale = type === 2 ? .42 : 2.4;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let drop = 0, wobble = 0;
    const overloaded = () => load > capacity;

    function refresh() {
      [...$('#structure').children].forEach((node, i) => pressed(node, type === i));
      pressed($('#arrows'), show);
      bridge.arrows.visible = show;
      $('.forces').hidden = !show;
      $('#load').textContent = load + ' / ' + capacity;
      const bar = $('#capacity');
      bar.max = capacity;
      bar.value = load;
      bar.classList.toggle('full', load === capacity);
      bar.classList.toggle('over', overloaded());
      bar.ariaLabel = t('载重', 'Truck load');
      $('#remove').disabled = $('#clear').disabled = !load;
      $('#repair').hidden = !overloaded();
      $('#add').hidden = overloaded();
      badge(overloaded() ? t('超重啦！', 'Too heavy!') : '');
    }
    function change(next) {
      if (next > 6 || next < 0) return;
      drop = next > load && !reduced ? 1 : 0;
      load = next;
      if (overloaded()) { sound('thud'); wobble = reduced ? 0 : 1.3; }
      else wobble = 0;
      refresh();
    }
    [...$('#structure').children].forEach((node, i) => on(node, 'click', () => {
      if (i === type) return;
      type = i;
      sag = 0;
      rebuild();
    }));
    if (overloaded()) change(load);
    on($('#add'), 'click', () => change(load + 1));
    on($('#remove'), 'click', () => change(load - 1));
    for (const id of ['#clear', '#repair']) on($(id), 'click', () => change(0));
    on($('#arrows'), 'click', () => { show = !show; refresh(); });
    function bend(x) {
      const shape = Math.max(0, 1 - (x / half) ** 2);
      return -sag * shape + wobble * .16 * Math.sin(22 * wobble + .65 * x) * shape;
    }
    return {
      view: { w: compact ? 11.9 : 14.6, h: 7.85, y: 3.37, yaw: -.18, pitch: compact ? .33 : .265, top: compact ? 62 : 0, bottom: compact ? 35 : 0 },
      refresh,
      grab(p) {
        if (Math.abs(p.x) > half + .4 || Math.abs(p.y - level - bend(p.x)) > 1.35) return;
        return { end(ok, q) {
          if (ok && p.distanceTo(q) < .43 && !overloaded()) { change(load + 1); sound(); }
        }};
      },
      update(dt) {
        const target = [ .76, .45, .29 ][type] * load / capacity + (overloaded() ? .57 : 0);
        const before = drop;
        drop = Math.max(0, drop - dt * 2.4);
        if (before > .24 && drop <= .24 && !overloaded()) sound('gear');
        wobble = Math.max(0, wobble - dt);
        sag += (target - sag) * (reduced ? 1 : 1 - Math.exp(-8 * dt));
        bridge.bend(bend);
        vehicles.forEach((truck, i) => {
          truck.visible = i < load;
          if (!truck.visible) return;
          const x = (i - (load - 1) / 2) * 1.275;
          const bounce = i === load - 1 ? Math.abs(drop * (drop - .24)) * dropScale : 0;
          truck.position.set(x, level + bend(x) + bounce, 0);
          truck.rotation.z = Math.atan(bend(x + .5) - bend(x - .5));
        });
        if (!reduced) for (const g of glints) {
          g.position.z += dt * .47;
          if (g.position.z > 10) g.position.z -= 15;
        }
        return !reduced;
      }
    };
  };
}
