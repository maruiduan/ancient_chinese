import { TAU, scales, scaleMetres, logScale, routes, pulseAt, DAY, YEAR, clamp, wrap } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, tools, readings, button, choices, range, hint, result, row, element } from '../ui.js';
import { disc, label, planet, earth, sun, radial, path, line, sparkle, random,
  steel, mint, gold, white, coral, rule } from '../draw.js';

const names = [
  ['Lucca','Lucca'],['地球','Earth'],['地月距离','Moon orbit'],['太阳','Sun'],['日地距离','1 AU'],
  ['太阳系','Solar system'],['1 光年','1 light-year'],['比邻星','Proxima'],['银河系','Milky Way'],['可观测宇宙','Observable universe'],
];
const routeNames = [
  ['地球 → 月球','Earth → Moon'],['太阳 → 地球','Sun → Earth'],['太阳 → 火星','Sun → Mars'],
  ['太阳 → 海王星','Sun → Neptune'],['太阳 → 比邻星','Sun → Proxima'],['横穿银河系','Across the Milky Way'],
];
const exponents = scales.map(logScale);
const scaleStep = .001;
const power = n => String(n).split('').map(i=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[i]).join('');
function metres(value) {
  let n = Math.floor(logScale(value)), num = (value/10**n).toFixed(2);
  if (num === '10.00') { n++;num='1.00'; }
  return n<3 ? value.toFixed(1)+' m' : num+' × 10'+power(n)+' m';
}
function duration(seconds) {
  if (seconds<60) return seconds.toFixed(2)+t(' 秒',' s');
  if (seconds<3600) return Math.floor(seconds/60)+t(' 分 ','m ')+Math.floor(seconds%60)+t(' 秒','s');
  if (seconds<DAY) return Math.floor(seconds/3600)+t(' 小时 ','h ')+Math.floor(seconds/60%60)+t(' 分','m');
  if (seconds < YEAR) return (seconds/DAY).toFixed(1)+t(' 天',' d');
  if (seconds>=1e4*YEAR) return t(+(seconds/YEAR/1e4).toFixed(2)+' 万年',Math.round(seconds/YEAR).toLocaleString('en')+' yr');
  return (seconds/YEAR).toFixed(2)+t(' 年',' yr');
}
function rate(value) {
  if (value < 1e6) return Number(value.toFixed(1)).toLocaleString('en')+'×';
  const exponent = Math.floor(logScale(value));
  return (value / 10**exponent).toFixed(2)+' × 10'+power(exponent)+'×';
}

function galaxy(c,x,y,r) {
  const rand = random(81);
  c.save();
  c.translate(x,y);
  c.rotate(-.38);
  c.scale(1,.72);
  for (let i=0;i<1600;i++) {
    const d = rand()*r, a = d/r*5+(i%4)*Math.PI/2 + (rand()-.5)*.87;
    const u = d*Math.cos(a), v = d*Math.sin(a);
    disc(c,u,v,.35+rand()*.95,i%4===1?'#ffdeadac':'#bcd5ff89');
  }
  disc(c,0,0,r*.5,radial(c,0,0,r*.5,white,'#ffda985e','#efad5600'));
  c.restore();
}

function landmark(c,i,x,y,r,longitude) {
  if (i === 0) {
    c.save();
    c.translate(x,y);
    c.scale(r/50,r/50);
    path(c,[[-9,14],[-12,46],[-3,46],[0,24],[6,46],[15,46],[10,14]],null,0,'#7098bf');
    line(c,-13,46,-3,46,white,4);
    line(c,6,46,17,46,white,4);
    path(c,[[-10,-10],[-24,5],[-20,10],[-12,4],[-11,18],[12,18],[12,1],[25,-10],[21,-15],[8,-9]],null,0,coral);
    disc(c,0,-26,16,white);
    disc(c,1,-26,12,'#214760');
    line(c,4,-33,8,-29,mint,2);
    line(c,17,-22,17,-40,white,1.5);
    disc(c,17,-40,2,coral);
    line(c,30,-46,30,46,mint);
    for(let j=0;j<=10;j++) line(c,30,-46+9.2*j,j%5?33:37,-46+9.2*j,mint);
    c.restore();
  } else if (i===1) earth(c,x,y,r*.90,true,longitude);
  else if (i===2 || i===4 || i===7) {
    line(c,x-r*.7,y,x+r*.7,y,steel,1.5);
    if (i===2) earth(c,x-r*.68,y,r*.35);
    else sun(c,x-r*.68,y,r*.3);
    if (i===7) sun(c,x+r*.78,y,r*.16,[255,140,100]);
    else planet(c,x+r*.78,y,r*.125,i===2?'moon':'earth');
  } else if (i===3) sun(c,x,y,r*.78);
  else if (i===5) {
    for (let k=0;k<6;k++) {
      const d = r*(.27+.144*k), a = k*2.35;
      disc(c,x,y,d,null,steel+'89');
      disc(c,x+d*Math.cos(a),y+d*Math.sin(a),r*(k===3?.096:.05),[steel,gold,mint,coral,white,'#8dbbff'][k]);
    }
    sun(c,x,y,r*.15);
  } else if (i===6) {
    for (let j=0;j<9;j++) {
      const a = j*TAU/9;
      line(c,x+r*.18*Math.cos(a),y+r*.18*Math.sin(a),x+r*.93*Math.cos(a),y+r*.93*Math.sin(a),gold);
    }
    sparkle(c,x,y,r*.36,white);
    disc(c,x,y,r*.7,null,mint);
  } else if (i===8) galaxy(c,x,y,r);
  else {
    disc(c,x,y,r,radial(c,x,y,r,'#192546','#294969','#513d55'));
    const rand = random();
    const nodes = [];
    for (let j=0;j<155;j++) {
      const d = Math.sqrt(rand())*r*.97, a = rand()*TAU;
      const p = [x+d*Math.cos(a),y+d*Math.sin(a)];
      for (const [u,v] of nodes) if (Math.hypot(p[0]-u,p[1]-v)<r*.21) line(c,...p,u,v,'#fbd69e5e');
      disc(c,...p,rand()*1.7,white);
      nodes.push(p);
    }
  }
}

function zoom(c,w,h,exponent,longitude) {
  const x = w/2, y = h*.45, r = Math.min(w*.33,(h-48)*.47);
  c.save();
  c.beginPath();
  c.rect(0,0,w,h-36);
  c.clip();
  const phase = exponent%1;
  for (let k=0;k<=5;k++) {
    const distance = (k+1-phase)/5;
    const radius = r*distance*1.74;
    const opacity = clamp(Math.min(distance*3, (1-distance)*4),0,1);
    c.globalAlpha = opacity;
    disc(c,x,y,radius,null,rule,1);
    for (let j=0;j<48;j++) {
      const a = j*TAU/48, dx = Math.cos(a), dy = Math.sin(a);
      const tick = j%6===0 ? 5 : 1.8;
      line(c,x+dx*radius,y+dy*radius,x+dx*(radius+tick),y+dy*(radius+tick),steel+'81');
    }
  }
  const next = exponents.findIndex(v => v>=exponent);
  const high = next === -1 ? exponents.length-1 : next;
  const low = next === -1 ? high : Math.max(0,high-1);
  const f = high===low ? 0 : (exponent-exponents[low])/(exponents[high]-exponents[low]);
  const transition = f*f*(3-2*f);
  const a = transition>.5 ? high : low;
  // Neighbouring landmarks move in log distance and cross-fade as they pass.
  if (transition<1) {
    c.globalAlpha = 1-transition;
    landmark(c,low,x-r*transition,y,r*(1-.6*transition),longitude);
  }
  if (transition>0) {
    c.globalAlpha = transition;
    landmark(c,high,x+r*(1-transition),y,r*(.4+.6*transition),longitude);
  }
  c.restore();
  const suffix = a === 9 ? t(' · 930 亿光年',' · 93 billion ly') : a===7 ? t(' · 4.24 光年',' · 4.24 ly') : '';
  label(c,t(...names[a])+suffix,x,h-19,gold,15,'center',w-16);
  return a;
}

function lane(c,w,h,s,pulse) {
  const y = h-38, l=36, r=w-36;
  line(c,14,h-93,w-14,h-93,rule);
  line(c,l,y,r,y,steel+'77',1.5);
  for (let i=1;i<10;i++) line(c,l+(r-l)*i/10,y-4,l+(r-l)*i/10,y+4,rule);
  const x = l+pulse.fraction*(r-l);
  line(c,l,y,x,y,gold,2.6);
  if (s.route===5) {
    galaxy(c,w/2,y,Math.min(44,w*.14));
    sparkle(c,l,y,10,white);
    sparkle(c,r,y,10,white);
  } else {
    if (s.route===0) earth(c,l,y,20);
    else sun(c,l,y,19);
    if (s.route===4) sun(c,r,y,10,[255,133,105]);
    else planet(c,r,y,[12,15,12,16][s.route],['moon','earth','mars','neptune'][s.route]);
  }
  if (s.elapsed) sparkle(c,x,y,12,white);
  label(c,(s.route ? t('延时 ','Time-lapse ') : t('实时 ','Real time '))+rate(pulse.speed),w/2,h-72,mint,13);
  if (s.elapsed) label(c,duration(pulse.elapsed),w/2,h-14,gold,13);
}

export function scale(s) {
  s.exponent ??= exponents[1];
  s.target ??= s.exponent;
  s.route ??= 0;
  s.elapsed ??= 0;
  s.longitude ??= 103;
  let width, height, nearest, gesture, startX, startY, initial;
  const read = readings(t('光速 km/s','Light km/s'),t('路程','Distance'),t('用时','Light time'),t('进度','Progress'));
  const slider = range('scale',t('尺度','Scale'),exponents[0],exponents.at(-1),scaleStep,s.target,
    v=>metres(scaleMetres(v)),v=>{
      // A slider tick and a landmark that rounds to it are the same stop.
      s.exponent = s.target = exponents.find(n=>Math.abs(n-v)<=scaleStep/2) ?? v;
      if (s.target!==v) slider.set(s.target);
      syncScale();
    });
  const spin = range('longitude',t('经度','Longitude'),-180,180,1,s.longitude,v=>v+'°',v=>{s.longitude=v;});
  function jump(i) {
    if (i<0 || i>=exponents.length) return;
    s.target=exponents[i];
    slider.set(s.target);
    syncScale();
  }
  let smaller, larger;
  const pills = choices(names.map((pair,i)=>[i,t(...pair)]),exponents.indexOf(s.target),jump,'milestones');
  const previous = button('smaller',t('小一级','Next smaller'),()=>jump(smaller), 'back','icon-only');
  const next = button('larger',t('大一级','Next larger'),()=>jump(larger), 'next','icon-only');
  function syncScale() {
    smaller = exponents.findLastIndex(v=>v<s.target);
    larger = exponents.findIndex(v=>v>s.target);
    previous.disabled = smaller<0;
    next.disabled = larger<0;
    pills.select(exponents.indexOf(s.target));
  }
  syncScale();
  const route = element('select');
  route.id='route';
  route.setAttribute('aria-label',t('光的旅程','Light route'));
  for (const [i,name] of routeNames.entries()) {
    const option = element('option','',t(...name));
    option.value=i;
    route.append(option);
  }
  route.value=s.route;
  route.onchange=()=>{
    s.route=Number(route.value);
    s.elapsed=0;
    s.playing=false;
    syncLaunch();
  };
  const launch = button('pulse','',()=>{
    s.elapsed=0;
    s.playing=true;
    syncLaunch();
  },'light','primary');
  function syncLaunch() {
    launch.show(s.playing || s.elapsed > 0 ? t('再发射','Relaunch') : t('发射光束','Send light'), 'light');
  }
  syncLaunch();
  controls(row('stepper',previous,slider,next),route,launch);
  tools(pills,spin);
  return { drag(x,y,start) {
    if (start) {
      startX=x;
      startY=y;
      initial=s.longitude;
      gesture = y>height-93 ? 'lane' : null;
      slider.scrub(x,width,true);
      return;
    }
    if (!gesture) {
      const dx = Math.abs(x-startX), dy = Math.abs(y-startY);
      // Give a diagonal start time to resolve before locking the gesture.
      if (nearest===1 && Math.max(dx,dy)<12 && Math.abs(dx-dy)<5) return;
      gesture = nearest===1 && dy>1.25*dx ? 'turn' : 'zoom';
    }
    if (gesture==='turn') {
      s.longitude=wrap(Math.round(initial+(y-startY)*1.5)+180,360)-180;
      spin.set(s.longitude);
    } else if (gesture==='zoom') slider.scrub(x,width,false);
  }, tap(x,y) {
    if (y>height-93) launch.click();
    else (x<width/2 ? previous : next).click();
  }, tick(dt) {
    if (s.playing) {
      s.elapsed+=dt;
      if (pulseAt(s.route,s.elapsed).fraction>=1) s.playing=false;
    }
    const remaining = s.target-s.exponent;
    if (Math.abs(remaining)<.001 || matchMedia('(prefers-reduced-motion: reduce)').matches) s.exponent=s.target;
    else s.exponent+=remaining*(1-Math.exp(-8*dt));
    return s.playing || s.exponent!==s.target;
  }, draw(c,w,h) {
    width=w;
    height=h;
    const landmark = zoom(c,w,h-93,s.exponent,s.longitude);
    if (nearest!==landmark) {
      nearest=landmark;
      spin.hidden=nearest!==1;
      hint(nearest===1 ? t('横拖缩放，竖拖转','Zoom ↔ · Turn ↕') : t('横拖缩放','Drag to zoom'));
    }
    const pulse=pulseAt(s.route,s.elapsed);
    lane(c,w,h,s,pulse);
    result(pulse.fraction===1 ? t('已抵达','Arrived') : duration(pulse.duration));
    const km=routes[s.route];
    const distance = s.route<4 ? (km<1e6?km.toLocaleString('en')+' km':Math.round(km/1e6)+t(' 百万 km',' M km')) :
      s.route===4?'4.24 ly':t('10 万光年','100k ly');
    read('299,792',distance,duration(pulse.duration),(100*pulse.fraction).toFixed(1)+'%');
  }};
}
