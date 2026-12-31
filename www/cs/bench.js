// Machine coordinates are on the work surface. +Y is the back, +Z is above it.
import * as T from '/shared/three/three.module.js';

export const { clamp, lerp } = T.MathUtils;
export const ease = t => t * t * (3 - 2 * t);
export const spring = t => t === 1 ? 1 : 1 - Math.cos(9 * t) * Math.exp(-6 * t);
const tau = Math.PI * 2;

// Rounded timber, small metal stampings and lacquered housings all use
// independent corner radii in plan and a rolled edge in section.
function rounded(w, h, d, radius, bevel) {
  const x = w / 2, y = h / 2, z = d / 2;
  const r = Math.min(x, y, radius), b = Math.min(r, z, bevel);
  const pos = [], normals = [], uv = [], indices = [];
  const n = r > .09 ? 8 : 4, ring = 4 * (n + 1);
  for (const side of [-1, 1]) {
    const center = pos.length / 3;
    pos.push(0, 0, side * z);
    normals.push(0, 0, side);
    uv.push(.5, .5);
    for (let k = 0; k <= 3; k++) {
      const a = k * Math.PI / 6, rad = r - b + b * Math.sin(a);
      const start = pos.length / 3;
      for (let corner = 0; corner < 4; corner++) {
        const cx = (corner === 0 || corner === 3 ? 1 : -1) * (x - r);
        const cy = (corner < 2 ? 1 : -1) * (y - r);
        for (let i = 0; i <= n; i++) {
          const angle = (corner + i / n) * tau / 4;
          const nx = Math.cos(angle), ny = Math.sin(angle);
          const px = cx + rad * nx, py = cy + rad * ny, pz = side * (z - b + b * Math.cos(a));
          const j = pos.length / 3, next = start + (j - start + 1) % ring;
          pos.push(px, py, pz);
          normals.push(nx * Math.sin(a), ny * Math.sin(a), side * Math.cos(a));
          uv.push(.5 + (px + .4 * (pz - z)) / w, .5 + (py + .7 * (pz - z)) / h);
          if (!k) indices.push(center, side > 0 ? j : next, side > 0 ? next : j);
          else if (side > 0) indices.push(j - ring, j, next, j - ring, next, next - ring);
          else indices.push(j - ring, next, j, j - ring, next - ring, next);
          if (side > 0 && k === 3) indices.push(j, j - center, next, next, j - center, next - center);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  return g;
}

export function canvasMap(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  return texture(canvas);
}

function texture(canvas) {
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Retain only the two source images. Each scene still owns and releases its
// GPU textures, without recomputing a million grain samples on every switch.
const finishes = new Map();
export function clearFinishes() {
  finishes.clear();
}

function grain(wood) {
  if (finishes.has(wood)) return texture(finishes.get(wood));
  let seed = 57;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const { sin, cos } = Math;
  const map = canvasMap(768, 512, (ctx, w, h) => {
    const data = ctx.createImageData(w, h);
    const lines = Array.from({ length: h }, () => rand() * 22);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const p = 4 * (j * w + i);
        let v = 224 + lines[j] + 9 * rand();
        if (wood) {
          const f = j + 6 * sin(i * .009 + j * .041) + 4 * cos(i * .018 - j * .033)
            + 18 * Math.exp(-((i - 214) ** 2 / 37000 + (j - 340) ** 2 / 3100));
          const streak = sin(f * .47 + 2 * sin(f * .19)) * .5 + .5;
          v = 205 + 12 * sin(f * .09) + 16 * cos(f * .029) - 29 * streak ** 6
            + 9 * sin(f * 2.7 + .5 * sin(i * .14)) + 19 * rand();
        }
        data.data[p] = data.data[p + 1] = data.data[p + 2] = v;
        data.data[p + 3] = 255;
      }
    }
    ctx.putImageData(data, 0, 0);
  });
  finishes.set(wood, map.image);
  return map;
}

// The resources, picking surfaces and animations here belong to exactly one
// machine. The renderer, lamps and studio environment outlive a machine swap.
export class Bench {
  constructor(portrait, state, dispatch) {
    this.portrait = portrait;
    this.state = state;
    this.dispatch = dispatch;
    this.root = new T.Group();
    this.handles = [];
    this.resources = new Set();
    this.cache = new Map();
    this.motions = new Map();
    const wood = this.own(grain(true)), brush = this.own(grain(false));
    const timber = { map: wood, bumpMap: wood, bumpScale: .003, roughness: .62 };
    this.walnut = this.finish(0x835436, timber);
    this.cherry = this.finish(0xc28c58, timber);
    this.edge = this.finish(0x583928, timber);
    this.brass = this.finish(0xd4ab64, { map: brush, metalness: .79, roughness: .27 });
    this.gold = this.finish(0xefd091, { metalness: .74, roughness: .33 });
    this.bronze = this.finish(0xa07444, { metalness: .77, roughness: .36 });
    this.copper = this.finish(0xb97047, { metalness: .68, roughness: .24 });
    this.teal = this.finish(0x305a56, { roughness: .31, metalness: .16 });
    this.red = this.finish(0xad3828, { roughness: .39, metalness: .13 });
    this.ivory = this.finish(0xf4ecd7, { roughness: .35 });
    this.ink = this.finish(0x38251e);
    this.hole = this.own(new T.MeshBasicMaterial({ visible: false }));
    this.glow = this.own(canvasMap(128, 128, ctx => {
      const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [p, a] of [[0, 1], [.18, .85], [.4, .37], [.75, .05], [1, 0]]) {
        gradient.addColorStop(p, 'rgba(255,255,255,' + a + ')');
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
    }));
  }

  own(value) {
    this.resources.add(value);
    return value;
  }

  shared(key, create) {
    if (!this.cache.has(key)) this.cache.set(key, this.own(create()));
    return this.cache.get(key);
  }

  finish(color, properties) {
    return this.own(new T.MeshStandardMaterial({ color, envMapIntensity: properties?.metalness > .5 ? .95 : .43, ...properties }));
  }

  group(parent, x = 0, y = 0, z = 0) {
    const group = new T.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  mesh(parent, geometry, material, x, y, z, shadow = true) {
    this.own(geometry);
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  // Dense arrays share a draw call. The instance buffers have their own
  // lifetime in Three, separate from both the geometry and its finish.
  instances(parent, mat, geometry, positions) {
    const batch = this.own(new T.InstancedMesh(this.own(geometry), mat, positions.length));
    const matrix = new T.Matrix4();
    positions.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => {
      batch.setMatrixAt(i, matrix.makeScale(sx, sy, sz).setPosition(x, y, z));
    });
    parent.add(batch);
    return batch;
  }

  box(parent, mat, x, y, z, w, h, d, r = .05, b = .035) {
    const g = this.shared('box' + [w, h, d, r, b], () => rounded(w, h, d, r, b));
    return this.mesh(parent, g, mat, x, y, z);
  }

  disk(parent, mat, x, y, z, r, depth, top = r, sides = 40) {
    const g = this.shared('disk' + [r, depth, top, sides], () => new T.CylinderGeometry(top, r, depth, sides));
    const mesh = this.mesh(parent, g, mat, x, y, z);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  ring(parent, mat, x, y, z, radius, tube) {
    const g = this.shared('ring' + [radius, tube], () => new T.TorusGeometry(radius, tube, 8, 48));
    return this.mesh(parent, g, mat, x, y, z);
  }

  ball(parent, mat, x, y, z, r, sy = r, sz = r) {
    const g = this.shared('sphere', () => new T.SphereGeometry(1, 32, 20));
    const mesh = this.mesh(parent, g, mat, x, y, z);
    mesh.scale.set(r, sy, sz);
    return mesh;
  }

  wire(parent, mat, points, r = .03, segments = Math.max(points.length * 3, 16)) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    const g = new T.TubeGeometry(path, segments, r, 10, false);
    this.mesh(parent, g, mat, 0, 0, 0);
    return path;
  }

  plane(parent, mat, x, y, z, w, h) {
    const g = this.shared('sheet', () => new T.PlaneGeometry());
    const plane = this.mesh(parent, g, mat, x, y, z, false);
    plane.scale.set(w, h, 1);
    return plane;
  }

  decal(parent, map, x, y, z, w, h) {
    this.own(map);
    const mat = this.own(new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    return this.plane(parent, mat, x, y, z, w, h);
  }

  // Printing sits on the actual part so letters move with doors and tape.
  label(parent, text, x, y, z, w, h, color = '#37261c') {
    const map = this.shared('print' + [text, w, h, color], () =>
      canvasMap(Math.round(128 * w / h), 128, (ctx, width) => {
        ctx.font = 'bold 117px Arial, "Noto Sans CJK SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.fillText(text, width / 2, 69, width - 4);
      }));
    return this.decal(parent, map, x, y, z, w, h);
  }

  halo(parent, x, y, z, size, color = 0xff9a14) {
    const mat = this.own(new T.SpriteMaterial({
      color, map: this.glow, blending: T.AdditiveBlending, transparent: true,
      toneMapped: false, depthWrite: false,
    }));
    const sprite = new T.Sprite(mat);
    // Three shares this quad across sprites. Dispose it once per bench so
    // its geometry listeners cannot retain a retired renderer.
    this.own(sprite.geometry);
    sprite.position.set(x, y, z);
    sprite.scale.set(size, size, 1);
    sprite.renderOrder = 3;
    parent.add(sprite);
    return sprite;
  }

  shade(parent, x, y, z, w, h, opacity = .6) {
    const mat = this.shared('shadow' + opacity, () => new T.MeshBasicMaterial({
      color: 0x391a08, map: this.glow, opacity, transparent: true, depthWrite: false,
    }));
    const shade = this.plane(parent, mat, x, y, z, w, h);
    shade.renderOrder = -1;
    return shade;
  }

  screw(parent, x, y, z, size = .075) {
    this.disk(parent, this.bronze, x, y, z, size * 1.25, .02, size);
    this.ball(parent, this.gold, x, y, z + .008, size, size, size * .32);
    const slot = this.box(parent, this.ink, x, y, z + size * .38, 1.6 * size, size * .2, .009, .004);
    slot.rotation.z = Math.sin(x * 19 + y * 23) * 1.4;
  }

  // A turned lip, thin brass stringing and a bevel on the walnut case.
  base(w, h) {
    this.width = w;
    this.height = h;
    this.box(this.root, this.edge, 0, 0, -.52, w, h, .23, .32, .1);
    this.box(this.root, this.brass, 0, 0, -.406, w - .08, h - .08, .065, .28, .021);
    this.box(this.root, this.walnut, 0, 0, -.21, w - .06, h - .06, .39, .31, .105);
    this.box(this.root, this.bronze, 0, 0, -.009, w - .4, h - .4, .018, .2);
    this.box(this.root, this.walnut, 0, 0, -.002, w - .45, h - .45, .020, .175);
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      this.screw(this.root, i * (w / 2 - .37), j * (h / 2 - .37), .014, .072);
    }
    this.shadow(w, h);
  }

  shadow(w, h, parent = this.root) {
    this.width = w;
    this.height = h;
    // Two penumbras keep the feet grounded, including on software WebGL.
    for (const [blur, dx, dy, alpha] of [[.3, .08, -.07, .46], [.82, .24, -.18, .31]]) {
      const dw = w + 5 * blur, dh = h + 5 * blur;
      const map = canvasMap(Math.ceil(dw * 50), Math.ceil(dh * 50), (ctx, cw, ch) => {
        // Cast only the shadow onto the texture, even without canvas filters.
        ctx.shadowColor = '#47240b';
        ctx.shadowBlur = blur * 88;
        ctx.shadowOffsetX = cw;
        ctx.beginPath();
        ctx.roundRect((cw - w * 50) / 2 - cw, (ch - h * 50) / 2, w * 50, h * 50, 20);
        ctx.fill();
      });
      const mesh = this.decal(parent, map, dx, dy, -.65, dw, dh);
      mesh.material.opacity = alpha;
      mesh.renderOrder = -2;
    }
  }

  target(action, parent, x, y, z, w, h, gesture = {}) {
    const mesh = this.plane(parent, this.hole, x, y, z, w, h);
    mesh.userData = { action, ...gesture };
    this.handles.push(mesh);
    return mesh;
  }

  // Each moving part owns a channel. A second touch can reverse a spring
  // in flight without leaving a stale completion callback behind.
  tween(key, seconds, move) {
    this.motions.set(key, { start: performance.now(), seconds, move });
  }

  update(now) {
    for (const [key, { start, seconds, move }] of this.motions) {
      const p = clamp((now - start) / (1000 * seconds), 0, 1);
      if (p === 1) this.motions.delete(key);
      move(p);
    }
    const playing = this.tick?.(now / 1000);
    return this.motions.size > 0 || playing;
  }

  dispose() {
    this.root.removeFromParent();
    this.motions.clear();
    for (const obj of this.resources) obj.dispose();
    this.resources.clear();
    this.cache.clear();
  }
}
