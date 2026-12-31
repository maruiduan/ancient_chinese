import { T, group, kit } from './models.js';
import { readRGBE } from '../subjects/scenes/rgbe.js';

export function studio(host) {
  const canvas = host.querySelector('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  const warning = document.querySelector('#unavailable');
  if (!gl) {
    warning.hidden = false;
    return null;
  }
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const software = /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .90;
  canvas.dataset.renderer = 'webgl';

  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 130);
  const key = new T.DirectionalLight(0xffefd8, 2.35);
  key.position.set(-6, 11, 8);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(software ? 768 : 1536);
  key.shadow.bias = -.00022;
  key.shadow.normalBias = .015;
  Object.assign(key.shadow.camera, { near: .1, far: 36 });
  const rim = new T.DirectionalLight(0xffdead, 2.1);
  rim.position.set(4, 6, -5);
  scene.add(key, rim, new T.HemisphereLight(0xfff8ef, 0xe3bea5, software ? 1.98 : 1.05));

  let factory, model, root, parts, compact, pointer, events;
  let width, height, pending, last = 0;
  function invalidate() {
    if (!pending && !document.hidden && warning.hidden) pending = requestAnimationFrame(frame);
  }
  function frame(now) {
    pending = null;
    if (!model || !warning.hidden) return;
    const dt = last ? Math.max(0, Math.min(.32, (now - last) / 1000)) : 0;
    const moving = model.update?.(dt);
    renderer.render(scene, camera);
    last = moving ? now : 0;
    if (moving) invalidate();
  }
  if (gl.getExtension('EXT_color_buffer_float')) {
    fetch('../subjects/assets/env/studio_small_09_256.hdr').then(r => r.arrayBuffer()).then(data => {
      scene.environment = readRGBE(new Uint8Array(data));
      invalidate();
    }).catch(() => {}); // Direct lights still illuminate the models without reflections.
  }

  function fit() {
    const { w, h, y, x = 0, yaw = -.19, pitch = .2, top = 0, bottom = 0 } =
      model.responsiveView?.(compact) ?? model.view;
    const unit = Math.min(width / w, (height - top - bottom) / h);
    const shift = (top - bottom) / 2;
    camera.left = -width / (2 * unit);
    camera.right = -camera.left;
    camera.top = (height / 2 + shift) / unit;
    camera.bottom = (-height / 2 + shift) / unit;
    const target = new T.Vector3(x, y, 0);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      // Leave room for the foreground on a tall phone in the side-on views.
      .multiplyScalar(74).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const extent = Math.max(w * .59, h, 5);
    Object.assign(key.shadow.camera, {left: -extent, right: extent, top: extent, bottom: -extent});
    key.shadow.camera.updateProjectionMatrix();
    invalidate();
  }
  function build() {
    pointer = null;
    if (root) {
      scene.remove(root);
      parts.dispose();
      events.abort();
    }
    root = group(scene);
    parts = kit(software);
    events = new AbortController();
    const on = (node, type, fn) => node.addEventListener(type, fn, {signal: events.signal});
    model = factory({ root, parts, compact, invalidate, rebuild: build, on });
    model.refresh();
    last = performance.now();
    fit();
  }
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    const narrow = width <= 980 || width / height < 1.82;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    const changed = narrow !== compact;
    compact = narrow;
    // A station with camera-only layout changes can keep its simulation alive.
    if (!factory) return;
    if (changed && !model.responsiveView) build();
    else fit();
  }
  resize();
  new ResizeObserver(resize).observe(host);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', invalidate);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); warning.hidden = false; });
  canvas.addEventListener('webglcontextrestored', () => { warning.hidden = true; invalidate(); });

  // Work on the actual plane of the handle, including the oblique camera angle.
  const ray = new T.Raycaster();
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera({
      x: (e.clientX - rect.left) * 2 / rect.width - 1,
      y: 1 - (e.clientY - rect.top) * 2 / rect.height
    }, camera);
    const { origin, direction } = ray.ray;
    return origin.clone().addScaledVector(direction, ((model.depth ?? 0) - origin.z) / direction.z);
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || pointer) return;
    const drag = model.grab(point(e));
    if (!drag) return;
    pointer = { id: e.pointerId, drag };
    canvas.setPointerCapture(e.pointerId);
    invalidate();
  });
  canvas.addEventListener('pointermove', e => {
    if (pointer?.id !== e.pointerId) return;
    pointer.drag.move?.(point(e));
    invalidate();
  });
  function release(e) {
    if (pointer?.id !== e.pointerId) return;
    const { drag } = pointer;
    pointer = null;
    drag.end?.(e.type === 'pointerup', point(e));
    invalidate();
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, release);
  for (const type of ['click', 'input']) host.parentNode.addEventListener(type, invalidate, true);
  return {
    mount(create) { factory = create; build(); },
    language() { model.refresh(); }
  };
}

export function crank(p, x, y, turn, stop) {
  const angle = q => Math.atan2(q.y - y, q.x - x);
  let previous = angle(p);
  return {
    move(q) {
      const a = angle(q);
      const delta = a - previous;
      if (Math.hypot(q.x - x, q.y - y) > .1) turn(Math.atan2(Math.sin(delta), Math.cos(delta)));
      previous = a;
    },
    end: stop
  };
}
