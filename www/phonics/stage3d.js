import * as THREE from '../shared/three/three.module.js';
import { isVowel } from './data.js';

const ink = '#24221e', seal = '#9b3325', jade = '#245e52', ochre = '#835118';
const mix = THREE.MathUtils.lerp;
const clamp = n => Math.max(0, Math.min(n, 1));
const smooth = t => t * t * (3 - 2 * t);

function texture(width, paint, height = width) {
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  paint(source.getContext('2d'));
  const map = new THREE.CanvasTexture(source);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function face(text, look) {
  const color = { vowel: seal, silent: seal, glide: jade, long: ochre, passed: jade }[look] || ink;
  const edge = { slot: ochre, plain: '#cbb896', passed: '#6e9e8c' }[look] || color;
  const map = texture(512, ctx => {
    const fill = ctx.createLinearGradient(70, 0, 420, 500);
    fill.addColorStop(0, '#fffff9');
    fill.addColorStop(1, { glide: '#bfdfc8', long: '#ffda85', slot: '#ffe4b6',
      silent: '#ffcdb5', passed: '#ebf4e6' }[look] || '#f9f0df');
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 512, 512);
    function rim(inset, stroke, line, offset = 0) {
      ctx.beginPath();
      ctx.roundRect(inset, inset + offset, 512 - inset * 2, 512 - inset * 2, 32);
      ctx.lineWidth = line;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    rim(30, '#fffef6', 10, 5);
    rim(30, edge, ['glide', 'silent', 'long', 'slot'].includes(look) ? 13 : 6);
    if (look === 'slot') rim(44, ochre, 3);
    // Center the ink bounds, preserving a shared x-height for ascenders and tails.
    ctx.font = '700 350px "Lucca Pinyin", sans-serif';
    const metrics = ctx.measureText(text);
    const width = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    const scale = Math.min(1.19, 378 / width, 330 / height);
    ctx.translate(256, 249);
    ctx.scale(scale, scale);
    const x = metrics.actualBoundingBoxLeft - width / 2;
    const y = metrics.actualBoundingBoxAscent - height / 2;
    ctx.fillStyle = '#fffff7';
    ctx.fillText(text, x, y + 5);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    if (look === 'silent') {
      ctx.strokeStyle = seal;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-53, 143);
      ctx.lineTo(53, 143);
      ctx.stroke();
    }
  });
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  return map;
}

// Concentric, wavy growth rings cut across the board. A repeatable pattern
// keeps the grain still through every move and resize.
function wood() {
  return texture(1024, ctx => {
    const pixels = ctx.createImageData(1024, 256);
    let seed = 203;
    const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
    const { sin, cos, abs, exp } = Math;
    for (let row = 0; row < pixels.height; row++) {
      const y = row * 4;
      const strip = 5 * noise();
      for (let x = 0; x < 1024; x++) {
        const i = 4 * (row * 1024 + x);
        const knot = exp(-(((x - 770) / 185) ** 2 + ((y - 470) / 126) ** 2));
        const v = y + 5 * sin(x / 180 + y / 80) + 1.5 * sin(x / 98 - y / 60) + 36 * knot;
        const ring = v * .138 + cos(v * .051) + .25 * sin(x / 228) + .08 * noise();
        const grain = strip + 12 * noise() + 3 * sin(v * .84) + 5 * sin(ring)
          - 14 * abs(sin(ring)) ** 18 - 4 * cos(v * 2.4) - 3 * knot;
        pixels.data.set([216 + grain, 172 + grain, 124 + grain, 255], i);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }, 256);
}

// Round a subdivided box by projecting its edge vertices onto the bevel.
// Keep the flat middle as a single quad, even on the very long tray rails.
function rounded(w, h, d, r) {
  const shape = new THREE.BoxGeometry(w, h, d, 9, 9, 9);
  const { position, normal, uv } = shape.attributes;
  const half = new THREE.Vector3(w, h, d).multiplyScalar(.5);
  const core = half.clone().addScalar(-r);
  const minimum = core.clone().negate();
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    for (const k of ['x', 'y', 'z']) {
      const distance = (1 - Math.abs(p[k]) / half[k]) * 4.5;
      p[k] = Math.sign(p[k]) * (half[k] - r * distance / 4);
    }
    q.copy(p).clamp(minimum, core);
    p.sub(q).normalize();
    normal.setXYZ(i, p.x, p.y, p.z);
    p.multiplyScalar(r).add(q);
    position.setXYZ(i, p.x, p.y, p.z);
    const side = Math.floor(i / 100);
    const u = [ -p.z / d, p.z / d, p.x / w, p.x / w, p.x / w, -p.x / w ][side];
    const v = side === 2 ? -p.z / d : side === 3 ? p.z / d : p.y / h;
    uv.setXY(i, u + .5, v + .5);
  }
  // The four edges share a material, the two broad faces can flip independently.
  shape.groups.splice(0, 4, { start: 0, count: shape.groups[4].start, materialIndex: 0 });
  shape.groups[1].materialIndex = 1;
  shape.groups[2].materialIndex = 2;
  return shape;
}

function layout(state) {
  const { parts, active, joined, magic, slot, chain } = state;
  const tiles = [...parts];
  if (slot === parts.length) tiles.push('+');
  const wide = tiles.length === 2;
  const widths = tiles.map(t => (t.length > 1 ? 1.3 : 1.04) * (wide ? 1.47 : 1));
  const gap = chain ? .165 : .32;
  const spread = widths.reduce((a, b) => a + b) + gap * (tiles.length - 1);
  const gaps = tiles.map((_, i) => i === 0 ? 0 : joined || i <= active ? .048 : gap);
  const total = gaps.reduce((a, b) => a + b) + spread - gap * (tiles.length - 1);
  let left = -total / 2;
  const poses = tiles.map((tile, i) => {
    const selected = i === active;
    const long = magic && i === 1;
    const look = i === slot ? 'slot' : magic && i === 3 ? 'silent' : selected ? 'glide'
      : long ? 'long' : joined || i < active ? 'passed' : isVowel(tile) ? 'vowel' : 'plain';
    const w = widths[i];
    const x = left + gaps[i] + w / 2;
    left = x + w / 2;
    const lift = selected ? .155 : long ? .105 : i === slot ? .085 : 0;
    return { x, y: .558 + lift, z: selected ? .07 : 0, w, tilt: selected ? -.095 : 0,
      turn: selected ? -.07 : 0, tile, look };
  });
  return { poses, spread, magic: !!magic };
}

export async function createStage(canvas, onLost) {
  await document.fonts.load('700 350px "Lucca Pinyin"', 'ag');
  await document.fonts.ready;
  // Probe first. Three reports an error to the console if it creates a context
  // itself on a browser with hardware acceleration turned off.
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(15, 1, .1, 40);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  scene.add(new THREE.HemisphereLight(0xfffdf9, 0xffe9cf, 1.63));
  const sun = new THREE.DirectionalLight(0xfffdf8, 2.31);
  sun.position.set(-5, 6, 7);
  scene.add(sun);

  const resources = new Set();
  function keep(value) { resources.add(value); return value; }
  const matte = (color, map = null) => keep(new THREE.MeshLambertMaterial({ color, map }));
  function mesh(parent, shape, material, x = 0, y = 0, z = 0) {
    const item = new THREE.Mesh(shape, material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }

  const grain = keep(wood());
  grain.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const oak = matte(0xfffcf7, grain);
  const honey = matte(0xffebce, grain);
  const plane = keep(new THREE.PlaneGeometry());
  const shade = keep(texture(256, ctx => {
    ctx.shadowColor = '#422208';
    ctx.shadowBlur = 31;
    ctx.shadowOffsetX = 256;
    ctx.fillStyle = '#422208';
    ctx.beginPath();
    ctx.roundRect(35 - 256, 35, 186, 186, 18);
    ctx.fill();
  }));
  function shadow(parent, w, d, x, y, z, opacity) {
    const material = keep(new THREE.MeshBasicMaterial({ map: shade, opacity, transparent: true, depthWrite: false }));
    const item = mesh(parent, plane, material, x, y, z);
    item.rotation.x = -Math.PI / 2;
    item.scale.set(w, d, 1);
    return item;
  }

  const tray = new THREE.Group();
  scene.add(tray);
  shadow(tray, 1.34, 2.4, .022, -.258, .08, .13);
  shadow(tray, 1.22, 1.92, 0, -.253, .035, .31);
  // A recessed bed, two rounded rails, and small end stops.
  mesh(tray, keep(rounded(4, .24, 1.48, .09)), oak, 0, -.13).scale.x = .25;
  mesh(tray, keep(rounded(4, .028, 1.07, .013)), matte(0xc08c56), 0, -.013).scale.x = .24;
  const rail = keep(rounded(4, .16, .21, .055));
  for (const sign of [-1, 1]) {
    mesh(tray, rail, oak, 0, .017, sign * .628).scale.x = .249;
    mesh(tray, keep(rounded(.22, .13, 1.22, .042)), oak, sign * .472, .02).scale.x = .25;
  }
  mesh(tray, keep(rounded(4, .012, .008, .003)), honey, 0, -.09, .741).scale.x = .243;
  const pin = keep(new THREE.CylinderGeometry(.037, .037, .01, 20));
  const brass = matte(0x985b27);
  for (const sign of [-1, 1]) {
    const peg = mesh(tray, pin, brass, sign * .454, .02, .736);
    peg.rotation.x = Math.PI / 2;
    peg.scale.x = .24;
  }

  const block = keep(rounded(1, 1.11, .79, .083));
  const ceramic = matte(0xfff7e8);
  const faces = new Map();
  function front({ tile, look }) {
    const key = tile + '/' + look;
    if (!faces.has(key)) faces.set(key, new THREE.MeshLambertMaterial({ map: face(tile, look) }));
    return faces.get(key);
  }
  function release(material) {
    material.map.dispose();
    material.dispose();
  }
  const cubes = Array.from({ length: 5 }, () => ({
    body: mesh(scene, block, [ceramic, ceramic, ceramic]),
    contact: shadow(scene, 1.5, 1.4, 0, .005, .02, .4),
    cast: shadow(scene, 1.65, 1.44, 0, .008, .06, .26),
  }));
  const wire = new THREE.Group();
  scene.add(wire);
  const copper = matte(0xbf5a28);
  const cap = keep(new THREE.SphereGeometry(.047, 16, 10));
  const start = mesh(wire, cap, copper);
  const end = mesh(wire, cap, copper);
  let bridge;
  function connect(a, e) {
    if (bridge) {
      wire.remove(bridge);
      bridge.geometry.dispose();
    }
    start.position.set(e.x, 1.22, .1);
    end.position.set(a.x, 1.33, .1);
    const path = new THREE.QuadraticBezierCurve3(start.position,
      new THREE.Vector3((e.x + a.x) / 2, 2.22, .1), end.position);
    bridge = mesh(wire, new THREE.TubeGeometry(path, 48, .022, 8, false), copper);
  }

  let current, previous, action, began, duration, frame, paused = true, disposed = false;
  let width, height, viewWidth;
  function viewWidthFor(spread, focus) {
    if (!width || !height) return 0;
    return Math.max(spread / .69, (2.17 + .5 * focus) * width / height);
  }
  function paint(now) {
    frame = 0;
    if (paused || !current || !width || !height || disposed) return;
    const t = duration ? clamp((now - began) / duration) : 1;
    const travel = smooth(t);
    const arc = Math.sin(Math.PI * t);
    const addingE = action === 'magic' && current.magic;
    const position = addingE ? smooth(clamp(t * 1.4)) : travel;
    const spread = mix(previous.spread, current.spread, position);
    const aspect = width / height;
    const focus = mix(+previous.magic, +current.magic, position);
    const center = .41 + .22 * focus;
    viewWidth = viewWidthFor(spread, focus);
    camera.aspect = aspect;
    camera.position.set(0, center + 2.85, 8.8);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(viewWidth / (2 * aspect * Math.hypot(2.85, 8.8))));
    camera.lookAt(0, center, 0);
    camera.updateProjectionMatrix();
    tray.scale.x = spread + .73;
    cubes.forEach(({ body, contact, cast }, i) => {
      const before = previous.poses[i], after = current.poses[i];
      const visible = !!after || !!before && t < 1;
      body.visible = contact.visible = cast.visible = visible;
      if (!visible) return;
      const plus = before?.tile === '+' || after?.tile === '+';
      const entering = !before || before.tile === '+';
      const leaving = !after || after.tile === '+';
      const flying = action === 'magic' && i === 3;
      const flip = action === 'swap' && before && after && !plus && before.tile !== after.tile && t < 1;
      const a = before || after, b = after || before;
      let x = mix(a.x, b.x, position), y = mix(a.y, b.y, position);
      const w = mix(a.w, b.w, position);
      let turn = mix(a.turn, b.turn, travel), tilt = mix(a.tilt, b.tilt, travel);
      let scale = 1;
      if (flying) {
        const s = addingE ? position : 1 - position;
        x += .76 * (1 - s);
        y += .72 * Math.sin(s * Math.PI);
        scale = s;
        tilt = -.46 * (1 - s);
        turn = .7 * (1 - s);
      } else if (action === 'swap' && (entering || leaving) && t < 1) {
        const s = entering ? travel : 1 - travel;
        x += .62 * (1 - s);
        scale = s;
        y += arc * .1;
      } else if (flip) {
        turn = Math.PI * travel;
        y += arc * .25;
      }
      if (addingE && i === 1) y += .14 * Math.sin(Math.PI * clamp((t - .74) / .26));
      body.material[1] = front(flip ? a : b);
      body.material[2] = flip ? front(b) : ceramic;
      body.position.set(x, y, mix(a.z, b.z, travel));
      body.scale.set(w * scale, scale, scale);
      body.rotation.set(-tilt, turn, tilt);
      const lift = clamp((y - .55) * 2);
      contact.position.x = x;
      contact.scale.x = w * 1.43 * scale;
      contact.material.opacity = .42 * (1 - lift);
      cast.position.x = x + .096 + lift * .2;
      cast.scale.x = w * 1.63 * scale;
      cast.material.opacity = .27 - lift * .14;
    });
    wire.visible = current.magic && (!addingE || t > .48);
    if (wire.visible) {
      const p = addingE ? smooth(clamp((t - .48) * 2.4)) : 1;
      bridge.geometry.setDrawRange(0, Math.floor(p * 48) * 8 * 6);
      end.visible = p === 1;
    }
    renderer.render(scene, camera);
    if (t < 1) frame = requestAnimationFrame(paint);
    else if (faces.size > 18) {
      const live = new Set(cubes.filter(c => c.body.visible).map(c => c.body.material[1]));
      for (const [key, material] of faces) {
        if (!live.has(material)) {
          release(material);
          faces.delete(key);
        }
      }
    }
  }

  function schedule() {
    if (!paused && !frame && !disposed) frame = requestAnimationFrame(paint);
  }
  function resize() {
    if (paused || disposed) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    viewWidth = viewWidthFor(current.spread, current.magic);
    if (width && height) {
      const ratio = Math.min(2, 1450 / width);
      renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
      schedule();
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', onLost, { once: true });
  return {
    update(state, motion) {
      previous = current;
      current = layout(state);
      action = !previous || paused || reduce.matches ? 'cut' : motion;
      if (action === 'cut') previous = current;
      began = performance.now();
      duration = { magic: 970, swap: 590, blend: 245, join: 340 }[action] || 0;
      if (current.magic) connect(current.poses[1], current.poses[3]);
      if (paused) {
        paused = false;
        resize();
      } else viewWidth = viewWidthFor(current.spread, current.magic);
      schedule();
    },
    slotAt(fraction, len = current?.poses.length ?? 1) {
      if (!current || !viewWidth) return Math.min(len - 1, Math.max(0, Math.floor(fraction * len)));
      const x = (fraction - .5) * viewWidth;
      const index = current.poses.findIndex((pose, i) => {
        const next = current.poses[i + 1];
        return !next || x < (pose.x + next.x) / 2;
      });
      return index;
    },
    pause() {
      paused = true;
      cancelAnimationFrame(frame);
      frame = 0;
    },
    dispose() {
      disposed = true;
      this.pause();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      bridge?.geometry.dispose();
      faces.forEach(release);
      resources.forEach(item => item.dispose());
      renderer.dispose();
    },
  };
}
