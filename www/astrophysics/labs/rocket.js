import * as THREE from '../../shared/three/three.module.js';
import { TAU, EARTH_RADIUS, clamp, rocketPresets, rocketFlight, gravityStep } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, button, choices, range, result, hint, overlay, element, instruments, banner } from '../ui.js';
import { unlock, rumble, effect } from '../audio.js';
import { random, earthMap, earth, path, disc, line, gold, white, coral } from '../draw.js';
import { group, finish, luminous, mesh, orb, box, drum, strut, glow, atmosphere, trail, texture } from '../space.js';

const mix = THREE.MathUtils.lerp;
const ease = THREE.MathUtils.smoothstep;
const heights = [2.45,1.54,1.12];
const altitude = ([x,y]) => Math.max(0,Math.hypot(x,y)-EARTH_RADIUS);

function launchSite(root,metal,ivory,red,amber) {
  const site = group(root);
  const concrete = finish(0x738095), charcoal = finish(0x233449);
  // A sand spit, a concrete apron, the flame trench and a raised service deck.
  for (const [y,r,mat] of [[-.45,3.6,finish(0xd4b47e)],[-.39,3.46,finish(0x508672)],[-.32,2.45,concrete]]) {
    const shore = drum(site,r,r*1.05,.2,mat,-.5,y,0,10);
    shore.scale.z = .66;
    shore.rotation.y = .1;
  }
  drum(site,1.57,1.68,.22,charcoal,0,-.14);
  drum(site,1.52,1.52,.08,metal,0,-.02);
  drum(site,1.25,1.25,.03,charcoal,0,.028);
  for (let i=0;i<24;i++) {
    const a = TAU*i/24;
    box(site,.25,.05,.075,i%3 ? ivory : amber,1.36*Math.sin(a),.03,1.36*Math.cos(a)).rotation.y = a;
  }
  const tower = group(site,-1.62,0,-.35);
  for (const x of [-.31,.31]) for (const z of [-.26,.26])
    box(tower,.07,4.54,.07,red,x,2.27,z);
  for (let i=0;i<6;i++) {
    const y = i*.73;
    box(tower,.74,.085,.66,i%2 ? ivory : metal,0,y,0);
    for (const side of [-1,1]) {
      strut(tower,[-.31*side,y,.26],[.31*side,y+.73,.26],.025,red);
      strut(tower,[.31,y,.26*side],[.31,y+.73,-.26*side],.024,ivory);
    }
  }
  box(tower,.86,.23,.76,red,0,4.47,0);
  strut(tower,[0,4.5,0],[0,5.23,0],.024,ivory);
  orb(tower,.052,amber,0,5.23);
  glow(tower,0xff5321,.56,0,5.23);
  const arms = group(tower,.3,0,0);
  for (const y of [1.35,3.05,4.27]) {
    box(arms,.96,.125,.22,ivory,.48,y);
    strut(arms,[0,y-.36,0],[.85,y,0],.038,red);
  }
  for (let i=0;i<3;i++) {
    const x = 1.67+i*.43;
    drum(site,.16,.16,.62,ivory,x,.07,-.48);
    orb(site,.16,metal,x,.38,-.48);
    drum(site,.165,.165,.09,red,x,.21,-.48);
  }
  return { site,arms };
}

function launcher(scene) {
  const white = finish(0xf6f6eb,.18), alloy = finish(0xb4c7d9,.65,.24);
  const dark = finish(0x343d46,.65), red = finish(0xa44432,.24,.49);
  const gold = finish(0xcd9755,.56), amber = luminous(0xffb455);
  const site = launchSite(scene,alloy,white,red,amber);
  const boosters = [];
  const parts = heights.map((h,i) => {
    const stage = group(scene);
    const r = [.43,.386,.334][i];
    drum(stage,r*.63,r*.81,.27,dark,0,.15);
    drum(stage,r*.78,r*.83,.053,alloy,0,.06);
    drum(stage,r,r,h-.42,i === 2 ? gold : white,0,h/2+.06);
    drum(stage,r+.012,r+.012,.15,i===1 ? red : dark,0,.29);
    for (const y of [.4,h-.29,h-.12]) drum(stage,r+.01,r+.01,.047,alloy,0,y);
    drum(stage,r*.9,r,.14,alloy,0,h-.07);
    drum(stage,r+.005,r+.005,.11,i===1 ? dark : red,0,h-.22);
    for (const side of [-1,1]) {
      box(stage,.05,h-.72,.045,alloy,side*r*.7,h/2,r*.68);
      if (i) continue;
      const booster = group(scene);
      boosters.push(booster);
      drum(booster,.178,.178,1.64,white,0,1.07);
      drum(booster,.025,.18,.48,red,0,2.13);
      drum(booster,.185,.185,.21,red,0,.48);
      drum(booster,.105,.16,.25,dark,0,.13);
      for (const y of [.25,1.78]) drum(booster,.184,.184,.095,alloy,0,y);
      const shape = new THREE.Shape();
      shape.moveTo(0,.23);
      shape.lineTo(.4*side,.09);
      shape.lineTo(.4*side,.36);
      shape.lineTo(0,1.03);
      mesh(booster,new THREE.ExtrudeGeometry(shape,{depth:.065,bevelSize:.018,bevelThickness:.02,bevelSegments:1}),red);
    }
    // The service panels and windows face the visitor on the pad.
    if (!i) {
      const panel = box(stage,.26,.75,.04,red,0,1.36,r);
      for (const y of [-.18,0,.18]) box(panel,.19,.074,.035,white,0,y,.032);
    }
    return stage;
  });
  const capsule = group(scene);
  drum(capsule,.374,.36,.19,dark,0,.09);
  drum(capsule,.38,.38,.2,gold,0,.28);
  const profile = [[.38,.36],[.379,.68],[.326,.91],[.228,1.14],[.112,1.31],[0,1.39]];
  mesh(capsule,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),40),white);
  drum(capsule,.1,.2,.16,red,0,1.23);
  for (const a of [-.82,0,.82]) {
    const port = group(capsule,Math.sin(a)*.35,.68,Math.cos(a)*.35);
    port.rotation.y = a;
    orb(port,.127,dark).scale.z = .48;
    orb(port,.088,luminous(0x84efff),0,0,.035).scale.z = .48;
  }
  glow(capsule,0x33dfff,.73,0,.69,.43);
  const flame = group(scene);
  for (const x of [0,-.625,.625]) {
    const jet = group(flame,x);
    if (x) jet.scale.setScalar(.52);
    drum(jet,.28,0,1.98,luminous(0xff7323),0,-.98);
    drum(jet,.235,.01,1.4,luminous(0xffefb5),0,-.65,.09);
    glow(jet,0xff7022,2.75,0,-.75,.29);
    glow(jet,0x89efff,.78,0,-.07,.26);
  }
  return { ...site,parts,boosters,capsule,flame };
}

function planet(scene) {
  const globe = group(scene);
  const map = new THREE.CanvasTexture(earthMap());
  map.colorSpace = THREE.SRGBColorSpace;
  const world = orb(globe,1,finish(0x88c8ee,.14,.4,{map}));
  world.rotation.set(1.12,-1.5,-.46);
  const air = texture(512,512,c => {
    const rim = c.createRadialGradient(256,256,224,256,256,256);
    rim.addColorStop(0,'#83e8ff');
    rim.addColorStop(.16,'#2596ff94');
    rim.addColorStop(.54,'#165cd242');
    rim.addColorStop(1,'#15418e00');
    c.fillStyle = rim;
    c.fillRect(0,0,512,512);
  });
  mesh(globe,new THREE.PlaneGeometry(512/224,512/224),new THREE.MeshBasicMaterial({
    map:air,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  }),0,0,-1.1);
  atmosphere(globe,1.004,0x2f9fff,6);
  atmosphere(globe,1.014,0x196ce0,12);
  const clouds = group(scene);
  const rand = random(64);
  const mist = finish(0xc5e3ff,.02,.86);
  for (let i=0;i<12;i++) {
    const x = (i%2 ? 1 : -1)*(2.7+rand()*5);
    const cloud = group(clouds,x,.45+rand()*1.55,-1-rand()*4);
    for (let j=0;j<6;j++) {
      const puff = mesh(cloud,new THREE.IcosahedronGeometry(.24+.32*rand(),1),mist,j*.41-.85,rand()*.22,0);
      puff.scale.set(1.5,.68,1);
    }
  }
  return { globe,world,clouds };
}

function buildRocket(scene,s,current) {
  const { globe,world,clouds } = planet(scene);
  const { site,arms,parts,boosters,capsule,flame } = launcher(scene);
  const wake = trail(scene,512);
  const smoke = group(scene);
  const rand = random(371);
  for (let i=0;i<24;i++) {
    const puff = mesh(smoke,new THREE.IcosahedronGeometry(1,1),finish(0xe4eaff,0,1,{transparent:true,depthWrite:false}));
    puff.userData = { phase:rand(), a:rand()*TAU };
  }
  const forward = new THREE.Vector3();
  const side = new THREE.Vector3();
  return (w,h) => {
    const { flight, sample, index, coast, height, time } = current();
    const scale = Math.min(1,w/h);
    const [x,y] = sample.state;
    const climb = ease(height,0,27);
    const far = ease(coast,0,.18);
    const shrink = 1-ease(s.elapsed,0,1)*.36;
    const size = scale*shrink*(1-.43*far);
    const R = EARTH_RADIUS;
    // A low gravity turn can carry the whole stack well past the tower.
    // Pan with it and keep the horizon above the instruments on impact.
    const downrange = ease(x,0,20)*(1-climb);
    const localY = -2.82-1.5*climb+1.7*downrange;
    const vehicleY = -2.19+climb*1.87+1.7*downrange;
    const orbitalRadius = Math.min(3.04,3.48/(1+height/R))*scale;
    const radius = mix(16,orbitalRadius,far);
    const longitude = Math.atan2(x,y);
    const spin = mix(-longitude,s.yaw,far);
    const angle = longitude+spin;
    const lift = km => km/R + .12*ease(km,0,185);
    const orbit = orbitalRadius*(1+lift(height));
    // Interpolate the vehicle's screen position first. A camera centred on
    // Earth too early would pan past the capsule during the gravity turn.
    const base = new THREE.Vector3(mix(.17-2*downrange*scale,orbit*Math.sin(angle),far),
      mix(vehicleY,orbit*Math.cos(angle)-.15,far),2.58);
    const offsetR = mix(vehicleY-localY,orbitalRadius*lift(height),far);
    globe.position.set(base.x-(radius+offsetR)*Math.sin(angle),base.y-(radius+offsetR)*Math.cos(angle),0);
    globe.scale.setScalar(radius);
    world.rotation.y = -1.5+s.yaw*.4+sample.time*.00006;
    world.rotation.z = -.46-spin;
    clouds.position.set(Math.sin(time*.18)*.24,localY-4*ease(height,40,95),0);
    clouds.visible = far < .05;
    site.position.set(.17-.55*x,localY+.63-5*ease(height,0,48),2.5);
    site.rotation.set(.32,s.yaw,0,'XYZ');
    site.scale.setScalar(scale);
    site.visible = !far && height < 48;
    arms.rotation.y = ease(s.elapsed,0,.6)*1.78;
    const project = state => {
      const km = altitude(state), a = Math.atan2(state[0],state[1])+spin;
      const r = radius+mix((vehicleY-localY)*clamp(km/Math.max(1,height),0,1),orbitalRadius*lift(km),far);
      return [globe.position.x+r*Math.sin(a),globe.position.y+r*Math.cos(a),1];
    };
    const tilt = sample.angle+(coast ? spin : 0);
    forward.set(Math.sin(tilt),Math.cos(tilt),0);
    function seat(piece,offset) {
      piece.position.copy(base).addScaledVector(forward,offset*size);
      piece.rotation.set(.07*(1-far),s.yaw,-tilt,'ZXY');
      piece.scale.setScalar(size);
    }
    side.set(Math.cos(tilt),-Math.sin(tilt),0);
    // As the vehicle gets shorter, ease the camera up the remaining stack.
    // Keep both halves at the same attachment point on the release frame.
    const since = event => Math.max(0,s.elapsed-event.time/flight.path[flight.burnout].time*s.burnSeconds);
    for (const [i,event] of flight.separations.entries()) {
      if (i < sample.stage) base.addScaledVector(forward,heights[i]*size*(1-ease(since(event),0,.64)));
    }
    // Free flight starts with the velocity at cutoff. Magnify the spring
    // impulses and the ballistic drop in the close-up of each separation.
    function separate(piece,event,direction) {
      const age = since(event);
      piece.visible = age < 1.48;
      if (!piece.visible) return;
      const seconds = Math.max(0,age)*10;
      const [x,y,vx,vy] = event.state;
      const [u,v] = gravityStep(event.state,seconds);
      piece.position.x += u-x-vx*seconds;
      piece.position.y += v-y-vy*seconds;
      piece.position.addScaledVector(side,direction*age*1.86);
      piece.position.addScaledVector(forward,-age*(1.5+age*.9));
      piece.rotation.z += age*direction*2.7;
      piece.rotation.x += age*3;
      piece.scale.multiplyScalar(Math.max(.02,1-age*.64));
    }
    for (const [i,booster] of boosters.entries()) {
      const direction = i ? 1 : -1;
      booster.visible = true;
      seat(booster,sample.stage ? -heights[0] : 0);
      booster.translateX(.625*direction*size);
      if (sample.stage) separate(booster,flight.separations[0],direction);
    }
    let offset = 0;
    for (const [i,stage] of parts.entries()) {
      stage.visible = i < s.stages;
      if (!stage.visible) continue;
      if (i < sample.stage) {
        seat(stage,-heights[i]);
        separate(stage,flight.separations[i],i%2 ? .7 : -.28);
      } else {
        seat(stage,offset);
        offset += heights[i];
      }
    }
    seat(capsule,offset+s.snap*.76);
    flame.visible = s.elapsed > 0 && index < flight.burnout;
    seat(flame,0);
    flame.scale.y *= .84+.15*Math.sin(time*53);
    for (const jet of flame.children) jet.visible = !jet.position.x || !sample.stage;
    smoke.visible = flame.visible && height < 44;
    if (smoke.visible) for (const puff of smoke.children) {
      const { phase,a } = puff.userData, f = (time*.87+phase)%1;
      puff.position.set(base.x+Math.sin(a)*f*2,base.y-1.3-f*1.7,base.z+Math.cos(a)*f);
      puff.scale.setScalar(f*.71);
      puff.material.opacity = (1-f)*.72;
    }
    const samples = [];
    if (far) {
      const step = Math.ceil(index/490);
      for (let j=0;j<index;j+=step) samples.push([...project(flight.path[j].state),j<flight.burnout ? 0xffb653 : 0x6feaff]);
      samples.push([base.x,base.y,1,0xfffce2]);
    }
    wake(samples);
  };
}

function fallback(c,w,h,s,frame) {
  const { sample,height,coast,flight,index } = frame;
  const unit = Math.min(w,h)/10;
  if (coast > 0) {
    const r = Math.min(.29, .36/(1+height/EARTH_RADIUS))*Math.min(w,h);
    earth(c,w/2,h/2,r);
    const points = flight.path.slice(0,index+1).map(({state:[x,y]}) => {
      const a = Math.atan2(x,y)+s.yaw;
      const d = r*Math.hypot(x,y)/EARTH_RADIUS;
      return [w/2+Math.sin(a)*d,h/2-Math.cos(a)*d];
    });
    path(c,points,gold,2);
    disc(c,...points.at(-1),6,white,coral,2);
    return;
  }
  const climb = ease(height,0,20), downrange = ease(sample.state[0],0,20)*(1-climb);
  const pad = h*(.77-.2*downrange), site = w/2-sample.state[0]*.55*unit;
  earth(c,w/2,pad+unit*10,unit*10,true,s.yaw*57);
  line(c,site-unit*2,pad,site+unit*2,pad,white,4);
  line(c,site-unit*1.6,pad,site-unit*1.6,pad-4*unit,coral,6);
  c.save();
  c.translate(w/2-2*unit*downrange,pad-unit*2*climb);
  c.rotate(sample.angle);
  const size = unit*.9*(1-ease(s.elapsed,0,1)*.36);
  c.scale(size,size);
  if (s.elapsed && index < flight.burnout) path(c,[[-.3,0],[0,1.5],[.3,0]],null,0,gold);
  for (let i=sample.stage;i<s.stages;i++) {
    c.fillStyle = white;
    c.fillRect(-.4,-heights[i],.8,heights[i]);
    c.fillStyle = coral;
    c.fillRect(-.4,-.27,.8,.23);
    c.translate(0,-heights[i]);
  }
  path(c,[[-.4,0],[0,-1.34],[.4,0]],null,0,white);
  c.restore();
}

export function rocket(s) {
  if (!s.stages) Object.assign(s,rocketPresets.orbit,{ preset:'orbit',yaw:.18,snap:0,elapsed:0 });
  let flight, frame, time = 0, lastStage, origin;
  const speedLabel = t('速度','Speed'), heightLabel = t('高度','Altitude');
  const status = {
    fall:t('返回地面','Touchdown'), orbit:t('成功入轨','In orbit'), escape:t('逃逸深空','Escaped'),
  };
  const show = instruments([speedLabel,'km/s'],[heightLabel,'km']);
  const read = readings(speedLabel,heightLabel,t('质量','Mass'),t('飞行时间','Flight time'));
  const dial = overlay('div','speedometer');
  const bar = element('progress'), scale = element('div');
  bar.setAttribute('aria-label',speedLabel);
  bar.max = 15;
  scale.append(bar,element('span','',t('7.9 环绕','7.9 Orbit')),element('span','',t('11.2 逃逸','11.2 Escape')));
  scale.children[1].title = t('第一宇宙速度','Circular speed');
  scale.children[2].title = t('第二宇宙速度','Escape speed');
  dial.append(scale);
  const announce = banner();
  const stages = choices([1,2,3].map(n=>[n,t(n+' 级',n+(n===1 ? ' stage' : ' stages'))]),s.stages,n=>{
    unlock();
    effect('snap');
    s.snap = 1;
    change({stages:n});
  },'triple stages');
  const fuel = range('fuel',t('燃料','Fuel'),25,100,1,s.fuel,v=>v+'%',v=>change({fuel:v}));
  const pitch = range('pitch',t('发射倾角','Pitch'),0,18,.5,s.pitch,v=>v+'°',v=>change({pitch:v}));
  const presets = choices([
    ['fall',t('抛物坠落','Fall'),'fall'],
    ['orbit',t('7.9 环绕轨道','7.9 Orbit'),'circle'],
    ['escape',t('11.2 逃逸深空','11.2 Escape'),'escape'],
  ],s.preset,key=>{ change(rocketPresets[key],key); launch(); },'triple presets');
  const fire = button('fire',t('发射','Launch'),launch,'fire','primary');
  controls(presets,stages,fuel,pitch,fire);
  hint(t('拖动旋转','Drag to rotate'));

  function prepare() {
    flight = rocketFlight(s);
    s.burnSeconds = 1.4+s.stages*1.27;
    lastStage = undefined;
  }
  function change(settings,preset = '') {
    Object.assign(s,settings,{elapsed:0,preset});
    fuel.set(s.fuel);
    pitch.set(s.pitch);
    stages.select(s.stages);
    presets.select(preset);
    rumble(false);
    prepare();
  }
  function launch() {
    unlock();
    s.elapsed = .001;
    s.snap = 0;
    lastStage = 0;
    rumble(true);
  }
  prepare();

  function tick(dt) {
    time += dt;
    s.snap = Math.max(0,s.snap-dt*3.4);
    const { path,burnout,kind } = flight;
    const coastSeconds = burnout === path.length-1 ? 0 : kind === 'orbit' ? 7 : 3.8;
    const duration = s.burnSeconds+coastSeconds;
    if (s.elapsed) s.elapsed = Math.min(duration,s.elapsed+dt);
    const coast = coastSeconds ? clamp((s.elapsed-s.burnSeconds)/coastSeconds,0,1) : 0;
    const index = s.elapsed < s.burnSeconds ? Math.floor(s.elapsed/s.burnSeconds*burnout) :
      burnout+Math.round(coast*(path.length-1-burnout));
    const sample = path[index], height = altitude(sample.state);
    frame = { flight,sample,index,coast,height,time };
    const speed = Math.hypot(...sample.state.slice(2));
    const alt = height.toFixed(height < 100 ? 1 : 0);
    const flying = s.elapsed > 0 && index < burnout;
    const success = !flying && s.elapsed && kind !== 'fall';
    const landed = kind === 'fall' && (coast === 1 || index === path.length-1);
    rumble(flying);
    if (lastStage !== undefined && lastStage < sample.stage) {
      effect('pop');
      if (success) effect('boost');
    }
    lastStage = sample.stage;
    show(speed.toFixed(2),alt);
    bar.value = speed;
    bar.setAttribute('aria-valuetext',speed.toFixed(2)+' km/s');
    read(speed.toFixed(2)+' km/s',alt+' km',Math.round(sample.mass)+' kg',Math.round(sample.time)+' s');
    const outcome = success || landed ? status[kind] : '';
    announce(outcome ? (success ? '✦  ' : '')+outcome : '',landed ? 'cool' : '');
    result(outcome || (!s.elapsed ? t('准备就绪','Ready') : flying ?
      t('第 '+(sample.stage+1)+' 级','Stage '+(sample.stage+1)) : t('滑行','Coasting')));
    return s.snap > 0 || (s.elapsed > 0 && s.elapsed < duration);
  }
  return { tick, scene:scene=>buildRocket(scene,s,()=>frame), draw:(c,w,h)=>fallback(c,w,h,s,frame),
    drag(x,y,start) {
      if (start) origin = [x,s.yaw];
      s.yaw = origin[1]+(x-origin[0])*.012;
    },
  };
}
