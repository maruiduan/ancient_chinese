import * as T from '../shared/three/three.module.js';
import { box, disc, group, release, shade, star } from '../phonics/parts.js';
import { miniature } from '../phonics/miniatures.js';
import { pairs, teams, magnets } from '../phonics/data.js';
import { bridge, buildHull, lettering, mascot, room, slot, wizard } from './ferry.js';
import { createLagoon } from './lagoon.js';

const { clamp, lerp, smoothstep } = T.MathUtils;
const { sin, cos, PI } = Math;
const miniatures = new Set([
  ...pairs.flatMap(pair => [pair.short, pair.long]),
  ...teams.map(({ label }) => label), ...magnets.map(({ label }) => label),
  'shop', 'sheep', 'stop', 'snake', 'light', 'night', 'cake',
]);
const sailors = { a: 0xffb833, e: 0x61cdd1, i: 0xff9b60, o: 0xa7d964, u: 0xb99aff };
const cream = 0xfff4d5, navy = 0x16394f, amber = 0xffb322, red = 0xe84935;
const smallBlue = 0x2770a2, jade = 0x0e827d;
const warm = new T.Color(amber), hot = new T.Color(red);
const joinedSpellings = new Set(['ck-k', 'floss', 'tch', 'dge', 'oi-oy', 'ou-ow', 'au-aw']);

// Blocks pivot from their centres. A printed plate sits slightly proud of the rim.
function tile(parent, text, width, paint, ink, tall = false) {
  const object = group(parent);
  const rim = box(object, paint, width, 1.75, 1.04, 0, 0, 0, .15);
  const face = box(object, cream, width-.135, 1.599, .192, 0, 0, .48, .093);
  const letter = lettering(object, text, width-.35, tall ? 1.36 : 1.208, .584, ink);
  // Leave room above and below the writing line for tall letters and tails.
  if (!tall) letter.position.y = .139 * (Number(/[bdfhiklt]/.test(text))-Number(/[gjpqy]/.test(text)));
  return { object, rim: rim.material, face: face.material, ink: letter.material };
}

function buildWord(hull, rule, example) {
  const root = group(hull);
  const family = rule.group;
  const magic = family === 'magic', py = family.startsWith('py-');
  const heart = family === 'heart', blend = family === 'blend', short = family === 'short';
  const doors = rule.id === 'r-er', soft = family === 'soft';
  const pair = blend || family === 'digraph';
  const suffix = rule.id === 'ed' || rule.id === 's-es';
  const exception = family === 'team' && ['book', 'bread', 'said', 'cook', 'good', 'field', 'cow'].includes(example.word);
  const { word, base, blocked, focus } = example;
  // All suffix examples in this district use a one-syllable base. The extra
  // beat belongs to /ɪd/ and /ɪz/, regardless of the number of written letters.
  const twoBeats = suffix && ['/ɪd/', '/ɪz/'].includes(example.sound);
  const le = rule.id === 'le' && focus === 'le';
  const pieces = example.parts || [...word];
  const start = word.indexOf(focus);
  const handles = [];
  const isSoft = soft && /s|ʒ/.test(example.sound);
  const vowels = short ? sailors[focus] : undefined;
  const tint = exception ? red : ({ heart: red, team: 0x248ab1, bossy: red, glide: 0x4476c6 })[family] || amber;
  const fuse = py || (family === 'digraph' || family === 'team' || family === 'bossy' || joinedSpellings.has(rule.id)) && focus.length > 1;
  const unit = Math.min(py ? 2.66 : 2.06, 7.56/(pieces.length + (blend || suffix || le ? .4 : 0)));
  const xOf = i => (i - (pieces.length-1)/2)*unit;
  const width = unit-.123;
  let cursor = 0;
  const tiles = pieces.map((text, i) => {
    const index = cursor;
    cursor += text.length;
    const target = index < start+focus.length && cursor > start;
    const end = magic && i === pieces.length-1;
    const paint = end ? 0x3440ad : target && !heart ? tint : jade;
    const ink = end ? 0xffffff : target && !py && !heart ? 0x7d3212 : navy;
    const piece = tile(root, text, width, paint, ink, py);
    const x = xOf(i);
    const dark = shade(root, width*1.54, 1.82, x, 1.001, .21, .31);
    const wings = end ? wizard(piece.object) : null;
    if (end) piece.face.color.setHex(0x5851c8);
    else if (target) piece.face.color.setHex(0xffdf86);
    if (soft && i <= 1) {
      piece.rim.color.setHex(isSoft ? smallBlue : red);
      piece.face.color.setHex(isSoft ? 0xc0ebff : 0xffd790);
      piece.ink.color.setHex(isSoft ? navy : 0x773116);
    }
    const handle = { ...piece, index, text, end, target, wings, dark, x };
    handles.push(handle);
    return handle;
  });
  const targeted = tiles.filter(t => t.target);
  const first = targeted[0] || tiles[0], last = targeted.at(-1) || first;
  const center = (first.x+last.x)/2;
  const dock = tiles.at(-1).x;
  const high = 3.714;
  const low = 1.884;
  const z = .177;
  let combined, head, doorSet, arc, placeholder, reveal;
  if (fuse && (py ? pieces.length : targeted.length) > 1) {
    combined = tile(root, py ? word : focus, (py ? pieces.length : targeted.length)*unit-.348, tint, navy, py);
    combined.face.color.setHex(0xffcf52);
    handles.push({ ...combined, text: py ? word : focus, index: py ? 0 : first.index, target: true });
  }
  // One sailor for each audible part of a blend, but only one aboard the
  // joined digraph. They travel with their blocks, even when motion is off.
  const crew = pair ? targeted.map((part, i) => {
    const object = mascot(root, i ? 'i' : 'o', i ? 0x85dbc9 : 0xffc65e);
    handles.push({ object, text: part.text, index: part.index, target: true });
    return { part, object };
  }) : [];
  const model = group(root);
  let toy;
  const modelHandle = { object: model, index: 0 };
  const useModel = miniatures.has(word) && !short && !heart && !py && !doors && !blend;
  if (useModel) handles.push(modelHandle);
  function swapToy(value) {
    if (value === modelHandle.text) return;
    if (toy) release(toy.root);
    modelHandle.text = value;
    toy = miniature(model, value);
    const size = toy.size;
    model.scale.setScalar(Math.min(2.21/size.x, 1.47/size.y, 2/size.z));
  }

  if (magic) {
    placeholder = slot(root, dock, width);
    arc = bridge(root, dock, center, blocked);
    // Hold the word's miniature away from the moving e and its leap.
    model.position.x = xOf(0)-.152;
  } else if (doors) {
    doorSet = room(root, handles, focus);
  } else if (py) {
    reveal = group(root, 0, 3.811, -.329);
    disc(reveal, amber, 0, 0, 0, .926, .208);
    disc(reveal, cream, 0, 0, .108, .814, .147);
    lettering(reveal, example.sound, 1.19, 1.19, .189);
    const reverse = group(reveal);
    reverse.rotation.y = PI;
    disc(reverse, jade, 0, 0, .108, .814, .147);
    lettering(reverse, '?', 1.04, 1.174, .189, cream);
    handles.push({ object: reveal, text: word, index: 0, flip: true });
  } else if (!blend && !useModel) {
    const role = heart || exception ? word : short ? focus : soft ? 'e' : 'captain';
    head = mascot(root, role, vowels || (heart ? 0xffc264 : 0x94dbc5));
    handles.push({ object: head, text: focus, index: first.index, target: true });
  }

  const sparks = Array.from({ length: 9 }, (_, i) => star(root, i%2 ? 0xffc334 : 0xfffced, 0, 0, 0, .11, 4));
  function pose({ position: k, age, elapsed, time, tapped, tapAge, still }) {
    const energy = magic ? (blocked ? 0 : smoothstep(k, .74, 1)) : k;
    const surge = age < .34 ? sin(PI*age/.34) : 0;
    const lift = energy*(doors ? .026 : .184);
    const bounce = part => .212*sin(PI*clamp((elapsed-part*.276)/.263, 0, 1));
    // Keep the blend in separate channels. The two digraph pieces instead
    // slide along the same channel and latch into a single illuminated plate.
    const joined = combined && k >= .59;
    if (combined) {
      combined.object.visible = joined;
      combined.object.position.set(py ? 0 : center, low+lift, z);
      combined.object.scale.y = .9 + .1*smoothstep(k, .59, 1);
      combined.face.emissive.setHex(0xffb419);
      combined.face.emissiveIntensity = .228+.19*surge;
    }
    tiles.forEach((piece, i) => {
      const { object, x, target, end, dark } = piece;
      object.visible = !((py || target) && joined);
      const bob = still ? 0 : .06*sin(time*2.9);
      const tap = tapped === object && tapAge < .3 ? .137*sin(tapAge*PI/.3) : 0;
      const second = le ? i >= start-1 : target;
      let drift = 0;
      if (blend) drift = .1*x*(1-k);
      if (suffix || le) drift = (second ? .229 : -.229)*(le ? k : 1-k);
      let trail = 0;
      if (blend || short) trail = sin(clamp(k*1.72-i*.126, 0, 1)*PI)*.245;
      if ((le || suffix) && !still) trail = bounce((le || twoBeats) && second ? 1 : 0);
      const hop = target ? lift : 0;
      const entry = still || (soft && !i) ? 0 : (soft && i === 1 ? .384 : .169)*sin(PI*clamp((age-.026*i)*3.46, 0, 1));
      object.position.set(x+drift, low+hop+tap+trail+entry, z);
      dark.position.x = object.position.x;
      object.rotation.z = 0;
      if (end) {
        object.position.set(dock+.309*(1-k), lerp(high+bob, low, k), z);
        object.rotation.z = -.108*(1-k);
        object.scale.setScalar(.74+.26*k);
        piece.wings.forEach((wing, j) => {
          wing.rotation.z = (j ? 1 : -1)*(.21*sin(time*5.7));
          wing.scale.setScalar(1-k);
        });
        dark.material.opacity = .09+.16*k;
      } else if (target) {
        if (magic) {
          piece.face.color.setHex(0xffdf86).lerp(warm, energy);
          piece.rim.color.copy(warm).lerp(hot, energy);
        } else if (heart) {
          piece.face.color.setHex(cream).lerp(warm, k);
          piece.rim.color.setHex(jade).lerp(hot, k);
        }
        if (combined) {
          object.position.x = lerp(x, py ? 0 : center, .139*smoothstep(k, 0, .59));
          object.scale.x = 1-.076*k;
        }
      }
    });
    if (magic) {
      placeholder.visible = k < .98;
      arc(k, time);
    }
    if (useModel) {
      model.visible = !pair || joined;
      swapToy(magic && k < .71 ? base : word);
      model.position.y = 3.024+.129*surge + (magic ? 0 : lift);
      toy.animate?.(time, !still, 2);
    }
    if (doorSet) {
      doorSet.forEach(door => { door.rotation.y = -1.531*k; });
    }
    crew.forEach(({ object, part }, i) => {
      object.visible = !joined;
      const size = Math.min(1.043, width*.617);
      const { x, y } = part.object.position;
      object.position.set(x, y+.889+.389*size, -.142);
      object.rotation.z = sin(time*2.03+i*PI)*.069;
      object.scale.setScalar(size);
    });
    if (head) {
      head.visible = !pair || joined;
      const from = first.object.position, to = last.object.position;
      head.position.set((from.x+to.x)/2, 3.231+(from.y+to.y)/2-low, -.142);
      head.rotation.z = sin(time*2.03)*.063;
      head.scale.setScalar(1.16);
    }
    if (reveal) {
      reveal.rotation.y = (1-k)*PI;
      reveal.scale.setScalar(1+.056*surge);
    }
    const p = (elapsed-.17)/.585;
    sparks.forEach((item, i) => {
      item.visible = !still && p > 0 && p < 1;
      if (!item.visible) return;
      const a = 2*PI*i/sparks.length;
      item.position.set((py ? 0 : center)+cos(a)*p*1.58, 3.11+p*(1.98+sin(a)*1.09)-p*p*1.28, .957);
      item.rotation.z = 3*p;
      item.scale.setScalar(sin(p*PI));
    });
  }
  return {
    root, handles, pose, magic,
    handle: magic ? tiles.at(-1).object : null,
    dock: new T.Vector3(dock, low, z), perch: new T.Vector3(dock+.309, high, z),
  };
}

export function createDemo(canvas, { onTap, onChange, onLayout, onFocus }) {
  const context = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
  if (!context || context.isContextLost()) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  const camera = new T.OrthographicCamera(-5, 5, 3, -3, .1, 105);
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfff3df, 2.2);
  key.position.set(-5, 8, 6);
  const rim = new T.DirectionalLight(0xfff2dd, 1.25);
  rim.position.set(4, 3, -5);
  scene.add(key, rim, new T.HemisphereLight(0xfffbf2, 0xe1d8c3, 1.65));
  const lagoon = createLagoon(scene);
  const hull = buildHull(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  let width, height, rule, example, active, display, held, tapped, layout;
  let elapsed = 3, age = 0, tapAge = 3, time = 0, last = 0, frame = 0, position = 0, paused = false, disposed = false;
  const ray = new T.Raycaster();
  const point = new T.Vector2();
  const focus = new T.Vector3();

  function schedule() {
    if (!frame && display && width && height && !document.hidden && !disposed && !paused) {
      frame = requestAnimationFrame(draw);
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!(width && height)) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    const aspect = width/height;
    const h = Math.max(5.96, 9.94/aspect), w = h*aspect;
    const centerY = 2.208;
    Object.assign(camera, { left: -w/2, right: w/2, top: h/2, bottom: -h/2 });
    camera.position.set(0, centerY+8, 32);
    camera.lookAt(0, centerY, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lagoon.resize(w, h, centerY);
    schedule();
  }

  function project(vector) {
    focus.copy(vector).project(camera);
    return { x: Math.round((focus.x+1)*width/2), y: Math.round((1-focus.y)*height/2) };
  }

  function draw(now) {
    frame = 0;
    if (disposed || paused || !display || !width || !height || document.hidden || context.isContextLost()) return;
    const still = reduced.matches;
    const dt = last ? clamp((now-last)/1000, 0, .16) : 0;
    last = now;
    age = still ? 2 : age+dt;
    elapsed = still ? 2 : elapsed+dt;
    tapAge = still ? 2 : tapAge+dt;
    if (!still) time += dt;
    if (!held?.piece.end) {
      const delta = +active-position;
      position = still || Math.abs(delta) < .005 ? +active : position+clamp(delta, -dt*2.65, dt*2.65);
    }
    lagoon.tick(time);
    display.pose({ position, age, time, elapsed, tapAge, tapped, still });
    renderer.render(scene, camera);
    if (display.magic && onLayout) {
      const from = project(display.handle.position), to = project(active ? display.perch : display.dock);
      if (!layout || from.x !== layout.x || from.y !== layout.y || to.x !== layout.toX || to.y !== layout.toY) {
        layout = { ...from, toX: to.x, toY: to.y };
        onLayout(layout);
      }
    }
    if (!still && (age < 3.5 || elapsed < 2 || tapAge < .42 || held || position !== +active)) schedule();
    else last = 0;
  }

  function set(nextRule, nextExample, nextActive) {
    const changed = example !== nextExample || rule !== nextRule;
    if (changed) {
      drop();
      release(display?.root);
      example = nextExample;
      rule = nextRule;
      lagoon.set(rule.group);
      display = buildWord(hull, rule, example);
      tapped = layout = null;
      position = +nextActive;
      age = 0;
      elapsed = 3;
    } else if (active !== nextActive) elapsed = 0;
    active = nextActive;
    schedule();
  }

  function hit(event) {
    const r = canvas.getBoundingClientRect();
    if (!display || !r.width || !r.height) return;
    point.set((event.clientX-r.left)*2/r.width-1, 1-(event.clientY-r.top)*2/r.height);
    ray.setFromCamera(point, camera);
    let closest, nearest = Infinity;
    for (const piece of display.handles) {
      if (!piece.object.visible) continue;
      const intersection = ray.intersectObject(piece.object, true)[0];
      if (intersection && intersection.distance < nearest) {
        closest = piece;
        nearest = intersection.distance;
      }
    }
    return closest;
  }
  function down(event) {
    if (held || !event.isPrimary || event.button !== 0 || paused) return;
    const piece = hit(event);
    if (!piece) return;
    event.preventDefault();
    try { canvas.setPointerCapture(event.pointerId); } catch { return; }
    held = { piece, id: event.pointerId, x: event.clientX, y: event.clientY, start: position };
    canvas.style.cursor = piece.end ? 'grabbing' : 'pointer';
    schedule();
  }
  function move(event) {
    if (!held) {
      if (event.pointerType === 'mouse' && !event.buttons) {
        const piece = hit(event);
        canvas.style.cursor = piece?.end ? 'grab' : piece ? 'pointer' : '';
      }
      return;
    }
    if (held.id !== event.pointerId) return;
    const dx = event.clientX-held.x, dy = event.clientY-held.y;
    if (Math.hypot(dx, dy) > 5) held.moved = true;
    if (!held.moved || !held.piece.end) return;
    const top = project(display.perch), bottom = project(display.dock);
    position = clamp(held.start+dy/(bottom.y-top.y), 0, 1);
    schedule();
  }
  function drop() {
    const id = held?.id;
    held = null;
    canvas.style.cursor = '';
    if (id != null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }
  function up(event) {
    if (event.pointerId !== held?.id) return;
    const commit = event.type === 'pointerup';
    if (commit) move(event);
    const { piece, moved } = held;
    drop();
    if (commit) {
      tapped = piece.object;
      tapAge = 0;
      if (piece.end) {
        const next = moved ? position >= .5 : !active;
        if (next !== active) onChange(next);
      } else if (!moved) {
        if (piece.focus) {
          if (piece.focus !== example.focus) onFocus?.(piece.focus);
          else onChange(!active);
        } else if (piece.flip || !active && piece.target && rule.group === 'digraph') onChange(!active);
        else onTap(piece.text, piece.index);
      }
    }
    schedule();
  }
  function pause(value) {
    paused = value;
    if (value || document.hidden) {
      drop();
      cancelAnimationFrame(frame);
      frame = last = 0;
    } else schedule();
  }
  const observer = new ResizeObserver(resize);
  const options = { signal: events.signal };
  observer.observe(canvas);
  canvas.style.touchAction = 'none';
  for (const [name, handler] of Object.entries({
    pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, lostpointercapture: up,
  })) canvas.addEventListener(name, handler, options);
  document.addEventListener('visibilitychange', () => pause(paused), options);
  reduced.addEventListener('change', schedule, options);
  canvas.addEventListener('webglcontextrestored', schedule, options);
  resize();
  return { set, pause, dispose() {
    disposed = true;
    pause(true);
    observer.disconnect();
    events.abort();
    scene.traverse(node => { if (node.isInstancedMesh) node.dispose(); });
    release(scene);
    renderer.dispose();
  } };
}
