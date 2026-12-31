import { EARTH_RADIUS, DEG, TAU, clamp, gravityStep, circularSpeed, samplePath } from '../physics-core.js';
import { controls, choices, hint, result, range, readings, button } from '../ui.js';
import { t } from '../i18n.js';
import { disc, path, line, arrow, label, paint, random, earth, white, gold, mint, steel, coral } from '../draw.js';

// NASA Glenn, Thrust to Weight Ratio and Flight to Orbit. Earth's standard
// gravity 9.80665 m/s² (JPL). The test rocket is an illustration, not flight data.
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/thrust-to-weight-ratio/
// https://www.nasa.gov/aeronautics/aeronautics-stem/bga/flight-to-orbit/
// https://ssd.jpl.nasa.gov/astro_par.html
// https://science.nasa.gov/learn/basics-of-space-flight/chapter3-4/
export const title = ['火箭为什么要转弯？','Why turn sideways?'];
export const explanation = [
  ['喷气向下，火箭受推力向上。竖直起飞时，推力要超过重力。推力不够时，发射台还会向上托。这里比较最初 2 秒，忽略阻力，假设质量和推力不变。真火箭消耗推进剂，会越来越轻。',
    'Gas goes down and thrust pushes the rocket up. To lift off vertically, thrust must exceed weight. Until then the pad can support the rocket. For the first two seconds we use fixed mass and thrust and ignore drag. Real rockets shed mass as they burn propellant.'],
  ['离开发射台后，火箭逐渐转弯，积累横向速度。第二个实验从高 400 千米处关机开始，速度大小相同。横飞约 7.67 千米/秒，飞船一直下落，地面也恰好向下弯，就能绕地一圈。模型忽略空气和地球自转，飞船已放大，飞行已加速。',
    'After liftoff a rocket gradually turns to build sideways speed. The second test starts at engine cutoff, 400 km up. Change direction at the same speed. At about 7.67 km/s sideways, Earth curves away just as fast as the ship falls. We enlarge the ship, speed up flight and ignore air and Earth’s spin.'],
];

export function lift(ratio, seconds) {
  const acceleration = 9.80665 * Math.max(0, ratio - 1);
  return { acceleration, speed:acceleration*seconds, height:.5*acceleration*seconds**2 };
}

const radius = EARTH_RADIUS+400, speed = circularSpeed(radius);

// Tilt from the local vertical, in 5° steps. v²=μ/r, so a=r for every
// launch. The suborbital arcs intersect the surface before the first return.
export function coast(tilt) {
  const period = TAU*radius/speed, dt = period/540;
  const path = [[0,radius,speed*Math.sin(tilt*DEG),speed*Math.cos(tilt*DEG)]];
  for (let i=1; i<=540; i++) {
    const last = path.at(-1), next = gravityStep(last,dt);
    if (Math.hypot(next[0],next[1]) <= EARTH_RADIUS) {
      let a=0, b=dt;
      for (let j=0; j<26; j++) {
        const mid = (a+b)/2, [x,y] = gravityStep(last,mid);
        if (Math.hypot(x,y) <= EARTH_RADIUS) b=mid;
        else a=mid;
      }
      path.push(gravityStep(last,b));
      return { path, dt, duration:(i-1)*dt+b, impact:true };
    }
    path.push(next);
  }
  return { path, dt, duration:period, impact:false };
}

function rect(c,x,y,w,h,color) {
  c.fillStyle = color;
  c.fillRect(x,y,w,h);
}

// Coastal launch pad. Keep the flight and both force rulers on separate
// verticals, including at the two extremes of the thrust range.
function coastland(c,w,h) {
  const rand = random(791);
  rect(c,0,0,w,h,'#b1d1e0');
  for (let i=0;i<8;i++) {
    const x = w*rand(), y = (.16+.53*rand())*h;
    for (let j=0;j<8;j++) {
      c.beginPath();
      c.ellipse(x+j*h*.038,y-h*rand()*.014,h*(.04+.06*rand()),h*(.009+.024*rand()),0,0,TAU);
      paint(c,'#f8fbf983');
    }
  }
  const horizon = h*.752;
  const ridge = [[0,horizon]];
  for (let x=0; x<=w+4; x+=4) {
    ridge.push([x,horizon-h*(.015+.02*rand()+.03*(1+Math.sin(x/68))+.01*Math.cos(x/13))]);
  }
  path(c,[...ridge,[w,horizon]],null,0,'#84a6ae');
  rect(c,0,horizon,w,h*.12,'#548298');
  for (let i=0;i<200;i++) {
    const x=rand()*w, y=horizon+rand()*h*.106;
    line(c,x,y,x+rand()*14,y,'#eef6f661',.8);
  }
  for (let i=0;i<170;i++) {
    const x=w*rand();
    disc(c,x,h*(.866-.025*rand()),h*(.006+rand()*.02),i%3 ? '#596d57' : '#778361');
  }
  rect(c,0,h*.86,w,h*.14,'#aca693');
  for (let i=0; i<6; i++) line(c,0,h*(.88+.03*i),w,h*(.88+.03*i),'#706e6266');
  for (let i=-5; i<=5; i++) line(c,w/2+i*h*.16,h*.86,w/2+i*h*.3,h,'#706e6266');
  c.save();
  c.translate(w/2,.838*h);
  c.scale(h/400,h/400);
  rect(c,-77,5,154,18,'#53616b');
  rect(c,-63,8,126,16,'#293b4b');
  for (const side of [-1,1]) {
    rect(c,side<0 ? -84 : 20,0,64,7,'#344c5b');
    rect(c,side<0 ? -84 : 20,0,64,2,'#e1d8bf');
    for (let i=0;i<6;i++) line(c,side*(25+i*10),5,side*(29+i*10),2,'#dfaf4f',2);
    for (let i=0;i<3;i++) {
      const x=side*(32+14*i);
      rect(c,x,8,3,15,'#82909a');
      line(c,x,8,x-14*side,23,'#67717b',1.4);
    }
    // Cryogenic storage tanks
    const x=side*(w/h*200-25);
    for (let j=0;j<2;j++) {
      const xx=x-side*j*23, y=-9-j*9;
      disc(c,xx,y,9,'#e0ded2');
      rect(c,xx-9,y,18,-y+7,'#e0ded2');
      rect(c,xx+4,y,5,-y+7,'#9faaa9');
      rect(c,xx-10,y+2,20,3,'#8c604a');
      line(c,xx,y-8,xx,y-13,'#5b737f',2);
    }
  }
  c.restore();
}

function lifter(c,x,y,k,ratio,time) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  const ink='#263945', grey='#728596', ivory='#f5f2e9', rust='#a03c2d';
  if (time && ratio) {
    const rand = random(253), length = 21+32*ratio;
    const reach = Math.min(length,13+lift(ratio,time).height*5);
    for (let i=0;i<34;i++) {
      const dx = (rand()-.5)*Math.min(151,22+time*140);
      const dy = reach-6+rand()*22;
      disc(c,dx,dy,4+rand()*13, i%3 ? '#f0ebe296' : '#f8efd371');
    }
    for (const side of [-1,0,1]) {
      const a=side*9, d=reach*(side ? .88 : 1);
      path(c,[[a-4,-2],[a+4,-2],[a+6,d*.4],[a,d],[a-6,d*.4]],null,0,'#eb812d');
      path(c,[[a-3,-2],[a+3,-2],[a+4,d*.4],[a,d*.85],[a-4,d*.4]],null,0,'#fff0b8');
    }
  }
  for (let i=-1;i<=1;i++) {
    const d=i*9;
    path(c,[[d-3,-13],[d+3,-13],[d+4.5,0],[d-4.5,0]],ink,1,grey);
    line(c,d-4,-3,d+4,-3,ink,1.2);
  }
  c.beginPath();
  c.moveTo(-15,-10); c.lineTo(-15,-122);
  c.bezierCurveTo(-15,-144,-10,-158,0,-165);
  c.bezierCurveTo(10,-158,15,-144,15,-122);
  c.lineTo(15,-10); c.closePath();
  paint(c,ivory,ink,1.1);
  c.save();
  c.clip();
  rect(c,-16,-171,32,24,rust);
  for (const [top,height,color] of [[-126,4,grey],[-101,10,ink],[-42,3,rust],[-26,16,ink]]) {
    rect(c,-15,top,30,height,color);
  }
  for (let i=0;i<6;i++) rect(c,-15+i*5,-109,5,8,i%2 ? ivory : ink);
  for (const y of [-84,-48,-31]) line(c,-15,y,15,y,'#a6aca9',.8);
  for (let i=0;i<4;i++) rect(c,5+i*3,-166,3,158,'rgba(38,54,66,'+(.08+i*.1)+')');
  rect(c,-11,-146,2,117,'#ffffff9d');
  disc(c,-2,-135,5,ink,grey,1.2);
  disc(c,-3,-136,2,'#699ab9');
  rect(c,-6,-76,9,21,'#e2d8ca');
  path(c,[[-1,-74],[-5,-63],[-1,-66],[2,-63]],null,0,rust);
  rect(c,-2,-64,1.5,6,rust);
  c.restore();
  for (const side of [-1,1]) {
    const p = side*15;
    rect(c,p-1,-81,2,65,grey);
    line(c,p,-48,2*p,-1,ink,3.6);
    line(c,p,-47,2*p,-2,grey,1.6);
    line(c,p,-19,2*p,-1,ink,2);
    line(c,2*p-5,-1,2*p+5,-1,ink,2.3);
  }
  c.restore();
}

function drawPad(c,w,h,s) {
  coastland(c,w,h);
  const {height} = lift(s.ratio,s.time);
  lifter(c,w/2,h*(.838-height/80),h/400,s.ratio,s.time);
  const gap = Math.min(w*.283,h*.37), length = h*.163;
  const left = w/2-gap, right = w/2+gap;
  const y=h*.561, head=y-length*s.ratio;
  const push='#00584f', gravity='#862f19';
  const font=clamp(w*.037,14,18);
  for (const x of [left,right]) line(c,x-17,y,x+17,y,'#415f70',2);
  for (let i=0;i<=8;i++) {
    const tick=i%4 ? 3 : 7;
    line(c,left-tick,y-length*i/4,left+tick,y-length*i/4,'#54727f',1);
  }
  line(c,left,y,left,head,push,6);
  disc(c,left,head,17,push,white,2);
  arrow(c,left,head+8,left,head-7,white,2.5);
  label(c,t('推力','Thrust'),left,head-34,push,font);
  line(c,right,y,right,y+length-9,gravity,6);
  path(c,[[right-10,y+length-13],[right,y+length+3],[right+10,y+length-13]],null,0,gravity);
  label(c,t('重力','Weight'),right,y-18,gravity,font);
  label(c,timeLabel(s.time),15,23,'#193f52',font,'left');
  label(c,height.toFixed(1)+' m',w-15,23,'#193f52',font,'right');
  return length;
}

const timeLabel = time => 'T + '+time.toFixed(1)+' s';

function drawOrbit(c,w,h,s,flight) {
  const cx=w*.5, cy=h*.644;
  const r=Math.min(h*.257,w*.224), k=r/radius;
  const pos = ([x,y]) => [cx+k*x,cy-k*y];
  const [ox,oy]=pos(flight.path[0]);
  const [x,y,vx,vy] = samplePath(flight,s.time);
  const [u,v] = pos([x,y]);
  const size=clamp(w*.037,14,18);
  const altitude=Math.max(0,Math.round(Math.hypot(x,y)-EARTH_RADIUS));
  label(c,altitude+' km',14,23,white,size,'left');
  label(c,Math.hypot(vx,vy).toFixed(2)+' km/s',w-14,23,gold,size,'right');
  earth(c,cx,cy,k*EARTH_RADIUS);
  disc(c,cx,cy,r,null,'#91d3ef9c',1);
  c.setLineDash([5,5]);
  path(c,flight.path.map(pos),mint,2.3);
  c.setLineDash([]);
  const count = Math.floor(s.time/flight.dt)+1;
  if (s.time) path(c,[...flight.path.slice(0,count).map(pos),[u,v]],gold,3);
  if (flight.impact) disc(c,...pos(flight.path.at(-1)),4,coral,white,1);
  if (!s.time) {
    const d = h*.232, a = s.tilt*DEG, ex = ox+d*Math.sin(a), ey = oy-d*Math.cos(a);
    c.beginPath(); c.arc(ox,oy,d,-Math.PI/2,0); paint(c,null,'#eedbb180',1.5);
    for (let i=0;i<=90;i+=15) disc(c,ox+d*Math.sin(i*DEG),oy-d*Math.cos(i*DEG),2,steel);
    arrow(c,ox,oy,ex,ey,gold,3.5);
    disc(c,ex,ey,15,'#111521',gold,1.5);
    arrow(c,ex-6*Math.sin(a),ey+6*Math.cos(a),ex+7*Math.sin(a),ey-7*Math.cos(a),gold,2);
  } else if (s.time<flight.duration) {
    arrow(c,u,v,u+vx*4,v-vy*4,gold,2);
    const len=Math.hypot(x,y);
    arrow(c,u,v,u-x/len*32,v+y/len*32,coral,2);
  }
  // The coast stage has no flame. Its long axis follows the local velocity.
  c.save();
  c.translate(u,v); c.rotate(Math.atan2(vx,vy));
  path(c,[[-4,-5],[0,-13],[4,-5],[4,9],[-4,9]],'#132d45',1,white);
  rect(c,-4,3,8,3,'#b34d32');
  rect(c,-3,9,6,3,steel);
  c.restore();
  label(c,Math.round(s.time/60)+' min',15,h-20,white,size,'left');
  return altitude;
}

export function thrust(s) {
  if (s.ratio===undefined) Object.assign(s,{ ratio:1.5, tilt:60, time:0, playing:false, orbit:false });
  let flight = coast(s.tilt), dragStart, arrowLength, read;
  function restart() {
    s.playing = false;
    s.time = 0;
    sync();
  }
  const test = button('test-flight','',()=>{
    if (s.time>=duration()) s.time=0;
    s.playing=!s.playing;
    sync();
  },'fire','primary');
  const modes = choices([[false,t('起飞','Lift off')],[true,t('绕地飞行','Orbit')]],s.orbit,mode=>{
    s.orbit=mode;
    restart();
    configure();
  });
  const power = range('throttle',t('推力','Thrust'),0,2,.05,s.ratio,
    v=>v.toFixed(2)+t(' 倍重力',' × weight'),v=>{ s.ratio=v; restart(); });
  const angle = range('tilt-from-up',t('偏离竖直','From vertical'),0,90,5,s.tilt,v=>v+'°',v=>{
    s.tilt=v; flight=coast(v); restart();
  });
  const presets = choices([[.6,t('小一点','Less')],[1,t('一样大','Equal')],[1.5,t('大一点','More')]],s.ratio,
    v=>{ s.ratio=v; restart(); },'triple');
  const directions = choices([[0,t('直上','Up')],[60,t('斜飞','Slant')],[90,t('横飞','Sideways')]],s.tilt,
    v=>{ s.tilt=v; flight=coast(v); restart(); },'triple');
  const duration = () => s.orbit ? flight.duration : 2;
  function sync() {
    power.set(s.ratio);
    presets.select(s.ratio);
    angle.set(s.tilt);
    directions.select(s.tilt);
    test.show(s.playing ? t('暂停','Pause') : s.time>0 && s.time<duration() ? t('继续','Resume') :
      s.orbit ? t('试飞','Fly') : t('点火 2 秒','Fire for 2 s'),s.playing ? 'pause' : s.orbit ? 'play' : 'fire');
  }
  function configure() {
    power.hidden = presets.hidden = s.orbit;
    angle.hidden = directions.hidden = !s.orbit;
    hint(s.orbit ? t('拖金箭头转向','Drag gold arrow to turn') : t('上下拖绿色箭头','Drag green arrow vertically'));
    read = s.orbit ?
      readings(t('初始横速','Side speed at start'),t('初始竖速','Up speed at start'),t('当前高度','Altitude'),t('飞行时长','Elapsed')) :
      readings(t('推重比','Thrust / weight'),t('加速度','Acceleration'),t('速度','Speed'),t('高度','Altitude'));
  }
  controls(modes,power,angle,presets,directions,test);
  configure();
  sync();
  return {
    discovered: () => s.orbit && !flight.impact && s.time===duration(),
    drag(x,y,start) {
      if (start) { dragStart = {x,y,ratio:s.ratio,tilt:s.tilt}; return; }
      if (s.orbit) {
        const delta = (x-dragStart.x + y-dragStart.y)*.55;
        const tilt=clamp(Math.round((dragStart.tilt+delta)/5)*5,0,90);
        if (s.tilt!==tilt) { s.tilt=tilt; flight=coast(tilt); }
      } else s.ratio=clamp(Math.round((dragStart.ratio+(dragStart.y-y)/arrowLength)*20)/20,0,2);
      restart();
    },
    tick(dt) {
      if (!s.playing) return false;
      s.time=Math.min(duration(),s.time+dt*(s.orbit ? 680 : 1));
      if (s.time===duration()) { s.playing=false; sync(); }
      return s.playing;
    },
    draw(c,w,h) {
      if (!s.orbit) {
        arrowLength=drawPad(c,w,h,s);
        const {acceleration,speed,height}=lift(s.ratio,s.time);
        read(s.ratio.toFixed(2),acceleration.toFixed(2)+' m/s²',speed.toFixed(2)+' m/s',height.toFixed(1)+' m');
        result(s.ratio===1 ? t('平衡，停在原地','Balanced · stays put') : s.ratio<1 ? t('推力小，飞不起来','Too little thrust') :
          s.time ? t('离地了！','Liftoff!') : t('推力大，能起飞','Ready to lift off'));
      } else {
        const altitude=drawOrbit(c,w,h,s,flight);
        const [, ,vx,vy]=flight.path[0];
        read(vx.toFixed(2)+' km/s',vy.toFixed(2)+' km/s',altitude+' km',
          (s.time/60).toFixed(1)+' min');
        result(flight.impact ? t('会落回地面','Falls back') : t('横飞，绕地一圈','Sideways · one orbit'));
      }
    },
  };
}
