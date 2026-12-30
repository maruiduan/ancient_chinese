import * as T from '../shared/three/three.module.js';

export const material = (color, metalness = 0, roughness = .43) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
export const brass = () => material(0xf8b245, .77, .24);
export const bronze = () => material(0x9b5020, .62, .37);
export const teal = () => material(0x087569, .19, .26);

export function group(parent, x = 0, y = 0, z = 0) {
  const item = new T.Group();
  parent.add(item);
  item.position.set(x, y, z);
  return item;
}

export function mesh(parent, geometry, finish, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, finish.isMaterial ? finish : material(finish));
  obj.position.set(x, y, z);
  obj.castShadow = obj.receiveShadow = !obj.material.transparent;
  parent.add(obj);
  return obj;
}

export function texture(width, paint, height = width) {
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  paint(source.getContext('2d'), width, height);
  const map = new T.CanvasTexture(source);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Wavy growth rings with a knot and fine pores, fixed in the grain of the slab.
export function woodGrain() {
  return texture(768, (ctx, width, height) => {
    const pixels = ctx.createImageData(width, height);
    let seed = 203;
    const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
    const { sin, cos, abs, exp } = Math;
    for (let y = 0; y < height; y++) {
      const strip = 6 * noise();
      for (let x = 0; x < width; x++) {
        const i = 4 * (y * width + x);
        const knot = exp(-(((x - 530) / 120) ** 2 + ((y - 127) / 51) ** 2));
        const v = y + 4 * sin(x / 150 + y / 35) + 2 * sin(x / 77 - y / 25) + 26 * knot;
        const ring = v * .29 + cos(v * .1) + .12 * sin(x / 27) + .05 * noise();
        const n = strip + 14 * noise() + 9 * sin(ring) - 24 * abs(sin(ring)) ** 16 - 9 * knot;
        pixels.data.set([239 + n, 233 + n * 1.3, 228 + n * 1.55, 255], i);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }, 256);
}

export function wood(color, map) {
  return new T.MeshStandardMaterial({ color, map, roughness: .48 });
}

// The flat centre remains one quad. Subdivisions are reserved for the fillets.
function rounded(w, h, d, r) {
  const segments = 7;
  const shape = new T.BoxGeometry(w, h, d, segments, segments, segments);
  const { position, normal, uv } = shape.attributes;
  const half = new T.Vector3(w, h, d).multiplyScalar(.5);
  const core = half.clone().addScalar(-r);
  const minimum = core.clone().negate();
  const p = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    for (const k of ['x', 'y', 'z']) {
      const distance = (1 - Math.abs(p[k]) / half[k]) * segments / (segments - 1);
      p[k] = Math.sign(p[k]) * (half[k] - r * distance);
    }
    q.copy(p).clamp(minimum, core);
    p.sub(q).normalize();
    normal.setXYZ(i, p.x, p.y, p.z);
    p.multiplyScalar(r).add(q);
    position.setXYZ(i, p.x, p.y, p.z);
    const side = Math.floor(i / (segments + 1) ** 2);
    const u = [-p.z / d, p.z / d, p.x / w, p.x / w, p.x / w, -p.x / w][side];
    const v = side === 2 ? -p.z / d : side === 3 ? p.z / d : p.y / h;
    uv.setXY(i, u + .5, v + .5);
  }
  return shape;
}

export function box(parent, mat, w, h, d, x = 0, y = 0, z = 0, r = .05) {
  const radius = Math.min(w / 2, h / 2, d / 2, r);
  return mesh(parent, radius ? rounded(w, h, d, radius) : new T.BoxGeometry(w, h, d), mat, x, y, z);
}

export function ball(parent, mat, x, y, z, w, h = w, d = w) {
  const item = mesh(parent, new T.SphereGeometry(1, 24, 16), mat, x, y, z);
  item.scale.set(w, h, d);
  return item;
}

export function cylinder(parent, mat, x, y, z, radius, height, bottom = radius, sides = 40) {
  return mesh(parent, new T.CylinderGeometry(radius, bottom, height, sides), mat, x, y, z);
}

export function disc(parent, mat, x, y, z, radius, depth) {
  const m = cylinder(parent, mat, x, y, z, radius, depth);
  m.rotation.x = Math.PI / 2;
  return m;
}

export function ring(parent, mat, x, y, z, radius, tube, arc = Math.PI * 2) {
  return mesh(parent, new T.TorusGeometry(radius, tube, 10, 48, arc), mat, x, y, z);
}

export function pipe(parent, mat, points, radius, closed = false) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed);
  return mesh(parent, new T.TubeGeometry(curve, Math.max(12, points.length * 4), radius, 8, closed), mat);
}

export function rod(parent, mat, a, b, radius) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b);
  const middle = from.clone().lerp(to, .5), axis = to.sub(from);
  const item = cylinder(parent, mat, ...middle.toArray(), radius, axis.length(), radius, 16);
  item.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
  return item;
}

export function cut(parent, mat, points, depth, bevel = .02) {
  const shape = points instanceof T.Shape ? points : new T.Shape(points.map(p => new T.Vector2(...p)));
  const geo = new T.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3,
  });
  geo.translate(0, 0, -depth / 2);
  return mesh(parent, geo, mat);
}

export function star(parent, mat, x, y, z, radius, tips = 5) {
  const points = Array.from({ length: tips * 2 }, (_, i) => {
    const a = Math.PI * i / tips;
    const r = i % 2 ? radius * (tips === 4 ? .29 : .51) : radius;
    return [r * Math.sin(a), r * Math.cos(a)];
  });
  const item = cut(parent, mat, points, radius * .24, radius * .07);
  item.position.set(x, y, z);
  return item;
}

export function screw(parent, mat, x, y, z, r = .08) {
  const head = disc(parent, mat, x, y, z, r, .044);
  const slot = box(head, 0x714122, 1.36 * r, .009, r * .225, 0, .023, 0, 0);
  slot.rotation.y = .6 + x * .9;
  return head;
}

export function shade(parent, width, depth, x, y, z, opacity = .38) {
  const map = texture(128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#532300');
    g.addColorStop(.55, '#532300ab');
    g.addColorStop(1, '#53230000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const mat = new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false });
  const plane = mesh(parent, new T.PlaneGeometry(width, depth), mat, x, y, z);
  plane.rotation.x = -Math.PI / 2;
  return plane;
}

export function glow(parent, x, y, z, size, color = 0xffb52c) {
  const resolution = 64, pixels = new Uint8Array(resolution * resolution * 4);
  for (let i = 0; i < resolution * resolution; i++) {
    const r = Math.hypot(i % resolution - 31.5, Math.floor(i / resolution) - 31.5) / 32;
    const alpha = Math.max(0, 1 - r) ** 1.6;
    pixels.set([255, 255, 255, 255 * alpha], i * 4);
  }
  const map = new T.DataTexture(pixels, resolution, resolution);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const sprite = new T.Sprite(new T.SpriteMaterial({ color, map, transparent: true, depthWrite: false }));
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  parent.add(sprite);
  return sprite;
}

// A removable assembly can borrow the bench's grain until the whole scene is released.
export function release(root, sharedMap) {
  if (!root) return;
  root.removeFromParent();
  const resources = new Set();
  root.traverse(obj => {
    // All sprites use Three's single quad, shared across removable assemblies.
    if (obj.geometry && (!obj.isSprite || root.isScene)) resources.add(obj.geometry);
    if (obj.material) {
      resources.add(obj.material);
      if (obj.material.map && obj.material.map !== sharedMap) resources.add(obj.material.map);
    }
    if (obj.shadow) resources.add(obj.shadow);
  });
  for (const resource of resources) {
    resource.dispose();
    // Release the backing store immediately, even before the next render/GC.
    if (resource.isCanvasTexture) resource.image.width = resource.image.height = 0;
  }
}
