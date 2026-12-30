import * as T from '/shared/three/three.module.js';
import { Bench, clamp, ease, clearFinishes } from './bench.js';
import { lamps, pixels, gates } from './circuits.js';
import { abacus, card, turing } from './origins.js';
import { search } from './cabinet.js';
import { transistor, signal } from './silicon.js';
import { chip } from './chip.js';
import { boot, race } from './machine.js';

const models = { lamps, pixels, gates, abacus, card, turing, search, transistor, signal, chip, boot, race };

// Two broad windows and three narrow strip lights reflected in the brass.
// Keep the studio self-contained, with no panorama request on first paint.
function softboxes() {
  const w = 256, h = 128, data = new Uint16Array(w * h * 4);
  const half = T.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;
    const strip = [.07, .47, .83].some(m => Math.abs(m - u) < .015 && v > .18 && v < .84);
    const window = v > .56 && v < .8 && (u > .14 && u < .4 || u > .59 && u < .75);
    const power = strip ? 5 : window ? 3.6 : v < .38 ? .3 : v < .52 ? .057 : .37;
    data.set([half(power), half(power * .95), half(power * (v > .5 ? .96 : .78)), half(1)], (y * w + x) * 4);
  }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

export function openStudio(canvas, context, state, dispatch) {
  const host = canvas.parentElement;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  const info = context.getExtension('WEBGL_debug_renderer_info');
  const software = /swiftshader|llvmpipe|softpipe/i.test(context.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .90;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(21, 1, .1, 90);
  const key = new T.DirectionalLight(0xfff1df, 1.87);
  key.position.set(-4, 5, 10);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(software ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -6.8, right: 6.8, bottom: -6.8, top: 6.8, near: .1, far: 30 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .01;
  key.shadow.bias = -.00028;
  const rim = new T.DirectionalLight(0xe8f6ff, .95);
  rim.position.set(3, 4, 1);
  scene.add(key, rim, new T.HemisphereLight(0xfff4de, 0xf2c4a6, .53));
  if (context.getExtension('EXT_color_buffer_float')) scene.environment = softboxes();

  let bench, screen, width, height, frame, held, disposed = false;
  const portrait = () => width / height < 1.12;
  const density = () => Math.min(devicePixelRatio || 1, software ? 1 : 2);
  const raycaster = new T.Raycaster(), pointer = new T.Vector2();
  function aim(x, y) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointer.set(2 * (x - rect.left) / rect.width - 1, 1 - 2 * (y - rect.top) / rect.height);
    raycaster.setFromCamera(pointer, camera);
    return raycaster;
  }
  function pick(cast) {
    return cast?.intersectObjects(bench.handles, false).find(hit => !hit.object.userData.disabled?.())?.object;
  }
  const project = v => {
    v.project(camera);
    return new T.Vector2((v.x + 1) * width / 2, (1 - v.y) * height / 2);
  };
  function projectControls() {
    // Project the invisible keyboard controls using the same transforms as
    // the raycaster. A moving bead carries its focus ring with it.
    const access = host.querySelector('#access');
    for (const el of access.children) {
      const obj = bench.handles.find(handle => handle.userData.action === el.dataset.hit && !handle.userData.disabled?.());
      if (!obj) continue;
      const pos = project(obj.getWorldPosition(new T.Vector3()));
      const size = project(obj.localToWorld(new T.Vector3(.5, .5, 0))).sub(pos);
      const values = [pos.x, pos.y, Math.abs(2 * size.x), Math.abs(2 * size.y)].map(n => Math.round(n) + 'px');
      if (el.style.left !== values[0]) el.style.left = values[0];
      if (el.style.top !== values[1]) el.style.top = values[1];
      if (el.style.width !== values[2]) el.style.width = values[2];
      if (el.style.height !== values[3]) el.style.height = values[3];
    }
  }
  function draw(now) {
    frame = null;
    if (!bench || disposed) return;
    // Some browsers change devicePixelRatio silently. Correct the buffer
    // on the next requested frame without polling while the scene is idle.
    if (renderer.getPixelRatio() !== density()) return resize();
    const moving = bench.update(now);
    if (bench.focus) aimCamera();
    renderer.render(scene, camera);
    projectControls();
    if (moving) wake();
  }
  function wake() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw);
  }
  const center = new T.Vector3();
  function aimCamera() {
    const slope = bench.pitch ?? (portrait() ? .22 : .39);
    camera.aspect = width / height;
    const view = Math.max(bench.height * (portrait() ? 1.1 : 1.12), bench.width * 1.13 / camera.aspect);
    const distance = view / (2 * Math.tan(camera.fov * Math.PI / 360));
    const cy = -.07 * slope * bench.height;
    center.set(0, cy, 0);
    if (bench.focus) {
      const { x, y, z } = bench.focus;
      center.set(x, y + cy / bench.focus.zoom, z).applyQuaternion(bench.root.quaternion);
    }
    camera.position.set(0, -slope, 1).setLength(distance / (bench.focus?.zoom ?? 1)).add(center);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function reframe() {
    aimCamera();
    wake();
  }
  // The dock and translated masthead can change the available height in
  // the same event as a build. Measure before projecting the new controls,
  // without waiting for the next ResizeObserver delivery.
  function measure() {
    if (disposed) return false;
    const w = host.clientWidth, h = host.clientHeight;
    const ratio = density();
    if (width === w && height === h && renderer.getPixelRatio() === ratio) return false;
    if (width !== w || height !== h) cancelGesture();
    // Keep the last usable aspect while the host is temporarily hidden.
    if (!w || !h) return false;
    width = w;
    height = h;
    renderer.setDrawingBufferSize(width, height, ratio);
    return true;
  }
  function resize() {
    if (!measure() || !screen) return;
    if (bench?.portrait !== portrait()) build(screen);
    else reframe();
  }
  function build(next) {
    screen = next;
    measure();
    if (!width || !height || disposed) return;
    cancelGesture();
    canvas.style.cursor = '';
    bench?.dispose();
    renderer.renderLists.dispose();
    bench = new Bench(portrait(), state, dispatch);
    models[next](bench);
    scene.add(bench.root);
    reframe();
    drawNow();
  }
  function drawNow() {
    if (frame) cancelAnimationFrame(frame);
    draw(performance.now());
  }
  function sync(action) {
    if (!bench || disposed) return;
    resize();
    bench.sync?.(action);
    bench.root.updateMatrixWorld();
    projectControls();
    wake();
  }

  function gesture(event, { down, plane }, cast) {
    const point = cast?.ray.intersectPlane(plane, new T.Vector3());
    if (!point) return null;
    const dx = event.clientX - down.clientX, dy = event.clientY - down.clientY;
    const local = bench.root.worldToLocal(point);
    return { dx, dy, local, moved: Math.hypot(dx, dy) > 5 };
  }
  function paint(brush, event) {
    // Interpolate fast swipes, including the final segment on pointerup.
    const ax = brush.prev.clientX, ay = brush.prev.clientY;
    const dx = event.clientX - ax, dy = event.clientY - ay;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
    for (let i = 1; i <= count; i++) {
      const action = pick(aim(ax + i * dx / count, ay + i * dy / count))?.userData.action;
      if (!action?.startsWith('draw:') || brush.last === action) continue;
      brush.last = action;
      dispatch(action, brush.ink);
    }
    brush.prev = event;
  }
  function start(event) {
    if (!bench || held || event.button !== 0 || !event.isPrimary) return;
    const cast = aim(event.clientX, event.clientY);
    if (!cast) return;
    const mesh = pick(cast);
    const normal = new T.Vector3(0, 0, 1).applyQuaternion(bench.root.quaternion);
    const origin = mesh ? mesh.getWorldPosition(new T.Vector3()) : bench.root.position;
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(normal, origin);
    const grip = { mesh, down: event, prev: event, plane };
    const g = gesture(event, grip, cast);
    if (!g) return;
    // A touch can already have ended by the time a busy frame handles it.
    try { canvas.setPointerCapture(event.pointerId); } catch { return; }
    held = grip;
    canvas.style.cursor = 'grabbing';
    if (mesh?.userData.action.startsWith('draw:')) {
      const n = Number(mesh.userData.action.split(':')[1]);
      held.ink = !(state.pixels[n >> 3] & (128 >> (n % 8)));
      paint(held, event);
    } else mesh?.userData.start?.(g);
    if (!mesh) bench.motions.delete('view');
    else if (mesh.userData.start) wake();
  }
  function move(event) {
    if (!bench) return;
    if (!held) {
      if (!event.buttons && event.pointerType === 'mouse') {
        const hit = pick(aim(event.clientX, event.clientY));
        canvas.style.cursor = hit ? hit.userData.cursor || 'pointer' : 'grab';
      }
      return;
    }
    if (event.pointerId !== held.down.pointerId) return;
    const g = gesture(event, held, aim(event.clientX, event.clientY));
    if (!g) return;
    if (held.ink !== undefined) paint(held, event);
    else if (held.mesh) held.mesh.userData.drag?.(g);
    else {
      bench.root.rotation.x = clamp(g.dy / height, -.17, .17);
      bench.root.rotation.y = clamp(g.dx / width, -.24, .24);
    }
    wake();
  }
  function end(event) {
    if (!held || (event && event.pointerId !== held.down.pointerId)) return;
    const grip = held;
    const { ink, mesh, down } = grip;
    held = null;
    canvas.style.cursor = '';
    if (canvas.hasPointerCapture(down.pointerId)) canvas.releasePointerCapture(down.pointerId);

    // A missed release cancels the part and lets its spring settle.
    const cast = event?.type === 'pointerup' ? aim(event.clientX, event.clientY) : null;
    const g = cast && gesture(event, grip, cast);
    if (ink !== undefined) {
      if (g) paint(grip, event);
    } else if (!mesh && (bench.root.rotation.x || bench.root.rotation.y)) {
      const rot = bench.root.rotation, { x, y } = rot;
      bench.tween('view', .35, p => rot.set(x * (1 - ease(p)), y * (1 - ease(p)), 0));
    } else if (mesh) {
      const data = mesh.userData;
      if (data.end) data.end(g || {}, !g);
      else if (g && (!g.moved || pick(cast) === mesh)) dispatch(data.action);
    }
    wake();
  }
  const cancelGesture = () => end();

  const events = new AbortController();
  for (const [type, fn] of Object.entries({ pointerdown: start, pointermove: move, pointerup: end,
    pointercancel: end, lostpointercapture: end })) canvas.addEventListener(type, fn, { signal: events.signal });
  const observer = window.ResizeObserver && new ResizeObserver(resize);
  observer?.observe(host);
  window.addEventListener('blur', cancelGesture, { signal: events.signal });
  window.addEventListener('resize', resize, { signal: events.signal });
  // Moving between displays can change density without resizing the host.
  function watchDensity() {
    matchMedia(`(resolution: ${devicePixelRatio || 1}dppx)`)
      .addEventListener('change', watchDensity, { once: true, signal: events.signal });
    resize();
  }
  watchDensity();
  return { build, sync, cancelGesture, dispose() {
    if (disposed) return;
    disposed = true;
    cancelGesture();
    events.abort();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    bench?.dispose();
    bench = null;
    clearFinishes();
    scene.environment?.dispose();
    key.shadow.dispose();
    renderer.dispose();
  } };
}
