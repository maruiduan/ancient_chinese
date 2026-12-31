import * as T from '../shared/three/three.module.js';
import { releaseSteps } from './data.js';
import { unlock, effect } from './audio.js';
import { group, release } from './parts.js';
import { buildBench, lightStudio } from './bench.js';
import { mechanism } from './mechanisms.js';
import { miniature } from './miniatures.js';

const { clamp, lerp, smoothstep } = T.MathUtils;
const locationOf = view => view.machine === 'tumbler' ? view.turn : Number(view.active);

// Substep the springs so slow mobile frames and high refresh rates settle on
// the same stops. Use a softer spring on the block than on its brass carriage.
function spring() {
  return {
    x: 0, v: 0,
    reset(x) { this.x = x; this.v = 0; },
    advance(target, dt, stiffness, damping) {
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(1 / 120, left);
        this.v += h * ((target - this.x) * stiffness - damping * this.v);
        this.x += h * this.v;
      }
      if (Math.abs(this.x - target) + Math.abs(this.v) < .001) this.reset(target);
    },
  };
}

async function loadLetterFont() {
  await document.fonts.load('700 390px "Lucca Pinyin"', 'ag');
  await document.fonts.ready;
}

export async function createStage(canvas, { move, replay, failed }) {
  let timer;
  try {
    await Promise.race([loadLetterFont(), new Promise(resolve => { timer = setTimeout(resolve, 800); })]);
  } catch { /* Canvas labels fall back to sans-serif if the font is unavailable. */ }
  finally { clearTimeout(timer); }
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
  if (!context || context.isContextLost()) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const host = canvas.parentElement;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80);
  const scene = new T.Scene();
  const events = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let bench, stand, observer;
  const slide = spring(), energy = spring();
  const ray = new T.Raycaster(), ndc = new T.Vector2(), pointerPlane = new T.Plane();
  const world = new T.Vector3();
  let width, height, portrait, current, machine, toy, held, last, frame, disposed = false;
  let time = 0, sinceMove = 0, pop = 0, detent = 0, boing = false;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (disposed || width === w && height === h && renderer.getPixelRatio() === ratio) return;
    drop();
    width = w;
    height = h;
    if (!w || !h) return;
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    // Orthographic projection keeps all the letters on the same baseline.
    // A small elevation reveals the drum's next facet and the model above.
    const aspect = w / h;
    portrait = 1 - smoothstep(aspect, .75, 1.42);
    const center = lerp(3.09, 4.23, portrait);
    const target = new T.Vector3(0, center, 0);
    camera.position.set(0, .135, 1).setLength(18.8).add(target);
    camera.lookAt(target);
    const halfHeight = Math.max(lerp(7.3, 9.9, portrait), 8.72 / aspect) / 2;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.right = halfHeight * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    bench.lift(lerp(3.72, 5.29, portrait));
    if (current) syncHandles();
    schedule();
  }

  function replaceToy(still = reduced.matches) {
    release(toy?.root);
    toy = miniature(stand, current.word);
    toy.word = current.word;
    pop = still ? 2 : 0;
    host.dataset.prop = current.word;
  }

  function drop() {
    const id = held?.id;
    held = null;
    host.dataset.dragging = 'false';
    canvas.style.cursor = '';
    if (id != null && canvas.hasPointerCapture(id)) {
      try { canvas.releasePointerCapture(id); } catch { /* The OS already ended the pointer. */ }
    }
  }

  function cancelDrag() {
    if (!held) return;
    drop();
    schedule();
  }

  function update(view, reset) {
    const changed = current?.active !== view.active || current?.turn !== view.turn;
    current = view;
    if (changed || reset) {
      drop();
      host.dataset.settled = 'false';
    }
    if (reset) {
      release(machine?.root, bench.grain);
      machine = mechanism(scene, view, bench.grain);
      bench.configure(view.machine);
      detent = view.turn;
      slide.reset(locationOf(view));
      energy.reset(+view.active);
      replaceToy();
      sinceMove = 2;
      boing = false;
    } else if (changed) {
      sinceMove = 0;
      boing = view.active;
    }
    // Update hit positions synchronously, including switches between frames.
    if (reset && width && height) syncHandles();
    schedule();
  }

  function syncHandles() {
    pose();
    scene.updateMatrixWorld();
    projectHandles();
  }

  function pose() {
    const magic = current.machine === 'magic-e';
    const on = current.active;
    const arcProgress = magic && on ? smoothstep(sinceMove, .075, .427) : 0;
    machine.pose({ position: slide.x, energy: energy.x, time, arcProgress, held });
    bench.turn(slide.x);
    const life = on || current.machine === 'tumbler';
    const bounce = Math.sin(pop * 13) * Math.exp(-pop * 5.7);
    const s = Math.min(lerp(3.31, 3.99, portrait) / toy.size.x,
      lerp(1.98, 3.03, portrait) / toy.size.y, lerp(3.13, 3.97, portrait) / toy.size.z);
    const intro = .62 + .38 * smoothstep(pop, 0, .15);
    stand.scale.setScalar(s * intro * (1 + .154 * bounce));
    stand.position.y = .012 + .177 * Math.abs(bounce);
    toy.animate?.(time, life && !reduced.matches, pop);
  }

  function schedule() {
    if (!frame && !disposed && !document.hidden && current && width && height) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (disposed || !current || !width || !height || document.hidden || context.isContextLost()) return;
    try { paint(now); } catch { failed(); }
  }

  function paint(now) {
    const elapsed = last ? (now - last) / 1000 : 0;
    const dt = clamp(elapsed, 0, .28);
    last = now;
    // If a whole gesture's worth of frames was dropped, show the new word
    // immediately. Replaying a spring in slow motion puts it behind speech.
    const still = reduced.matches || elapsed > .45;
    if (!still) time += dt;
    sinceMove = still ? 2 : sinceMove + dt;
    pop = still ? 2 : pop + dt;
    const drum = current.machine === 'tumbler';
    const magic = current.machine === 'magic-e';
    const target = locationOf(current);
    if (!held) {
      if (still) slide.reset(target);
      else slide.advance(target, dt, drum ? 217 : 390, drum ? 20 : 30);
    }
    if (drum) {
      const face = Math.round(slide.x);
      // A fast drag can cross several stops between frames. Sound one impact.
      if (face !== detent) {
        detent = face;
        effect('click');
      }
    }
    const struck = !magic || !current.active || sinceMove > .36;
    const energized = struck && current.active ? 1 : 0;
    if (still) energy.reset(energized);
    else energy.advance(energized, dt, 284, 15);
    if (boing && struck && sinceMove > .105) {
      boing = false;
      effect('spring');
      if (!magic && !drum && !still) pop = 0;
    }
    if (toy.word !== current.word && (struck || sinceMove > .274)) replaceToy(still);
    pose();
    renderer.render(scene, camera);
    projectHandles();
    const moving = held || slide.x !== target || energy.x !== energized || sinceMove < .55 || pop < .68;
    if (host.dataset.settled !== String(!moving)) host.dataset.settled = String(!moving);
    // Let idle machines rest. An engaged magnet, arc or animated miniature
    // stays alive, and a new gesture wakes a stationary bench.
    const playing = current.machine === 'bossy-r' || (magic && current.active) ||
      (toy.animate && (drum || magic || current.active));
    if (moving || !still && (playing || pop < 2.4)) schedule();
    else last = 0;
  }

  // Expose projected grip centres in canvas CSS pixels. Tests and assistive
  // overlays can point at real parts without assuming any particular camera.
  function projectHandles() {
    const points = {};
    for (const handle of machine.handles) {
      handle.getWorldPosition(world).project(camera);
      points[handle.name] = [Math.round((1 + world.x) * width / 2), Math.round((1 - world.y) * height / 2)];
    }
    const json = JSON.stringify(points);
    if (host.dataset.handles !== json) host.dataset.handles = json;
  }

  function aim(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    ndc.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    ray.setFromCamera(ndc, camera);
    return true;
  }

  function hit(event) {
    if (!aim(event)) return;
    const result = ray.intersectObjects(machine.handles, false)[0];
    if (result) return result;
    if (toy) return ray.intersectObject(toy.root)[0];
  }

  function down(event) {
    if (held || !machine || !event.isPrimary || event.button !== 0) return;
    const found = hit(event);
    if (!found) return;
    try { canvas.setPointerCapture(event.pointerId); } catch { return; }
    if (event.cancelable) event.preventDefault();
    // Some touch browsers only grant activation on release, in move/replay.
    if (event.pointerType === 'mouse' || navigator.userActivation?.isActive) unlock();
    const part = machine.handles.includes(found.object) ? found.object.name : 'toy';
    const start = found.point;
    pointerPlane.setFromNormalAndCoplanarPoint(new T.Vector3(0, 0, 1), start);
    held = {
      id: event.pointerId, part, start, x: event.clientX, y: event.clientY,
      position: part === 'drum' ? slide.x : locationOf(current), dragged: false, speed: 0, at: event.timeStamp,
      step: part === 'drum' && start.y > found.object.position.y + .19 ? -1 : 1,
    };
    host.dataset.settled = 'false';
    host.dataset.dragging = 'true';
    schedule();
  }

  function drag(event) {
    if (!held) {
      if (machine && event.pointerType === 'mouse' && !event.buttons) canvas.style.cursor = hit(event) ? 'grab' : '';
      return;
    }
    if (event.pointerId !== held.id) return;
    if (event.cancelable) event.preventDefault();
    if (Math.hypot(event.clientX - held.x, event.clientY - held.y) > 6) held.dragged = true;
    if (!held.dragged || held.part === 'toy') return;
    if (!aim(event) || !ray.ray.intersectPlane(pointerPlane, world)) return;
    const delta = world.sub(held.start);
    const drum = held.part === 'drum';
    const along = drum ? delta.y : held.part === 'first' ? delta.x : -delta.x;
    const value = held.position + along / machine.travel;
    if (!Number.isFinite(value)) return;
    const next = drum ? value : clamp(value, 0, 1);
    const elapsed = event.timeStamp - held.at;
    if (elapsed > 0 && slide.x !== next) {
      held.speed = (next - slide.x) * 1000 / elapsed;
      held.at = event.timeStamp;
    }
    slide.reset(next);
    schedule();
  }

  function end(event) {
    if (event.pointerId !== held?.id) return;
    const commit = event.type === 'pointerup';
    // A short flick can finish before the browser delivers a pointermove.
    if (commit) drag(event);
    const { part, step, speed, at, dragged } = held;
    drop();
    if (commit && !dragged && part === 'toy') replay();
    else if (commit && part !== 'toy') {
      const steps = dragged ? releaseSteps(current, slide.x, event.timeStamp - at < 96 ? speed : 0) : step;
      if (steps) move(steps);
    }
    schedule();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    events.abort();
    drop();
    delete host.dataset.handles;
    delete host.dataset.prop;
    delete host.dataset.settled;
    scene.environment?.dispose();
    release(scene);
    renderer.dispose();
  }

  try {
    lightStudio(scene, renderer);
    bench = buildBench(scene);
    stand = group(bench.head, 0, .012);
    observer = new ResizeObserver(() => {
      try { resize(); } catch { failed(); }
    });
    observer.observe(canvas);
    const options = { signal: events.signal };
    for (const [name, listener] of Object.entries({
      pointerdown: down, pointermove: drag, pointerup: end, pointercancel: end, lostpointercapture: end,
    })) canvas.addEventListener(name, listener, options);
    window.addEventListener('blur', cancelDrag, options);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        drop();
        cancelAnimationFrame(frame);
        frame = last = 0;
      } else schedule();
    }, options);
    reduced.addEventListener('change', schedule, options);
    resize();
    return { update, cancelDrag, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
