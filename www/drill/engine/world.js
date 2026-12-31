import * as T from '../../shared/three/three.module.js';
import { makeMiner } from './world-miner.js';
import { buildFloor, buildCart, pitch } from './world-scenery.js';

const { clamp, lerp, smoothstep } = T.MathUtils;
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function texture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const result = new T.CanvasTexture(canvas);
  result.colorSpace = T.SRGBColorSpace;
  return result;
}

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function materials() {
  const geometry = new T.BoxGeometry(), clay = new T.MeshLambertMaterial();
  const matrix = new T.Object3D(), color = new T.Color(), batches = [];
  function blocks(parent) {
    const instances = [];
    batches.push({ parent, instances });
    return (...part) => instances.push(part);
  }
  // Group each rigid assembly into one GPU draw, even the complete surface.
  function flush() {
    for (const { parent, instances } of batches) {
      const mesh = new T.InstancedMesh(geometry, clay, instances.length);
      instances.forEach(([tone, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0], i) => {
        matrix.position.set(x, y, z);
        matrix.rotation.set(rx, ry, rz);
        matrix.scale.set(w, h, d);
        matrix.updateMatrix();
        mesh.setMatrixAt(i, matrix.matrix);
        mesh.setColorAt(i, color.set(tone));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
    batches.length = 0;
  }
  const halo = texture(96, (ctx, size) => {
    const r = size / 2, falloff = ctx.createRadialGradient(r, r, 0, r, r, r);
    falloff.addColorStop(0, '#fff');
    falloff.addColorStop(.28, '#ffffff6a');
    falloff.addColorStop(1, '#ffffff00');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, size, size);
  });
  function shine(parent, x, y, z, shade, size) {
    const lens = new T.Sprite(new T.SpriteMaterial({ map: halo, color: shade,
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .67 }));
    lens.position.set(x, y, z);
    lens.scale.setScalar(size);
    parent.add(lens);
    return lens;
  }
  function contact(parent, x, z, w, d) {
    const shadow = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({
      map: halo, transparent: true, depthWrite: false, color: 0x231a24, opacity: .6,
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, .007, z);
    parent.add(shadow);
  }
  function floorTools(parent, random) {
    const tint = (shade, base = 1) => color.setHex(shade).multiplyScalar(base * (.75 + .45 * random())).getHex();
    return { box: blocks(parent), random, tint, crystal: crystal.bind(null, parent), shine: shine.bind(null, parent) };
  }
  return { blocks, flush, shine, contact, floorTools, geometry, clay };
}

// Gem prisms share a single buffer with deliberately different cut faces.
function crystal(parent, x, y, z, shade, size) {
  const coords = [], colors = [];
  const base = new T.Color(shade), white = new T.Color(0xffffff);
  const face = (a, b, c, tone) => {
    coords.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(...tone.toArray());
  };
  for (const [dx, dz, lean, height] of [[-.2, 0, .46, .78], [.21, .04, -.48, .61], [0, -.04, -.1, 1.28]]) {
    const point = (i, h, r) => {
      const a = i * Math.PI / 3;
      const v = new T.Vector3(Math.cos(a) * r, h, Math.sin(a) * r);
      v.applyAxisAngle(new T.Vector3(0, 0, 1), lean);
      return [dx + v.x * height, v.y * height, dz + v.z * height];
    };
    for (let i = 0; i < 6; i++) {
      const a = point(i, 0, .165), b = point(i + 1, 0, .165);
      const c = point(i + 1, .72, .195), d = point(i, .72, .195);
      const tone = base.clone().multiplyScalar([.47, .83, .65, .33, .41, .66][i]);
      face(a, d, b, tone);
      face(d, c, b, tone.clone().lerp(white, i === 1 ? .3 : .06));
      face(d, point(i, 1, 0), c, base.clone().lerp(white, i === 2 ? .85 : i === 1 ? .5 : .11));
    }
  }
  const cuts = new T.BufferGeometry();
  cuts.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  cuts.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const gem = new T.Mesh(cuts, new T.MeshBasicMaterial({ vertexColors: true }));
  gem.position.set(x, y, z);
  gem.scale.setScalar(size);
  parent.add(gem);
  return gem;
}

function makeBoss(parent, blocks) {
  const box = blocks(parent), shell = 0x777186, slate = 0x413856;
  box(slate, 0, 1.72, 0, 1.44, 1.55, .91);
  box(shell, 0, 2.95, 0, 1.66, 1.28, 1.13);
  box(slate, 0, 3, .59, 1.48, .55, .1);
  const runes = [[0, 1.72, .47, 1.07]];
  for (const s of [-1, 1]) {
    box(shell, s * .48, .54, 0, .75, 1.05, .79);
    box(slate, s * .48, .26, .1, .87, .52, 1);
    box(shell, s * 1.07, 2.16, 0, .84, .85, .94);
    box(slate, s * 1.29, 1.34, .22, .88, .91, .92);
    box(0xffc344, s * .39, 2.99, .66, .31, .27, .08);
    box(0xc7853d, s * .65, 3.62, 0, .25, .67, .61, -s * .37);
    runes.push([s * 1.29, 1.34, .72, .77]);
  }
  const signs = runes.map(([x, y, z, size]) => {
    const map = texture(128, () => {});
    const panel = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map }));
    panel.position.set(x, y, z);
    parent.add(panel);
    return map;
  });
  return letters => signs.forEach((map, i) => {
    const glyph = letters[i % letters.length] || '?';
    const pen = map.image.getContext('2d');
    pen.fillStyle = '#665076';
    pen.fillRect(0, 0, 128, 128);
    pen.fillStyle = '#ffec9e';
    pen.font = 'bold 96px sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(glyph, 64, 60, 112);
    map.needsUpdate = true;
  });
}

function build(renderer, software) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-6, 6, 7, -7, .1, 100);
  const random = randomSequence(94), kit = materials();
  const sky = new T.Color(0xa6e1fb);
  scene.background = sky;
  scene.fog = new T.Fog(sky, 39, 50);
  scene.add(new T.HemisphereLight(0xf1faff, 0xe8daee, 1.51));
  const sun = new T.DirectionalLight(0xffedcc, 2.73);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(software ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 2, far: 39 });
  sun.shadow.normalBias = .022;
  sun.shadow.bias = software ? -.00085 : -.0004;
  sun.shadow.camera.updateProjectionMatrix();
  const fill = new T.DirectionalLight(0xd1faff, 1.16);
  fill.position.set(4, 6, -3);
  scene.add(sun, sun.target, fill);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const floors = Array.from({ length: 6 }, (_, i) => {
    const floor = group(scene);
    buildFloor(kit.floorTools(floor, random), i);
    return floor;
  });
  const cart = group(scene, 3.71, 0, -.2);
  buildCart(kit.floorTools(cart, random));
  kit.contact(cart, 0, 0, 3.4, 2.6);
  const platform = group(scene);
  const hero = group(platform, -.55, 0, .54), miner = makeMiner(hero, kit.blocks);
  kit.contact(hero, 0, 0, 2.35, 1.9);
  const boss = group(platform, 1.55, 0, .38), writeLetters = makeBoss(boss, kit.blocks);
  kit.contact(boss, 0, 0, 2.77, 2.1);
  const ore = group(platform, 1.96, 0, 1.07), block = kit.blocks(ore);
  kit.contact(ore, 0, 0, 1.63, 1.48);
  block(0x565b70, 0, .4, 0, .81, .8, .81);
  for (let i = 0; i < 9; i++) {
    const s = random() * .16 + .08, x = random() * .58 - .29;
    const shade = i % 2 ? 0xffb51b : 0xffda4f;
    if (i < 5) block(shade, x, .1 + random() * .6, .4, s, s, .04);
    else block(shade, x, .8, random() * .58 - .29, s, .04, s);
  }
  const wall = group(platform, -3.6, 0, .39), bricks = kit.blocks(wall);
  const seam = group(platform, -3.6, 0, .39), gems = kit.blocks(seam);
  for (let i = 0; i < 40; i++) {
    const x = (i % 8) * .31, y = .15 + Math.floor(i / 8) * .3;
    bricks(i % 3 === 0 ? 0x7e8895 : 0x576171, x, y, 0, .3, .29, .39);
    gems([0xffc43a, 0xa3fff4, 0xffb1f5][i % 3], x, y, .2, .15, .15, .12, .785);
  }
  const reward = kit.shine(platform, .93, 2.03, 1.12, 0xffbd27, 2);
  const elevator = group(platform), plank = kit.blocks(elevator);
  plank(0x48556a, .25, -.21, .45, 6.4, .24, 1.89);
  plank(0xcd894a, .25, -.07, .45, 6.3, .14, 1.85);
  kit.flush();
  seam.children[0].material = new T.MeshBasicMaterial();
  const chunks = new T.InstancedMesh(kit.geometry, kit.clay, 20);
  const shard = new T.Object3D(), pieces = [];
  for (let i = 0; i < 20; i++) {
    chunks.setColorAt(i, new T.Color([0xffdc47, 0xff9f24, 0x645973, 0x59f6d8][i % 4]));
    pieces.push([random() * 4 - 2, 3 + random() * 4, random() * 2, .1 + random() * .17]);
  }
  chunks.frustumCulled = false;
  platform.add(chunks);
  return { scene, camera, sun, floors, cart, platform, elevator, hero, miner, ore,
    wall: wall.children[0], seam: seam.children[0], boss, writeLetters,
    chunks, shard, pieces, reward };
}

// A still pixel tableau when the browser has no GPU context.
function fallback(canvas) {
  const ctx = canvas.getContext('2d');
  const wood = '#9c5830', ink = '#183343', brass = '#ffc340', ice = '#a2fff7';
  let view = { level: 0 };
  function paint() {
    if (!ctx) return;
    const { level, hat, pickaxe, boat } = view;
    const w = canvas.width = Math.max(canvas.clientWidth, 1);
    const h = canvas.height = Math.max(canvas.clientHeight, 1);
    const scale = Math.min(h / 66, w / 102, Math.max(1, h - 62) / 36);
    const ground = Math.max(h * .62, 62 + 30 * scale);
    const box = (color, x, y, width, height) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(w / 2 + x * scale), Math.round(ground + y * scale),
        Math.ceil(width * scale), Math.ceil(height * scale));
    };
    function star(x, y) {
      box(ink, x - 3, y - 2, 7, 6);
      box('#fffde0', x, y - 2, 1, 2);
      box(brass, x - 3, y, 7, 1);
      box(brass, x - 2, y + 1, 5, 1);
      for (const dx of [-2, 1]) box(brass, x + dx, y + 2, 2, 1);
    }
    const stone = ['#6b6470', '#6b6470', '#4c5a70', '#785151', '#385178', '#473561'][level];
    const gem = ['#41e4d4', '#abdbf8', '#ffab68', '#ffd246', '#45ecfe', '#ea8aff'][level];
    box(level ? stone : '#bce9fb', -240, -180, 480, 340);
    for (const x of [-47, -32, 32, 47]) {
      if (!level) {
        box(wood, x, -23, 5, 23);
        box('#478c42', x - 9, -31, 21, 20);
        box('#85bc47', x - 6, -37, 14, 17);
        box('#eb633e', x - 3, -19, 3, 3);
      } else {
        box(gem, x, -13, 5, 13);
        box(gem, x - 5, -8, 4, 8);
      }
    }
    box(stone, -240, 0, 480, 140);
    box('#393645', -23, 12, 46, 120);
    box(wood, -27, 10, 54, 4);
    for (const x of [-24, 21]) {
      box(wood, x, 10, 3, 120);
      box(brass, x * .7, 14, 4, 6);
      box('#fffa9a', x * .7 + 1, 15, 2, 4);
    }
    for (let i = 0; i < 8; i++) {
      box('#bc723b', 2, 16 + i * 7, 10, 2);
      for (const dx of [-34, 34]) box(gem, dx + i % 3 * 3, 16 + i * 7, 4, 4);
    }
    for (const x of [2, 10]) box('#d59355', x, 12, 2, 80);
    box(level ? '#676079' : wood, -240, 0, 480, 10);
    box(level ? '#878091' : '#85c145', -240, 0, 480, 4);
    if (boat) {
      box(wood, -17, -20, 1, 21);
      box('#fa452d', -25, -21, 9, 4);
      for (let i = 0; i < 6; i++) box('#fffde0', -18 - i, -15 + 2 * i, i + 1, 2);
      box(ink, -12, 3, 24, 2);
      box('#0dadaf', -16, 0, 32, 3);
      box(brass, -19, -1, 38, 1);
      for (const x of [-19, 16]) box(brass, x, -3, 3, 2);
      for (const x of [-9, 7]) box('#fffde0', x, 1, 2, 1);
    }
    for (let i = 0; i < 12; i++) box(pickaxe ? ink : wood, i + 2, -5 - i, 2, 2);
    for (let i = 0; i < 9; i++) box(pickaxe ? ice : brass, i + 9, -21 + i, 4, 3);
    if (pickaxe) star(14, -18);
    for (const x of [-7, -1]) box('#ed8121', x, -4, 5, 4);
    box('#1f8383', -7, -13, 11, 10);
    box('#f64e2c', -13, -14, 17, 4);
    box(ink, -10, -23, 17, 10);
    for (const x of [-6, 1]) box(ice, x, -20, 2, 4);
    box(ice, -3, -16, 3, 1);
    if (hat) {
      for (const x of [-15, 6]) box('#ffeda3', x, -28, 6, 4);
      for (const x of [-17, 9]) box('#fffde0', x, -30, 5, 3);
    }
    box(hat ? '#5551ea' : brass, -10, -29, 17, 7);
    box('#ffe362', -12, -24, 21, 2);
    if (hat) star(-2, -27);
    else {
      box(ink, -5, -29, 7, 6);
      box('#fffbe4', -4, -28, 5, 4);
    }
  }
  const observer = new ResizeObserver(paint);
  observer.observe(canvas);
  canvas.dataset.renderer = 'flat';
  return { update(state) { view = state; paint(); }, hit() {}, dispose() { observer.disconnect(); } };
}

export function createWorld(canvas) {
  const options = { antialias: true, alpha: false, powerPreference: 'low-power' };
  let context;
  try { context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options); }
  catch { /* WebGL may be disabled on a school device. */ }
  if (!context?.getContextAttributes?.()) return fallback(canvas);
  const renderer = new T.WebGLRenderer({ canvas, context });
  const debug = context.getExtension('WEBGL_debug_renderer_info');
  const software = /swiftshader|llvmpipe|software/i.test(context.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER));
  const { scene, camera, sun, floors, cart, platform, elevator, hero, miner, ore, wall, seam, boss,
    writeLetters, chunks, shard, pieces, reward } = build(renderer, software);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = null, depth = 0, target = 0, frame = 0, last = 0, clock = 0, impact = -2;
  let visible = true, dirty = true, size = true, landscape = 0, shadowLevel, idleAt = 0;
  function schedule() {
    if (!document.hidden && visible && !frame) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!current || !visible || document.hidden) return;
    const moving = Math.abs(depth - target) > .001, striking = clock - impact < .95;
    if (!dirty && now - last < (moving || striking ? 30 : 80)) return schedule();
    const dt = Math.min(.25, (now - last) / 1000);
    last = now;
    if (size) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const aspect = w / h;
      landscape = smoothstep(aspect, .95, 1.75);
      const height = Math.min(24 / aspect, clamp(12 / aspect, 9.2, 15));
      camera.top = height / 2;
      camera.bottom = -camera.top;
      camera.right = height * aspect / 2;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
      renderer.setSize(w, h, false);
      size = false;
    }
    if (reduced.matches) impact = -2;
    else clock += dt;
    if (reduced.matches || !moving) depth = target;
    else depth = lerp(depth, target, 1 - Math.exp(-dt * 5));
    const y = -depth * pitch;
    // Leave room above the winged helmet for the star counter on short canvases.
    const focus = y + lerp(.59 + .87 * landscape, 1.46, smoothstep(depth, 0, .9)) + .84 * landscape;
    camera.position.set(9, 12 + focus, 34);
    camera.lookAt(0, focus, 0);
    floors.forEach((floor, i) => { floor.visible = Math.abs(i - depth) < 2.12; });
    const drop = smoothstep(depth % 1, .15, .99);
    const wasRiding = elevator.visible;
    platform.position.y = -pitch * (Math.floor(depth) + drop);
    platform.position.z = Math.sin(drop * Math.PI) * 2;
    elevator.visible = drop > 0 && drop < 1;
    const age = clock - impact, idle = !moving && !striking && (software || now >= idleAt);
    const swing = smoothstep(age, 0, .14) - smoothstep(age, .15, .58);
    miner.pose(idle ? 0 : clock, swing, current.rank ? current.rank - 1 : current.level);
    reward.material.opacity = (current.combo >= 3 ? .32 + Math.sin(clock * 4) * .07 : 0) + swing * .49;
    ore.scale.setScalar(1 - smoothstep(age, .11, .18) + smoothstep(age, .59, .85));
    boss.rotation.z = -.02 * Math.sin(clock * 3) - swing * .1;
    const t = age - .14;
    chunks.visible = t >= 0 && t < .73;
    if (chunks.visible) {
      pieces.forEach(([dx, dy, dz, s], i) => {
        shard.position.set(1.83 + dx * t, .7 + dy * t - 10 * t * t, 1.25 + dz * t);
        shard.scale.setScalar(s * (1 - smoothstep(t, .28, .73)));
        shard.rotation.set(t * dx * 7, t * dy * 3, t);
        shard.updateMatrix();
        chunks.setMatrixAt(i, shard.matrix);
      });
      chunks.instanceMatrix.needsUpdate = true;
    }
    // The camera can glide through a stationary shadow field. Rebuild it
    // only on entering a new floor or changing the static silhouettes.
    if (shadowLevel !== Math.round(depth) || (wasRiding && !elevator.visible)) {
      shadowLevel = Math.round(depth);
      sun.position.set(-9, 14 - pitch * shadowLevel, 10);
      sun.target.position.set(0, -pitch * shadowLevel, 0);
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
    canvas.dataset.renderer = 'webgl';
    dirty = false;
    if (!reduced.matches && !idle) schedule();
  }
  function update(state) {
    const changedGear = !current || ['hat', 'pickaxe', 'boat'].some(key => current[key] !== state[key]);
    if (!state.boss && !changedGear && ['level', 'progress', 'rank', 'combo', 'mastered', 'mined', 'boss']
      .every(key => current[key] === state[key])) return;
    idleAt = performance.now() + 2500;
    target = state.level + .15 * state.progress;
    if (!current) depth = target;
    if (changedGear || state.boss !== current?.boss || state.mastered !== current?.mastered)
      renderer.shadowMap.needsUpdate = true;
    if (changedGear) {
      miner.equip(state);
      // The stern occupies the left edge of the platform. Display the stones
      // along the lip of the mineshaft instead while the boat is equipped.
      for (const mesh of [wall, seam]) {
        mesh.scale.setScalar(state.boat ? .57 : 1);
        if (state.boat) mesh.position.set(1.35, -.93, 1.44);
        else mesh.position.set(0, 0, 0);
      }
    }
    current = state;
    cart.visible = !state.boss || state.level > 0;
    hero.position.x = state.boss ? -1.51 : -.71;
    hero.scale.setScalar(state.boss ? 1 : 1.16);
    boss.visible = state.boss;
    if (state.boss) writeLetters(state.letters);
    ore.visible = !state.boss;
    // One inlaid stone lights for each ore seam completely mined. Later
    // courses of masonry are laid ten mastered items at a time.
    wall.count = Math.min(40, state.mastered, 8 + Math.floor(state.mastered / 10));
    seam.count = Math.min(wall.count, state.mined);
    dirty = true;
    schedule();
  }
  function refresh() {
    size = dirty = true;
    shadowLevel = undefined;
    schedule();
  }
  const resize = new ResizeObserver(refresh);
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
  seen.observe(canvas);
  resize.observe(canvas);
  document.addEventListener('visibilitychange', refresh);
  canvas.addEventListener('webglcontextrestored', refresh);
  reduced.addEventListener('change', refresh);
  return {
    update,
    hit() {
      if (reduced.matches) return;
      last = performance.now();
      idleAt = last + 2500;
      impact = clock;
      schedule();
    },
    dispose() {
      resize.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      canvas.removeEventListener('webglcontextrestored', refresh);
      reduced.removeEventListener('change', refresh);
      cancelAnimationFrame(frame);
      const assets = new Set();
      scene.traverse(obj => {
        if (obj.geometry && !obj.isSprite) assets.add(obj.geometry);
        if (obj.material) assets.add(obj.material);
        if (obj.material?.map) assets.add(obj.material.map);
        if (obj.isInstancedMesh) assets.add(obj);
      });
      for (const asset of assets) asset.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
