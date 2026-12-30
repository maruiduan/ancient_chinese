import { DEG, TAU, wrap, clamp, lunarGeometry, MOON_DISC, SUN_DISC, UMBRA, PENUMBRA,
  seasonAt, PERIHELION } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, tools, readings, choices, range, hint, player, row, result } from '../ui.js';
import { path, paint, disc, label, line, arrow, earth, sun, planet, radial, random,
  steel, gold, mint, coral, white, rule } from '../draw.js';

const phases = [
  ['新月','New moon'],['娥眉月','Waxing crescent'],['上弦月','First quarter'],['盈凸月','Waxing gibbous'],
  ['满月','Full moon'],['亏凸月','Waning gibbous'],['下弦月','Last quarter'],['残月','Waning crescent'],
];
const events = {
  totalSolar:['日全食','Total solar eclipse'], partialSolar:['日偏食','Partial solar eclipse'],
  totalLunar:['月全食 · 血月','Total lunar eclipse'], partialLunar:['月偏食','Partial lunar eclipse'],
  penumbral:['半影月食','Penumbral eclipse'],
};

function split(c,w,h,first,second) {
  const splitX = w*.55;
  line(c,splitX,17,splitX,h-17,rule);
  label(c,first,splitX/2,24,gold,14);
  label(c,second,(w+splitX)/2,24,mint,14);
  return { x:splitX/2, y:h/2, right:(w+splitX)/2, r:Math.min(splitX*.36,(h-110)/2) };
}

function shadow(c,x,y,r,length,endWidth) {
  const top = [x,y-r], bottom = [x,y+r];
  const end = x+length;
  const spread = 2*r-endWidth;
  path(c,[top,[end,y-spread],[end,y+spread],bottom],'#e8bc7c81',.9,'#e8bc7c40');
  path(c,[top,[end,y-endWidth],[end,y+endWidth],bottom],'#acbde26b',.9,'#03060eba');
}

function nightside(c,x,y,r,angle) {
  c.beginPath();
  c.arc(x,y,r,angle+Math.PI/2,angle+Math.PI*1.5);
  paint(c,'#071025c9');
}

function lunarView(c,x,y,r,angle,tilt,model) {
  const { eclipse,lit,separation } = model;
  const a = angle*DEG;
  const bearing = Math.atan2(Math.sin(tilt*DEG)*Math.cos(a),Math.sin(a));
  const dx = Math.cos(bearing)*separation, dy = -Math.sin(bearing)*separation;
  if (eclipse === 'totalSolar' || eclipse === 'partialSolar') {
    const rand = random();
    for (let i=0;i<220;i++) {
      const k = rand()*TAU, length = r*(1+rand()**2*(.18+.15*Math.cos(2*k)**2));
      line(c,x+Math.cos(k)*r,y+Math.sin(k)*r,x+Math.cos(k)*length,y+Math.sin(k)*length,'#fff4d455',1.2);
    }
    disc(c,x,y,r,'#ffe4a2',white,2);
    c.save();
    c.beginPath();
    c.arc(x,y,r*1.33,0,TAU);
    c.clip();
    disc(c,x+dx*r/SUN_DISC,y+dy*r/SUN_DISC,r*MOON_DISC/SUN_DISC,'#040813');
    c.restore();
    return;
  }
  // Orthographic projection: the terminator is a half ellipse. Its signed
  // semi-axis goes from +R through 0 to −R as the lit fraction goes 0→1.
  disc(c,x,y,r,'#273245','#657286');
  c.save();
  c.translate(x,y);
  if (angle > 180) c.scale(-1,1);
  c.beginPath();
  c.arc(0,0,r,-Math.PI/2,Math.PI/2);
  for (let i=0;i<=100;i++) {
    const p = Math.PI/2-i*Math.PI/100;
    c.lineTo((1-2*lit)*r*Math.cos(p),r*Math.sin(p));
  }
  c.clip();
  // Only mirror the illuminated region. The same lunar face stays toward Earth.
  if (angle > 180) c.scale(-1,1);
  planet(c,0,0,r,'moon');
  c.restore();
  if (!eclipse) return;
  c.save();
  c.beginPath();
  c.arc(x,y,r,0,TAU);
  c.clip();
  const factor = r/MOON_DISC;
  const sx = x-dx*factor, sy = y-dy*factor;
  disc(c,sx,sy,PENUMBRA*factor,radial(c,sx,sy,PENUMBRA*factor,'#241828dd','#241828a6','#24182800'));
  disc(c,sx,sy,UMBRA*factor,radial(c,sx,sy,UMBRA*factor,'#6e2615ef','#b64a24de','#ff955cc9'));
  c.restore();
}

function playback(s,update,pauseAtEclipse = false) {
  const play = player(s);
  function stop() {
    if (s.playing) {
      s.playing = false;
      play.sync();
    }
  }
  // Pause on conjunction when the next eclipse would fit between frames.
  function tick(dt) {
    if (!s.playing) return false;
    const next = s.angle + 24*dt, alignment = (Math.floor(s.angle/180)+1)*180;
    if (pauseAtEclipse && next>=alignment && lunarGeometry(alignment,s.tilt).eclipse) {
      s.angle = alignment%360;
      stop();
    } else s.angle = wrap(next,360);
    update();
    return s.playing;
  }
  return {play,stop,tick};
}

export function moon(s) {
  s.angle ??= 90;
  s.tilt ??= 5.1;
  let view, model, skyRate, startX, startAngle;
  const {play,stop,tick} = playback(s,update,true);
  const read = readings(t('月相','Phase'),t('亮面','Sunlit'),t('偏角','Offset'),t('食象','Eclipse'));
  const angle = range('moon-angle',t('月球位置','Moon angle'),0,360,.01,s.angle,v=>v.toFixed(2)+'°',v=>{stop();s.angle=v;update();});
  const inclination = range('inclination',t('轨道倾角','Inclination'),0,5.1,.01,s.tilt,v=>v.toFixed(2)+'°',v=>{s.tilt=v;update();});
  const samples = [[0,0],[180,5.1],[180,0],[90,5.1]];
  const presets = choices([[0,t('日全食','Solar'),'solar',t('日全食','Total solar eclipse')],
    [1,t('满月','Full'),'full'],[2,t('月全食','Blood moon'),'lunar'],[3,t('上弦月','Quarter'),'quarter',t('上弦月','First quarter')]],
    -1,i=>{stop(); [s.angle,s.tilt] = samples[i];update(); },'presets four');
  const tilts = choices([[0,t('0° 对齐','0° Aligned')],[5.1,t('5.1° 实际','5.1° Actual')]],s.tilt,v=>{s.tilt=v;update();});
  controls(row('with-action',angle,play),presets,inclination);
  tools(tilts);
  function update() {
    angle.set(s.angle);
    inclination.set(s.tilt);
    const phase = ((s.angle % 360) + 360) % 360;
    presets.select(samples.findIndex(([a,b])=>a===phase && b===s.tilt));
    tilts.select(s.tilt);
    model = lunarGeometry(s.angle,s.tilt);
    read(t(...phases[model.phase]),(100*model.lit).toFixed(1)+'%',model.separation.toFixed(2)+'°',
      model.eclipse ? t(...events[model.eclipse]) : t('无','None'));
    result(t(...(events[model.eclipse] || phases[model.phase])));
    hint(model.eclipse ? t('改变倾角','Try tilting') : t('拖动月球','Drag Moon'));
  }
  update();
  function draw(c,w,h) {
    const {x,y,right,r} = split(c,w,h,t('阳光 →','Sun →'),t('地球视角','Earth view'));
    const tiltOffset = s.tilt/5.1*.41, ry = r*.83;
    view = {x,y,r,ry,tiltOffset};
    const a = s.angle*DEG, earthR = r*.31, moonR = r*.155;
    const mx = x-r*Math.cos(a), my = y+ry*Math.sin(a)-r*tiltOffset*Math.cos(a);
    c.save();
    c.beginPath();
    c.rect(1,40,x*2-2,h-60);
    c.clip();
    for (let i=-4;i<=4;i++) {
      const v = y+i*r*.25;
      line(c,0,v,2*x,v,'#ffde9d42');
      arrow(c,4,v,x*.23,v,gold+'b0',1.5);
    }
    c.setLineDash([4,4]);
    path(c,Array.from({length:121},(_,i)=>{
      const b = i*TAU/120;
      return [x-r*Math.cos(b),y+ry*Math.sin(b)-r*tiltOffset*Math.cos(b)];
    }),steel,1.3);
    c.setLineDash([]);
    shadow(c,x,y,earthR,r*1.55,earthR*.47);
    shadow(c,mx,my,moonR,r*1.16,0);
    earth(c,x,y,earthR,false);
    nightside(c,x,y,earthR,Math.PI);
    planet(c,mx,my,moonR,'moon');
    nightside(c,mx,my,moonR,Math.PI);
    disc(c,mx,my,Math.max(22,moonR+6),null,white+'cb',1.5);
    c.restore();
    const size = Math.min(w*.16,h*.27);
    lunarView(c,right,y,size,s.angle,s.tilt,model);
    if (!model.eclipse) label(c,(100*model.lit).toFixed(0)+'%',right,h-26,white,16);
  }
  return { draw, tick, drag(px,py,start) {
    if (!view) return;
    const {x,y,r,ry,tiltOffset} = view;
    if (start) {
      stop();
      // In Earth view, give the narrow eclipse phases room for a finger drag.
      skyRate = px > x*2 ? (model.separation<3 ? 4 : 180)/(2*x) : 0;
      startX = px;
      startAngle = s.angle;
      if (skyRate) return;
    }
    const cos = (x-px)/r, sin = (py-y+r*tiltOffset*cos)/ry;
    const a = skyRate ? startAngle+skyRate*(px-startX) : Math.atan2(sin,cos)/DEG;
    s.angle = Math.round(wrap(a,360)*100)/100;
    update();
  }};
}

const quarters = [['春分','March equinox'],['夏至','June solstice'],['秋分','Sept. equinox'],['冬至','Dec. solstice']];
const squash = .79;
function orbitPoint(x,y,r,longitude,au) {
  return [x-r*au*Math.sin(longitude*DEG),y-r*au*squash*Math.cos(longitude*DEG)];
}

function beam(c,x,y,width,height,sunlight) {
  const { altitude,spread,declination } = sunlight;
  const ground = y+height*.24, a = altitude*DEG;
  const size = Math.min(width*.13,34);
  const radius = width*.46;
  if (altitude>0) {
    const half = Math.min(radius,size*spread/2);
    // Face the Sun: it crosses north of the zenith at extreme obliquity.
    const north = declination>40;
    const dx = (north ? 1 : -1)*Math.cos(a), dy = -Math.sin(a);
    // Keep the Sun handle above the beam and the beam's width constant
    // perpendicular to the rays, even when its footprint is very long.
    const dial = Math.min(radius*.56,height*.18), knob = Math.min(20,dial*.36);
    const distance = Math.min((radius-knob-6)/Math.abs(dx),height*.45);
    const sx = x+dx*distance, sy = ground+dy*distance;
    c.save();
    c.beginPath();
    c.rect(x-radius,y-height*.32,radius*2,ground-(y-height*.32));
    c.clip();
    for (let i=0;i<=9;i++) {
      const theta = i*Math.PI/18, u = (north ? 1 : -1)*Math.cos(theta), v = -Math.sin(theta);
      const outer = dial+(i%3===0?8:4);
      line(c,x+u*dial,ground+v*dial,x+u*outer,ground+v*outer,steel);
    }
    // Clip a parallel strip at the horizon. At grazing angles the footprint
    // reaches past the handle, so extend the strip to cover the visible part.
    const reach = Math.max(distance,Math.abs(dx)*half);
    c.save();
    c.translate(x,ground);
    c.rotate(Math.atan2(dy,dx));
    c.beginPath();
    c.rect(-radius,-size/2,radius+reach,size);
    paint(c,'#ffcb7252',gold,1.3);
    c.restore();
    arrow(c,sx,sy,x,ground,gold,1.6);
    disc(c,sx,sy,knob+4,'#111521',gold);
    sun(c,sx,sy,knob);
    c.beginPath();
    c.arc(x,ground,dial,north ? -a : Math.PI,north ? 0 : Math.PI+a);
    paint(c,null,mint,1.5);
    c.restore();
    line(c,x-half,ground,x+half,ground,gold,6);
  }
  line(c,x-radius,ground,x+radius,ground,white,1.5);
  for (let i=-8;i<=8;i++) line(c,x+i*radius/9,ground+4,x+i*radius/9-5,ground+10,rule);
  const title = altitude<=0 ? t('地平线下','Below horizon') : altitude.toFixed(1)+'°';
  label(c,title,x,height-30,gold,16);
}

export function seasons(s) {
  s.angle ??= 90;
  s.tilt ??= 23.5;
  let model, view, beamStart;
  const {play,stop,tick} = playback(s,update);
  const read = readings(t('正午高度','Noon angle'),t('昼长','Daylight'),t('辐照度','Irradiance'),
    t('日地距离','Distance'),t('光斑面积','Lit area'),t('地轴倾角','Axial tilt'));
  const move = v => { stop(); s.angle=v; update(); };
  const tilt = v => { s.tilt=v; update(); };
  const orbit = range('earth-angle',t('地球位置','Orbit angle'),0,360,1,s.angle,v=>Math.round(v)+'°',move);
  const axis = range('tilt',t('地轴倾角','Axial tilt'),0,98,.5,s.tilt,v=>v+'°',tilt);
  const presets = choices(quarters.map((q,i)=>[i*90,t(q[0],['Mar','Jun','Sep','Dec'][i]),null,t(...q)]),s.angle,move,'four');
  const tilts = choices([[0,t('无倾角','No tilt'),null,'0°'],[23.5,t('地球','Earth'),null,'23.5°'],[98,t('天王星','Uranus'),null,'98°']],s.tilt,tilt,'triple');
  controls(row('with-action',orbit,play),presets,axis);
  tools(tilts);
  hint(t('拖地球或光束','Drag Earth or beam'));
  function update() {
    orbit.set(s.angle);
    axis.set(s.tilt);
    presets.select(s.angle%360);
    tilts.select(s.tilt);
    model = seasonAt(s.angle,s.tilt);
    const power = Math.round(model.intensity)+' W/m²';
    result(power);
    read(model.altitude.toFixed(1)+'°',model.daylight.toFixed(1)+' h',power,model.distance.toFixed(3)+' AU',
      model.altitude>0 ? model.spread.toFixed(2)+' A₀' : '—',s.tilt+'°');
  }
  update();

  function draw(c,w,h) {
    const {x,y,r:limit,right} = split(c,w,h,t('公转','Orbit'),t('北纬 40°','40° N'));
    // Leave room for the ends of the axis even at the 98° tilt preset.
    const r = Math.min(limit,x*.64);
    view = {x,y};
    const pos = a => orbitPoint(x,y,r,a,seasonAt(a,s.tilt).distance);
    const [ex,ey] = pos(s.angle), radius = r*.34;
    c.setLineDash([4,4]);
    path(c,Array.from({length:181},(_,i)=>pos(i*2)),steel,1.4);
    c.setLineDash([]);
    line(c,x,y,ex,ey,gold);
    sun(c,x,y,r*.24);
    for (const [i,a] of [PERIHELION,PERIHELION-180].entries()) {
      const [u,v] = pos(a);
      disc(c,u,v,3.5,i?mint:gold);
      const target = i ? x*.54 : x*1.46;
      label(c,i?t('7 月远','Jul · far'):t('1 月近','Jan · near'),target,h-30,i?mint:gold,12);
    }
    c.save();
    c.translate(ex,ey);
    c.rotate(s.tilt*DEG);
    earth(c,0,0,radius,false);
    c.restore();
    nightside(c,ex,ey,radius,Math.atan2(y-ey,x-ex));
    const dx = Math.sin(s.tilt*DEG)*radius*1.4, dy = -Math.cos(s.tilt*DEG)*radius*1.4;
    line(c,ex-dx,ey-dy,ex+dx,ey+dy,white,2);
    disc(c,ex+dx,ey+dy,3,coral);
    line(c,ex+dy*.6,ey-dx*.6,ex-dy*.6,ey+dx*.6,white+'9e');
    beam(c,right,y,w*.45,h,model);
  }
  return { draw, tick, drag(px,py,start) {
    if (!view) return;
    if (start) {
      stop();
      beamStart = px>view.x*2 ? {y:py,angle:s.angle,tilt:s.tilt,dec:model.declination} : null;
      if (beamStart) return;
    }
    if (!beamStart) return move(Math.round(wrap(Math.atan2(view.x-px,(view.y-py)/squash)/DEG,360)));
    const delta = (beamStart.y-py)*75/view.y;
    // Up moves toward the zenith on either side of the observer. Invert
    // sin(declination) = sin(tilt) sin(orbit) on the starting branch.
    const {dec,angle} = beamStart;
    const target = dec>40 ? clamp(dec-delta,40,90) : clamp(dec+delta,-90,40);
    const sine = Math.sin(angle*DEG), sinDec = Math.sin(target*DEG);
    // Move along the orbit near an equinox or for a retrograde axis, where
    // changing tilt alone has little effect or would flip the axis.
    if (Math.abs(sine)<.2 || beamStart.tilt>90) {
      if (!beamStart.tilt) {
        // At zero tilt and equinox both factors vanish. Grow them together.
        s.tilt = Math.round(2*Math.asin(Math.sqrt(Math.abs(sinDec)))/DEG)/2;
        if (!s.tilt) return move(angle);
      }
      const a = Math.asin(clamp(sinDec/Math.sin(s.tilt*DEG),-1,1))/DEG;
      move(Math.round(wrap(Math.cos(angle*DEG)<0 ? 180-a : a,360)));
    } else {
      const v = Math.asin(clamp(sinDec/sine,0,1))/DEG;
      tilt(Math.round(2*v)/2);
    }
  }};
}
