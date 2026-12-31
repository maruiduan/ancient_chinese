import { ease, clamp } from './math-core.js';
import { THREE, studio, material, texture, wood, group, mesh, box } from './studio.js';
import { line, dot, label, rect, path, jade, red, gold, ink, paper } from './draw.js';

export const pieces = ['x', 1, 2, 5];
const arm = 3.58, tilt = .235;
const cos = Math.cos(tilt), sin = Math.sin(tilt);
const spacing = 2.46;
const scaleOf = k => k === 5 ? 1.08 : k === 2 ? .94 : k === 1 ? .82 : 1;

// Common world-space seats for the two renderers and pointer hit testing.
// Behind a full front row, raise a second tier so every badge stays grabbable.
function seats(items) {
  return items.map((key, i) => {
    const count = Math.min(4, items.length - (i >= 4 ? 4 : 0));
    const dx = Math.min(1.31, (items.length > 4 ? 3.04 : 3.6) / count);
    return { key, x: (i%4 - (count-1)/2)*dx, y: items.length > 4 && i < 4 ? .82 : 0,
      z: items.length > 4 ? (i < 4 ? -.57 : .62) : .15, size: dx / 1.31 * scaleOf(key) };
  });
}
const rack = pieces.map((key, i) => ({ key, x: (i-1.5)*spacing, y: -2.83, z: 0, size: 1.36*scaleOf(key) }));

function turned(parent, mat, profile, x = 0, y = 0) {
  return mesh(parent, new THREE.LatheGeometry(profile.map(v => new THREE.Vector2(...v)), 64), mat, x, y);
}

function makeScale({ scene, assets }) {
  const brass = material(0xc7995b, { metalness: .8, roughness: .245 });
  const bright = material(0xe9c888, { metalness: .64, roughness: .26 });
  const bronze = material(0x785033, { metalness: .62, roughness: .39 });
  const enamel = material(0x174639, { metalness: .32, roughness: .36 });
  const oak = wood('#98653f', '#522514'), walnut = wood('#67432c', '#2a130b');
  const maple = wood('#d4b382', '#8f4c18');
  const axle = (p, mat, x, y, z, radius, depth) => {
    const m = mesh(p, new THREE.CylinderGeometry(radius, radius, depth, 48), mat, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const ring = (p, mat, x, y, z, radius, width) =>
    mesh(p, new THREE.TorusGeometry(radius, width, 8, 48), mat, x, y, z);
  const sphere = (p, mat, x, y, z, r) => mesh(p, new THREE.SphereGeometry(r, 20, 14), mat, x, y, z);
  const rod = (p, mat, x, y, z, r) => {
    const end = new THREE.Vector3(x, y, z);
    const m = mesh(p, new THREE.CylinderGeometry(r, r, end.length(), 10), mat, x/2, y/2, z/2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.normalize());
  };
  for (const x of [-1.5, 1.5]) {
    for (const z of [-.68, .68]) {
      const foot = turned(scene, bronze, [[.2, 0], [.24, .1], [.19, .23]], x);
      foot.position.z = z;
    }
  }
  box(scene, walnut, 4.22, .24, 2.25, 0, .27, 0, .09);
  box(scene, brass, 4.13, .07, 2.16, 0, .415, 0, .028);
  box(scene, oak, 4.06, .32, 2.1, 0, .6, 0, .1);
  box(scene, bronze, 1.12, .25, .045, 0, .59, 1.06, .02);
  box(scene, bright, 1.03, .19, .04, 0, .59, 1.09, .015);
  for (const x of [-.42, .42]) sphere(scene, bronze, x, .59, 1.11, .045);
  turned(scene, brass, [[0,.75],[.94,.75],[.93,.87],[.72,.95],[.72,1.06],[.58,1.09],
    [.42,1.3],[.4,1.46],[.27,1.57],[.23,3.84],[0,3.84]]);
  turned(scene, enamel, [[.33,1.62],[.3,1.72],[.235,3.66],[.31,3.8]]);
  for (const [y, r] of [[1.05,.74],[1.48,.46],[1.62,.35],[3.75,.33],[4,.37]]) {
    ring(scene, bright, 0, y, 0, r, .04).rotation.x = Math.PI / 2;
  }
  const head = group(scene);
  turned(head, brass, [[.33,3.99],[.33,4.11],[.22,4.16],[.19,5.6],[0,5.7]]);
  ring(head, bright, 0, 5.58, 0, .22, .04).rotation.x = Math.PI / 2;
  sphere(head, brass, 0, 5.86, 0, .18);
  const extension = mesh(scene, new THREE.CylinderGeometry(.265, .307, 1, 48), enamel);
  const beam = group(head, 0, 5.32, .18);
  box(beam, brass, 2 * arm, .27, .32, 0, 0, 0, .07);
  for (const s of [-1,1]) {
    box(beam, enamel, 3.05, .15, .04, s * 1.97, 0, .159, .019);
    for (let i = 1; i <= 12; i++) {
      box(beam, bright, .022, i % 4 ? .061 : .117, .02, s * (.51 + i * .235), -.02, .18, .008);
    }
    axle(beam, brass, s * arm, 0, 0, .234, .45);
    axle(beam, bronze, s * arm, 0, .235, .142, .05);
    sphere(beam, bright, s * arm, 0, .26, .085);
  }
  axle(beam, bronze, 0, 0, .08, .5, .34);
  axle(beam, brass, 0, 0, .28, .45, .14);
  ring(beam, bright, 0, 0, .36, .381, .028);
  axle(beam, enamel, 0, 0, .36, .317, .04);
  sphere(beam, bright, 0, 0, .39, .148);
  // A fixed porcelain dial and a moving pointer, mechanically coupled to the beam.
  const dial = group(head, 0, 3.64, .48);
  axle(dial, bronze, 0, 0, 0, .98, .25);
  axle(dial, brass, 0, 0, .16, .954, .12);
  axle(dial, material(0xfff1cd), 0, 0, .23, .863, .035);
  ring(dial, bright, 0, 0, .25, .875, .047);
  const indicator = material(0x088657, { roughness: .2 });
  const halo = ring(dial, indicator, 0, 0, .267, .81, .026);
  for (let i = -10; i <= 10; i++) {
    const tick = group(dial);
    tick.rotation.z = i * .123;
    const long = i % 5 === 0;
    box(tick, i ? bronze : indicator, i ? .03 : .064, long ? .207 : .114, .022, 0, long ? .64 : .68, .26, .008);
  }
  const hand = group(dial, 0, 0, .307);
  mesh(hand, new THREE.ConeGeometry(.082, .77, 12), indicator, 0, .31, 0);
  axle(hand, brass, 0, 0, .03, .144, .124);
  sphere(hand, indicator, 0, 0, .09, .087);
  for (const y of [-.36,-.49]) box(dial, enamel, .36, .049, .035, 0, y, .256, .014);

  const faces = new Map();
  function badge(parent, key, size, y, z) {
    if (!faces.has(key)) {
      const map = texture(c => {
        c.fillStyle = key === 'x' ? '#873827' : '#f3deb4';
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = key === 'x' ? '#fff6e2' : '#452812';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = key === 'x' ? 'italic bold 242px Georgia, serif' : 'bold 202px sans-serif';
        c.shadowColor = key === 'x' ? '#421205' : '#fff9e1';
        c.shadowOffsetY = 8;
        c.shadowBlur = 4;
        c.fillText(key, 128, key === 'x' ? 111 : 139);
      });
      faces.set(key, new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    }
    mesh(parent, new THREE.CircleGeometry(size, 48), faces.get(key), 0, y, z);
    ring(parent, brass, 0, y, z, size, .025);
  }
  function crate(parent) {
    const g = group(parent);
    for (const s of [-1, 1]) {
      box(g, oak, 1.19, 1.07, .13, 0, .535, s * .475);
      box(g, oak, .13, 1.07, .84, s * .53, .535, 0);
    }
    box(g, walnut, 1.08, .13, 1, 0, .07, 0);
    for (const x of [-.52,.52]) {
      box(g, maple, .155, 1.06, 1.16, x, .54, 0);
      for (const y of [.16, .92]) sphere(g, bronze, x, y, .58, .038);
    }
    for (const y of [.088,.99]) box(g, maple, .91, .125, 1.14, 0, y, 0);
    const seal = group(g, 0, .54, .595);
    badge(seal, 'x', .366, 0, 0);
    const lid = group(g, 0, 1.07, -.56);
    box(lid, maple, 1.28, .15, 1.18, 0, .075, .56);
    for (const x of [-.49,.49]) box(lid, brass, .09, .18, 1.2, x, .08, .56);
    return { g, lid, seal };
  }
  function weight(parent, k) {
    const g = group(parent);
    turned(g, brass, [[0,0],[.51,0],[.52,.12],[.48,.17],[.452,.81],[.41,.92],[.21,.99],
      [.16,1.04],[.16,1.18],[.26,1.2],[.26,1.31],[.21,1.37],[0,1.37]]);
    ring(g, bright, 0, .13, 0, .491, .029).rotation.x = Math.PI/2;
    ring(g, bronze, 0, .9, 0, .408, .022).rotation.x = Math.PI/2;
    badge(g, String(k), .353, .53, .49);

    return { g };
  }

  function makeItem(parent, key) {
    return key === 'x' ? crate(parent) : weight(parent, key);
  }
  // A separate drawer of generous, always available drag handles.
  box(scene, walnut, 10.32, .32, 2.36, 0, -3.15, 0, .12);
  box(scene, bright, 10.24, .06, 2.29, 0, -2.991, 0, .025);
  box(scene, oak, 10.21, .15, 2.25, 0, -2.91, 0, .064);
  const ghosts = rack.map(({ key, x, y, size }) => {
    mesh(scene, new THREE.CylinderGeometry(1, 1, .04, 48), enamel, x, y, 0);
    ring(scene, bright, x, y + .025, 0, .98, .035).rotation.x = Math.PI/2;
    const { g } = makeItem(scene, key);
    g.scale.setScalar(size);
    g.position.set(x, y + .025, 0);
    const ghost = g.clone();
    ghost.visible = false;
    ghost.scale.setScalar(size * 1.15);
    scene.add(ghost);
    return ghost;
  });
  const pans = [-1, 1].map(s => {
    const pan = group(beam, s * arm, -.25, 0);
    ring(pan, bronze, 0, -.05, 0, .14, .036);
    const joint = group(pan, 0, -.15, 0);
    for (const [x,z] of [[-1.82,.4],[1.82,.4],[0,-1.86]]) {
      rod(joint, brass, x, -3.35, z, .042);
      sphere(joint, bright, x, -3.35, z, .09);
    }
    const tray = group(pan, 0, -3.6, 0);
    turned(tray, brass, [[0,-.29],[.83,-.29],[1.26,-.22],[1.6,-.1],[1.86,.08],
      [1.89,.14],[1.81,.15],[1.62,.025],[1.5,0],[0,0]]);
    const rim = ring(tray, bright, 0, .135, 0, 1.86, .065);
    rim.rotation.x = Math.PI / 2;
    const ready = material(0x399975, { emissive: 0x008653 });
    assets.add(ready); // Detached from the rim between drags.
    const riser = box(tray, walnut, 3.02, .83, .89, 0, .41, -.57, .08);
    ring(tray, bronze, 0, -.237, 0, 1.075, .038).rotation.x = Math.PI / 2;
    const pool = new Map(), coins = [];
    for (let i = 0; i < 5; i++) coins.push(box(tray, bright, .44, .44, .44, 0, 0, 0, .055));
    let active, loaded;
    function load(items) {
      pool.forEach(({ g }) => { g.visible = false; });
      active = null;
      riser.visible = items.length > 4;
      loaded = items.map(({ key, x, y, z, size }, i) => {
        const id = key + '-' + items.slice(0, i).filter(v => v.key === key).length;
        if (!pool.has(id)) pool.set(id, makeItem(tray, key));
        const item = pool.get(id);
        if (key === 'x') active = item;
        const { g } = item;
        g.scale.setScalar(size);
        g.position.set(x, y, z);
        if (item.lid) { item.lid.rotation.x = 0; item.seal.scale.setScalar(1); }
        return g;
      });
    }
    function reveal(n, progress, pulse) {
      if (active) {
        active.lid.rotation.x = ease(Math.min(1, progress * 1.6)) * -2.5;
        active.seal.scale.setScalar(pulse);
      }
      coins.forEach((coin, i) => {
        coin.visible = progress > .3 && i < n;
        if (!coin.visible) return;
        const p = ease(clamp((progress - .3 - .055 * i) / .47, 0, 1));
        const top = i >= 3;
        const col = i % 3 - (top ? (n - 4) / 2 : 1);
        coin.position.set(col * .57 * p, 1.1 + (top ? 1.51 : .9) * p, .5);
        coin.scale.setScalar(p);
        coin.rotation.y = p * .32;
      });
    }
    function align({ angle, extra, drag, lift, target, lid, pulse, value }, side) {
      pan.rotation.z = -angle;
      const length = extra*.68 - lift[side];
      joint.scale.y = 1 + length/3.35;
      tray.position.y = -3.6 - length;
      rim.material = side === target ? ready : bright;
      loaded.forEach((g, i) => { g.visible = drag?.side !== side || drag.index !== i; });
      reveal(value, active?.g.visible ? lid : 0, pulse);
    }
    return { load, align };
  });
  return {
    load(items) { pans.forEach((p, i) => p.load(items[i])); },
    pose(view) {
      const { angle, extra, drag, pulse, balanced } = view;
      extension.scale.y = 1.9 + extra;
      extension.position.y = 3.29 + extra/2;
      head.position.y = extra;
      beam.rotation.z = angle;
      dial.scale.setScalar(1 + extra * .028);
      hand.rotation.z = angle * 5;
      indicator.color.set(balanced ? 0x098259 : 0xb93519);
      indicator.emissive.set(balanced ? 0x00b875 : 0x451103);
      indicator.emissiveIntensity = balanced ? .36 + 6 * (pulse - 1) : .25;
      halo.scale.setScalar(1 + .28 * (pulse - 1));
      pans.forEach((p, i) => p.align(view, i));
      ghosts.forEach((g,i) => {
        g.visible = drag?.key === pieces[i];
        if (!g.visible) return;
        const z = 3.25;
        g.position.set(drag.x, (drag.y + sin*z)/cos - .65, z);
        g.rotation.z = -.08 * Math.sign(drag.x);
      });
    },
  };
}

// Work in the orthographic camera's image plane (positive y points up).
// The extra height of a portrait screen extends the column and the hangers.
function layout(stage, data) {
  const unit = Math.min(stage.width / 11.78, stage.height / 10.3);
  const extra = clamp(stage.height/unit - 10.3, 0, 5.95);
  const center = 1.49 + cos*extra/2;
  const { angle, lift } = data;
  const pivot = (5.32 + extra)*cos - .18*sin;
  const pans = [-1, 1].map((side, i) => {
    const x = side*arm*Math.cos(angle) + .25*Math.sin(angle);
    const y = pivot + (side*arm*Math.sin(angle) - .25*Math.cos(angle) - 3.6 - .68*extra + lift[i])*cos;
    return { x, y };
  });
  return { ...data, unit, extra, center, pivot, pans };
}

function paintScale(ctx, w, h, view) {
  const { unit, center, angle, pivot, items, pans, balanced, target, drag, pulse, lid, value } = view;
  ctx.save();
  ctx.translate(w/2, h/2 + unit*center);
  ctx.scale(unit, unit);
  const brass = ctx.createLinearGradient(-.24, 0, .25, 0);
  brass.addColorStop(0, '#bb732c');
  brass.addColorStop(.4, '#ffe5a5');
  brass.addColorStop(1, '#c47a2a');
  rect(ctx, -2.15, -.74, 4.3, .79, .18, '#944627', gold, .06);
  rect(ctx, -.24, -pivot, .48, pivot-.58, .1, brass, gold, .04);
  rect(ctx, -5.15, 2.68, 10.3, .76, .24, '#a4582a', gold, .06);
  const caption = (key,x,y,size) => {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size/100, size/100);
    label(ctx, key, 0, 0, key === 'x' ? paper : ink, 62);
    ctx.restore();
  };
  const piece = ({ key, x, y, size }, open = 0) => {
    ctx.save();
    ctx.translate(x,-y);
    ctx.scale(size,size);
    if (key === 'x') {
      rect(ctx, -.62, -1.19, 1.24, 1.2, .1, '#a34226', '#e8ad65', .12);
      if (open) caption('' + value,0,-1.66,open);
    } else {
      rect(ctx, -.22, -1.34, .44, .56, .13, brass, gold, .04);
      rect(ctx, -.52, -1, 1.04, 1, .16, brass, gold, .04);
    }
    caption(key,0,-.54,1);
    ctx.restore();
  };
  for (const v of rack) piece(v);
  pans.forEach(({ x,y }, i) => {
    const top = -pivot - (i ? 1 : -1)*arm*Math.sin(angle)*cos;
    for (const sign of [-1,1]) line(ctx, x, top, x+sign*1.8, -y, gold, .069);
    path(ctx, [[x-1.85,-y],[x-1.23,.34-y],[x+1.23,.34-y],[x+1.85,-y]], '#e5aa54', gold,.05);
    line(ctx, x-1.86,-y,x+1.86,-y,target === i ? jade : '#ca823a',.14);
    items[i].forEach((seat,j) => {
      if (drag?.side !== i || drag.index !== j) piece({ ...seat, x:x+seat.x, y:y+seat.y*cos-seat.z*sin }, lid);
    });
  });
  const dx = arm*Math.cos(angle), dy = arm*Math.sin(angle)*cos;
  line(ctx,-dx,dy-pivot,dx,-dy-pivot, gold,.32);
  line(ctx,-dx,dy-pivot,dx,-dy-pivot, '#f2c165',.2);
  dot(ctx,0,-pivot,.37,jade, gold,.12);
  const dyDial = 1.63 - pivot;
  dot(ctx,0,dyDial,.95,paper, gold,.12);
  for (let i=-9;i<=9;i++) {
    const a = i*.14;
    line(ctx,Math.sin(a)*.64,dyDial-Math.cos(a)*.64, Math.sin(a)*.8,dyDial-Math.cos(a)*.8, ink,.04);
  }
  line(ctx,0,dyDial,-.65*Math.sin(angle*5),dyDial-.65*Math.cos(angle*5),balanced?jade:red,.085);
  dot(ctx,0,dyDial,.17*pulse,balanced?jade:red);
  if (drag) piece({ ...drag, size:1.4, y:drag.y-.65 });
  ctx.restore();
}

export function scaleView(stage, step) {
  const studio3D = studio(stage);
  let scale, items, view;
  function render(dt, ctx) {
    view = layout(stage, { ...step(dt), items });
    if (scale) {
      const { camera, frame, draw } = studio3D;
      const y = view.center/cos;
      camera.position.set(0, y + 26*sin, 26*cos);
      camera.lookAt(0, y, 0);
      frame(11.78, 10.3);
      scale.pose(view);
      draw();
    } else paintScale(ctx, stage.width, stage.height, view);
    return view.moving;
  }
  if (studio3D) {
    const { contact } = studio3D;
    contact(0, 5.7, 3.7, .33);
    for (const x of [-arm,arm]) contact(x, 4.5, 4.4, .13);
    contact(0, 15.5, 5, .35).position.y = -3.32;
    scale = makeScale(studio3D);
    stage.render(dt => render(dt));
  } else stage.draw2D((ctx,w,h,dt) => render(dt,ctx));

  function point(x,y) {
    if (!view || !stage.width || !stage.height) return null;
    return { x: (x-stage.width/2)/view.unit, y: (stage.height/2-y)/view.unit + view.center };
  }
  function panAt(p) {
    if (!view || !p) return -1;
    const { x,y } = p;
    return view.pans.findIndex(p => Math.abs(x-p.x) < 2.57 && y > p.y-1.65 && y < p.y+3.1);
  }
  function pick(p) {
    if (!view || !p) return;
    let hit, distance = Infinity;
    function test(seat, index, side, x, y) {
      const d = Math.hypot(p.x-x-seat.x, p.y-y-(seat.y+.61*seat.size)*cos+seat.z*sin);
      if (d < distance && d < Math.max(22/view.unit, .94*seat.size)) {
        hit = { key:seat.key, side, index };
        distance = d;
      }
    }
    rack.forEach((v,i) => test(v,i,-1,0,0));
    view.pans.forEach(({ x,y }, side) => items[side].forEach((v,i) => test(v,i,side,x,y)));
    return hit;
  }
  return { point, panAt, pick, load(lists) {
    items = lists.map(seats);
    scale?.load(items);
  } };
}
