import { AU, TAU, SUN_MU, YEAR, clamp, wrap } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, choices, range, player, row, hint, result } from '../ui.js';
import { disc, line, path, paint, arrow, random, sun, label, gold, mint, white, steel } from '../draw.js';

export const title = ['彗尾指向哪儿？', 'Which way do tails point?'];
export const explanation = [
  ['太阳晒暖彗核，冰直接变成气体，带出尘埃。太阳风带走带电粒子，形成几乎背向太阳的蓝色离子尾。阳光推开尘粒，尘粒又沿自己的轨道飞，尘埃尾常常弯弯的。',
    'Sunlight warms the nucleus. Ice turns straight into gas, lifting dust. The solar wind sweeps ions into a blue tail pointing almost straight away from the Sun. Sunlight pushes dust grains onto new orbits, so the dust tail often curves.'],
  ['把两颗天体都拖到离太阳 1.24 AU，哪颗长出了尾巴？爱神星以岩石为主，大多数小行星都没有彗尾。1 AU 约为日地平均距离。轨道图分别缩放，每圈都压缩到 18 秒。近景固定太阳在左边，天体和彗尾放大，尾长只示意受热变化。',
    'Compare both at 1.24 AU from the Sun. Which sprouts tails? Rocky Eros, like most asteroids, has none. One AU is about the mean Earth–Sun distance. Each orbit has its own scale and plays in 18 seconds. Bodies and tails are enlarged. The close-up keeps the Sun on the left. Tail lengths only illustrate heating.'],
];

// Rounded distances in AU, approximating each encounter-era orbit as a fixed ellipse.
// ESA Rosetta (2015) https://www.esa.int/el/articles/about-us/directorates/science/rosetta/rosetta-preparing-for-perihelion
// JPL Eros https://echo.jpl.nasa.gov/lance/radar_detected_neas_summary/nea.radar.aei.html
// Coma and tails https://science.nasa.gov/solar-system/comets/facts/
// https://science.nasa.gov/learning-resources/science-activation/helio-and-you-comets-the-sun-and-you/
function ellipse(q,Q) {
  const a = (q+Q)/2, b = Math.sqrt(q*Q), e = (Q-q)/(Q+q);
  return { q,Q,a,b,e,period:TAU*Math.sqrt((a*AU)**3/SUN_MU)/YEAR };
}
export const bodies = { rosetta: ellipse(1.24,5.68), eros: ellipse(1.133,1.783) };

// Mean anomaly advances uniformly. Use eccentric anomaly to drag the body
// around the ellipse without crushing the fast part of the orbit near the Sun.
export function bodyAt(key,E) {
  const {a,b,e,q} = bodies[key];
  const x = a*(Math.cos(E)-e), y = -b*Math.sin(E), r = Math.hypot(x,y);
  const speed = Math.sqrt(SUN_MU/AU*(2/r-1/a));
  const sunlight = 1/r**2;
  // A visual response, not a production rate. Actual outgassing also depends
  // on season, exposed ice and thermal lag.
  const activity = key === 'eros' ? 0 : clamp((sunlight-.065)/(1/q**2-.065),0,1);
  return { x,y,r,speed,sunlight,activity,angle:Math.atan2(y,x) };
}

export function advance(key,E,turns) {
  const {e} = bodies[key];
  const M = wrap(E-e*Math.sin(E)+TAU*turns,TAU);
  E = M;
  for (let i=0;i<7;i++) E -= (E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
  return E;
}

export function anomalyAtDistance(key,r,inbound) {
  const {a,e} = bodies[key];
  const E = Math.acos(clamp((1-r/a)/e,-1,1));
  return inbound ? TAU-E : E;
}

// Original relief illustrations based on Rosetta's two lobes and NEAR's
// elongated, cratered Eros. Neither a survey map nor a model of rotation.
// https://www.esa.int/articles/about-us/directorates/science/rosetta/getting-to-know-rosetta-s-comet
// https://echo.jpl.nasa.gov/asteroids/433_Eros_2012/Eros_planning.html
// https://science.nasa.gov/solar-system/asteroids/433-eros/
// https://education.esa.int/rosetta_timeline/
const portraits = {};
function portrait(key) {
  if (portraits[key]) return portraits[key];
  const rock = key === 'eros', n = 448, rand = random(rock ? 433 : 67);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const c = canvas.getContext('2d'), image = c.createImageData(n,n);
  const z = new Float32Array(n*n);
  // Add successively finer ridges to a height field before taking normals.
  for (let step=64;step>=1;step/=2) {
    const stride = n/step+1;
    const field = Float32Array.from({length:stride**2},()=>rand()-.5);
    for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
      const k = Math.floor(j/step)*stride+Math.floor(i/step);
      const u = i%step/step, v = j%step/step;
      z[j*n+i] += step*((field[k]*(1-u)+field[k+1]*u)*(1-v)+
        (field[k+stride]*(1-u)+field[k+stride+1]*u)*v);
    }
  }
  const lobe = (x,y) => 1-x*x-y*y;
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const x = i*2/n-1, y = j*2/n-1, k = j*n+i;
    const shape = rock ? lobe(x/.91,(y+x*.18+.11*Math.cos(x*5))/.29) :
      Math.max(lobe((x+.29)/.43,(y+.4)/.37)*.68,lobe(x/.34,y/.53)*.38,
        lobe((x-.16)/.68,(y-.31+.15*x)/.51));
    z[k] = Math.sqrt(Math.max(0,shape+z[k]*.005))*(rock ? 71 : 105) +
      (shape>0 ? z[k]*(rock ? .24 : .48) : 0);
  }
  if (rock) {
    // Shallow impact basins with raised rims.
    for (let i=0;i<90;i++) {
      const x = [.38,-.36][i] ?? rand()*1.5-.75;
      const y = -.18*x-.11*Math.cos(x*5)+(i<2 ? 0 : (rand()-.5)*.22);
      const cx = Math.round((1+x)*n/2), cy = Math.round((1+y)*n/2);
      const r = [42,30][i] ?? Math.ceil(1+rand()**3*12);
      for (let dx=-r;dx<=r;dx++) for (let dy=-r;dy<=r;dy++) {
        const d = Math.hypot(dx,dy)/r;
        const k = (cy+dy)*n+cx+dx;
        if (z[k]>0 && d<1) z[k] += r*(d<.85 ? d*d*.53-.3 : (1-d)*.55);
      }
    }
  }
  for (let i=0;i<z.length;i++) if (z[i]>0) {
    const dx = (z[i+1]-z[i-1])/2, dy = (z[i+n]-z[i-n])/2;
    const light = Math.max(0,(dx*.82+dy*.36+.45)/Math.hypot(dx,dy,1));
    const value = 27+light*(167+rand()*51);
    image.data.set([value*1.05,value,value*(rock ? .85 : .96),255],4*i);
  }
  c.putImageData(image,0,0);
  return portraits[key] = canvas;
}

const blue = '#8fdaff';
// The x axis points away from the Sun. In this frame the motion at
// perihelion is upwards, so the dust fan curves to the lower side.
function tails(c,length,r,activity,time) {
  if (activity<=0) return;
  c.save();
  const rand = random(28), scatter = () => rand()+rand()+rand()-1.5;
  for (const dust of [true,false]) {
    c.fillStyle = dust ? '#ffdfa7' : '#74c4ff';
    const bend = dust ? .44 : 0;
    // Taper each filament from the coma to a fine point. The narrow
    // blue stream stays distinct as the broader dust fan falls behind.
    for (let i=0;i<380;i++) {
      const y = scatter()*r*.36, end = length*(.5+.5*rand());
      const spread = scatter()*(dust ? .16 : .065);
      const tip = spread*end+bend*end*end/length+y*.43;
      const half = r*(.01+rand()*.08);
      const mid = y*.7+spread*end*.5;
      c.globalAlpha = Math.sqrt(activity)*(.014+rand()*.037);
      c.beginPath();
      c.moveTo(0,y-half);
      c.quadraticCurveTo(end*.5,mid-half,end,tip);
      c.quadraticCurveTo(end*.5,mid+half,0,y+half);
      c.fill();
    }
    for (let i=0;i<360;i++) {
      const d = (rand()+time*(dust ? .15 : .4))%1;
      const x = length*d, y = bend*x*d+scatter()*(r*.25+x*(dust ? .14 : .05));
      c.globalAlpha = activity**.5*(1-d)*(.4+rand()*.6);
      line(c,x,y,x+(dust ? 1.2 : 6),y,dust ? gold : blue,.5+rand());
    }
  }
  // Dust lifted from the sunward side drifts into the surrounding coma.
  for (let i=0;i<540;i++) {
    const a = rand()*TAU, d = (rand()+time*.25)%1;
    c.globalAlpha = activity**.5*(1-d)*.64;
    disc(c,Math.cos(a)*r*(.7+d),Math.sin(a)*r*(.7+d),.35+rand(),white);
  }
  c.restore();
}

function body(c,key,x,y,r,angle,length,m,time) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  tails(c,length,r,m.activity,time);
  c.drawImage(portrait(key),-r,-r,2*r,2*r);
  c.restore();
}

function closeup(c,w,h,key,m,time) {
  const rock = key==='eros', {q,Q} = bodies[key], u = (m.r-q)/(Q-q);
  const x = w*(.39+.31*u), y = h*.46;
  const sx = w*.093, sy = h*.57;
  const angle = Math.atan2(y-sy,x-sx);
  const r = rock ? Math.min((.226+.04*u)*w,.42*h) : Math.min(.174*w,.285*h);
  const length = (w-x)*.866*(.43+.57*Math.sqrt(m.activity));
  sun(c,sx,sy,Math.min(w*.069,h*.107)*(1-.3*u),[255,197,104],time);
  body(c,key,x,y,r,angle,length,m,time);
  if (m.activity>.35) {
    const font = w<480 ? 14 : 16;
    for (const [text,color,side] of [[t('离子尾','Ion tail'),blue,-1],[t('尘埃尾','Dust tail'),gold,1]]) {
      const d = .68*length, bend = side===1 ? d*.44*.68 : 0;
      const ax = x+d*Math.cos(angle)-bend*Math.sin(angle);
      const ay = y+d*Math.sin(angle)+bend*Math.cos(angle);
      const cy = y+side*h*.31;
      path(c,[[ax,ay],[ax,cy],[ax+11,cy]],color,1);
      disc(c,ax,ay,2.5,color);
      label(c,text,ax+16,cy,color,font,'left',w-ax-24);
    }
  }
}

function orbit(c,w,h,key,m,time) {
  const {a,b,e} = bodies[key], rock = key==='eros';
  const px = Math.min(w*(rock ? .38 : .306)/a,(h-104)*.5/b);
  const cx = w*(rock ? .5 : .395), cy = h*.5, sx = cx+a*e*px;
  const r = Math.min(.045*w,.063*h,(bodies[key].q*px-11)/2.08);
  const x = sx+m.x*px, y = cy+m.y*px;
  c.beginPath();
  c.ellipse(cx,cy,px*a,px*b,0,0,TAU);
  paint(c,null,'#8ba7c4b8',1.6);
  for (const sign of [-1,1]) {
    const top = cy+sign*b*px;
    arrow(c,cx-sign*6,top,cx+sign*3,top,steel,1.7);
  }
  c.setLineDash([3,5]);
  line(c,sx,cy,x,y,gold+'a8',1.3);
  c.setLineDash([]);
  sun(c,sx,cy,r*1.08,[255,197,104],time);
  const tail = Math.min(w*.26,h*.25)*Math.sqrt(m.activity);
  body(c,key,x,y,r,m.angle,tail,m,time);
  disc(c,x,y,r+5,null,mint,1.5);
  return {cx,cy};
}

export function comet(s) {
  s.key ??= 'rosetta';
  s.view ??= 'close';
  s.E ??= 0;
  let m, map, width, grab, time = 0;
  const read = readings(t('近日点','Nearest'),t('远日点','Farthest'),t('绕太阳一圈','Period'),
    t('速度','Speed'),t('本体长约','Length ≈'),t('探测器入轨','Orbiter'));
  const play = player(s);
  function stop() {
    s.playing = false;
    play.sync();
  }
  const select = choices([['rosetta',t('67P 彗星','Comet 67P')],['eros',t('爱神星 · 小行星','Asteroid Eros')]],s.key,key=>{
    s.key = key;
    setDistance(m.r);
  });
  const view = choices([['close',t('近看','Close-up'),'target'],['orbit',t('绕太阳','Orbit'),'ellipse']],s.view,v=>{
    s.view = v;
    update();
  });
  const slider = range('sun-distance',t('距太阳','From Sun'),0,1,.001,0,
    v=>(bodies[s.key].q+v*(bodies[s.key].Q-bodies[s.key].q)).toFixed(2)+' AU',
    v=>setDistance(bodies[s.key].q+v*(bodies[s.key].Q-bodies[s.key].q)));
  controls(select,row('with-action',slider,play),view);
  function setDistance(r) {
    stop();
    s.E = anomalyAtDistance(s.key,r,s.E>Math.PI);
    update();
  }
  function update() {
    m = bodyAt(s.key,s.E);
    const {q,Q,period} = bodies[s.key];
    slider.set((m.r-q)/(Q-q));
    hint(s.view==='close' ? t('横拖，靠近或远离太阳','Drag left or right') : t('沿轨道拖动','Drag around the orbit'));
    result(s.key==='eros' ? t('爱神星没有彗尾','Eros has no tail') :
      m.activity<.01 ? t('彗尾难看见','Faint tails') :
      m.activity<.35 ? t('彗尾变淡了','Pale tails') : t('蓝尾背向太阳','Blue tail points away'));
    const rock = s.key==='eros';
    read(q.toFixed(2)+' AU',Q.toFixed(2)+' AU',period.toFixed(2)+t(' 年',' yr'),m.speed.toFixed(1)+' km/s',
      rock ? '34 km' : '4 km',rock ? 'NEAR · 2000' : t('罗塞塔号 · 2014','Rosetta · 2014'));
  }
  update();
  return {
    discovered: () => s.key==='eros',
    draw(c,w,h) {
      width = w;
      if (s.view==='close') closeup(c,w,h,s.key,m,time);
      else map = orbit(c,w,h,s.key,m,time);
      const size = w<480 ? 14 : 16;
      label(c,t('光照是地球的 ','Sunlight vs Earth  ')+Math.round(m.sunlight*100)+'%',15,22,gold,size,'left');
      label(c,m.speed.toFixed(1)+' km/s',w-15,22,white,size,'right');
    },
    drag(x,y,start) {
      const {a,b,q,Q} = bodies[s.key];
      if (s.view==='close') {
        if (start) grab = {x,r:m.r};
        setDistance(grab.r+(x-grab.x)*(Q-q)/(.31*width));
      } else if (map) {
        stop();
        s.E = wrap(Math.atan2((map.cy-y)/b,(x-map.cx)/a),TAU);
        update();
      }
    },
    tick(dt) {
      if (!s.playing) return false;
      time += dt;
      s.E = advance(s.key,s.E,dt/18);
      update();
      return true;
    },
  };
}
