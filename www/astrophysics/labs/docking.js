import * as THREE from '../../shared/three/three.module.js';
import { TAU, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { button, choices, controls, hint, instruments, range, readings, result, row } from '../ui.js';
import { disc, earth, line, path, gold, mint, white } from '../draw.js';
import { atmosphere, box, drum, finish, group, line3, luminous, mesh, orb, strut, texture } from '../space.js';

// Spacecraft dimensions, forward ports and mission dates.
// https://www.spacex.com/vehicles/dragon
// https://www.nasa.gov/news-release/nasa-astronauts-to-discuss-historic-spacex-crew-dragon-test-flight/
// https://www.nasa.gov/reference/international-space-station/
// https://www.cmse.gov.cn/art/2015/9/9/art_944_20615.html
// https://www.cmse.gov.cn/xwzx/202310/t20231026_54527.html
// https://www.cmse.gov.cn/fxrw/mengtian/mtjj/202211/t20221106_51269.html
export const title = ['飞船对接', 'Space docking'];
export const explanation = [
  ['飞船和空间站都在高速绕地球飞。就像两辆并排骑的自行车，只要方向和快慢一样，看对方就像静止了。飞船再慢慢靠近，两个对接环才能扣紧。',
    'The ship and the station race around Earth. Like two cyclists riding side by side, they look still to each other when they match speed and direction. Then they can gently bring the docking rings together.'],
  ['2020 年，载人龙飞船在 Demo-2 任务中对接了国际空间站的 Harmony 节点舱。2023 年，神舟十七号对接了天宫的天和核心舱。这里放大飞船，只练左右对准。速度上限是练习规则，时间加快了 10 倍。地球和云层纹理改自 Solar System Scope（CC BY 4.0）。',
    'Crew Dragon docked to Harmony on the ISS during Demo-2 in 2020. Shenzhou 17 docked to Tianhe on Tiangong in 2023. We enlarge the ship, steer only sideways and run at 10× speed. The speed limit is for practice. Earth and cloud maps adapted from Solar System Scope (CC BY 4.0).'],
];

const ships = [
  { length: 8.1, diameter: 4, date: '2020-05-31' },
  { length: 9, diameter: 2.8, date: '2023-10-26' },
];
const sides = [-1, 1];
const gap = 3; // metres
const limit = 15; // cm/s, a rule for this exercise

export function dockingStatus(s) {
  if (!s.distance) return 'docked';
  if (s.offset) return 'align';
  if (s.speed > limit) return 'brake';
  return s.playing ? 'approach' : 'ready';
}

export function dockingStep(s, dt) {
  if (dockingStatus(s) === 'approach') {
    s.distance = Math.max(0, s.distance - s.speed / 100 * dt * 10);
  }
  if (dockingStatus(s) !== 'approach') s.playing = false;
}

// Model dimensions are in metres. The common origin is the mating face.
// The station extends towards -Z and the arriving spacecraft towards +Z.
function barrel(parent, mat, a, b, r, end = r) {
  const body = drum(parent, end, r, b - a, mat, 0, 0, (a+b)/2);
  body.rotation.x = Math.PI/2;
  return body;
}

function materials() {
  const solar = (base, seam) => finish(0xffffff, .14, .5, {
    map: texture(128, 512, (c, w, h) => {
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);
      c.fillStyle = seam;
      for (let x=0; x<w; x+=16) c.fillRect(x, 0, x%64 ? 1 : 2, h);
      for (let y=0; y<h; y+=8) c.fillRect(0, y, w, y%64 ? 1 : 3);
    }),
  });
  return {
    ceramic: finish(0xf9f7ef, .08, .5), metal: finish(0xb9c5ca, .52, .35),
    umber: finish(0x64594c, .35), graphite: finish(0x222835, .25),
    brass: finish(0xe7b770, .4), glass: finish(0x183652, .24, .16),
    blue: solar('#244f90', '#96b8de'), copper: solar('#814421', '#f9b964'),
    trunk: solar('#152030', '#53657c'),
  };
}

function port(root, m, ship = false) {
  const collar = group(root);
  if (!ship) collar.rotation.y = Math.PI;
  barrel(collar, m.metal, 0, .29, .92);
  barrel(collar, m.graphite, -.01, .02, .76);
  barrel(collar, m.brass, .28, .37, .96);
  barrel(collar, m.metal, .37, .58, .88, 1.1);
  for (let i=0; i<12; i++) {
    const latch = group(collar);
    latch.rotation.z = TAU * i/12;
    box(latch, .17, .08, .23, m.graphite, 0, .93, .17);
  }
}

function dragon(root, m) {
  port(root, m, true);
  const profile = [[1.05,.52],[1.13,.67],[1.42,1.36],[1.78,2.43],[1.94,3.16],[1.97,3.55],[1.9,3.78]];
  const shell = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 64);
  mesh(root, shell, m.ceramic).rotation.x = Math.PI/2;
  // Nose cone folded back on its hinge, curved heat shield and half-panelled trunk.
  const cover = group(root, 0, 1.11, .64);
  cover.rotation.x = -2.02;
  strut(cover, [0,0,0], [0,-.46,0], .1, m.metal);
  orb(cover, 1.09, m.ceramic, 0, -1.17, -.02).scale.z = .36;
  barrel(root, m.graphite, 3.75, 3.96, 1.95);
  const trunk = mesh(root, new THREE.CylinderGeometry(1.98, 1.98, 3.68, 48, 1, true), m.ceramic, 0, 0, 5.8);
  trunk.rotation.x = Math.PI/2;
  const cells = mesh(root, new THREE.CylinderGeometry(2, 2, 3.57, 48, 1, true, Math.PI/2, Math.PI), m.trunk, 0, 0, 5.84);
  cells.rotation.x = Math.PI/2;
  const inner = finish(0x484957, .32, .67, {side:THREE.BackSide});
  mesh(root, new THREE.CylinderGeometry(1.91, 1.91, 3.68, 48, 1, true), inner, 0, 0, 5.8)
    .rotation.x = Math.PI/2;
  for (const z of [5, 6.5, 7.64]) mesh(root, new THREE.TorusGeometry(1.92,.09,6,48), m.metal, 0, 0, z);
  for (let i=0; i<12; i++) {
    const rib = group(root);
    rib.rotation.z = TAU*i/12;
    box(rib, .06, .12, 3.65, m.umber, 0, 1.86, 5.8);
  }
  for (const a of [-1.04, -.37, .37, 1.04]) {
    const window = group(root);
    window.rotation.z = a;
    for (const [r,y,mat] of [[.29,1.56,m.graphite],[.228,1.59,m.glass]]) {
      orb(window, r, mat, 0, y, 1.86).scale.set(1, .51, .89);
    }
  }
  for (let i=0; i<4; i++) {
    const side = group(root);
    side.rotation.z = TAU*(i+.5)/4;
    orb(side, .31, m.graphite, 0, 1.83, 3.14).scale.set(1.25, .7, 1.9);
    for (const sign of sides) {
      const nozzle = group(side, sign*.16, 1.97, 3.43);
      nozzle.rotation.x = -.45;
      barrel(nozzle, m.metal, 0, .13, .12, .155);
      barrel(nozzle, m.graphite, .13, .15, .11);
    }
    const fin = new THREE.Shape();
    fin.moveTo(5.24, 1.95);
    fin.lineTo(7.65, 2.48);
    fin.lineTo(7.65, 1.95);
    mesh(side, new THREE.ExtrudeGeometry(fin, {depth:.075,bevelEnabled:false}), m.ceramic)
      .rotation.y = -Math.PI/2;
  }
}

function shenzhou(root, m) {
  port(root, m, true);
  // Orbital module, return capsule, propulsion module with two solar wings.
  barrel(root, m.ceramic, .55, 3.07, 1.11);
  barrel(root, m.metal, 3.07, 3.58, 1.11, .86);
  barrel(root, m.umber, 3.58, 5.49, .87, 1.27);
  barrel(root, m.metal, 5.49, 5.79, 1.29);
  barrel(root, m.ceramic, 5.79, 8.53, 1.39);
  barrel(root, m.brass, 8.53, 8.75, 1.41);
  for (const z of [.79, 2.88, 3.53, 5.65, 6.19, 8.23]) {
    const r = z<3 ? 1.15 : z<4 ? .92 : z<5.7 ? 1.34 : 1.42;
    barrel(root, m.graphite, z, z+.08, r);
  }
  for (const side of sides) {
    orb(root, .32, m.glass, side*.79, .72, 1.93);
    orb(root, .21, m.glass, side*.74, .74, 4.67);
    strut(root, [0,0,7.1], [side*7.97,0,7.1], .09, m.brass);
    for (let i=0; i<4; i++) {
      box(root, 1.44, .07, 2.1, m.blue, side*(2.58 + 1.51*i), 0, 7.1);
    }
    for (const y of sides) barrel(group(root, .56*side, .56*y), m.graphite, 8.75, 9, .22, .31);
  }
}

function habitat(parent, m, from, to, r) {
  const axis = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const body = group(parent, ...from), length = axis.length();
  body.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), axis.normalize());
  barrel(body, m.ceramic, .43, length-.43, r);
  barrel(body, m.metal, 0, .43, .68*r, r);
  barrel(body, m.metal, length-.43, length, r, .68*r);
  for (const z of [.52, length-.75]) barrel(body, m.umber, z, z+.2, r+.04);
  for (let i=0; i<6; i++) {
    const rail = group(body);
    rail.rotation.z = TAU*i/6;
    box(rail, .16, .1, length-2, i%2 ? m.metal : m.brass, 0, r, length/2);
  }
}

function iss(root, m) {
  port(root,m);
  barrel(root, m.graphite, -2.65, -.45, 1.62, 1.06);
  for (const [start, end] of [[2.6,10],[10,18],[18,24],[24,37],[37,51]]) {
    habitat(root, m, [0,0,-start], [0,0,-end], 2.16);
  }
  const truss = group(root, 0, 4, -15);
  habitat(root,m,[-1.9,0,-21],[-9,0,-21],2);
  habitat(root,m,[2,0,-21],[7,0,-21],1.9);
  habitat(root,m,[0,2,-6],[0,4.4,-6],1.25);
  habitat(root,m,[0,2,-39],[0,7,-39],1.5);
  const arm = [[-9,5,-15],[-11,7,-9],[-17,5,-7],[-16,3,-6]];
  arm.forEach((p,i) => {
    orb(root,.49,m.graphite,...p);
    if (i) strut(root,arm[i-1],p,.31,m.ceramic);
  });
  for (const side of sides) {
    habitat(root, m, [side*1.8,0,-6], [side*(side<0?14:9),0,-6], 2.14);
    box(root, 12, .09, 3.2, m.blue, side*8, 0, -43);
    box(root, 9, .09, 3, m.blue, side*6.52, 0, -31);
    for (const y of sides) {
      strut(truss, [-50,side*1.7,y*1.7], [50,side*1.7,y*1.7], .23, m.metal);
      for (let i=-10; i<10; i++) {
        strut(truss, [5*i,side*1.7,y*1.7], [5*i+5,-side*1.7,y*1.7], .13, m.ceramic);
      }
    }
    for (const x of [7,17,27,40,49]) box(truss, 2.3, 4, 4, m.metal, side*x);
    const radiator = group(truss, side*18);
    radiator.rotation.x = -.38;
    for (let i=0; i<7; i++) box(radiator, 12, 2.74, .15, m.ceramic, 0, 3+i*2.95);
    for (const x of [33,47.7]) {
      const pair = group(truss, side*x);
      for (const y of sides) {
        strut(pair, [0,0,0], [0,35*y,0], .29, m.brass);
        for (const k of sides) {
          box(pair, 5.75, 32, .14, m.copper, k*3.64, 19*y);
          for (let j=1; j<5; j++) box(pair,5.75,.11,.2,m.brass,k*3.64,(3+6.4*j)*y);
          box(pair, 5.97, .33, .22, m.brass, k*3.64, 35*y);
        }
      }
    }
  }
}

function tiangong(root, m) {
  port(root,m);
  orb(root, 2, m.metal, 0, 0, -2.41);
  habitat(root, m, [0,0,-4], [0,0,-9], 1.65);
  habitat(root, m, [0,0,-9], [0,0,-16.6], 2.1);
  for (const side of sides) {
    habitat(root, m, [side*1.9,0,-2.4], [side*13.2,0,-2.4], 2.1);
    habitat(root, m, [side*13.2,0,-2.4], [side*19.7,0,-2.4], 1.56);
    strut(root,[side*19.7,0,-2.4],[side*24,0,-2.4],.41,m.brass);
    box(root, 12, .12, 4.3, m.blue, 8*side, 0, -13);
    for (const z of sides) {
      const wing = group(root, 23*side, 0, -2.4);
      wing.rotation.x = Math.PI/2;
      box(wing, 6.1, 24, .12, m.blue, 0, z*15.5);
      box(wing, .15, 27.5, .23, m.brass, 0, z*13.75);
    }
  }
}

const view = new THREE.Euler(.95, .41, .08, 'ZYX');
const axis = new THREE.Vector3(0,0,1).applyEuler(view);
const mix = THREE.MathUtils.lerp;

// An enlarged foreground ship shares the station scale on final approach.
// Keep the two ports coincident through the return to the wide view.
export function dockingFrame(s, aspect) {
  const close = 1 - THREE.MathUtils.smoothstep(s.distance, 0, gap);
  const zoom = close * (1 - s.wide);
  // Keep the outer solar wings below the telemetry on a narrow screen.
  const far = s.ship ? Math.min(.132, aspect*.126) : Math.min(.092, aspect*.073);
  const scale = mix(far, .54, zoom);
  const size = mix(mix(s.ship ? .398 : .452, .54, close), far, s.wide);
  const x = mix(s.ship ? -.46 : -.08, -.9, zoom);
  const top = 4 - .64*clamp((1.45-aspect)/.39,0,1);
  const y = mix(Math.max(0,top - far*(s.ship ? 25 : 43)), 1.56, zoom);
  const tx = x + axis.x*s.distance*size;
  const ty = y + axis.y*s.distance*size;
  return { x,y,tx,ty,sx:tx+s.offset*size,size,scale };
}

function scene(root, s, refresh) {
  const m = materials();
  const models = build => {
    const model = group(root);
    build(model,m);
    return model;
  };
  const stations = [iss,tiangong].map(models);
  const capsules = [dragon,shenzhou].map(models);

  // Local maps shared with the atlas. Solar System Scope, CC BY 4.0.
  // https://www.solarsystemscope.com/textures/
  const load = name => {
    const url = new URL('../../astro/assets/textures/'+name+'.webp', import.meta.url);
    const map = new THREE.TextureLoader().load(url.href, refresh);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };
  const world = group(root, -4.6, -20.2, -25);
  orb(world, 18.85, finish(0x9fbbd3, 0, .95, { map: load('earth') }));
  orb(world, 18.88, new THREE.MeshBasicMaterial({
    map: load('earth_clouds'), color:0xaccdec, transparent:true, depthWrite:false,
    blending: THREE.AdditiveBlending,
  }));
  atmosphere(world, 18.94, 0x659ed2, 10);

  const guide = group(root, 0, 0, 13);
  const track = line3(guide, [[0,0,0],[axis.x,axis.y,0]], 0xffdb90, .9, true);
  const aim = mesh(guide, new THREE.RingGeometry(.34,.385,48), luminous(0xffda7e));
  const cursor = mesh(guide, new THREE.RingGeometry(.253,.297,48), luminous(0xffffff));
  mesh(cursor, new THREE.RingGeometry(.228,.32,48), luminous(0x192233), 0, 0, -.01);
  const center = mesh(guide, new THREE.CircleGeometry(.049,18), luminous(0xffda7e));
  return (w,h) => {
    const { x,y,tx,ty,sx,size,scale } = dockingFrame(s,w/h);
    for (const i of [0,1]) stations[i].visible = capsules[i].visible = s.ship === i;
    const station = stations[s.ship], ship = capsules[s.ship];
    station.rotation.copy(view);
    ship.rotation.copy(view);
    const roll = s.wide ? 0 : s.roll;
    station.rotateZ(roll);
    ship.rotateZ(roll - (s.ship ? .7 : 0));
    station.position.set(x,y,0);
    station.scale.setScalar(scale);
    ship.position.set(sx,ty,axis.z*s.distance*size);
    ship.scale.setScalar(size);
    world.rotation.set(1.31,-1.88+s.distance*.04,-.56);
    guide.visible = s.distance === gap;
    track.position.set(x,y,0);
    track.scale.setScalar(size*gap);
    aim.position.set(tx,ty,.01);
    center.position.copy(aim.position);
    cursor.position.set(sx,ty,.02);
    aim.material.color.set(s.offset ? gold : mint);
  };
}

function fallback(c,w,h,s) {
  const k = h/10, {x,y,tx,ty,sx,size,scale} = dockingFrame(s,w/h);
  earth(c,w/2-4.6*k, h*.5+20.2*k,18.85*k);
  c.translate(w/2,h/2);
  c.scale(k,-k);
  if (!s.wide && !s.distance) {
    c.translate(x,y);
    c.rotate(s.roll);
    c.translate(-x,-y);
  }
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.lineCap = 'butt';
  function wing(cx,cy,length,width,tilt,blue) {
    c.save();
    c.translate(cx,cy);
    c.transform(1,0,tilt,1,0,0);
    c.fillStyle = blue ? '#295389' : '#8d4824';
    c.fillRect(-width/2,-length/2,width,length);
    const seam = blue ? '#82a1c5' : '#cd915e';
    for (let i=-5;i<=5;i++) line(c,-width/2,i*length/10,width/2,i*length/10,seam,.2);
    line(c,0,-length/2,0,length/2,seam,.25);
    c.restore();
  }
  if (!s.ship) {
    line(c,-54,11,46,18,'#afbbc8',3);
    line(c,-14,5,7,6,white,4);
    for (const side of sides) for (const p of [31,45]) {
      const a = side*p-4, b = 14+side*p*.07;
      for(const v of [-3,3]) wing(a+v,b,37,5,.43,false);
    }
  } else {
    line(c,-22,2,21,2,white,3);
    for(const side of sides) wing(20*side,2,40,6,-.36,true);
  }
  line(c,0,0,s.ship?-5:-14,s.ship?14:39,white,3);
  disc(c,0,0,1.6,'#acbdc9');
  c.restore();
  c.save();
  c.translate(sx,ty);
  c.rotate(.35);
  c.scale(size,size);
  c.fillStyle = s.ship ? '#aebccf' : '#384967';
  c.fillRect(-1.54,-6.7,3.08,3.5);
  if (s.ship) {
    for (const side of sides) wing(side*3.5,-5.9,1.7,4.2,0,true);
  } else {
    for (let i=0;i<5;i++) line(c,-1.54,-3.5-i*.7,1.54,-3.5-i*.7,'#788799',.04);
  }
  path(c,[[-.72,0],[.72,0],[1.58,-3.4],[-1.58,-3.4]],null,0,white);
  line(c,-.48,-.17,.48,-.17,'#696a6b',.25);
  for(const i of sides) disc(c,.53*i,-1.74,.26,'#1a2d41');
  c.restore();
  if (s.distance === gap) {
    line(c,x,y,tx,ty,gold,.035);
    disc(c,tx,ty,.36,null,s.offset ? gold : mint,.05);
    disc(c,sx,ty,.27,null,'#192233',.1);
    disc(c,sx,ty,.27,null,white,.05);
  }
}

export function docking(s) {
  const reset = ship => Object.assign(s, { ship, speed:10, distance:gap, offset:3.4, playing:false, wide:0, roll:0 });
  if (s.ship === undefined) reset(0);
  const select = choices([
    [0,t('龙飞船 · 国际空间站','Dragon · ISS')],
    [1,t('神舟 · 天宫','Shenzhou · Tiangong')],
  ],s.ship,i=>{ reset(i); speed.set(s.speed); });
  const read = readings(t('飞船长约','Length ≈'),t('直径约','Diameter ≈'),t('前向对接口','Forward port'),t('对接日','Docking date'));
  const show = instruments([t('前后距离','Gap'),'m'],[t('左右偏差','Off centre'),'m']);
  const speed = range('closing-speed', t('靠近速度','Approach'), 5,30,5,s.speed,v=>v+' cm/s', v=>{ s.speed=v; });
  const align = button('align', '', () => {
    if (s.distance) s.offset = 0;
    else s.wide = 1-s.wide;
  });
  const dock = button('dock','', () => {
    if (!s.distance) {
      reset(s.ship);
      speed.set(s.speed);
    } else s.playing = !s.playing;
  }, null, 'primary');
  controls(select, speed, row('',align,dock));

  let origin, state;
  function feedback(status) {
    const done = status === 'docked';
    speed.querySelector('input').disabled = done;
    align.disabled = !done && !s.offset;
    dock.disabled = status === 'align' || status === 'brake';
    if (done) {
      hint(s.wide ? t('两个对接环扣紧了','Rings locked') : t('拖动看对接处','Drag to turn'));
      result(t('对接成功！','Docked!'));
      align.show(s.wide ? t('看近处','Close up') : t('看全景','Wide view'), 'target');
      dock.show(t('再试一次','Again'),'loop');
    } else {
      align.show(t('自动对准','Auto-align'),'target');
      dock.show(s.playing ? t('暂停','Pause') : t('轻轻靠近','Approach'),s.playing ? 'pause' : 'play');
      hint(status === 'align' ? t('左右拖，让白圈套住金点','Drag sideways to the dot') :
        status === 'brake' ? t('调到 15 cm/s 或更慢','Try 15 cm/s or less') :
        t('看两个对接环','Watch the rings'));
      result({
        align:s.offset < 0 ? t('向右移','Move right') : t('向左移','Move left'), brake:t('太快了','Too fast'),
        ready:t('对准了！','Aligned!'), approach:t('靠近中','Closing'),
      }[status]);
    }
  }
  return {
    discovered: () => s.distance===0,
    scene:(root,refresh) => scene(root,s,refresh),
    draw:(c,w,h) => fallback(c,w,h,s),
    drag(x,y,start) {
      if (start) {
        const {width,height} = document.querySelector('#stage').getBoundingClientRect();
        const { size, tx } = dockingFrame(s,width/height);
        origin = { x, width, roll:s.roll, offset:s.offset, ppm:size*height/10, center:width/2+tx*height/10 };
      }
      if (!s.distance && !s.wide) s.roll = origin.roll + (x-origin.x)*TAU/origin.width;
      if (s.distance !== gap || s.playing) return;
      const offset = clamp(origin.offset+(x-origin.x)/origin.ppm,-3.4,3.4);
      s.offset = Math.abs(offset) < .65 ? 0 : offset;
    },
    tap(x) {
      if (s.distance !== gap || s.playing) return;
      const offset = clamp((x-origin.center)/origin.ppm,-3.4,3.4);
      s.offset = Math.abs(offset) < .9 ? 0 : offset;
    },
    tick(dt) {
      dockingStep(s,dt);
      const ship = ships[s.ship], status = dockingStatus(s);
      show(s.distance.toFixed(2),Math.abs(s.offset).toFixed(2));
      const next = [status,s.wide,Math.sign(s.offset),s.ship].join('-');
      if (state !== next) {
        state = next;
        read(ship.length+' m', ship.diameter+' m', s.ship ? t('天和','Tianhe') : 'Harmony', ship.date);
        feedback(status);
      }
      return s.playing;
    },
  };
}
