import { t } from '../i18n.js';
import { AU, DEG, TAU, clamp, lightSeconds } from '../physics-core.js';
import { button, choices, controls, element, hint, range, readings, result, row } from '../ui.js';
import { disc, earth, gold, ink, label, line, mint, paint, path, random, rule, steel, white } from '../draw.js';

export const title = ['旅行者的来信', 'Voyager calls home'];
export const explanation = [
  ['旅行者用小推力器转动整个探测器，把直径 3.7 米的天线朝向地球。无线电波以光速飞行。图中放大了瞄准范围，压缩了距离和时间。用当时到地心的距离除以光速，估算一个信号的单程用时，传完照片还需要更久。',
   'Voyager turns its whole body with small thrusters to aim a 3.7 m dish at Earth. Radio waves travel at light speed. We widen the target and compress distance and time. Dividing the range to Earth by light speed estimates one pulse’s travel time. Sending a whole image takes longer.'],
  ['2 号先出发，1 号却先到木星。1 号近看土卫六后飞离行星公转的平面，2 号借引力转弯，接着去了天王星和海王星。两艘都已穿过太阳风层顶，进入星际空间。行星贴图改绘自 Solar System Scope（CC BY 4.0）。',
   'Voyager 2 left first, but 1 reached Jupiter first. After a close look at Titan, 1 flew out of the plane of the planets. Gravity assists sent 2 on to Uranus and Neptune. Both crossed the heliopause into interstellar space. Planet maps adapted from Solar System Scope (CC BY 4.0).'],
];

// NASA/JPL mission profiles, UTC closest approaches and scientific results.
// For V2 at Saturn use 01:21 UT on Aug 26 (Aug 25 in California).
// https://science.nasa.gov/mission/voyager/voyager-1/
// https://science.nasa.gov/mission/voyager/voyager-2/
// https://science.nasa.gov/mission/voyager/interstellar-mission/ (V2 on Nov 5)
// https://science.nasa.gov/mission/voyager/voyager-1s-pale-blue-dot/
// https://science.nasa.gov/mission/voyager/spacecraft/ (dish, attitude, RTGs)
// Geocentric ranges (AU), JPL Horizons, https://ssd.jpl.nasa.gov/api/horizons.api
// COMMAND -31 / -32, CENTER 500@399, EPHEM_TYPE VECTORS, VEC_TABLE 6,
// OUT_UNITS AU-D, RG at these dates. TDB samples at 12:05, 23:46, 12:00,
// 12:00 (V1) and 22:29, 01:21, 17:59, 03:56, 12:00 (V2). Horizons uses
// approximate conics in the early years. Display light times to the minute.
export const journeys = {
  1: { launch: '1977-09-05', stops: [
    ['jupiter','1979-03-05',4.5395,'木星也有一圈很细的环！','Jupiter has a faint ring too!'],
    ['saturn','1980-11-12',10.1944,'土卫六的大气厚得看不见地面。','Titan’s thick haze hides the ground.'],
    ['dot','1990-02-14',40.4723,'回头看，地球只有一个小蓝点。','Looking back, Earth was a pale blue dot.'],
    ['space','2012-08-25',121.434,'1 号最先飞进了星际空间。','Voyager 1 was first into interstellar space.'],
  ]},
  2: { launch: '1977-08-20', stops: [
    ['jupiter','1979-07-09',6.2307,'木星的大红斑在慢慢移动！','Jupiter’s Great Red Spot drifts!'],
    ['saturn','1981-08-26',10.4084,'土星环上有像车轮辐条的暗纹。','Dark streaks on the rings look like wheel spokes.'],
    ['uranus','1986-01-24',19.8225,'2 号发现了天王星的两道新环。','Voyager 2 found two more rings around Uranus.'],
    ['neptune','1989-08-25',29.5827,'海王星上有一场巨大的黑色风暴。','A huge dark storm swirled on Neptune.'],
    ['space','2018-11-05',119.3328,'太阳风突然变慢，2 号也到星际空间了！','The solar wind slowed sharply. Voyager 2 had crossed too!'],
  ]},
};

const names = {
  jupiter: ['木星','Jupiter'], saturn: ['土星','Saturn'], uranus: ['天王星','Uranus'],
  neptune: ['海王星','Neptune'], dot: ['蓝点','Blue dot'], space: ['星际','Beyond'],
};

export function encounter(probe, stop) {
  const [body,date,au,zh,en] = journeys[probe].stops[stop];
  return { body,date,au,discovery:[zh,en],delay:lightSeconds(au*AU) };
}

function time(seconds) {
  const m = Math.round(seconds/60), hours = Math.floor(m/60);
  return (hours ? hours+t(' 小时 ', ' h ') : '') + (m%60)+t(' 分',' min');
}

function oval(c,x,y,a,b,fill,stroke,width) {
  c.beginPath();
  c.ellipse(x,y,a,b,0,0,TAU);
  paint(c,fill,stroke,width);
}

// Orthographic projection of the atlas maps. Cache one small, lit globe per
// planet, never full-resolution source pixels. The route icons also serve as
// the immediate fallback before the local map finishes loading.
// https://www.solarsystemscope.com/textures/ — CC BY 4.0
const globes = new Map();
function globe(body) {
  if (!globes.has(body)) {
    const image = new Image();
    image.src = new URL('../../astro/assets/textures/'+body+'.webp',import.meta.url);
    globes.set(body,image);
  }
  const image = globes.get(body);
  if (!(image instanceof Image)) return image;
  if (!image.complete || !image.naturalWidth) return null;
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = size*2;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image,0,0,size*2,size);
  const source = ctx.getImageData(0,0,size*2,size).data;
  const disk = ctx.createImageData(size,size);
  const offset = body==='jupiter' ? .396 : .5;
  for (let j=0;j<size;j++) {
    const y = (2*j+1)/size-1;
    const row = Math.floor(size*(.5+Math.asin(y)/Math.PI));
    for (let i=0;i<size;i++) {
      const x = (2*i+1)/size-1;
      const z = Math.sqrt(1-x*x-y*y);
      if (!z) continue;
      const longitude = Math.floor(2*size*(offset+Math.atan2(x,z)/TAU));
      const from = 4*(row*2*size+longitude), to = 4*(j*size+i);
      const brightness = .11+.94*Math.sqrt(Math.max(0,-.54*x-.42*y+.73*z));
      for (let k=0;k<3;k++) disk.data[to+k] = source[from+k]*brightness;
      disk.data[to+3] = 255;
    }
  }
  canvas.width = size;
  ctx.putImageData(disk,0,0);
  globes.set(body,canvas);
  return canvas;
}

// A framed sketch of the camera view, separate from the enlarged Earth target.
function paleDot(c,x,y,r) {
  c.save();
  c.translate(x,y);
  c.beginPath();
  c.rect(-r,-r,2*r,2*r);
  paint(c,'#161922','#697688',1);
  c.clip();
  c.rotate(-.38);
  const rand = random(14);
  for (const [mid,width,color] of [[-.62,.23,'#9eb2d705'],[-.18,.19,'#ab94bb04'],[.29,.097,'#ffbd8308'],[.43,.08,'#f7d1c606']]) {
    for (let i=0;i<95;i++) {
      const offset = mid+width*(rand()+rand()-1);
      line(c,offset*r,-1.5*r,offset*r,1.5*r,color,r*.032);
    }
  }
  for (let i=0;i<1200;i++) disc(c,r*(rand()*2.7-1.35),r*(rand()*2.7-1.35),.54,'#c7d2e433');
  c.translate(.29*r,.1*r);
  disc(c,0,0,2.25,'#c1dfff');
  for (let i=0;i<4;i++) {
    c.rotate(TAU/4);
    line(c,0,7,0,13,steel);
  }
  c.restore();
}

function giant(c,body,x,y,r,large=false) {
  if (body==='space') {
    const rand = random(225);
    for (let i=0;i<(large?240:28);i++) {
      const v = (2*rand()-1)*r, u = (2*rand()-1)*r;
      const side = u > r*.25-.8*v*v/r;
      if (side || i%3===0) disc(c,x+u,y+v,rand()*(large?1.7:.8),side?'#9bd9f5b4':'#ffe5b280');
    }
    c.beginPath();
    c.moveTo(x-.55*r,y-r);
    c.quadraticCurveTo(x+1.05*r,y,x-.55*r,y+r);
    paint(c,null,mint,1.5);
    return;
  }
  if (body==='dot') {
    if (large) return paleDot(c,x,y,r*.86);
    for (const dx of [-.6,.1,.3]) line(c,x+r*(dx-.4),y-r,x+r*(dx+.4),y+r,'#f2c58b28',r*.13);
    disc(c,x+r*.1,y,2,'#bbdeff');
    return;
  }
  c.save();
  c.translate(x,y);
  c.rotate(body==='uranus'?1.42:body==='saturn'?-.32:-.16);
  const rings = front => {
    if (body!=='saturn') return;
    for (const [size,width,color] of [[1.37,.14,'#a3937f77'],[1.62,.34,'#e3cfa9'],[1.96,.22,'#a99b83'],[2.1,.05,'#ceba96']]) {
      c.beginPath();
      c.ellipse(0,0,size*r,size*r*.28,0,front?0:Math.PI,front?Math.PI:TAU);
      paint(c,null,color,r*width*.45);
    }
  };
  rings(false);
  const map = large && globe(body);
  if (map) c.drawImage(map,-r,-r,r*2,r*2);
  else {
    const colors = {jupiter:'#daaa88',saturn:'#e6cb9e',uranus:'#a4ddd9',neptune:'#70aada'};
    disc(c,0,0,r,colors[body]);
    c.save();
    c.clip();
    for (const a of [-.46,-.12,.22,.54]) line(c,-r,r*a,r,r*a,'#ffffff60',r*.13);
    c.restore();
  }
  rings(true);
  c.restore();
}

// Side view of the twin Voyagers. Foreshorten the long booms and enlarge
// the record cover, camera platform and three generator units for small screens.
function spacecraft(c,x,y,scale,angle) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(scale,scale);
  const dark = '#283443', metal = '#c6cdd0', ochre = '#a47740';
  function truss(x,y,angle,length,n,width) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    for (const side of [-1,1]) line(c,0,side*width,length,side*width,metal,1.6);
    for (let i=0;i<n;i++) {
      const u = length*i/n, v = length*(i+1)/n;
      line(c,u,-width,u,width,steel,.9);
      line(c,u,i%2?width:-width,v,i%2?-width:width,gold,1);
    }
    c.restore();
  }
  // Electric field antennas and magnetometer boom.
  for (const side of [-1,1]) {
    line(c,40,0,111,side*71,steel,1.15);
    line(c,40,0,70,side*30,white,1.9);
  }
  truss(42,0,.22,111,14,2.6);
  for (const i of [98,151]) disc(c,i,(i-42)*.224,3.4,dark,metal);
  // Science boom, articulated scan platform and the two camera apertures.
  truss(34,-12,-1.33,72,7,5);
  c.save();
  c.translate(52,-82);
  c.rotate(.2);
  path(c,[[-17,-9],[12,-9],[18,-3],[18,11],[-18,11]],metal,1.2,dark);
  for (let i=-14;i<=4;i+=6) line(c,i,-7,i,8,ochre,3.5);
  for (const [a,b,r] of [[10,-8,8],[16,6,5]]) {
    disc(c,a,b,r,ink,metal,2);
    disc(c,a,b,r*.65,'#456384');
    disc(c,a-1,b-1,r*.18,'#bacee7');
  }
  c.restore();
  // RTG stack with cooling fins.
  truss(32,11,1.24,33,3,4);
  c.save();
  c.translate(42,40);
  c.rotate(-.33);
  for (let i=0;i<3;i++) {
    c.fillStyle=dark;
    c.fillRect(-9,0,18,17);
    for (const a of [-9,-6,-2,3,8]) line(c,a,0,a,17,a<0?steel:'#617186',1.3);
    for (const b of [0,17]) line(c,-9,b,9,b,metal,1.6);
    c.translate(0,18);
  }
  c.restore();
  // Equipment bus with its gold-plated record cover.
  path(c,[[6,-25],[44,-25],[53,-16],[53,16],[44,25],[6,25]],metal,1.1,dark);
  for (const yy of [-22,-18,17,21]) line(c,19,yy,43,yy,ochre,1.6);
  for (const xx of [29,33,47]) line(c,xx,-16,xx,16,steel,.8);
  disc(c,40,0,9.6,ochre,gold,1.5);
  disc(c,40,0,7,'#e7b353','#98703b',1);
  for(let i=0;i<11;i++) line(c,39,2,39+4*Math.cos(i*2),2+4*Math.sin(i*2),'#795326',.65);
  disc(c,42,-3,2,null,'#795326',.8);
  // Parabolic reflector, rim, and feed supports. The dish is fixed to
  // the bus; the entire probe rotates to bring the beam onto Earth.
  c.beginPath();
  c.moveTo(0,-51);
  c.bezierCurveTo(25,-47,33,-28,33,0);
  c.bezierCurveTo(33,28,25,47,0,51);
  paint(c,'#637080',metal);
  oval(c,0,0,24,51,'#e5e3db',white,2);
  c.save();
  c.clip();
  oval(c,4,4,22,48,'#c3c9cb');
  for (let i=0;i<24;i++) line(c,10,0,24*Math.sin(i*TAU/24),51*Math.cos(i*TAU/24),'#7e929f50',.8);
  for (const size of [.5,.75,.95]) oval(c,0,0,24*size,51*size,null,'#eceae4',.75);
  c.restore();
  oval(c,8,0,7,14,dark,white,1.2);
  for (const [u,v] of [[10,-40],[10,40],[-19,0]]) {
    line(c,-42,0,u,v,dark,3.1);
    line(c,-42,-.8,u,v-.8,white,1.05);
  }
  path(c,[[-46,-6],[-37,-10],[-34,-7],[-34,7],[-37,10],[-46,6]],metal,1,dark);
  oval(c,-46,0,3,6,gold,ochre,1);
  line(c,-46,0,-52,0,metal,2);
  c.restore();
}

// These angles position targets on an illustrative sight, not in the sky.
// Allow a fingertip-sized snap to the centre; precision is tighter in flight.
const bearings = [-21,18,-17,22,-19];
export function pointing(stop,angle) {
  const target = bearings[stop];
  return Math.abs(angle-target)<=11 ? target : angle;
}
export function sight(width,height,stop) {
  const rail = height-(height<400?68:84);
  const room = rail-44;
  const x = width*.465, y = 44+room*.53;
  const size = Math.min(width/356,room/272);
  const distance = Math.min(width*.35,room*.68);
  const target = bearings[stop], radius = Math.min(36,24*size);
  return { x,y,size,rail,target,radius,distance,
    earthX:x-distance*Math.cos(target*DEG), earthY:y-distance*Math.sin(target*DEG) };
}
export function aimAt(view,x,y) {
  const angle = Math.round(Math.atan2(view.y-y,Math.max(1,view.x-x))/DEG);
  return clamp(angle,-30,30);
}

// Keep the longer waits noticeable but playable. The clock on the sight
// always advances by the matching fraction of the real one-way light time.
export function advanceSignal(s,dt) {
  if (!s.playing) return;
  const { delay,date } = encounter(s.probe,s.stop);
  s.progress=Math.min(1,s.progress+dt/(1+Math.sqrt(delay/3600)));
  if (s.progress<1) return;
  s.playing=false;
  if (pointing(s.stop,s.angle)===bearings[s.stop]) s.received[date]=true;
}

function route(c,w,h,v,s) {
  const stops = journeys[s.probe].stops;
  const cell = w/stops.length, cy = v.rail+(h-v.rail)*.37;
  const r = Math.min(15,(h-v.rail)*.17);
  line(c,cell/2,cy,w-cell/2,cy,rule,1.5);
  line(c,cell/2,cy,(s.stop+.5)*cell,cy,gold,1.8);
  for (const [i,[body,date]] of stops.entries()) {
    const x = (i+.5)*cell, active = i===s.stop;
    disc(c,x,cy,r+6,ink,active?gold:null,1.9);
    giant(c,body,x,cy,body==='saturn'?r*.77:r);
    label(c,t(...names[body]),x,h-15,active?gold:white,h<400?12:14,'center',cell-3);
    if (s.received[date]) {
      disc(c,x+r+2,cy-r,7,mint);
      path(c,[[x+r-1,cy-r],[x+r+1,cy-r+2],[x+r+5,cy-r-3]],ink,1.6);
    }
  }
}

function panorama(c,w,h,v,s,event) {
  const { x,y,rail,target,distance,size,earthX,earthY,radius } = v;
  const small = w<500, pad = small?14:21;
  const { body,date,delay } = event;
  const direction = pointing(s.stop,s.angle), aligned = target===direction;
  const beam = aligned?mint:gold, angle = direction*DEG;
  const scale = Math.min(w*.163,(rail-44)*.29);
  const saturn = body==='saturn';
  giant(c,body,w*(saturn ? .774 : .801),(small?54:65)+scale,saturn ? scale*.61 : scale,true);
  // The narrow gold boresight follows the real pointing direction.
  const dx = -Math.cos(angle), dy = -Math.sin(angle);
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  const start = 53*size, end = distance-(aligned?radius+7:0);
  c.setLineDash([5,5]);
  line(c,-start,0,-end,0,beam,2);
  c.setLineDash([]);
  if (s.progress>0 && s.progress<1) {
    const u = start+(end-start)*s.progress;
    for (let i=-1;i<2;i++) {
      c.beginPath();
      c.arc(-u+12+i*6,0,12,Math.PI-.8,Math.PI+.8);
      paint(c,null,beam,2.4);
    }
  } else if (!aligned) {
    path(c,[[-end+7,-4],[-end,0],[-end+7,4]],beam,1.8);
  }
  c.restore();
  if (s.progress===1 && !aligned) {
    const u = x+dx*distance, v = y+dy*distance;
    line(c,u-4,v-4,u+4,v+4,gold,2);
    line(c,u+4,v-4,u-4,v+4,gold,2);
  }
  spacecraft(c,x,y,size,angle);
  earth(c,earthX,earthY,radius);
  disc(c,earthX,earthY,radius+6,null,aligned?mint:steel,aligned?2:1.2);
  for (let i=0;i<4;i++) {
    const a = i*Math.PI/2, u = Math.cos(a), v = Math.sin(a);
    line(c,earthX+u*(radius+3),earthY+v*(radius+3),earthX+u*(radius+10),earthY+v*(radius+10),aligned?mint:white,1.7);
  }
  const top = small?17:21, lower = small?38:47;
  const name = body==='dot'?t('暗淡蓝点','Pale Blue Dot'):body==='space'?t('进入星际空间','Interstellar'):t(...names[body]);
  label(c,name,pad,top,white,small?17:21,'left',w*.48-pad);
  label(c,date,pad,lower,steel,small?13:15,'left');
  const running = s.progress>0 && s.progress<1;
  label(c,running?t('已用时 · 加速','Elapsed · sped up'):t('信号到地球','Signal to Earth'),
    w-pad,top,steel,small?13:15,'right',w*.48-pad);
  label(c,time(running?delay*s.progress:delay),w-pad,lower,beam,small?16:20,'right',w*.48-pad);
  route(c,w,h,v,s);
}

export function voyager(s) {
  s.probe ??= 2;
  s.stop ??= 0;
  s.angle ??= 0;
  s.progress ??= 0;
  s.received ??= {};
  let v, railDrag, startY, startAngle;
  const current = () => encounter(s.probe,s.stop);
  const read = readings(t('发射','Launch'),t('距地球','Range'),t('单程约','One way'),t('往返约','Round trip'));
  const discovery = element('output');
  discovery.setAttribute('role','status');
  const twin = choices([[1,t('旅行者 1 号','Voyager 1')],[2,t('旅行者 2 号','Voyager 2')]],s.probe,probe=>{
    if (s.probe===probe) return;
    s.probe=probe;
    visit(0);
  });
  const back = button('prev-stop',t('上一站','Previous stop'),()=>visit(s.stop-1),'back','icon-only');
  const next = button('next-stop',t('下一站','Next stop'),()=>visit(s.stop+1),'next','icon-only');
  const stop = element('select');
  stop.setAttribute('aria-label',t('选择旅程','Mission stop'));
  stop.onchange = () => visit(+stop.value);
  const aim = range('voyager-angle',t('天线','Aim'),-30,30,1,s.angle,angle=>{
    const difference = pointing(s.stop,angle)-bearings[s.stop];
    return difference>0?t('偏高','High'):difference<0?t('偏低','Low'):t('对准了','On target');
  },turn);
  const lock = button('aim-earth',t('对准','Align'),()=>turn(bearings[s.stop]),'target');
  const send = button('send-signal',t('发回信号','Send signal'),()=>{
    s.progress=0;
    s.playing=true;
    sync();
  },'light','primary');
  const pause = button('pause-signal','',()=>{
    s.playing=!s.playing;
    sync();
  },null,'icon-only');
  controls(twin,row('wide',lock,pause,send),discovery,aim,row('stepper',back,stop,next));
  hint(t('拖动天线瞄准地球','Drag to aim at Earth'));

  function sync() {
    const aligned = pointing(s.stop,s.angle)===bearings[s.stop];
    const done = s.progress===1;
    const { stops } = journeys[s.probe];
    const count = stops.filter(([,date])=>s.received[date]).length;
    lock.disabled=aligned;
    pause.disabled=!s.playing && (!s.progress || done);
    pause.show(s.playing || pause.disabled?t('暂停','Pause'):t('继续','Resume'),s.playing || pause.disabled?'pause':'play');
    if (done && !aligned) result(t('错过了地球','Missed Earth'));
    else if (s.playing) result(t('信号在路上','In transit'));
    else if (s.progress && !done) result(t('暂停','Paused'));
    else if (done || !aligned) result(t('已收到 ','Received ')+count+'/'+stops.length);
    else result(t('可以发送了','Ready to send'));
    const { date,discovery:fact } = current();
    discovery.textContent=s.received[date]?t(...fact):'';
  }

  function turn(angle) {
    s.angle=angle;
    s.progress=0;
    s.playing=false;
    aim.set(angle);
    sync();
  }

  function visit(index,reset=true) {
    const journey = journeys[s.probe];
    s.stop=clamp(index,0,journey.stops.length-1);
    back.disabled=s.stop===0;
    next.disabled=s.stop===journey.stops.length-1;
    stop.replaceChildren(...journey.stops.map(([body,date],i)=>new Option(date.slice(0,4)+' · '+t(...names[body]),i)));
    stop.value=s.stop;
    const { au,delay } = current();
    read(journey.launch,au.toFixed(2)+' AU',time(delay),time(2*delay));
    if (reset) turn(0);
    else sync();
  }
  visit(s.stop,false);

  return {
    discovered: () => s.received[current().date],
    drag(x,y,start) {
      if (!v) return;
      if (start) {
        railDrag=y>=v.rail;
        startY=y;
        startAngle=s.angle;
      }
      if (railDrag) {
        const index = clamp(Math.floor(x/v.cell),0,journeys[s.probe].stops.length-1);
        if (index!==s.stop) visit(index);
        return;
      }
      const angle = x<v.x-22 ? aimAt(v,x,y) : clamp(Math.round(startAngle+(startY-y)/3),-30,30);
      turn(pointing(s.stop,angle));
    },
    draw(c,w,h) {
      v=sight(w,h,s.stop);
      v.cell=w/journeys[s.probe].stops.length;
      panorama(c,w,h,v,s,current());
    },
    tick(dt) {
      const { body } = current();
      if (s.playing) {
        advanceSignal(s,dt);
        if (!s.playing) sync();
      }
      const image=globes.get(body);
      return s.playing || (!['space','dot'].includes(body) && (!image || image.complete===false));
    },
  };
}
