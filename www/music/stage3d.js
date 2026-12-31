import * as T from '../shared/three/three.module.js';
import { reduced, traceMove } from './ui.js';

export { T };
export const tau = 2 * Math.PI;
export const finish = (color, options) => new T.MeshStandardMaterial({ color, roughness: .48, ...options });
export const ink = color => new T.MeshBasicMaterial({ color });
function context2D(canvas, options) {
  try { return canvas.getContext('2d', options); }
  catch { return null; }
}

export function texture(width, height, paint) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  // These canvases are read back as textures. Rasterize the thousands of
  // grain strokes off the GPU queue used for interactive stage frames.
  const context = context2D(c, { willReadFrequently: true });
  if (context) paint(context, width, height);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Long growth lines bend around a knot. The same pores remain visible through
// each coloured stain. The metal uses much finer, straight machining marks.
function grain(brushed) {
  let seed = 541;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  return texture(768, 384, (c, w, h) => {
    c.fillStyle = '#f6f2ed';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 780; i++) {
      const y = random() * h;
      const x = random() * w;
      const length = random() * 440;
      c.lineWidth = brushed ? .6 : .5 + random() * 2;
      c.strokeStyle = i % 4 ? '#421604' : '#ffffff';
      c.globalAlpha = random() * (brushed ? .16 : .15);
      c.beginPath();
      for (let u = x - length; u < x + length; u += 6) {
        const knot = Math.exp(-(((u - 512) / 100) ** 2 + ((y - 118) / 43) ** 2));
        const dy = 4 * Math.sin(u / 90 + y / 45) + 2 * Math.sin(u / 46 - y / 29) + 23 * knot;
        c.lineTo(u, brushed ? y : y + dy);
      }
      c.stroke();
    }
    for (let i = 0; i < 25000; i++) {
      c.globalAlpha = .11 * random();
      c.fillStyle = i % 2 ? '#4d2009' : '#ffffff';
      c.fillRect(w * random(), h * random(), 1 + random() * 3, 1);
    }
  });
}

const timber = grain(false);
export function roundedPath(c, x, y, w, h, radius) {
  c.beginPath();
  if (typeof c.roundRect === 'function') return c.roundRect(x, y, w, h, radius);
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Reuse the grain and finish in the Canvas2D view without a GPU.
export function board(c, x, y, w, h, color, radius = 7) {
  c.save();
  roundedPath(c, x, y, w, h, radius);
  c.clip();
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.globalCompositeOperation = 'multiply';
  c.drawImage(timber.image, x, y, w, h);
  c.globalCompositeOperation = 'source-over';
  const bevel = c.createLinearGradient(x, y, x, y + h);
  bevel.addColorStop(0, '#ffffff88');
  bevel.addColorStop(.06, '#fff9e517');
  bevel.addColorStop(.94, '#4d18000a');
  bevel.addColorStop(1, '#52200055');
  c.fillStyle = bevel;
  c.fillRect(x, y, w, h);
  c.restore();
}

export const wood = color => finish(color, { map: timber, roughness: .61 });
export const oak = wood(0xb18b64), spruce = wood(0xe4cca4), walnut = wood(0x684932);
export const brass = finish(0xd1b47d, { map: grain(true), metalness: .73, roughness: .32 });
export const bronze = finish(0x88603b, { metalness: .57, roughness: .39 });
export const enamel = finish(0x315a56, { metalness: .18, roughness: .38 });

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}

export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geo, material);
  obj.position.set(x, y, z);
  obj.castShadow = obj.receiveShadow = !material.transparent && !material.isMeshBasicMaterial;
  parent.add(obj);
  return obj;
}

// Keep large flat faces and wrap only the last few millimetres over the edge.
export function box(parent, mat, w, h, d, x = 0, y = 0, z = 0, radius = .05) {
  const r = Math.min(radius, w / 2, h / 2, d / 2);
  if (!r) return mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z);
  const geo = new T.BoxGeometry(w, h, d, 5, 5, 5);
  const { position, normal, uv } = geo.attributes;
  const p = new T.Vector3(), corner = new T.Vector3();
  const size = new T.Vector3(w, h, d).multiplyScalar(.5);
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    for (const k of ['x', 'y', 'z']) {
      corner[k] = Math.sign(p[k]) * (size[k] - r);
      p[k] = Math.sign(p[k]) * (1.25 * Math.abs(p[k]) / size[k] - .25);
    }
    p.normalize();
    normal.setXYZ(i, p.x, p.y, p.z);
    p.multiplyScalar(r).add(corner);
    position.setXYZ(i, p.x, p.y, p.z);
    const side = Math.floor(i / 36);
    uv.setXY(i, .5 + (side < 2 ? p.z / d : p.x / w), .5 + (side === 2 || side === 3 ? -p.z / d : p.y / h));
  }
  return mesh(parent, geo, mat, x, y, z);
}

export function cylinder(parent, mat, x, y, z, radius, h, base = radius, segments = 32) {
  return mesh(parent, new T.CylinderGeometry(radius, base, h, segments), mat, x, y, z);
}

export function ring(parent, mat, x, y, z, r, tube) {
  const obj = mesh(parent, new T.TorusGeometry(r, tube, 8, r > .7 ? 96 : 32), mat, x, y, z);
  obj.rotation.x = -Math.PI / 2;
  return obj;
}

export function ball(parent, mat, x, y, z, r, height = r) {
  const obj = mesh(parent, new T.SphereGeometry(r, 32, 20), mat, x, y, z);
  obj.scale.y = height / r;
  return obj;
}

export function screw(parent, x, y, z, r = .09) {
  cylinder(parent, bronze, x, y, z, r * 1.15, .035);
  const head = ball(parent, brass, x, y + .02, z, r, r * .54);
  box(parent, bronze, r * 1.36, .013, r * .2, x, y + r * .52, z, 0).rotation.y = x * 4 + z;
  return head;
}

export function decal(parent, map, w, d, x, y, z) {
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const obj = mesh(parent, new T.PlaneGeometry(w, d), mat, x, y, z);
  obj.rotation.x = -Math.PI / 2;
  return obj;
}

const gradient = texture(128, 128, c => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#fff');
  g.addColorStop(.5, '#ffffff85');
  g.addColorStop(1, '#ffffff00');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
export function shade(parent, w, d, x, y, z, opacity = .5) {
  const shadow = decal(parent, gradient, w, d, x, y, z);
  shadow.material.color.setHex(0x55250b);
  shadow.material.opacity = opacity;
  return shadow;
}

export function glow(parent, color, x, y, z, size) {
  const light = new T.Sprite(new T.SpriteMaterial({ color, map: gradient,
    blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
  light.scale.set(size, size, 1);
  light.position.set(x, y, z);
  parent.add(light);
  return light;
}

const shared = new Set([brass, bronze, enamel, oak, walnut, spruce, timber, gradient, brass.map]);
export function release(root) {
  root.removeFromParent();
  const resources = new Set();
  root.traverse(obj => {
    // Sprites all use the same geometry owned by Three.
    if (obj.isMesh) resources.add(obj.geometry);
    if (!obj.material) return;
    for (const mat of [obj.material].flat()) {
      if (shared.has(mat)) continue;
      resources.add(mat);
      for (const value of Object.values(mat)) {
        if (value?.isTexture && !shared.has(value)) resources.add(value);
      }
    }
  });
  for (const resource of resources) resource.dispose();
}

// Analytic response of an underdamped spring, evaluated at the actual elapsed
// time so that dropped frames cannot destabilise the mechanism.
export function spring(t, damping = 13, speed = 23) {
  return t <= 0 ? 0 : 1 - Math.exp(-damping * t) * (Math.cos(speed * t) + damping / speed * Math.sin(speed * t));
}
export const seconds = () => performance.now() / 1000;

// Show contact for the first painted frame, then follow the actual onset.
// A mallet and its bar share this clock and receive the same frame time.
export function impact(onset = seconds()) {
  let firstFrame;
  return now => {
    firstFrame ??= now;
    return now === firstFrame ? 0 : now - onset;
  };
}

const scene = new T.Scene();
const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80);
const ray = new T.Raycaster();
const cursor = new T.Vector2();
const fingers = new Map();
let canvas, renderer, ctx;
let host, model, width, height, dpr, frame, handles = null, still, pending = false;
const observer = new ResizeObserver(resize);

function studio(gl) {
  renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
  // Three reports failed links here during render(). Abort that draw so
  // the usual fallback runs before we publish targets for an empty frame.
  renderer.debug.onShaderError = () => { throw new Error('WebGL shader failed to link'); };
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const sun = new T.DirectionalLight(0xfff9ef, 1.83);
  sun.position.set(-5, 11, 4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { top: 7, bottom: -7, left: -7, right: 7, far: 32 });
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const software = /swiftshader|llvmpipe|software/i.test(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  sun.shadow.mapSize.setScalar(software ? 512 : 1024);
  sun.shadow.normalBias = .016;
  sun.shadow.bias = -.0003;
  const rim = new T.DirectionalLight(0xf2f6fd, .91);
  rim.position.set(5, 4, -6);
  scene.add(sun, rim, new T.HemisphereLight(0xfffbf6, 0xe2cfbc, .84));
  const floor = mesh(scene, new T.PlaneGeometry(40, 36), new T.ShadowMaterial({ color: 0x524335, opacity: .13 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  // Window panes reflected in the turned and brushed metal.
  const env = texture(256, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [v, color] of [[0,'#faf1db'], [.45,'#dfc099'], [.49,'#482517'], [.56,'#684a2f'], [1,'#f6d6a0']]) {
      g.addColorStop(v, color);
    }
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    for (const x of [10, 67, 88, 168, 219]) c.fillRect(x, 13, 17, 77);
  });
  env.mapping = T.EquirectangularReflectionMapping;
  if (gl.getExtension('EXT_color_buffer_float')) scene.environment = env;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .84;
}

export function cancelStrokes() {
  if (!canvas) return;
  for (const id of fingers.keys()) {
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  if (fingers.size) model.endStrokes?.();
  fingers.clear();
  canvas.style.cursor = '';
}

function invalidate() {
  handles = null;
  if (host) delete host.dataset.handles;
}

function fallback() {
  cancelStrokes();
  invalidate();
  try { renderer?.dispose(); } catch { /* A lost context may reject cleanup. */ }
  renderer = null;
  // A canvas that has acquired a WebGL context cannot also provide 2D.
  const previous = canvas;
  canvas = document.createElement('canvas');
  previous.replaceWith(canvas);
  ctx = context2D(canvas);
  connect();
  resize();
}

function connect() {
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.renderer = renderer ? 'webgl' : ctx ? 'canvas2d' : 'none';
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, pointer);
  }
  if (renderer) canvas.addEventListener('webglcontextlost', fallback, { once: true });
}

function resize() {
  if (!host || (!renderer && !ctx)) return;
  const nextWidth = host.clientWidth, nextHeight = host.clientHeight;
  const ratio = Math.min(2, devicePixelRatio || 1);
  const changed = nextWidth !== width || nextHeight !== height;
  if (!changed && ratio === dpr && handles) return;
  width = nextWidth;
  height = nextHeight;
  dpr = ratio;
  invalidate();
  if (!width || !height || document.hidden) return;
  if (renderer) {
    try {
      if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        renderer.setSize(width, height, false);
      }
    } catch {
      return fallback();
    }
  } else {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }
  const aspect = width / height;
  const { w, h, tilt, y, z = 0 } = model.view(aspect, width);
  const half = Math.max(h, w / aspect) / 2;
  Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
  const target = new T.Vector3(0, y, z);
  // Keep the playing axis horizontal. Explicit up also works straight
  // overhead, where the default world-up and the view axis coincide.
  camera.position.set(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(24).add(target);
  camera.up.set(0, Math.cos(tilt), -Math.sin(tilt));
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  draw();
  if (changed && handles && model.rebase) {
    const rect = canvas.getBoundingClientRect();
    for (const stroke of fingers.values()) {
      model.rebase(stroke, stroke.clientX - rect.left, project);
    }
  }
}

function project(x, y, z) {
  const p = new T.Vector3(x, y, z).project(camera);
  return [(p.x + 1) * width / 2, (1 - p.y) * height / 2];
}

function draw() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (!model || !width || !height || document.hidden || (!renderer && !ctx)) return;
  still = reduced.matches;
  const active = model.pose(seconds(), still, fingers.size > 0);
  model.root.updateMatrixWorld();
  const points = {};
  for (const [name, obj] of Object.entries(model.targets)) {
    const p = obj.getWorldPosition(new T.Vector3());
    points[name] = project(p.x, p.y, p.z).map(Math.round);
  }
  if (renderer) {
    try {
      renderer.render(scene, camera);
    } catch {
      return fallback();
    }
  } else {
    try {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      model.paint(ctx, points, project);
      ctx.restore();
    } catch (error) {
      // Keep the DOM instrument playable even without a working canvas.
      console.warn('Canvas painting unavailable', error);
      cancelStrokes();
      invalidate();
      ctx = null;
      canvas.dataset.renderer = 'none';
      return;
    }
  }
  handles = points;
  const positions = JSON.stringify(handles);
  if (host.dataset.handles !== positions) host.dataset.handles = positions;
  if (active && !still) wake();
}

export function wake() {
  if (document.hidden || pending) return;
  if (reduced.matches) {
    // Commit a single static pose in the input task. A queued animation
    // frame can otherwise arrive well after playback has started.
    pending = true;
    queueMicrotask(() => {
      pending = false;
      draw();
    });
  } else if (!frame) frame = requestAnimationFrame(draw);
}

// The transport is already in requestAnimationFrame. Flush its changes now,
// coalescing all the hammers, the hand and any pending rebound in one draw.
export function present() {
  if (frame) draw();
}

function init() {
  canvas = document.createElement('canvas');
  try {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (gl && !gl.isContextLost()) {
      studio(gl);
      return connect();
    }
  } catch {
    // A browser can reject either context creation or renderer setup.
  }
  fallback();
}

// One renderer follows the selected instrument. Reuse its lights, shadow map
// and GPU programs. The same projection drives hit testing in the 2D view.
export function mount(element, next) {
  if (!canvas) init();
  cancelStrokes();
  invalidate();
  if (host !== element || model !== next) {
    observer.disconnect();
    model?.root.removeFromParent();
    host = element;
    model = next;
    for (const [name, part] of Object.entries(model.targets)) part.name = name;
    scene.add(model.root);
    host.prepend(canvas);
    observer.observe(host);
  }
  resize();
}

// Leave a pixel for rounding the projected positions at the contact edge.
export const touchRadius = 22;
export const tapTolerance = 12;
function nearest(x, y, track, radius = touchRadius + 1) {
  let best = radius, key;
  for (const [name, [u, v]] of Object.entries(handles)) {
    if (track && !name.startsWith(track)) continue;
    const distance = Math.hypot(u - x, v - y);
    if (distance < best) { key = name; best = distance; }
  }
  return key;
}

function pick(x, y, stroke) {
  // While painting, another row's raised cap must never intercept a
  // crossing. Only the original ring's projected contacts participate.
  if (stroke?.track) return nearest(x, y, stroke.track);
  if (ctx && model.pick2D) return model.pick2D(x, y);
  cursor.set(2 * x / width - 1, 1 - 2 * y / height);
  ray.setFromCamera(cursor, camera);
  const priority = model.priority?.(x, y, handles, ray, !!ctx, project);
  if (priority) return priority;
  const picked = ray.intersectObjects(Object.values(model.targets), false)[0]?.object;
  if (picked) return picked.name;
  // On short screens the outside row's padding reaches into the next
  // row. Preserve the inner half of each contact before filling the gaps.
  const track = model.preferredTrack?.();
  if (track) return nearest(x, y, null, touchRadius / 2) || nearest(x, y, track) || nearest(x, y);
  return nearest(x, y);
}

function pointer(event) {
  if (event.currentTarget !== canvas) return;
  const finger = fingers.get(event.pointerId);
  const down = event.type === 'pointerdown';
  if (down || event.type === 'pointermove') return contact(event, finger, down);
  const up = event.type === 'pointerup';
  // The release can be the first event beyond the tap tolerance.
  if (up && finger?.pendingTap) contact(event, finger, false);
  if (fingers.delete(event.pointerId) && !fingers.size) {
    model.endStrokes?.(up && !finger.dragging && !finger.multi ? finger : null);
  }
  canvas.style.cursor = '';
}

function contact(event, finger, down) {
  const id = event.pointerId;
  if (down && event.button !== 0 || document.hidden || !model) return;
  // Closing the disclosure can remove a scrollbar. Input can arrive
  // after layout changes the stage size but before ResizeObserver runs.
  if (host.clientWidth !== width || host.clientHeight !== height) resize();
  if (!handles || event.currentTarget !== canvas) return;
  const r = canvas.getBoundingClientRect();
  if (!r.width || !r.height || !width || !height ||
      canvas.clientWidth !== width || canvas.clientHeight !== height) return;
  const x = event.clientX - r.left, y = event.clientY - r.top;
  // Adjacent inner pegs can be closer than a fingertip. Keep the original
  // contact for traceMove until this finger deliberately starts painting.
  if ((finger?.track || finger?.pendingTap) && !finger.dragging) {
    if (Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) <= tapTolerance) return;
    finger.dragging = true;
    if (finger.pendingTap) {
      finger.pendingTap = null;
      model.touch(finger.first, finger);
    }
  }
  if (finger?.trace) {
    traceMove(finger, event, (u, v) => {
      const crossed = pick(u - r.left, v - r.top, finger);
      if (!crossed || crossed === finger.last) return;
      model.touch(crossed, finger, u - r.left, v - r.top);
      finger.last = crossed;
    });
  }
  const key = pick(x, y, finger);
  canvas.style.cursor = finger?.cursor || model.cursor?.(key) || (key ? 'pointer' : '');
  if (down) {
    if (!key) return model.cancelRepeat?.();
    try { canvas.setPointerCapture(id); } catch { return; }
    const stroke = {
      first: key, pointerId: id, timeStamp: event.timeStamp,
      multi: fingers.size > 0,
      clientX: event.clientX, clientY: event.clientY,
    };
    fingers.set(id, stroke);
    model.rebase?.(stroke, x, project);
    model.touch(key, stroke, x, y, handles);
    stroke.last = key;
  } else if (finger && (model.drag || key && key !== finger.last)) {
    finger.clientX = event.clientX;
    model.touch(key, finger, x, y);
    if (key) finger.last = key;
  }
}
reduced.addEventListener('change', () => {
  if (still !== reduced.matches) wake();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelStrokes();
    invalidate();
  } else resize();
});
window.addEventListener('resize', resize);
