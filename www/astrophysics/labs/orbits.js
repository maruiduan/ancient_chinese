import { AU, DAY, DEG, TAU, EARTH_RADIUS, EARTH_RATE, MARS_RATE, MARS_AU, SYNODIC_DAYS,
  cannonOrbit, samplePath, sweptArea, hohmann, phaseAfter, marsTransfer, clamp, wrap } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, button, choices, range, row, hint, result, element } from '../ui.js';
import { path, disc, label, arrow, line, earth, sun, planet, craft, paint, sparkle,
  white, gold, mint, coral, steel, rule } from '../draw.js';

function flightButtons(s, launch, name, ...extra) {
  const fire = button('fire', name, () => {
    launch();
    s.time = 0;
    s.playing = true;
    sync();
  }, 'fire', 'primary');
  const pause = button('pause', '', () => {
    s.playing = !s.playing;
    sync();
  }, null, 'icon-only');
  function sync() {
    pause.disabled = !s.playing && (!s.time || s.finished);
    if (s.playing || pause.disabled) pause.show(t('暂停', 'Pause'), 'pause');
    else pause.show(t('继续', 'Resume'), 'play');
  }
  sync();
  controls(row(extra.length ? 'wide' : 'launch', fire, pause, ...extra));
  return { sync, toggle: () => (pause.disabled ? fire : pause).click() };
}

const kinds = {
  suborbital: ['坠落', 'Suborbital'], circular: ['圆轨道', 'Circular'],
  ellipse: ['椭圆', 'Ellipse'], escape: ['逃逸', 'Escape'],
};

function horizon(c,w,h,cx,cy,r,launch,landing) {
  const surface = cy-r;
  const ocean = c.createLinearGradient(0,surface,0,h);
  ocean.addColorStop(0,'#387896');
  ocean.addColorStop(.26,'#214d6d');
  ocean.addColorStop(1,'#152c45');
  for (const [d,color] of [[9,'#75ceff18'],[4,'#96d6ff40']]) disc(c,cx,cy,r+d,color);
  disc(c,cx,cy,r,ocean,'#a7daee',1.5);
  c.save();
  c.clip();
  for (let i=1;i<=5;i++) {
    const inner = r-h*i*.12;
    if (inner > 0) disc(c,cx,cy,inner,null,'#add6eb25');
  }
  for (let i=0;i<12;i++) line(c,cx,cy,w*i/11,0,'#add6eb20');
  c.restore();
  const [x,y] = launch;
  const base = Math.max(18,(surface-y)*1.45);
  path(c,[[x-base,surface],[x-base*.55,y+(surface-y)*.4],[x-base*.42,y+(surface-y)*.5],
    [x,y],[x+base*.33,y+(surface-y)*.46],[x+base*.56,y+(surface-y)*.42],[x+base,surface]],null,0,'#85b8ab');
  path(c,[[x,y],[x-base*.17,surface],[x+base,surface]],null,0,'#498880');
  line(c,x,y-12,x,y-22,steel);
  label(c,'15.8 km',x,y-32,white,13);
  disc(c,...landing,3.2,gold);
}

export function cannon(s) {
  s.speed ??= 9.6;
  s.time ??= 0;
  s.areas ??= true;
  let flight = cannonOrbit(s.speed), points, centre, px, viewport, read, step, sectorValues;
  function syncAreas() {
    areas.disabled = flight.kind === 'suborbital';
    const visible = s.areas && !areas.disabled;
    areas.setAttribute('aria-pressed',visible);
    if (!read || visible !== !!step) {
      const names = [t('轨道','Orbit'),t('速度','Speed'),t('高度','Altitude'),t('偏心率','Eccentricity')];
      if (visible) names.push(t('每格时间','Time per sector'),t('每格面积','Area per sector'));
      read = readings(...names);
    }
    step = visible ? Math.floor((flight.path.length-1)/12) : 0;
    sectorValues = visible ? [(flight.dt*step).toFixed(1)+' s',
      (sweptArea(flight.path.slice(0,step+1))/1e6).toFixed(2)+' × 10⁶ km²'] : [];
  }
  function choose(speed) {
    s.speed = speed;
    s.time = 0;
    s.playing = s.finished = false;
    slider.set(speed);
    presets.select(speed);
    flight = cannonOrbit(speed);
    syncAreas();
    viewport = null;
    sync();
  }
  const slider = range('speed', t('初速','Speed'), 3, 13.5, .1, s.speed, v => v.toFixed(1) + ' km/s', choose);
  const presets = choices([
    [5.5, t('坠落','Fall'), 'fall', '5.5 km/s'], [7.9, t('圆轨道','Circle'), 'circle', '7.9 km/s'],
    [9.6, t('椭圆','Ellipse'), 'ellipse', '9.6 km/s'], [11.2, t('逃逸','Escape'), 'escape', '11.2 km/s'],
  ], s.speed, choose, 'presets four');
  const areas = button('areas', t('面积定律','Equal areas'), () => {
    s.areas = !s.areas;
    syncAreas();
  }, 'wedges');
  syncAreas();
  controls(slider);
  const { sync, toggle } = flightButtons(s, () => { s.finished = false; }, t('发射','Fire'), areas);
  controls(presets);
  hint(t('横拖调速','Drag for speed'));

  function project(w, h) {
    if (viewport?.width === w && viewport.height === h) return;
    viewport = { width:w, height:h };
    // A close view of the local horizon makes a short fall visible.
    const falling = flight.kind === 'suborbital';
    const angle = falling ? Math.PI/2 : -.24;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    points = flight.path.map(([x,y]) => [-cos*x + sin*y, -sin*x - cos*y]);
    if (falling) {
      const landing = points.at(-1);
      px = Math.min(w*.72 / landing[0], (h-90) / (landing[1]-points[0][1]));
      centre = [w*.14, h*.35 - points[0][1]*px];
    } else {
      const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
      const l = Math.min(...xs, -EARTH_RADIUS), r = Math.max(...xs, EARTH_RADIUS);
      const u = Math.min(...ys, -EARTH_RADIUS), d = Math.max(...ys, EARTH_RADIUS);
      px = Math.min((w-62)/(r-l), (h-78)/(d-u));
      centre = [w/2 - px*(r+l)/2, h/2 - px*(d+u)/2];
    }
    points = points.map(([x, y]) => [centre[0] + px*x, centre[1] + px*y]);
  }

  function draw(c, w, h) {
    project(w,h);
    const [cx,cy] = centre;
    const { dt, duration, kind } = flight;
    const state = samplePath(flight, s.time);
    const index = Math.min(points.length - 2, Math.floor(s.time / dt));
    const fall = kind === 'suborbital';
    if (step) {
      for (let i = 0; i < 12; i++) {
        const sector = points.slice(i*step,(i+1)*step+1);
        const color = i%2 ? gold : mint;
        const active = index >= i*step && index < (i+1)*step;
        path(c, [centre, ...sector], color + '40', .8, color + (active ? '49' : '22'));
        disc(c, ...sector[0], 2.6, color);
      }
    }
    if (fall) {
      horizon(c,w,h,cx,cy,px*EARTH_RADIUS,points[0],points.at(-1));
    } else {
      const r = EARTH_RADIUS * px;
      disc(c,cx,cy,r*.92,null,'#94c7e733');
      earth(c,cx,cy,r*.79);
    }
    c.setLineDash([4,5]);
    path(c, points, white + 'ae', 1.5);
    c.setLineDash([]);
    if (index) path(c, points.slice(0,index+1), gold, 2.4);
    const [x1,y1] = points[index], [x2,y2] = points[index+1];
    const f = clamp((s.time-index*dt)/Math.min(dt, duration-index*dt),0,1);
    const x = x1+(x2-x1)*f, y = y1+(y2-y1)*f;
    const heading = Math.atan2(y2-y1, x2-x1);
    if (!s.finished) {
      const length = clamp(Math.hypot(state[2],state[3])*5,20,55);
      arrow(c,x,y,x+length*Math.cos(heading),y+length*Math.sin(heading),gold,2);
    }
    if (!s.time) disc(c,x,y,22,'#111521b0',gold,1.4);
    craft(c,x,y,heading,w<500 ? 1.24 : 1.5);
    if (s.finished && fall) sparkle(c,x,y,17,gold);
    const time = [s.time/3600,s.time/60%60,s.time%60].map(n => String(Math.floor(n)).padStart(2,'0')).join(':');
    const speed = Math.hypot(state[2],state[3]).toFixed(2)+' km/s';
    label(c,'T + ' + time,w-16,22,white,14,'right');
    if (s.time) label(c,speed,16,22,gold,14,'left');
    result(s.finished && fall ? t('着地','Impact') : t(...kinds[kind]));
    read(t(...kinds[kind]),speed,Math.max(0,Math.hypot(state[0],state[1])-EARTH_RADIUS).toFixed(1)+' km',
      flight.eccentricity.toFixed(3),...sectorValues);
  }
  return { draw, scrub: slider.scrub, tap: toggle, tick(dt) {
    if (!s.playing) return false;
    s.time = Math.min(flight.duration, s.time + dt*flight.duration/(flight.kind === 'suborbital' ? 3 : 12));
    if (s.time >= flight.duration) {
      s.playing = false;
      s.finished = true;
      sync();
    }
    return s.playing;
  }};
}

const target = hohmann();
const initialPhase = 95;
const dayAtWindow = (initialPhase - target.phase) / 360 * SYNODIC_DAYS;

export function mars(s) {
  s.day ??= 0;
  s.burn ??= 2.94;
  s.time ??= 0;
  let phase, flight, track, size, view, moveMars;
  const read = readings(t('夹角 θ','Phase θ'), t('飞行','Flight'), t('距火星','To Mars'), t('任务','Mission'));
  const date = range('wait-days',t('等待','Wait'),0,Math.ceil(SYNODIC_DAYS),.1,s.day,
    x => x.toFixed(1) + t(' 天',' d'), v => { s.day = v; prepare(); });
  const align = button('align', t('对齐','Align'), () => {
    s.day = dayAtWindow;
    date.set(s.day);
    prepare();
  }, 'target');
  const burn = range('burn',t('加速 Δv','Burn Δv'),1.5,4.5,.01,s.burn,
    x => x.toFixed(2)+' km/s', v => { s.burn = v; prepare(); });
  controls(row('with-action',date,align));
  const closest = element('output');
  closest.setAttribute('role','status');
  const { sync } = flightButtons(s, () => { s.finished = false; closest.textContent = ''; }, t('点火','Launch'));
  controls(burn,closest);
  function prepare(reset = true) {
    if (reset) {
      s.time = 0;
      s.playing = s.finished = false;
    }
    phase = phaseAfter(initialPhase, s.day * DAY);
    flight = marsTransfer(phase,s.burn);
    track = null;
    if (!s.finished) closest.textContent = '';
    sync();
  }
  prepare(false);

  function draw(c,w,h) {
    const cx = w/2, cy = h/2, r = Math.min((w-54)/3.84,(h-76)/3.84);
    // Compare departure dates in the same orientation. Once launched, both
    // planets and the probe move in the inertial heliocentric frame.
    const start = -.32;
    const position = (d,a) => [cx + r*d*Math.cos(a), cy - r*d*Math.sin(a)];
    const e = start + s.time*EARTH_RATE, m = start + phase*DEG + s.time*MARS_RATE;
    const earthXY = position(1,e), marsXY = position(MARS_AU,m);
    const theta = phaseAfter(phase,s.time);
    for (const d of [1,MARS_AU]) disc(c,cx,cy,d*r,null,'#849eb58c',1.2);
    for (const p of [earthXY,marsXY]) line(c,cx,cy,...p,rule,1.3);
    c.beginPath();
    c.moveTo(cx,cy);
    c.arc(cx,cy,r*.62,-e,-e-theta*DEG,true);
    c.lineTo(cx,cy);
    paint(c, '#89d9cd20', mint, 1.2);
    // A new drag always returns to the departure frame, even after a flight.
    const goal = position(MARS_AU,start + target.phase*DEG);
    const ring = Math.max(22,r*.15+6);
    view = { cx,cy,start,goal,marsXY,ring };
    if (!s.playing && !s.time) {
      c.setLineDash([3,4]);
      line(c,cx,cy,...goal,gold);
      disc(c,...goal,21,null,gold,2);
      c.setLineDash([]);
      disc(c,...goal,5,null,gold,2);
    }
    if (!track || size !== w+','+h) {
      size = w+','+h;
      track = flight.path.map(([x,y]) => position(Math.hypot(x,y)/AU,start + Math.atan2(y,x)));
    }
    c.setLineDash([4,5]);
    path(c,track.slice(0,1+(flight.intercept ? flight.closestTime : flight.duration)/flight.dt),gold+'ad',1.6);
    c.setLineDash([]);
    const index = Math.min(track.length-1,Math.floor(s.time/flight.dt));
    if (index) path(c,track.slice(0,index+1),gold,2.2);
    sun(c,cx,cy,r*.26);
    earth(c,...earthXY,r*.178);
    planet(c,...marsXY,r*.15,'mars');
    if (!s.playing) disc(c,...marsXY,ring,null,coral,1.5);
    if (s.time) {
      const [x,y,vx,vy] = samplePath(flight,s.time);
      const pos = position(Math.hypot(x,y)/AU,start+Math.atan2(y,x));
      craft(c,...pos,-start-Math.atan2(vy,vx),.82);
    }
    const success = s.finished && flight.intercept;
    if (success) {
      for (let i=0;i<12;i++) {
        const a = i*TAU/12;
        sparkle(c,marsXY[0]+24*Math.cos(a),marsXY[1]+24*Math.sin(a),i%2?3:5,i%2?gold:mint);
      }
    }
    if (s.time) label(c,(s.time/DAY).toFixed(1)+t(' 天',' d'),16,22,white,15,'left');
    else {
      label(c,theta.toFixed(1)+'°',16,22,mint,15,'left');
      label(c,t('目标 ','Aim ')+target.phase.toFixed(1)+'°',w-16,22,gold,15,'right');
    }
    const status = s.finished ? (success ? t('交会成功','Encounter') : t('错过','Missed')) :
      s.time ? t('飞行中','In flight') : Math.abs(phase-target.phase)<.15 ? t('已对齐','Aligned') : t('未对齐','Off target');
    const distance = success ? flight.closest : flight.distances[index];
    hint(s.playing ? t('横拖重选日期','Drag to change date') : t('拖动火星','Drag Mars'));
    result(status);
    if (s.finished && !closest.textContent)
      closest.textContent = t('最近距离 ','Closest pass ')+Math.round(flight.closest).toLocaleString('en')+' km';
    read(theta.toFixed(1)+'°',(s.time/DAY).toFixed(1)+t(' 天',' d'),(distance/AU).toFixed(3)+' AU',status);
  }
  return { draw, drag(x,y,start) {
    if (!view) return;
    const near = ([u,v],radius) => Math.hypot(x-u,y-v) <= radius;
    const onGoal = !s.time && near(view.goal,24);
    if (start) moveMars = !s.playing && (near(view.marsXY,view.ring+4) || onGoal);
    if (!moveMars) return date.scrub(x,view.cx*2,start);
    const angle = (Math.atan2(view.cy-y,x-view.cx)-view.start)/DEG;
    s.day = onGoal ? dayAtWindow : wrap(initialPhase-angle,360)/360*SYNODIC_DAYS;
    date.set(s.day);
    prepare();
  }, tick(dt) {
    if (!s.playing) return false;
    const end = flight.intercept ? flight.closestTime : flight.duration;
    s.time = Math.min(end,s.time+dt*DAY*40);
    if (s.time >= end) {
      s.finished = true;
      s.playing = false;
      sync();
    }
    return s.playing;
  }};
}
