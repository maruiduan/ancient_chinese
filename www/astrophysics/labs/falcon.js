import * as THREE from '../../shared/three/three.module.js';
import { TAU, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, button, range, result, hint, row, instruments } from '../ui.js';
import { random, earthMap, earth, path, line, gold, white, steel } from '../draw.js';
import { group, finish, luminous, mesh, orb, box, drum, strut, texture, atmosphere } from '../space.js';

// SpaceX, Starlink, Jan 2020, pp. 1–2. Planned T+ seconds, not a telemetry log.
// https://www.spacex.com/media/starlink_media_kit_jan2020.pdf
// Standard fairing, Merlin count, fins and legs, separation pushers, stage diameters:
// https://www.spacex.com/vehicles/falcon-9/
// https://www.spacex.com/assets/media/falcon-users-guide-2025-05-09.pdf §2, table 2-1
// FAA Annual Compendium 2018, Falcon 9 FT fact sheet (first-stage length).
// https://www.faa.gov/about/office_org/headquarters_offices/ast/media/2018_ast_compendium.pdf
// Typical three-engine entry and single-engine landing burns, FAA Falcon EA:
// https://www.faa.gov/sites/faa.gov/files/space/environmental/nepa_docs/SpaceX_Falcon_Program_Final_EA_and_FONSI.pdf
export const title = ['猎鹰 9 号回收','Falcon 9 landing'];
export const explanation = [
  ['一级的 9 台发动机先关机，气动推杆把两级推开，二级再点火送卫星上去。一级用栅格舵转向，朝下喷气减速，最后伸出四条腿站上无人船。',
    'Nine first-stage engines shut off. Pneumatic pushers separate the stages before the upper engine fires to carry the satellites on. Grid fins steer the booster in air. It fires down to slow its fall and opens four legs.'],
  ['按 SpaceX 2020 年 1 月星链任务计划，起飞后 2 分 36 秒分离，8 分 24 秒一级降落在大西洋的 Of Course I Still Love You 号。画面压缩了距离和时间。对准练习只管左右，真火箭自动控制。地球纹理取自 Solar System Scope（CC BY 4.0，已调色）。',
    'SpaceX’s January 2020 Starlink plan called for separation at 2:36 and landing on Of Course I Still Love You in the Atlantic at 8:24. Time and distances are compressed. Practice just the sideways aim. The real booster guides itself. Earth textures adapted from Solar System Scope (CC BY 4.0).'],
];

const smooth = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp;
const length = 47.2; // 42.6 m first stage plus an illustrative interstage, in metres.
const practice = 840;
const beats = [[0,145],[95,153],[140,156],[260,163],[320,169],[470,250],[565,383],
  [635,401],[735,475],[practice,499],[1000,504]];

// Stretch the few seconds around separation and leg deployment. Unpublished
// angles, coast distance, burn lengths and the practice target are schematic.
export function recovery(progress, offset = 0) {
  const p = clamp(progress,0,1000);
  const i = beats.findIndex(([at],i) => i && p <= at);
  const [a,u] = beats[i-1], [b,v] = beats[i];
  const seconds = mix(u,v,(p-a)/(b-a));
  const coast = smooth(p,140,260), flight = smooth(p,260,431);
  const fins = smooth(p,385,490), descent = smooth(p,430,750);
  const legs = smooth(p,850,958), landing = 1-((1000-clamp(p,760,1000))/240)**2;
  const offsetM = offset*(1-smooth(p,practice,1000));
  const engines = p < 95 ? 9 : p >= 565 && p < 635 ? 3 : p >= 770 && p < 1000 ? 1 : 0;
  return { seconds,engines,fins,legs,descent,landing,offsetM,secondBurn:p>=260,
    gap:8*coast+112*flight, turn:smooth(p,324,539), landed:p===1000 };
}

function skin() {
  // Wrap lettering, inspection marks, seams and streaks into one tank texture.
  return texture(512,2048,(c,w,h) => {
    c.fillStyle = '#f1f0e9';
    c.fillRect(0,0,w,h);
    const rand = random(728);
    for (let i=0;i<2000;i++) {
      const x = rand()*w, y = rand()*h;
      c.fillStyle = 'rgba(44,41,38,'+(.008+y/h*.018)+')';
      c.fillRect(x,y,rand()*5,rand()*550);
    }
    c.fillStyle = '#88898c';
    for (const y of [11,25,465,1210,1304,1870,1974,2012]) c.fillRect(0,y,w,2);
    for (const x of [76,332]) {
      c.fillStyle = '#204263';
      c.font = 'bold 89px sans-serif';
      c.textAlign = 'center';
      c.save();
      c.translate(x,630);
      c.rotate(Math.PI/2);
      c.scale(1.49,1);
      c.fillText('SPACEX',0,31);
      c.restore();
      for (let i=0;i<13;i++) {
        c.fillStyle = i%2 ? '#ffffff' : '#b33539';
        c.fillRect(x-55,335+i*5,110,5);
      }
      c.fillStyle = '#214373';
      c.fillRect(x-55,335,50,35);
      for (let i=0;i<5;i++) for (let j=0;j<4;j++) {
        c.fillStyle = '#ffffff';
        c.fillRect(x-51+i*9,339+j*8,3,3);
      }
    }
  });
}

function plume(parent,x,y,z,r) {
  const jet = group(parent,x,y,z);
  const flame = new THREE.MeshBasicMaterial({color:0xffab52,transparent:true,opacity:.58,depthWrite:false});
  drum(jet,r*1.18,.04,1,flame,0,-.5,0,12);
  drum(jet,r*1.01,r*.3,.68,luminous(0xffda92),0,-.34,0,12);
  drum(jet,r*1.04,r*.73,.37,luminous(0xffffea),0,-.185,0,12);
  return jet;
}

function hardware(scene) {
  const lower = group(scene), upper = group(scene);
  const carbon = finish(0x21252c,.1,.7), steel = finish(0x96a0a9,.44,.49);
  const white = finish(0xf4f4ef,.1,.53);
  const paint = finish(0xffffff,.06,.68,{ map:skin() });
  drum(lower,1.83,1.83,40.3,paint,0,22.45,0,64);
  drum(lower,1.88,1.88,1.4,carbon,0,1.6);
  drum(lower,1.84,1.84,4.6,carbon,0,44.9);
  for (const y of [2.32,42.6,46.98]) drum(lower,1.86,1.86,.11,steel,0,y);
  for (const x of [-1.83,1.83]) box(lower,.19,39,.38,carbon,x,21.8);
  const jets = [];
  for (let i=0;i<9;i++) {
    const a = TAU*i/8, r = i===8 ? 0 : 1.26;
    const x = r*Math.sin(a), z = r*Math.cos(a);
    drum(lower,.2,.44,.97,steel,x,.48,z,16);
    drum(lower,.45,.45,.13,carbon,x,.05,z,16);
    jets.push(plume(lower,x,0,z,.46));
  }
  const fins = [], legs = [];
  for (let i=0;i<4;i++) {
    const mount = group(lower);
    mount.rotation.y = Math.PI*(i+.5)/2;
    const grid = group(mount,0,42,1.99);
    // Titanium lattice pivots out from a flush position at the interstage.
    for (const x of [-1.02,-.51,0,.51,1.02]) box(grid,.11,1.8,.25,steel,x,.9);
    for (const y of [0,.45,.9,1.35,1.8]) box(grid,2.1,.11,.25,carbon,0,y);
    fins.push(grid);
    const hinge = group(mount,0,2,1.98);
    for (const side of [-1,1]) strut(hinge,[side*.71,0,0],[0,7.5,0],.17,carbon);
    box(hinge,.92,.29,.62,carbon,0,7.5);
    drum(hinge,.46,.96,4.35,carbon,0,2.18,0,6).scale.z = .24;
    const piston = drum(mount,.16,.19,1,steel);
    legs.push({hinge,piston});
  }
  // The vacuum bell nests inside the black interstage before separation.
  drum(upper,.52,1.53,3.64,steel,0,-1.8);
  for (const y of [-.9,-1.9,-2.9,-3.58]) drum(upper,.57-y*.28,.57-y*.28,.12,carbon,0,y);
  drum(upper,1.83,1.83,9.7,white,0,4.85);
  drum(upper,1.85,1.85,.27,carbon,0,.15);
  const fairing = [[1.83,0],[2.6,1.75],[2.6,7.35],[2.54,8.3],[2.37,9.4],[2.05,10.5],
    [1.69,11.4],[1.1,12.42],[.6,12.92],[0,13.1]];
  mesh(upper,new THREE.LatheGeometry(fairing.map(p=>new THREE.Vector2(...p)),48),white,0,9.7);
  drum(upper,2.61,2.61,.13,steel,0,11.5);
  const vacuum = plume(upper,0,-3.6,0,1.39);
  return { lower,upper,adjust(f) {
    paint.color.setScalar(1-f.descent*.28);
    for (const grid of fins) grid.rotation.x = f.fins*Math.PI/2;
    const angle = f.legs*Math.acos(-.44);
    for (const { hinge,piston } of legs) {
      hinge.rotation.x = angle;
      const dy = 7.5*Math.cos(angle)-7.9, dz = 7.5*Math.sin(angle)+.2;
      piston.position.set(0,9.9+dy/2,1.82+dz/2);
      piston.scale.y = Math.hypot(dy,dz);
      piston.rotation.x = Math.atan2(dz,dy);
    }
    jets.forEach((jet,i) => {
      jet.visible = f.engines===9 || (f.engines && i===8) || (f.engines===3 && (i===2 || i===6));
      const distance = (1-f.landing)*31+1.2;
      jet.scale.y = Math.min(distance,13+Math.sin(i*3+f.seconds*21)*1.7);
    });
    vacuum.visible = f.secondBurn;
    vacuum.scale.y = 8+Math.sin(f.seconds*22);
  }};
}

function deckMap() {
  return texture(1024,512,(c,w,h) => {
    const rand = random(47);
    c.fillStyle = '#4b5358';
    c.fillRect(0,0,w,h);
    for (let i=0;i<13000;i++) {
      c.fillStyle = i%2 ? '#13182228' : '#c8c6ad22';
      c.fillRect(rand()*w,rand()*h,rand()*9,rand()*3);
    }
    c.translate(w/2,h/2);
    c.lineWidth = 10;
    c.strokeStyle = '#f6edd9';
    c.strokeRect(-488,-237,976,474);
    for (let i=-8;i<=8;i++) {
      c.fillStyle = '#eaa746';
      for (const side of [-1,1]) c.fillRect(i*45-10,side*216-5,20,10);
    }
    for (const [r,color] of [[197,'#ffb226'],[152,'#edf0df']]) {
      c.strokeStyle = color;
      c.beginPath();
      c.arc(0,0,r,0,TAU);
      c.stroke();
    }
    path(c,[[-95,-78],[98,85]],white,16);
    path(c,[[-94,82],[100,-76]],white,16);
  });
}

function ship(scene,deck) {
  const hull = group(scene);
  const iron = finish(0x28343b,.18,.77), red = finish(0xa54731,.16,.63);
  const cabin = finish(0xf5f1e6,.09,.61), yellow = finish(0xffba40,.15,.56);
  box(hull,90,2.6,35,iron,0,-1.6);
  box(hull,90,.89,35,red,0,-3.25);
  box(hull,88,.85,48,iron,0,-.45);
  mesh(hull,new THREE.PlaneGeometry(88,48),finish(0xffffff,.1,.83,{map:deck})).rotation.x = -Math.PI/2;
  for (const side of [-1,1]) {
    for (const z of [-14,14]) {
      box(hull,8,3,6,cabin,side*38,1.5,z);
      box(hull,8.1,.7,6.1,iron,side*38,2.3,z);
      drum(hull,1.4,1.4,1.4,yellow,side*38,3.7,z);
      strut(hull,[side*41,3,z],[side*41,7,z],.14,iron);
      drum(hull,.41,.41,.7,cabin,side*41,7,z);
    }
    for (let j=-3;j<=3;j++) box(hull,2.4,.57,.6,yellow,j*9,-.51,24*side);
  }
  const shadow = drum(hull,3.1,3.1,.025,iron,0,.035,0);
  const shade = new THREE.MeshBasicMaterial({color:0x182336,transparent:true,opacity:.41,depthWrite:false});
  const wet = mesh(hull,new THREE.PlaneGeometry(90,40),shade,2,-3.7,1.1);
  wet.rotation.x = -Math.PI/2;
  shadow.scale.z = .64;
  return { hull,shadow };
}

function waterMap() {
  return texture(1536,800,(c,w,h)=>{
    c.fillStyle = '#315879';
    c.fillRect(0,0,w,h);
    const rand = random(81);
    // Low cloud banks flank the landing corridor at the Atlantic horizon.
    for (let i=0;i<15;i++) {
      const x = rand()*w, y = 235+rand()*105;
      c.fillStyle = i%2 ? '#5a8097' : '#49708c';
      c.beginPath();
      for (let j=0;j<50;j++) {
        const z=j/50;
        c.lineTo(x+260*z,y-(13+rand()*3)*(1+Math.cos(z*17)*.4)*Math.sin(z*Math.PI));
      }
      c.closePath();
      c.fill();
    }
    c.translate(0,352);
    c.fillStyle = '#216988';
    c.fillRect(0,0,w,448);
    for (let i=0;i<9600;i++) {
      const x = rand()*w, y = rand()*448, r = (4+rand()*38)*(.3+y/448);
      path(c,[[x-r,y+2],[x,y],[x+r*.6,y+2]],i%4 ? '#17405870' : '#98e0f199',.8+y/448*2);
    }
    line(c,0,1,w,1,'#b8d8e1',3);
  });
}

function horizon(scene, refresh,water) {
  // Use the atlas's locally adapted Earth and cloud maps. Keep a synchronous
  // procedural base in case the station is opened without the atlas assets.
  const map = texture(2048,1024,(c,w,h)=>c.drawImage(earthMap(),0,0,w,h));
  const globe = group(scene,-5,-16.45,-29);
  const planet = orb(globe,15,finish(0xbddefa,0,.98,{map}));
  atmosphere(globe,15.04,0x6acbff,6);
  const maps = ['earth','earth_clouds'].map(name=>{
    const image = new Image();
    image.src = new URL('../../astro/assets/textures/'+name+'.webp',import.meta.url);
    return image;
  });
  Promise.all(maps.map(img=>img.decode())).then(()=>{
    const c = map.image.getContext('2d');
    c.drawImage(maps[0],0,0);
    c.globalCompositeOperation = 'screen';
    c.drawImage(maps[1],0,0);
    map.needsUpdate = true;
    refresh();
  },()=>{ /* Keep the atlas-independent map. */ });
  const waves = mesh(scene,new THREE.PlaneGeometry(24,12),
    new THREE.MeshBasicMaterial({map:water,transparent:true,depthWrite:false}),0,0,-6);
  const sky = mesh(scene,new THREE.PlaneGeometry(50,12),
    new THREE.MeshBasicMaterial({color:0x315879,transparent:true,depthWrite:false}),0,0,-51);
  return f=>{
    sky.material.opacity = smooth(f.descent,.25,.95);
    planet.rotation.set(.71,-.54+f.seconds*.001,.45);
    globe.position.y = -16.45+f.turn*1.38-6*smooth(f.descent,.46,.97);
    waves.material.opacity = smooth(f.descent,.84,1);
    waves.position.y = -1.15;
    globe.visible = f.descent<1;
  };
}

// The orbit shot tracks the stage joint, then pans to the returning booster.
// Both renderers share the projected pose and one frame of mission state.
export function recoveryPose(f,w,h) {
  const aspect = w/h;
  const tilt = (1.06-.24*clamp(1.54-aspect,0,.7))*(1-f.turn)-.52*(f.turn-f.descent);
  // Keep the nine plumes inside a phone's narrower view. Ease in on the
  // stage joint after cutoff, once the exhaust no longer needs the room.
  const plumeRoom = (1-smooth(aspect,1.26,1.54))*(1-smooth(f.seconds,153,156));
  const scale = mix(Math.min(.163,.14*aspect)*(1-.08*plumeRoom),Math.min(.103+.028*f.landing,.101*aspect),f.descent);
  const follow = smooth(f.gap,10,70);
  const along = -35+5*plumeRoom-3*smooth(f.gap,0,8)+14.4*follow;
  const x = along*scale*Math.sin(tilt)+f.offsetM*scale;
  const y = mix(along*scale*Math.cos(tilt)-.28,-.75-1.9*f.landing,f.descent);
  const pitch = mix(-.15,.32,f.descent);
  const top = (length+f.gap)*scale*Math.cos(pitch);
  return { tilt,scale,x,y,pitch,u:x+top*Math.sin(tilt),v:y+top*Math.cos(tilt) };
}

function build(scene,refresh,current,water,deck) {
  const rocket = hardware(scene), { hull,shadow } = ship(scene,deck);
  const sky = horizon(scene,refresh,water);
  return (w,h)=>{
    const f = current(w,h), { tilt,scale,x,y,pitch,u,v } = f;
    sky(f);
    rocket.adjust(f);
    const { lower,upper } = rocket;
    for (const part of [lower,upper]) {
      part.rotation.set(pitch,-.47,-tilt,'ZXY');
      part.scale.setScalar(scale);
    }
    lower.position.set(x,y,0);
    upper.position.set(u,v,(length+f.gap)*scale*Math.sin(pitch));
    upper.visible = f.gap<100;
    hull.scale.setScalar(scale);
    hull.rotation.set(.32,-.135,0);
    hull.visible = f.descent>.55;
    hull.position.set(0,-2.65-scale*1.42*Math.cos(.32)-7*(1-smooth(f.descent,.6,1)), -scale*1.42*Math.sin(.32));
    shadow.position.x = f.offsetM;
    shadow.scale.x = 1+1.6*(1-f.landing);
  };
}

function fallback(c,w,h,f,water,deck) {
  const px = h/10, { scale,x,y,tilt,u,v } = f, unit = px*scale;
  if (f.descent<.9) earth(c,w*.25,h*2.16,h*1.49);
  else {
    c.fillStyle = '#315879';
    c.fillRect(0,0,w,h);
    c.drawImage(water.image,w/2-px*12,px*.15,px*24,px*12);
    c.save();
    c.translate(w/2,h*.765+unit*1.4);
    c.scale(unit,unit);
    path(c,[[-42,0],[42,0],[40,4],[-40,4]],steel,.24,'#192d3f');
    c.drawImage(deck.image,-43,-6,86,12);
    for (const side of [-1,1]) {
      c.fillStyle = white;
      c.fillRect(36*side-4,-5,8,4);
      c.fillStyle = gold;
      c.fillRect(36*side-2,-6,4,1.5);
      line(c,37*side,-12,37*side,-4,steel,.4);
    }
    c.restore();
  }
  function part(a,b) {
    c.save();
    c.translate(w/2+a*px,h/2-b*px);
    c.rotate(tilt);
    c.scale(unit,unit*Math.cos(f.pitch));
  }
  part(u,v);
  if (f.secondBurn) path(c,[[-1,3],[0,11],[1,3]],null,0,gold);
  path(c,[[-1.5,3.6],[0,-1],[1.5,3.6]],null,0,steel);
  c.restore();
  part(x,y);
  if (f.engines) path(c,[[-1,0],[0,Math.min(14,(1-f.landing)*25+1.3)],[1,0]],null,0,gold);
  c.fillStyle = white;
  c.fillRect(-1.83,-length,3.66,length);
  c.fillStyle = '#4b5564';
  c.fillRect(-1.83,-length,3.66,4.6);
  c.fillRect(-1.83,-1.8,3.66,1.8);
  c.fillStyle = '#bfcbd5';
  c.fillRect(.85,-42.6,.98,40.8);
  c.save();
  c.rotate(Math.PI/2);
  c.fillStyle = '#23476b';
  c.font = 'bold 2px sans-serif';
  c.fillText('SPACEX',-31,.8);
  c.restore();
  for (const sign of [-1,1]) {
    line(c,sign*1.8,-42,sign*(1.8+f.fins*2),-42,steel,.64);
    line(c,sign*1.8,-2,sign*(1.8+f.legs*6),-9+f.legs*10.45,'#242c38',.65);
  }
  c.restore();
  part(u,v);
  c.fillStyle = white;
  c.fillRect(-1.83,-9.7,3.66,9.7);
  path(c,[[-1.83,-9.7],[-2.6,-12],[-2.6,-17],[0,-22.8],[2.6,-17],[2.6,-12],[1.83,-9.7]],null,0,white);
  c.restore();
}

const clock = seconds => [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':');
const aligned = offset => Math.abs(offset)<=2;

export function falcon(s) {
  if (s.progress===undefined) Object.assign(s,{progress:0,playing:false,aim:false,offset:0});
  const read = readings(t('全高','Height'),t('箭体直径','Core diameter'),t('一级发动机','First-stage engines'),t('二级发动机','Upper engine'));
  read('70 m','3.66 m','9','1');
  const show = instruments([t('一级发动机','Booster engines'),t(' 台点火',' firing')],[t('起飞后','After liftoff'),'']);
  const time = range('mission',t('任务时间','Timeline'),0,1000,1,s.progress,
    n=>'T+'+clock(recovery(n).seconds),p=>seek(p));
  const aim = range('aim',t('偏离圆心','Offset'),-24,24,1,s.offset,v=>v+' m',v=>move(v));
  const play = button('play','',()=>{
    if (s.aim && s.progress===1000) return train();
    if (s.progress===1000) s.progress = 0;
    s.playing = !s.playing;
    sync();
  },null,'primary');
  const challenge = button('practice','',()=>s.aim ? seek(0) : train(),'target');
  const chapters = row('triple',
    button('separate',t('两级分离','Separate'),()=>seek(243)),
    button('reentry',t('再入减速','Entry burn'),()=>seek(596)),
    button('touchdown',t('海上降落','Landing'),()=>seek(944)));
  controls(chapters,time,aim,play,challenge);
  let origin, width, metres, f;
  function sync() {
    time.hidden = s.aim;
    aim.hidden = !s.aim;
    aim.querySelector('input').disabled = s.playing || s.progress>practice;
    challenge.show(s.aim ? t('回到飞行','Back to flight') : t('我来对准','Try aiming'),s.aim ? 'back':'target');
    play.disabled = s.aim && !s.playing && s.progress<1000 && !aligned(s.offset);
    play.show(s.playing ? t('暂停','Pause') : s.progress===1000 ? t('再来一次','Again') :
      s.aim ? t('降落','Land') : t('播放','Play'),s.playing ? 'pause':'play');
    hint(s.aim ? s.playing || s.progress>practice ? t('观察着陆腿','Watch the legs') :
      t('点甲板选落点','Tap a landing spot') : t('点选飞行阶段','Pick a flight phase'));
  }
  function seek(progress) {
    Object.assign(s,{progress,aim:false,offset:0,playing:false});
    sync();
  }
  function train() {
    Object.assign(s,{progress:practice,playing:false,aim:true,offset:-18});
    aim.set(s.offset);
    sync();
  }
  function move(offset) {
    if (s.playing || s.progress>practice) return;
    s.offset = clamp(Math.round(offset),-24,24);
    aim.set(s.offset);
    sync();
  }
  sync();
  function current(w,h) {
    width = w;
    const pose = recoveryPose(f,w,h);
    metres = 10/(pose.scale*h);
    return { ...f,...pose };
  }
  const water = waterMap(), deck = deckMap();
  return {
    discovered: () => s.progress===1000,
    scene:(scene,refresh)=>build(scene,refresh,current,water,deck),
    draw:(c,w,h)=>fallback(c,w,h,current(w,h),water,deck),
    tap(x) {
      if (!s.aim) return;
      // Snap touches in a finger-width band over the deck's centre mark.
      const dx = x - width / 2;
      move(Math.abs(dx) <= 20 ? 0 : dx * metres);
    },
    drag(x,y,start) {
      if (start) origin = {x,p:s.progress,offset:s.offset};
      else if (s.aim) move(origin.offset+(x-origin.x)*metres);
      else seek(clamp(Math.round(origin.p+(x-origin.x)/width*1200),0,1000));
    },
    tick(dt) {
      if (s.playing) {
        s.progress = Math.min(1000,s.progress+dt*60);
        if (s.progress===1000) {
          s.playing = false;
          sync();
        }
      }
      const p = s.progress;
      f = recovery(p,s.offset);
      if (s.aim) aim.set(Math.round(f.offsetM));
      else time.set(p);
      show(String(f.engines),clock(f.seconds));
      result(f.landed ? t('一级稳稳落在无人船上','Landed on the drone ship') :
        s.aim && !s.playing && p===practice ? aligned(s.offset) ? t('对准了，可以降落','Aligned. Ready to land') :
          s.offset<0 ? t('往右移 →','Move right →') : t('← 往左移','← Move left') :
        p<95 ? t('一级向前推','Booster thrust') : p<140 ? t('一级关机','Main engines off') :
        p<260 ? t('两级分开','Stages separating') : p<385 ? t('二级点火，继续飞','Upper engine fires') :
        p<565 ? t('一级展开栅格舵','Grid fins deploy') : p<635 ? t('再入点火减速','Entry burn') :
        p<770 ? t('栅格舵控制方向','Grid fins steer') : p<850 ? t('朝下喷气减速','Landing burn') :
        t('四条着陆腿展开','Four legs unfold'));
      return s.playing;
    },
  };
}
