import * as THREE from '../../shared/three/three.module.js';
import { TAU, DEG, DAY, clamp, transitAt, transitPeriod } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, choices, range, result, hint, overlay, player, instruments, banner } from '../ui.js';
import { unlock, effect } from '../audio.js';
import { random, disc, path, line, sun, label, mint, gold, steel, white, ink } from '../draw.js';
import { group, finish, luminous, mesh, orb, box, drum, strut, glow, texture, atmosphere, line3 } from '../space.js';

function photosphere(scene) {
  const star = group(scene);
  const rand = random(853);
  const surface = texture(1024,512,(c,w,h) => {
    c.fillStyle = '#ff962c';
    c.fillRect(0,0,w,h);
    // Layer turbulence at three scales and sprinkle smaller bright cells.
    for (const [n,r] of [[650,28],[6200,8],[46000,2.3]]) {
      for (let i=0;i<n;i++) {
        const x = rand()*w, y = rand()*h;
        const a = rand()*.55;
        disc(c,x,y,(.24+rand())*r,rand()<.72 ? 'rgba(255,233,126,'+a+')' : 'rgba(211,51,14,'+a+')');
      }
    }
    for (let i=0;i<50;i++) {
      const x = rand()*w, y = h*(.27+rand()*.48);
      disc(c,x,y,rand()*8,'#b83b1077');
      disc(c,x,y,rand()*4,'#84260eb0');
    }
  });
  const sphere = orb(star,1,new THREE.MeshBasicMaterial({map:surface}));
  const halo = glow(star,0xff6d1a,6.1,0,0,-.65);
  glow(star,0xff911f,3.96);
  glow(star,0xffcd71,2.65);
  atmosphere(star,1.009,0xff6219,2.4);
  const corona = group(star);
  for (let i=0;i<22;i++) {
    const a = rand()*TAU, points = [], size = .028+rand()**2*.15;
    for (let j=0;j<=25;j++) {
      const t = j/25;
      const angle = a+size*1.46*Math.sin((t-.5)*Math.PI), radius = .98+size*Math.sin(t*Math.PI);
      points.push([Math.cos(angle)*radius, Math.sin(angle)*radius, .12]);
    }
    line3(corona,points,i%2 ? 0xffc35c : 0xff6e1b,.77);
  }
  const sparks = new THREE.BufferGeometry();
  const points = Array.from({length:650},()=>{
    const a = rand()*TAU, r = 1+rand()**3*.29;
    return new THREE.Vector3(r*Math.cos(a),r*Math.sin(a),rand()*.24);
  });
  sparks.setFromPoints(points);
  corona.add(new THREE.Points(sparks,new THREE.PointsMaterial({
    size:1.5,sizeAttenuation:false,color:0xffbc6a,transparent:true,opacity:.65,
  })));
  return { star, animate(time) {
    sphere.rotation.y = time*.077;
    corona.rotation.z = -time*.046;
    corona.scale.setScalar(1+.013*Math.sin(time*2.2));
    halo.material.opacity = .8+.16*Math.sin(time*2.6);
  }};
}

function telescope(scene) {
  const scope = group(scene);
  const alloy = finish(0xd8e5f2,.64), white = finish(0xf7f6ed,.22), gold = finish(0xd5aa61,.59);
  const carbon = finish(0x182439,.45), glass = finish(0x113871,.5,.15);
  drum(scope,.56,.54,.58,gold,0,-.39,0,8);
  drum(scope,.54,.54,.19,carbon,0,-.77,0,8);
  drum(scope,.42,.46,.94,white,0,.3);
  for (const y of [-.12,.06,.69,.78]) drum(scope,.478,.478,.075,alloy,0,y);
  // The sunshield, baffled aperture and primary mirror face along local +Y.
  drum(scope,.61,.47,.45,gold,0,1);
  drum(scope,.57,.57,.035,carbon,0,1.24);
  drum(scope,.466,.466,.017,glass,0,1.264);
  for (const r of [.34,.48,.6])
    mesh(scope,new THREE.TorusGeometry(r,.019,8,48),alloy,0,1.273).rotation.x = Math.PI/2;
  for (let i=0;i<3;i++) {
    const a = TAU*i/3;
    strut(scope,[.5*Math.cos(a),1.28,.5*Math.sin(a)],[0,1.35,0],.025,carbon);
  }
  drum(scope,.11,.11,.06,carbon,0,1.35);
  const ping = glow(scope,0x65f3ff,1.6,0,1.51,.26);
  const cells = texture(192,384,(c,w,h) => {
    const g = c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#263452');
    g.addColorStop(.42,'#64819f');
    g.addColorStop(.6,'#345477');
    g.addColorStop(1,'#192841');
    c.fillStyle = g;
    c.fillRect(0,0,w,h);
    for (let i=0;i<=6;i++) line(c,i*w/6,0,i*w/6,h,'#b3defd',2);
    for (let i=0;i<=12;i++) line(c,0,i*h/12,w,i*h/12,'#b3defd',2);
  });
  const solar = finish(0xffffff,.15,.46,{map:cells,emissive:0x111e38});
  for (const side of [-1,1]) {
    box(scope,1,.09,.09,alloy,side*.76,-.42);
    const wing = group(scope,side*1.43,-.42);
    wing.rotation.x = -.53;
    box(wing,1.36,.93,.085,gold);
    box(wing,1.28,.85,.094,solar);
    for (const x of [-.43,0,.43]) box(wing,.024,.87,.108,alloy,x);
    box(wing,1.29,.02,.107,alloy);
    strut(scope,[side*.43,-.66,0],[side*.88,-.42,0],.033,gold);
    box(scope,.23,.36,.25,carbon,side*.32,-.39,.39);
    box(scope,.17,.08,.05,alloy,side*.32,-.39,.53);
  }
  strut(scope,[0,-.67,0],[0,-1.43,0],.047,alloy);
  orb(scope,.087,luminous(0x91f3fd),0,-1.45,0);
  const beam = mesh(scope,new THREE.CylinderGeometry(1.42,.38,1,48,1,true),
    new THREE.MeshBasicMaterial({color:0x87d6ff,transparent:true,opacity:.061,
      side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  return { scope,ping,beam };
}

function placement(w,h,sample) {
  const view = Math.min(w/h,1.35);
  // Fit both discs at the same scale. Leave room to the right for the
  // telescope and 51 px above the bottom of the discovery badge.
  const x = -1.2*view, y = 1.15;
  const r = Math.min(2.03*view, 3.14*view/(Math.abs(sample.x)+sample.k),
    (y+2.2-510/h)/Math.max(1,Math.abs(sample.y)+sample.k));
  return { x,y,r,view,px:x+sample.x*r,py:y+sample.y*r };
}

function buildTransit(scene,s,current) {
  const { star,animate } = photosphere(scene);
  const { scope,ping,beam } = telescope(scene);
  const planet = group(scene);
  const globe = orb(planet,1,finish(0x10223c,.13,.87));
  atmosphere(planet,1.012,0x5ee2ff,6);
  const orbit = line3(scene,Array.from({length:241},(_,i)=>[Math.sin(TAU*i/240),0,Math.cos(TAU*i/240)]),0x9cc9ff,.35,true);
  const screenUp = new THREE.Vector3(0,1,0);
  const mount = new THREE.Matrix4();
  return (w,h) => {
    const { sample,time,pulse } = current();
    const { x,y,r,view,px,py } = placement(w,h,sample);
    star.position.set(x,y,0);
    star.scale.setScalar(r);
    animate(time);
    orbit.position.copy(star.position);
    orbit.scale.setScalar(s.distance*r);
    orbit.rotation.x = -s.tilt*DEG;
    // Keep the guide line off the face of the emitting disc.
    orbit.material.opacity = Math.abs(sample.x)>1.55 ? .25 : .08;
    orbit.material.scale = s.distance*r;
    planet.position.set(px,py,sample.z*r);
    planet.scale.setScalar(sample.k*r);
    globe.material.color.set(sample.z>0 ? 0x071123 : 0x246891);
    scope.position.set(view*3.13,.9,-3.5);
    scope.scale.setScalar(view*.75);
    const toward = star.position.clone().sub(scope.position);
    const length = toward.length()/scope.scale.y-1.32;
    // Keep the arrays broadside to the viewer while tracking the star.
    const axis = toward.normalize();
    const normal = new THREE.Vector3().crossVectors(screenUp,axis).normalize();
    const wings = new THREE.Vector3().crossVectors(axis,normal);
    scope.quaternion.setFromRotationMatrix(mount.makeBasis(wings,axis,normal));
    scope.rotateY(.27+.06*Math.sin(time));
    beam.position.y = 1.32+length*.5;
    beam.scale.y = length;
    beam.material.opacity = .046+pulse*.08;
    ping.material.opacity = .22+pulse*.78;
    ping.scale.setScalar(1.2+pulse*2.8);
  };
}

function lightCurve() {
  const canvas = overlay('canvas','');
  canvas.id = 'curve';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',t('亮度曲线','Light curve'));
  const c = canvas.getContext('2d');
  return (s,sample) => {
    const { width:w,height:h } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio;
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
      c.setTransform(dpr,0,0,dpr,0,0);
    }
    c.clearRect(0,0,w,h);
    const left = 72, end = w-21, base = h*.44, amplitude = h*.42;
    label(c,t('亮度曲线','Light curve'),15,17,white,14,'left');
    label(c,'ΔF  '+(sample.depth*100).toFixed(3)+'%',w-15,17,gold,14,'right');
    label(c,'100.0%',left-9,base,steel,12,'right');
    label(c,(100-100*sample.k**2).toFixed(3)+'%',left-9,base+amplitude,steel,11,'right');
    for (let i=0;i<=10;i++) {
      const x = left+(end-left)*i/10;
      line(c,x,base-7,x,base+amplitude+6,'#779fca33');
    }
    for (const y of [base,base+amplitude/2,base+amplitude])
      line(c,left,y,end,y,'#769ccc55');
    const points = [];
    for (let i=0;i<=320;i++) {
      const ago = Math.PI*(1-i/320);
      const depth = ago > s.history ? 0 : transitAt(s.phase-ago,s.radius,s.distance,s.tilt).depth;
      points.push([left+(end-left)*i/320,base+amplitude*depth/sample.k**2]);
    }
    const color = sample.depth ? gold : mint;
    path(c,[...points,[end,base],[left,base]],null,0,color+'27');
    path(c,points,color,2.35);
    disc(c,...points.at(-1),8,color+'44');
    disc(c,...points.at(-1),3.4,white,color,1.5);
  };
}

function fallback(c,w,h,{ sample,pulse,time }) {
  const { x,y,r,px,py,view } = placement(w,h,sample);
  const k = h/10;
  const body = () => disc(c,w/2+px*k,h/2-py*k,sample.k*r*k,ink,mint,1);
  if (sample.z<0) body();
  sun(c,w/2+x*k,h/2-y*k,r*k,[255,169,66],time);
  if (sample.z>=0) body();
  const sx = w/2+3.1*view*k, sy = h*.41;
  line(c,sx,sy,w/2+(x+r)*k,h/2-y*k,'#b0dffe55',1.4);
  c.save();
  c.translate(sx,sy);
  c.rotate(.23);
  c.scale(k,k);
  for (const j of [-1,1]) {
    c.fillStyle = '#4a83d4';
    c.fillRect(-.25,j*.86-.43,.5,.86);
  }
  c.fillStyle = gold;
  c.fillRect(-.63,-.36,1.16,.72);
  disc(c,-.61,0,.32,ink,pulse ? gold : mint,.06);
  c.restore();
}

export function exoplanet(s) {
  if (!s.radius) Object.assign(s,{ radius:11.2,distance:5,tilt:3,playing:true });
  let time = 0, origin, width, frame;
  const brightness = t('亮度','Brightness'), period = t('周期','Period');
  const show = instruments([brightness,'%'],[period,t('天','d')]);
  const read = readings(brightness,'ΔF',t('行星半径','Planet radius'),period);
  const announce = banner(), plot = lightCurve();
  const sizes = choices([[1,t('地球','Earth')],[3.9,t('海王星','Neptune')],[11.2,t('热木星','Hot Jupiter')]],
    s.radius,v=>{ size.set(v); restart({radius:v}); },'presets triple');
  const size = range('radius',t('行星大小','Radius'),1,15,.1,s.radius,v=>v+' R⊕',v=>restart({radius:v}));
  const distance = range('distance',t('轨道距离','Orbit radius'),3.5,9,.1,s.distance,v=>v+' R★',v=>restart({distance:v}));
  const tilt = range('tilt',t('轨道倾角','Tilt'),-32,32,.5,s.tilt,v=>v+'°',v=>restart({tilt:v}));
  const play = player(s,unlock);
  controls(sizes,size,distance,tilt,play);
  hint(t('拖动看凌日','Drag through orbit'));

  function restart(settings) {
    if (settings) unlock();
    Object.assign(s,settings,{ history:0,pulse:0,dip:false });
    s.phase = -Math.asin(1.75/s.distance);
    if (settings) {
      s.playing = true;
      play.sync();
      sizes.select(s.radius);
    }
  }
  if (s.phase === undefined) restart();
  const discover = t('发现未知行星！','Exoplanet discovered!');
  return {
    scene:scene=>buildTransit(scene,s,()=>frame),
    draw:(c,w,h)=>fallback(c,w,h,frame),
    drag(x,y,start) {
      if (start) {
        unlock();
        origin = { x,y,phase:s.phase,tilt:s.tilt };
        s.playing = false;
        play.sync();
      }
      s.phase = origin.phase+(x-origin.x)/width*TAU;
      s.tilt = clamp(Math.round((origin.tilt+(origin.y-y)*60/width)*2)/2,-32,32);
      tilt.set(s.tilt);
      s.history = Math.PI;
      s.pulse = 0;
    },
    tick(dt) {
      width = document.querySelector('#stage').clientWidth;
      time += dt;
      const seconds = transitPeriod(s.distance);
      if (s.playing) {
        const delta = dt*TAU*3600/seconds;
        s.phase += delta;
        s.history = Math.min(Math.PI,s.history+delta);
      }
      const sample = transitAt(s.phase,s.radius,s.distance,s.tilt);
      const dipping = sample.depth > 0;
      if (dipping && !s.dip) {
        s.pulse = 1;
        effect('ping');
      } else s.pulse = Math.max(0,s.pulse-dt*.52);
      s.dip = dipping;
      frame = { sample,time,pulse:s.pulse };
      const value = dipping ? (sample.flux*100).toFixed(3) : '100.0';
      const days = (seconds/DAY).toFixed(2);
      show(value,days);
      read(value+'%',(sample.depth*100).toFixed(3)+'%',s.radius+' R⊕',days+t(' 天',' d'));
      announce(dipping || s.pulse ? '✦  '+discover : '');
      result(dipping ? t('凌日中','Transit') : Math.abs(s.distance*Math.sin(s.tilt*DEG))>=1+sample.k ?
        t('错过星盘','No transit') : t('观测中','Watching'));
      plot(s,sample);
      return s.playing || s.pulse>0;
    },
  };
}
