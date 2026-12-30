import * as T from '../shared/three/three.module.js';
export { T };
export const tau = 2 * Math.PI;
export const clamp = T.MathUtils.clamp;
export const radians = T.MathUtils.degToRad;

export function group(parent, x = 0, y = 0, z = 0) {
  const child = new T.Group();
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

// A unit-height part with its local Y axis between two pin centres.
const up = new T.Vector3(0, 1, 0), delta = new T.Vector3();
export function link(part, [x, y, z], [u, v, w]) {
  delta.set(u - x, v - y, w - z);
  part.position.set((x + u) / 2, (y + v) / 2, (z + w) / 2);
  part.scale.y = delta.length();
  if (part.scale.y) part.quaternion.setFromUnitVectors(up, delta.normalize());
  return part;
}

function roundedBox(w, h, d, radius) {
  if (!radius) return new T.BoxGeometry(w, h, d);
  const r = Math.min(radius, w * .49, h * .49, d * .49);
  const segments = r > .05 ? 5 : 3;
  const geo = new T.BoxGeometry(w, h, d, segments, segments, segments);
  const { position, normal } = geo.attributes;
  const p = new T.Vector3(), core = new T.Vector3();
  const half = new T.Vector3(w / 2, h / 2, d / 2);
  const limits = half.clone().subScalar(r), low = limits.clone().negate();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    // Pack the extra subdivisions into the fillets, leaving each face flat.
    for (const axis of ['x', 'y', 'z']) {
      const a = p[axis], edge = half[axis];
      const layer = Math.round((1 - Math.abs(a) / edge) * segments / 2);
      p[axis] = Math.sign(a) * (edge - layer * r * 2 / (segments - 1));
    }
    core.copy(p).clamp(low, limits);
    p.sub(core).normalize();
    normal.setXYZ(i, p.x, p.y, p.z);
    p.multiplyScalar(r).add(core);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  return geo;
}

function texture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

function woodGrain(ctx, w, h) {
  const data = ctx.createImageData(w, h);
  let seed = 71;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const fibers = Array.from({length: h}, () => random());
  for (let x = 0; x < w; x++) {
    const a = x / w * tau;
    for (let y = 0; y < h; y++) {
      const b = y / h * tau;
      const t = y + Math.sin(a + b) * 2 + Math.sin(a * 2 - 3 * b) * 1.8 + Math.cos(3 * a + b * 4);
      const grain = fibers[(Math.floor(t) + h) % h];
      const ring = Math.abs(Math.sin(t / h * tau * 7 + .5 * Math.sin(3 * a - b * 7)));
      const k = 209 + 16 * ring - 23 * Math.pow(1 - ring, 3) + 27 * grain + 15 * (random() - .5);
      const i = (y * w + x) * 4;
      data.data[i] = k;
      data.data[i + 1] = k - 3;
      data.data[i + 2] = k - 7;
      data.data[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
}

function feather(ctx, w) {
  const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, '#fff');
  g.addColorStop(.48, '#ffffff99');
  g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, w);
}

// Each station owns its cache, including custom gear profiles and label textures.
export function kit(software) {
  const geometries = new Map(), materials = new Map(), resources = new Set();
  function own(asset) { resources.add(asset); return asset; }
  function geo(key, make) {
    if (!geometries.has(key)) geometries.set(key, own(make()));
    return geometries.get(key);
  }
  function material(color, options = {}) {
    // Reserve the filtered studio environment for reflective parts on a CPU renderer.
    if (software && !options.metalness) {
      const { roughness, bumpMap, bumpScale, ...surface } = options;
      return own(new T.MeshPhongMaterial({ color, ...surface, shininess: 16, specular: 0x111111 }));
    }
    return own(new T.MeshStandardMaterial({ color, roughness: .52, ...options }));
  }
  function paint(color) {
    if (color.isMaterial) return color;
    if (!materials.has(color)) materials.set(color, material(color));
    return materials.get(color);
  }
  function mesh(parent, geometry, finish, x = 0, y = 0, z = 0) {
    const item = new T.Mesh(own(geometry), paint(finish));
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = !item.material.transparent;
    parent.add(item);
    return item;
  }
  function box(p, m, w, h, d, x, y, z, bevel = .024) {
    const g = geo(`b${w}/${h}/${d}/${bevel}`, () => roundedBox(w, h, d, bevel));
    return mesh(p, g, m, x, y, z);
  }
  function cyl(p, m, r, h, x, y, z, segments = 32, top = r) {
    const g = geo(`c${r}/${h}/${segments}/${top}`, () => new T.CylinderGeometry(top, r, h, segments));
    return mesh(p, g, m, x, y, z);
  }
  function disk(...args) {
    const part = cyl(...args);
    part.rotation.x = Math.PI / 2;
    return part;
  }
  function ring(p, m, r, tube, x, y, z) {
    const g = geo(`r${r}/${tube}`, () => new T.TorusGeometry(r, tube, 10, r > .45 ? 72 : 32));
    return mesh(p, g, m, x, y, z);
  }
  function ball(p, m, r, x, y, z) {
    const sphere = mesh(p, geo('ball', () => new T.SphereGeometry(1, 32, 20)), m, x, y, z);
    sphere.scale.setScalar(r);
    return sphere;
  }
  function bar(p, m, width, depth, a, b, bevel = .012) {
    return link(box(p, m, width, 1, depth, 0, 0, 0, bevel), a, b);
  }
  function rod(p, m, r, a, b) { return link(cyl(p, m, r, 1, 0, 0, 0, 12), a, b); }
  const brass = material(0xffbc53, { metalness: .79, roughness: .26 });
  const gold = material(0xffd582, { metalness: .73, roughness: .25 });
  const bronze = material(0xa7632f, { metalness: .65, roughness: .38 });
  const steel = material(0xdce4ec, { metalness: .76, roughness: .29 });
  const iron = material(0x374044, { metalness: .58, roughness: .36 });
  const grain = own(texture(768, 384, woodGrain));
  const wood = color => material(color, { map: grain, bumpMap: grain, bumpScale: .021, roughness: .44 });
  const oak = wood(0xe8a664), walnut = wood(0x965735), maple = wood(0xffd593);
  const red = wood(0xdc5030), teal = wood(0x259187);
  const haze = own(texture(96, 96, feather));
  function shadow(p, w, d, x, y, z, opacity = .48) {
    const m = own(new T.MeshBasicMaterial({map: haze, color: 0x442210, opacity, transparent: true, depthWrite: false}));
    const plane = mesh(p, geo('plane', () => new T.PlaneGeometry()), m, x, y + .004, z);
    plane.scale.set(w, d, 1);
    plane.rotation.x = -Math.PI / 2;
    return plane;
  }
  function glow(p, color, size, x, y, z) {
    const m = own(new T.SpriteMaterial({map: haze, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending}));
    const sprite = new T.Sprite(m);
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    p.add(sprite);
    return sprite;
  }
  function screw(p, x, y, z, r = .076) {
    disk(p, bronze, r * 1.14, .022, x, y, z);
    disk(p, gold, r, .035, x, y, z + .017);
    box(p, 0x654122, r * 1.38, r * .21, .008, x, y, z + .035, 0).rotation.z = (x + y) * 3;
  }
  function decal(p, w, h, x, y, z, draw) {
    const map = own(texture(512, Math.round(512 * h / w), draw));
    const m = own(new T.MeshBasicMaterial({map, transparent: true, depthWrite: false, toneMapped: false}));
    return mesh(p, new T.PlaneGeometry(w, h), m, x, y, z);
  }
  function dispose() { for (const asset of resources) asset.dispose(); }
  return { own, material, mesh, box, cyl, disk, ring, ball, bar, rod, brass, gold, bronze, steel, iron,
    wood, oak, walnut, maple, red, teal, shadow, glow, screw, decal, dispose };
}

// The bench is common to the two tabletop mechanisms. Keep its ends clear on phones.
export function bench(p, kit, width, compact) {
  const { box, cyl, ring, rod, disk, shadow, wood, maple, oak, brass, iron, red, teal, decal } = kit;
  const board = wood(0xffd293);
  for (let i = 0; i < 9; i++) {
    box(p, board, 60, .22, 2.48, i % 2 ? 6 : -5, -.11, -5 + i * 2.48, .014);
  }
  shadow(p, width * 1.35, 4.2, 0, 0, .1, .64);
  if (compact) return;
  const edge = width / 2;
  const cup = group(p, -edge - 1.6, 0, -1.8);
  shadow(cup, 2.3, 1.4, 0, 0, 0);
  cyl(cup, teal, .53, 1.46, 0, .74, 0, 48, .57);
  cyl(cup, 0x4c361f, .54, .012, 0, 1.475, 0);
  for (const y of [.08, 1.47]) ring(cup, brass, y > 1 ? .57 : .54, .035, 0, y, 0).rotation.x = Math.PI / 2;
  [red, maple, iron, 0xe8a42f, teal, oak].forEach((m, i) => {
    const stick = group(cup, (i - 2.5) * .14, 1.42, Math.sin(i * 3.7) * .24);
    stick.rotation.z = .32 - i * .14;
    const h = .94 + (i * 1.618 % .7);
    cyl(stick, m, .084, h, 0, h / 2, 0, 6);
    cyl(stick, maple, .084, .24, 0, h + .12, 0, 6, .022);
    cyl(stick, iron, .022, .06, 0, h + .27, 0, 6, .001);
  });
  const plans = group(p, edge + 2.5, .018, .75);
  plans.rotation.y = .43;
  box(plans, 0xffedbf, 3.6, .03, 2.6, .14, 0, 0, 0).rotation.y = -.14;
  box(plans, 0xfcf4d9, 3.6, .018, 2.6, 0, .03, 0, 0);
  decal(plans, 3.48, 2.5, 0, .041, 0, (ctx, w, h) => {
    ctx.strokeStyle = '#668a9255';
    for (let i = 0; i <= w; i += 17) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    ctx.strokeStyle = '#54848b';
    ctx.lineWidth = 3;
    for (const [cx, cy, r] of [[164, 146, 97], [308, 199, 56]]) {
      for (const k of [1, .84, .22]) {
        ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, tau); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(cx - r - 22, cy); ctx.lineTo(cx + r + 22, cy);
      ctx.moveTo(cx, cy - r - 22); ctx.lineTo(cx, cy + r + 22); ctx.stroke();
    }
  }).rotation.x = -Math.PI / 2;
  rod(plans, red, .069, [.1, .12, 1.12], [1.56, .12, -.95]);
  const ruler = group(p, -edge - 1.35, .045, 2.3);
  ruler.rotation.y = -.27;
  box(ruler, maple, 4.2, .09, .55, 0, 0, 0);
  for (let i = 0; i <= 40; i++) {
    const h = i % 5 ? .11 : .23;
    box(ruler, 0x5d381d, .016, .009, h, i * .1 - 2, .046, -.27 + h / 2, 0);
  }
  for (const [x, z] of [[edge + .51, -1.3], [edge + 1.36, -1.5], [-edge - .8, 1]]) {
    cyl(p, brass, .26, .14, x, .07, z, 6);
    cyl(p, 0x543526, .13, .01, x, .14, z);
    shadow(p, .82, .71, x, 0, z);
  }
}

// Layers of distant painted hills behind both outdoor experiments.
export function landscape(root, parts, horizon) {
  const { mesh, own, cyl, shadow } = parts;
  const rock = new T.IcosahedronGeometry(1, 1);
  const tint = color => own(new T.MeshBasicMaterial({ color, toneMapped: false }));
  const cream = tint(0xfffae9);
  function hill(x, y, z, w, h, d, m) {
    const item = mesh(root, rock, m, x, y, z);
    item.scale.set(w, h, d);
    item.castShadow = item.receiveShadow = false;
  }
  for (const x of [-9, -3, 4, 9]) {
    hill(x, horizon + 3.4 + Math.cos(x), -11, 1.53, .21, .33, cream);
    hill(x - .25, horizon + 3.63 + Math.cos(x), -11, .64, .45, .4, cream);
    hill(x + .48, horizon + 3.58 + Math.cos(x), -11, .49, .33, .4, cream);
  }
  for (let j = 0; j < 3; j++) {
    const m = tint([0xcedfd0, 0xbacfb2, 0x9aba91][j]);
    for (let i = -3; i <= 3; i++) {
      hill(i * 6 + j * 2, horizon - 3.8 - j * .34, -10 + 2 * j, 5.6, 4 + .86 * Math.sin(i * 7 + j * 2), 1.5, m);
    }
  }
  return function pine(parent, x, y, z, size) {
    const trunk = group(parent, x, y, z);
    trunk.scale.setScalar(size);
    cyl(trunk, 0x774528, .075, .56, 0, .28, 0, 8);
    for (let i = 0; i < 3; i++) {
      cyl(trunk, [0x37654b, 0x4c885c, 0x78a35a][i], .39 - i * .07, .71, 0, .63 + i * .236, 0, 9, .03);
    }
    shadow(trunk, 1.3, .9, 0, .005, 0);
  };
}
