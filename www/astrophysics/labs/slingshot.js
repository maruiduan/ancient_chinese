import * as THREE from '../../shared/three/three.module.js';
import { TAU, DAY, clamp, assistFlight } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, button, choices, range, result, hint, instruments, banner, $ } from '../ui.js';
import { unlock, effect } from '../audio.js';
import { random, sun, disc, path, arrow, craft, radial, gold, mint, steel } from '../draw.js';
import { group, put, finish, luminous, mesh, orb, box, drum, strut, glow, texture, atmosphere, trail, line3 } from '../space.js';

const mix = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;
const rotation = Math.atan2(.6,.8);
const ringRadius = 2.19;
const presets = { jupiter:[10,36], saturn:[5,20], both:[10,36] };
const colors = { boost:0xffb542, brake:0x9888ff, neutral:0x62e5ff };

function bands(saturn) {
  return texture(1024,512,(c,w,h) => {
    const rand = random(saturn ? 471 : 39);
    const palette = saturn ? ['#b49b73','#d8c698','#ebe0c2','#edcb8f','#fbdfae','#f8eabf','#cbad7b'] :
      ['#8b7268','#cfc2a5','#e8c5ac','#985e42','#edb17b','#ffe3bb','#f7efdc','#da9062','#b96649','#f6e2be','#ba936f'];
    c.fillStyle = palette[0];
    c.fillRect(0,0,w,h);
    for (let j=0;j<h;j++) {
      const f = j/h;
      const band = Math.floor(Math.abs(f-.5)*palette.length*3.2);
      c.fillStyle = palette[(band+4)%palette.length];
      c.beginPath();
      for (let x=0;x<=w;x+=4) {
        const a = x/w*TAU;
        c.lineTo(x,j+Math.sin(a*5+f*38)*2+Math.sin(a*12+f*50)*1.2+rand());
      }
      c.lineTo(w,j+8);
      c.lineTo(0,j+8);
      c.fill();
      c.fillStyle = 'rgba(92,46,23,'+rand()*.24+')';
      c.fillRect(0,j,w,rand()*1.7);
    }
    for (let i=0;i<2400;i++) {
      c.fillStyle = i%2 ? '#fff9db40' : '#80422229';
      c.beginPath();
      c.ellipse(rand()*w,rand()*h,rand()*34,rand()*2,rand()*.16-.08,0,TAU);
      c.fill();
    }
    if (saturn) return;
    for (let i=0;i<17;i++) {
      c.beginPath();
      c.ellipse(731+i*.38,314,63-i*3.3,31-i*1.7,-.1,0,TAU);
      c.fillStyle = i<4 ? ['#e5ae89','#ffe6c4'][i%2] : ['#bf4828','#dd693c','#e78355'][i%3];
      c.fill();
    }
  });
}

function gasGiant(parent,saturn) {
  const system = group(parent);
  const globe = orb(system,1,finish(0xffffff,.03,.76,{map:bands(saturn)}));
  globe.scale.y = .94;
  atmosphere(system,1.009,0xe0c498,5).scale.y = .94;
  glow(system,0xf79b57,3.6,0,0,-.8).material.opacity = .32;
  system.rotation.z = saturn ? -.36 : -.13;
  if (saturn) {
    system.rotation.x = .39;
    for (const [a,b,color,alpha] of [
      [1.16,1.34,0x938570,.6],[1.35,1.51,0xe6d09a,.8],[1.52,1.72,0xf0debe,1],
      [1.73,1.8,0xb89669,.83],[1.88,2.04,0xead7ac,.9],[2.06,2.12,0xd5b98c,.7],
      [2.17,ringRadius,0xebd5b0,.64],
    ]) {
      const mat = new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:alpha});
      mesh(system,new THREE.RingGeometry(a,b,128),mat).rotation.x = Math.PI/2;
    }
  }
  return { system,globe };
}

function voyager(parent) {
  const probe = group(parent);
  const foil = finish(0xffbb39,.62,.28), titanium = finish(0xd2dfed,.55), black = finish(0x283547,.55);
  drum(probe,.43,.48,.56,foil,0,0,0,10);
  for (const y of [-.27,.27]) drum(probe,.49,.49,.06,black,0,y,0,10);
  for (let i=0;i<10;i++) {
    const a = i*TAU/10;
    box(probe,.22,.32,.057,foil,Math.sin(a)*.448,0,Math.cos(a)*.448).rotation.y = a;
  }
  // A lathed paraboloid and the three supports for its feed horn.
  const dish = group(probe,0,.38,0);
  dish.rotation.x = .8;
  const profile = Array.from({length:20},(_,i)=>new THREE.Vector2(i/22,(i/22)**2*.44));
  const porcelain = finish(0xfff6df,.18,.45,{side:THREE.DoubleSide});
  mesh(dish,new THREE.LatheGeometry(profile,48),porcelain);
  mesh(dish,new THREE.TorusGeometry(.864,.027,8,48),titanium,0,.33).rotation.x = Math.PI/2;
  for (let i=0;i<3;i++) {
    const a = TAU*i/3;
    strut(dish,[.77*Math.sin(a),.25,.77*Math.cos(a)],[0,.82,0],.024,black);
  }
  drum(dish,.095,.083,.16,foil,0,.82);
  const boom = group(probe,-.34,0,0);
  boom.rotation.z = 1.34;
  drum(boom,.043,.043,1.34,titanium,0,.6);
  for (let i=0;i<3;i++) {
    drum(boom,.14,.14,.23,black,0,.94+.27*i);
    drum(boom,.165,.165,.044,foil,0,.95+.27*i);
  }
  for (const side of [-1,1]) strut(probe,[.31,.18*side,0],[1.54,-.51,0],.026,titanium);
  box(probe,.36,.28,.34,foil,1.44,-.48);
  drum(probe,.11,.11,.17,black,1.46,-.66).rotation.x = Math.PI/2;
  glow(probe,0x61efff,.5,1.45,-.67,.24);
  return probe;
}

function pointer(parent,color) {
  const arrow = group(parent);
  const mat = luminous(color);
  drum(arrow,.022,.022,.86,mat,0,.43);
  drum(arrow,0,.11,.28,mat,0,.97);
  return arrow;
}

function solarPlane(scene) {
  const grid = new THREE.GridHelper(32,24,0x75b6ed,0x579dda);
  grid.material.transparent = true;
  grid.material.opacity = .12;
  grid.rotation.set(.64,.42,0);
  put(scene,grid,0,0,-12);
  for (let i=0;i<4;i++) {
    const r = 3.4+i*2.28;
    const ellipse = Array.from({length:181},(_,j)=>{
      const a = TAU*j/180;
      return [r*Math.cos(a),r*.55*Math.sin(a),-4];
    });
    const orbit = line3(scene,ellipse,0x7eaad8,.32);
    orbit.rotation.z = -.34;
    orbit.position.set(-4,1.55,0);
  }
  const sun = group(scene);
  orb(sun,.48,luminous(0xffedb9));
  glow(sun,0xff8c23,3.66);
  glow(sun,0xffca66,1.66,0,0,.13);
  return sun;
}

function buildFlyby(scene,s,current) {
  const star = solarPlane(scene);
  const jupiter = gasGiant(scene,false), saturn = gasGiant(scene,true);
  const probe = voyager(scene);
  const motion = pointer(scene,0x85f5df), aim = pointer(scene,0x80e4ff);
  const halo = glow(scene,0x63d7ff,1.88);
  const wake = trail(scene,512);
  const dots = new THREE.BufferGeometry();
  dots.setAttribute('position',new THREE.BufferAttribute(new Float32Array(180*3),3));
  const preview = put(scene,new THREE.Points(dots,new THREE.PointsMaterial({
    color:0xa6ecff,size:2.6,sizeAttenuation:false,transparent:true,opacity:.72,
  })));
  preview.frustumCulled = false;
  return (w,h) => {
    const { time,remoteSize,track,forecast,ship,near,other,r,unit,angle,mode,aimLength,velocity } = current(w,h);
    const first = s.target === 'saturn' ? saturn : jupiter;
    const second = first === saturn ? jupiter : saturn;
    star.position.set(-w/h*3.91,1.83,-3);
    star.scale.setScalar(unit);
    first.system.position.set(...near,0);
    second.system.position.set(...other,-1);
    first.system.scale.setScalar(r);
    second.system.scale.setScalar(remoteSize*unit);
    jupiter.globe.rotation.y = Math.PI-.22+.35*Math.sin(time*.31);
    saturn.globe.rotation.y = time*.08;
    motion.position.set(...velocity.origin,.2);
    motion.rotation.z = velocity.angle-Math.PI/2;
    motion.scale.setScalar(unit);
    probe.position.set(...ship,1.7);
    probe.rotation.set(-.22+.1*Math.sin(time),.3+.23*Math.sin(time*.8),angle-.8);
    probe.scale.setScalar((s.elapsed ? .38 : .58)*unit);
    halo.position.set(...ship,1.24);
    halo.material.color.set(colors[mode]);
    halo.material.opacity = mode === 'neutral' ? .36 : .78;
    aim.visible = preview.visible = !s.elapsed;
    if (aim.visible) {
      aim.position.set(ship[0]+.55*unit*Math.cos(angle),ship[1]+.55*unit*Math.sin(angle),1.5);
      aim.rotation.z = angle-Math.PI/2;
      aim.scale.set(unit,aimLength,unit);
      forecast.forEach(([x,y],i)=>dots.attributes.position.setXYZ(i,x,y,.12));
      dots.setDrawRange(0,forecast.length);
      dots.attributes.position.needsUpdate = true;
    }
    wake(track,.054);
  };
}

// Plot the close pass in a frame translating with the giant. Expand the
// inner part of the encounter so that the spacecraft clears the visible limb.
// On the two-planet route, zoom out into a common frame during the transfer.
function layout(s,flight,index,w,h,time) {
  const { path,scale } = flight, p = path[index];
  const unit = Math.min(w/h,1.24), scaleKm = 1e6*scale;
  const rotate = (x,y) => [.8*x-.6*y,.6*x+.8*y];
  const blend = (a,b,f) => [mix(a[0],b[0],f),mix(a[1],b[1],f)];
  const both = s.target === 'both';
  const outer = both ? 1-smooth(p.outer,4e6,180e6) : 0;
  const wide = both ? smooth(p.distance,5e6,110e6) : 0;
  const space = (x,y) => {
    const u = (x-path[0].planet[0])/6.6e8, v = y/6.6e8;
    return [clamp(6.4*(u-.5),-4,4)*unit,clamp(3.8*v-1.3,-3.4,3.4)*unit];
  };
  const r0 = (s.target === 'saturn' ? .8 : 1.27)*(1-.62*smooth(s.elapsed,0,1.6));
  const focus = [.43*unit-.83*smooth(s.elapsed,0,5),-.42+.75*smooth(s.elapsed,0,5)];
  const remote = [unit*3.23, -2.14+Math.sin(time*.31)*.2];
  const near = blend(blend(focus,space(...p.planet),wide),[-3.3*unit,-1.3],outer);
  const other = blend(blend(remote,space(...p.saturn),wide),focus,outer);
  const r = mix(r0,.5,wide)*unit;
  const remoteSize = mix(s.target === 'saturn' ? .76 : .62,.35,outer);
  const rings = remoteSize*ringRadius;
  // Follow the nearer giant during the handoff, clearing Saturn's rings.
  const [center,radius,planet] = both && p.outer < p.distance ?
    [other,rings*unit,p.saturn] : [near,r,p.planet];
  const direction = rotation+Math.atan2(planet[3],planet[2]);
  const velocity = { angle:direction, origin:[
    center[0]+(radius+.18)*Math.cos(direction),center[1]+(radius+.18)*Math.sin(direction),
  ] };
  // Frame Saturn at the probe's current range. Let earlier points extend
  // beyond the viewport instead of flattening the incoming tail at the rim.
  const saturnKm = Math.max(.55e6,p.outer/3.6);
  function project(sample) {
    function local(planet,distance,km,limb,limit=Infinity) {
      const d = distance/km;
      const length = Math.min(limit,d*.93+(limb+.16)*Math.max(0,1-d/5)**1.35)*unit;
      const [x,y] = rotate(sample.x-planet[0],sample.y-planet[1]);
      return [focus[0]+x/distance*length,focus[1]+y/distance*length*.81];
    }
    const inner = local(sample.planet,sample.distance,scaleKm,r0,4.38);
    if (!both) return inner;
    const next = local(sample.saturn,sample.outer,saturnKm,rings);
    return blend(blend(inner,space(sample.x,sample.y),wide),next,outer);
  }
  const speedChange = sample => sample.speed-s.speed;
  const tint = sample => sample.time < flight.encounter.time || Math.abs(speedChange(sample)) < .5 ?
    'neutral' : speedChange(sample)>0 ? 'boost' : 'brake';
  const track = [], forecast = [];
  if (s.elapsed) {
    for (let i=0;i<index;i+=Math.ceil(index/490))
      track.push([...project(path[i]),.33,colors[tint(path[i])]]);
    track.push([...project(p),.33,colors[tint(p)]]);
  } else {
    for (let i=0;i<path.length;i+=Math.ceil(path.length/145)) {
      if (path[i].distance > 5e6*scale) break;
      forecast.push(project(path[i]));
    }
  }
  return { time,remoteSize,track,forecast,ship:project(p),near,other,r,unit,velocity,
    angle:rotation+Math.atan2(p.vy,p.vx),mode:tint(p),aimLength:unit*s.speed/13 };
}

function fallback(c,w,h,frame,s) {
  const { ship,near,other,r,track,forecast,unit,angle,aimLength,remoteSize,velocity } = frame;
  const pixel = h/10;
  const pos = ([x,y])=>[w/2+x*pixel,h/2-y*pixel];
  sun(c,w*.109,h*.317,pixel*.45);
  for (const [p,radius,saturn] of [[near,r,s.target==='saturn'],[other,remoteSize*unit,s.target!=='saturn']]) {
    const [x,y] = pos(p), size = radius*pixel;
    disc(c,x,y,size,radial(c,x-size*.5,y-size*.5,size*1.6,'#fff7dc','#dca268','#664335'));
    if (saturn) {
      c.beginPath();
      c.ellipse(x,y,size*2,size*.53,.31,0,TAU);
      c.strokeStyle = gold;
      c.lineWidth = size*.21;
      c.stroke();
    } else disc(c,x+size*.2,y+size*.3,size*.17,'#b34725');
  }
  const [u,v] = pos(velocity.origin);
  arrow(c,u,v,u+Math.cos(velocity.angle)*unit*pixel,v-Math.sin(velocity.angle)*unit*pixel,mint,2);
  c.setLineDash([3,5]);
  path(c,forecast.map(pos),steel);
  c.setLineDash([]);
  for (let i=1;i<track.length;i++) path(c,[pos(track[i-1]),pos(track[i])],'#'+track[i][3].toString(16),3);
  const [x,y] = pos(ship);
  if (!s.elapsed) arrow(c,x,y,x+Math.cos(angle)*aimLength*pixel,y-Math.sin(angle)*aimLength*pixel,mint,2);
  craft(c,x,y,-angle,1.2);
}

export function slingshot(s) {
  if (!s.target) Object.assign(s,{ target:'jupiter',speed:21,angle:10,preset:'boost',elapsed:0 });
  const speedLabel = t('速度','Speed');
  const show = instruments([speedLabel,'km/s'],['Δv','km/s']);
  const badge = $('.instruments div:last-child');
  const announce = banner();
  const read = readings(speedLabel,'Δv',t('最近距离','Closest pass'),t('飞行时间','Flight time'));
  let flight, time = 0, index, duration, origin, unitPixels, sounded;
  const modes = choices([
    ['boost',t('加速弹弓','Speed boost'),'escape'],
    ['brake',t('减速捕获','Gravity brake'),'capture'],
    ['free',t('自由瞄准','Free aim'),'target'],
  ],s.preset,value=>{
    s.preset = value;
    reset();
    if (value !== 'free') launch();
  },'presets triple');
  const target = choices([['jupiter',t('木星','Jupiter')],['saturn',t('土星','Saturn')],['both',t('双星','Both')]],
    s.target,value=>{ s.target = value; reset(); },'targets triple');
  const angle = range('angle',t('发射角','Angle'),-25,75,.5,s.angle,v=>v+'°',value=>aim(value,s.speed));
  const speed = range('speed',t('初速','Speed'),10,36,.5,s.speed,v=>v.toFixed(1)+' km/s',value=>aim(s.angle,value));
  const fire = button('fire',t('发射','Launch'),launch,'fire','primary');
  controls(modes,target,angle,speed,fire);
  hint(t('拖动瞄准','Drag to aim'));

  function prepare() {
    flight = assistFlight(s);
    duration = s.target === 'both' ? 10 : 5.2;
    sounded = s.elapsed >= duration;
  }
  function reset() {
    s.elapsed = 0;
    if (s.preset !== 'free') {
      s.angle = presets[s.target][s.preset === 'boost' ? 0 : 1];
      s.speed = 21;
    }
    speed.set(s.speed);
    angle.set(s.angle);
    prepare();
  }
  function aim(a,v) {
    s.preset = 'free';
    modes.select('free');
    s.angle = clamp(Math.round(2*a)/2,-25,75);
    s.speed = clamp(Math.round(2*v)/2,10,36);
    reset();
  }
  function launch() {
    unlock();
    effect('snap');
    sounded = false;
    s.elapsed = .001;
  }
  function current(w,h) {
    unitPixels = Math.min(w,h*1.24)/10;
    return layout(s,flight,index,w,h,time);
  }
  prepare();
  return {
    scene:scene=>buildFlyby(scene,s,current),
    draw:(c,w,h)=>fallback(c,w,h,current(w,h),s),
    drag(x,y,start) {
      if (start) origin = {x,y,angle:s.angle,speed:s.speed};
      else aim(origin.angle+(origin.y-y)*12/unitPixels,origin.speed+(x-origin.x)*4/unitPixels);
    },
    tick(dt) {
      time += dt;
      if (s.elapsed) s.elapsed = Math.min(s.elapsed+dt,duration);
      const { path,encounter,impact,closest } = flight;
      index = Math.floor(s.elapsed/duration*(path.length-1));
      const p = path[index], diff = p.speed-s.speed;
      const delta = Math.abs(diff) < .05 ? '0.0' : (diff > 0 ? '+' : '')+diff.toFixed(1);
      const finished = s.elapsed === duration;
      const outcome = impact ? t('撞上行星','Impact') : Math.abs(diff)<.5 ?
        t('擦肩而过','Flyby') : diff > 0 ? t('加速成功','Speed boost') : t('减速成功','Gravity brake');
      if (finished && !sounded && !impact && Math.abs(diff)>=.5) {
        effect(diff > 0 ? 'boost' : 'brake');
        sounded = true;
      }
      badge.className = p.time <= encounter.time || Math.abs(diff)<.5 ? '' : diff>0 ? 'boost' : 'brake';
      announce(finished ? (impact ? '' : '✦  ')+outcome : '',diff<0 || impact ? 'cool' : '');
      result(finished ? outcome : !s.elapsed ? t('已瞄准','Aimed') : t('飞行中','In flight'));
      show(p.speed.toFixed(1),delta);
      read(p.speed.toFixed(1)+' km/s',delta+' km/s',Math.round(closest)+' km',(p.time/DAY).toFixed(2)+t(' 天',' d'));
      return !finished;
    },
  };
}
