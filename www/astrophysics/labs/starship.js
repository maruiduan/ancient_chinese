import * as THREE from '../../shared/three/three.module.js';
import { mergeGeometries } from '../../shared/three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, button, choices, range, result, hint, row, player, element, svgElement } from '../ui.js';
import { random, line, path } from '../draw.js';
import { group, finish, luminous, mesh, box, drum, strut, texture } from '../space.js';

// Flight 5, October 13, 2024. The original 50 m ship and 71 m booster,
// not the longer vehicles from later flights. Lengths rounded to metres.
// https://www.spacex.com/launches/starship-flight-5/
// https://www.faa.gov/media/94346 (Table 2, 2022 PEA dimensions only)
// https://www.spacevoyaging.com/news/2024/10/13/starship-completes-its-fifth-test-flight-demonstrating-booster-catch/
// https://www.imeche.org/news/news-article/how-to-catch-a-rocket-the-engineering-behind-our-generation-s-man-on-the-moon-moment
export const title = ['星舰与超重型助推器','Starship & Super Heavy'];
export const explanation = [
  ['2024 年 10 月 13 日，SpaceX 第五次试飞。起飞约 2 分 40 秒，助推器的 33 台发动机只留中间 3 台工作。星舰的 6 台发动机先点火，热气从两级之间的开孔喷出，接着两级分开。这叫热分离。',
    'On October 13, 2024, about 2 min 40 s into SpaceX’s Flight 5, only 3 of the booster’s 33 engines remained lit. All 6 ship engines fired while the stages were still together. Exhaust escaped through vents between them. This is hot staging.'],
  ['超重型助推器掉头飞回，途中抛掉分离环。起飞约 7 分钟后，塔上的两只“筷子”第一次托住了它。近看栅格翼下的小凸耳，重量靠它们传到机械臂上。星舰继续飞行，后来溅落在印度洋。三个片段放慢了关键动作，塔架和运动轨迹为示意。',
    'Super Heavy turned back, shed the vented ring and was caught for the first time about 7 minutes after launch. Look below the grid fins. Small fittings rest on the tower arms and bear the weight. The ship flew on and splashed down in the Indian Ocean. These three scenes slow down key motions and simplify the tower and paths.'],
];

const smooth = THREE.MathUtils.smoothstep;
const pad = 18, pin = 63, catchLevel = 89, ring = 68;
const sides = [-1,1];

// Each chapter has its own reversible motion control. Coordinates use metres.
// The arms support the fittings from below rather than squeezing the tank.
export function starshipPose(chapter, p) {
  const move = (a,b) => smooth(p,a,b);
  if (chapter === 0) {
    const space = 18*(1-move(0,50));
    const lift = 145*move(72,125);
    return {
      x:0, y:pad+lift, tilt:0, gap:space, ship:true, ring:true,
      armY:pad+71+space+31-25*move(62,85), open:move(50,65),
      boosterEngines:p >= 70 ? 33 : 0, shipEngines:0, exhaust:0,
      focusY:78+lift, focusX:-9*(1-move(72,100)), span:175,
    };
  }
  if (chapter === 1) {
    // Frame the vented interstage, then pull back for the booster flip.
    const tilt = -1.04, gap = 134*move(36,88);
    const shipX = -(71+gap)*Math.sin(tilt), shipY = (71+gap)*Math.cos(tilt);
    const turn = move(53,98), angle = tilt+2.45*turn;
    return {
      x:35*(Math.sin(angle)-Math.sin(tilt)), y:35*(Math.cos(tilt)-Math.cos(angle)),
      tilt:angle, gap, ship:true, ring:true, shipX, shipY, shipTilt:tilt,
      armY:0, open:1, boosterEngines:p < 12 ? 33 : p < 70 ? 3 : 13,
      shipEngines:p >= 24 ? 6 : 0, exhaust:move(23,26)*(1-move(38,47)),
      focusX:-(61-26*turn)*Math.sin(tilt), focusY:(61-26*turn)*Math.cos(tilt), span:124,
    };
  }
  const descend = 42*(1-move(-15,63))+4*(1-move(77,96));
  return {
    x:12+22*(1-move(3,68)), y:catchLevel-pin+descend,
    tilt:.075*Math.sin(p*.095)*(1-move(30,68)), ship:false, ring:false,
    armY:catchLevel, open:1-move(46,82),
    boosterEngines:p < 96 ? 3 : 0, shipEngines:0, exhaust:0,
    focusX:2, focusY:62+descend*.7, span:110,
  };
}

// One draw call per material for the repeating trusses, pipes and grid fins.
function weld(part) {
  const sets = new Map();
  part.updateMatrixWorld();
  const origin = part.matrixWorld.clone().invert();
  part.traverse(child => {
    if (!child.isMesh) return;
    const g = child.geometry;
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(origin,child.matrixWorld));
    if (!sets.has(child.material)) sets.set(child.material,[]);
    sets.get(child.material).push(g);
  });
  part.clear();
  for (const [mat,geometries] of sets) mesh(part,mergeGeometries(geometries),mat);
}

function shell(root,height,radius,y,heatShield = false) {
  // Rolled steel courses, welds and the dark ceramic tiles on the windward side.
  const map = texture(512,1024,(c,w,h) => {
    const rnd = random(59);
    const step = h/Math.round(height/1.8);
    for (let j=0;j<h;j+=step) {
      c.fillStyle = ['#d5d9db','#c0cad1','#bec9d2','#d0d6da'][Math.floor(rnd()*4)];
      c.fillRect(0,j,w,step+1);
      c.fillStyle = '#30415280';
      c.fillRect(0,j,w,1.6);
      c.fillStyle = '#ffffffb0';
      c.fillRect(0,j+2,w,1);
      for (let i=0;i<w;i+=4) {
        c.fillStyle = rnd()>.5 ? '#3444550e' : '#ffffff20';
        c.fillRect(i,j,4,step);
      }
    }
    if (heatShield) {
      c.fillStyle = '#19212a';
      c.fillRect(w*.5,0,w*.5,h);
      for (let j=0;j<h;j+=7) for (let i=256;i<w;i+=8) {
        c.fillStyle = rnd()>.75 ? '#292e36' : '#313943';
        c.fillRect(i+j%2*4,j,7,6);
      }
    }
  });
  const mat = finish(0xffffff,.33,.31,{map});
  if (heatShield) {
    const points = [[radius,0],[radius,32],[4.4,35],[4.05,39],[3.4,43],[2.25,47],[1.14,49],[.52,49.8],[0,50]];
    const g = new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),64);
    const {position,uv} = g.attributes;
    for (let i=0;i<position.count;i++) uv.setY(i,position.getY(i)/height);
    mesh(root,g,mat,0,y);
  } else drum(root,radius,radius,height,mat,0,y+height/2,0,64);
}

// [count, distance from axis, nozzle radius] for each concentric ring.
// The same layout drives the model and the two views from below.
const shipRanks = [[3,1,.64],[3,2.85,1.12]];
const boosterRanks = [[3,.73,.55],[10,1.96,.55],[20,3.6,.55]];
function nozzlesOnRing([n,r,width],add) {
  for (let i=0;i<n;i++) {
    const a = i*TAU/n+(n===3 && r>1 ? Math.PI : 0);
    add(r*Math.sin(a),r*Math.cos(a),width);
  }
}

function engines(root,metal,dark,ship) {
  const plumes = [];
  const nozzles = group(root);
  const core = luminous(0xffefd0), tail = luminous(0xfea576);
  for (const ring of ship ? shipRanks : boosterRanks) {
    const jets = group(root);
    nozzlesOnRing(ring,(x,z,width)=>{
      drum(nozzles,width*.48,width,1.8,dark,x,.9,z,12);
      drum(nozzles,width,width,.13,metal,x,.08,z,12);
      drum(jets,width*1.15,.04,width*24,tail,x,-width*12,z,8);
      drum(jets,width*1.41,.09,width*15,core,x,-width*7.5,z,8);
    });
    weld(jets);
    plumes.push(jets);
  }
  weld(nozzles);
  return (count,time,room) => plumes.forEach((g,i) => {
    g.visible = count > [0,3,13][i] && room > 0;
    g.scale.y = Math.min(room/27,1+.08*Math.sin(time*12+i));
  });
}

function vehicle(root,m) {
  const base = group(root);
  shell(base,66,4.5,2);
  const plate = group(base);
  drum(plate,4.53,4.53,3.4,m.dark,0,3.7);
  for (let i=0;i<4;i++) {
    const a = Math.PI*(.25+i*.5);
    const detail = group(plate);
    detail.rotation.y = a;
    box(detail,1.36,19,1.18,m.alloy,0,11,4.45);
    strut(detail,[0,20,4.9],[0,23,4.12],.53,m.alloy);
    box(detail,.74,43,.28,m.silver,0,43,4.47);
    // Four lattice steering surfaces around the upper end of the booster.
    for (let k=-4;k<=4;k++) box(detail,.13,1.25,3.72,m.dark,k*.54,66.1,6.18);
    for (let k=0;k<=7;k++) box(detail,4.52,1.25,.14,m.dark,0,66.1,4.36+.52*k);
  }
  for (const side of sides) box(plate,1.55,1.16,1.85,m.brass,0,pin+.58,side*5.1);
  weld(plate);
  const jets = engines(base,m.alloy,m.dark,false);
  const vents = group(base,0,ring);
  for (let i=0;i<24;i++) {
    const a = TAU*i/24;
    box(vents,.32,3,.38,m.silver,4.32*Math.sin(a),1.5,4.32*Math.cos(a)).rotation.y = a;
  }
  for (const y of [.22,2.78]) drum(vents,4.5,4.5,.44,m.alloy,0,y);
  weld(vents);
  const blast = drum(vents,6.25,4.25,1.67,luminous(0xffb857),0,1.4);
  const ship = group(root);
  shell(ship,50,4.5,0,true);
  for (const side of sides) {
    box(ship,1.8,1.1,1.75,m.brass,0,31.55,5.1*side);
    for (const points of [
      [[4,0],[8.77,.5],[8.77,6.8],[4,15.9]],
      [[3.5,36],[7,36.6],[6.55,39.8],[2.45,46.5]],
    ]) {
      const shape = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x*side,y)));
      mesh(ship,new THREE.ExtrudeGeometry(shape,{depth:.72,bevelThickness:.16,bevelSize:.18,bevelSegments:1}),
        m.dark,0,0,-.36);
      mesh(ship,new THREE.ShapeGeometry(shape),m.alloy,0,0,.55);
    }
  }
  const shipJets = engines(ship,m.alloy,m.dark,true);
  return (f,time) => {
    base.position.set(f.x,f.y,0);
    base.rotation.z = f.tilt;
    vents.visible = f.ring;
    blast.visible = !!f.exhaust;
    blast.scale.setScalar(.6+.55*f.exhaust);
    ship.visible = f.ship;
    ship.position.set(f.shipX ?? f.x,f.shipY ?? f.y+71+f.gap,0);
    ship.rotation.z = f.shipTilt ?? f.tilt;
    jets(f.boosterEngines,time,40);
    shipJets(f.shipEngines,time,f.gap);
  };
}

function tower(root,m) {
  const site = group(root), concrete = finish(0xc7c3b7,.04,.9);
  box(site,133,1.2,86,concrete,9,-.6,-5);
  const shade = finish(0x7b8388,.08,.97);
  box(site,13,.11,19,shade,-24,.06);
  box(site,52,.11,16,shade,2,.06,-13).rotation.y = .22;
  for (let i=0;i<2;i++) box(site,104,.11,.59,m.silver,9,.06,21+9*i);
  for (let i=0;i<19;i++) box(site,3,.11,.62,m.brass,5*i-38,.06,25.5);
  const frame = group(site,-24);
  for (const x of sides) for (const z of sides) box(frame,1.72,144,1.72,m.dark,x*7,72,z*7);
  for (let i=0;i<9;i++) {
    const y = i*16;
    box(frame,16.1,1.1,16.1,m.alloy,0,y+15.45);
    for (const s of sides) {
      strut(frame,[7*s,y,7],[7*s,y+16,-7],.6,m.dark);
      strut(frame,[7*s,y,-7],[7*s,y+16,7],.6,m.dark);
      strut(frame,[7,y,s*7],[-7,y+16,s*7],.6,m.dark);
      strut(frame,[-7,y,s*7],[7,y+16,s*7],.6,m.dark);
      box(frame,15.8,.42,.35,m.brass,0,y+16.6,s*7.6);
    }
  }
  for (const x of [-4,-2,2,4]) drum(frame,.76,.76,142,m.alloy,x,71,0,10);
  for (const z of sides) box(frame,.56,144,.59,m.silver,8,72,7*z);
  box(frame,17,3,17,m.dark,0,145);
  strut(frame,[-6,146,0],[-6,155,0],.37,m.silver);
  for (let i=0;i<6;i++) {
    const a = TAU*i/6;
    strut(site,[12*Math.sin(a),0,12*Math.cos(a)],[8*Math.sin(a),16,8*Math.cos(a)],1.5,m.dark);
  }
  drum(site,9.5,10.5,4,m.dark,0,16);
  drum(site,10.6,10.6,.56,m.brass,0,16);
  drum(site,13,15,1,m.silver,0,.5);
  for (const x of [33,43,53]) {
    drum(site,5.4,5.4,.25,shade,x+2,.15,-22);
    drum(site,4,4,18,m.silver,x,9,-20);
    drum(site,3,4,1.8,m.alloy,x,18.9,-20);
    drum(site,4.15,4.15,.7,m.brass,x,14,-20);
  }
  for (const z of [-12,-10]) strut(site,[9,2,z],[53,2,z],.58,m.alloy);
  for (const x of [15,31,47]) box(site,1.6,1.66,5,m.dark,x,.83,-11);
  weld(site);
  const lift = group(root,-15);
  box(lift,3.6,10,17,m.dark,0,-4);
  const arms = sides.map(s => {
    const arm = group(lift,0,0,5.72*s);
    box(arm,38,.88,2,m.brass,19,-.44);
    box(arm,38,.8,2,m.dark,19,-4);
    for (let i=0;i<12;i++) {
      const x = i*3.12;
      strut(arm,[x,-.84,0],[x+3.12,-3.9,0],.44,m.alloy);
      strut(arm,[x,-3.9,0],[x+3.12,-.84,0],.44,m.dark);
    }
    box(arm,1,4.64,2,m.brass,37.7,-2.28);
    weld(arm);
    return arm;
  });
  return (f,visible) => {
    site.visible = lift.visible = visible;
    lift.position.y = f.armY;
    arms.forEach((arm,i) => arm.rotation.y = -sides[i]*.53*f.open);
  };
}

// Distant coast and the Earth limb are scenery. Keep them behind the freely
// rotating assembly so the horizon remains level as the visitor orbits it.
function horizon(c,w,h,space) {
  const rnd = random(753);
  c.fillStyle = space ? '#102039' : '#93bed7';
  c.fillRect(0,0,w,h);
  if (space) {
    for (let i=0;i<300;i++) {
      c.fillStyle = i%4 ? '#c4def650' : '#ffffffaa';
      c.fillRect(w*rnd(),h*rnd(),2,2);
    }
    c.beginPath();
    c.arc(.45*w,6.71*h,6*h,0,TAU);
    c.fillStyle = '#33648c';
    c.fill();
    c.lineWidth = .012*h;
    c.strokeStyle = '#9bcadf';
    c.stroke();
    c.clip();
  } else {
    for (let i=0;i<100;i++) {
      c.fillStyle = '#f7f7f303';
      c.fillRect(0,h*(i+1)/106,w,h);
    }
  }
  for (let i=0;i<25;i++) {
    const x = w*(rnd()-.09), y = h*(space ? .76+.23*rnd() : .12+.63*rnd());
    c.fillStyle = space ? '#bed5d925' : '#fffcf419';
    for (let j=0;j<90;j++) {
      const u = rnd();
      c.beginPath();
      c.ellipse(x+w*u*.27,y+h*rnd()*.041*Math.sin(u*Math.PI),.041*w*rnd(),(.002+.009*rnd())*h,-.08,0,TAU);
      c.fill();
    }
  }
  if (space) return;
  c.fillStyle = '#679fa9';
  c.fillRect(0,h*.79,w,h*.21);
  for (let i=0;i<500;i++) {
    c.fillStyle = '#dedfdc55';
    c.fillRect(w*rnd(),h*(.8+.16*rnd()),w*rnd()*.034,1);
  }
  for (let i=0;i<3;i++) {
    const y = h*(.85+i*.03);
    c.fillStyle = ['#879787','#aeb194','#d1c3a8'][i];
    c.beginPath();
    c.moveTo(0,h);
    for (let x=0;x<=w;x+=4)
      c.lineTo(x,y+h*(Math.sin(x/74+i)*.011+.008*rnd()));
    c.lineTo(w,h);
    c.fill();
  }
}

function camera(s,f,w,h) {
  const hot = s.chapter === 1;
  let x = f.focusX, y = f.focusY, span = f.span;
  if (s.near) {
    if (hot) {
      x = f.x-65*Math.sin(f.tilt);
      y = f.y+65*Math.cos(f.tilt);
      span = 52;
    } else if (!s.chapter) {
      x = -5;
      y = f.y+77+f.gap*.6;
      span = 64;
    } else {
      x = f.x-6;
      y = (f.y+pin+catchLevel)/2;
      span = 49+f.y-pad;
    }
  }
  const yaw = (hot ? -.14 : -.61)+s.yaw;
  const pitch = hot ? -.12 : s.near ? .39 : .18;
  return {x,y,yaw,pitch,span:span/Math.min(w/h,1)};
}

function build(scene,s) {
  const materials = {
    dark:finish(0x263441,.29,.53), alloy:finish(0x83929d,.3,.45),
    silver:finish(0xe0e6e6,.25,.32), brass:finish(0xe69b38,.14,.46),
  };
  const backdrops = [false,true].map(space=>{
    const map = texture(1536,768,(c,w,h)=>horizon(c,w,h,space));
    return mesh(scene,new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map}),0,0,-66);
  });
  const stage = group(scene), root = group(stage);
  const setVehicle = vehicle(root,materials), setTower = tower(root,materials);
  return (w,h) => {
    const f = starshipPose(s.chapter,s.p), view = camera(s,f,w,h);
    stage.rotation.set(view.pitch,view.yaw,0);
    stage.scale.setScalar(10/view.span);
    root.position.set(-view.x,-view.y,0);
    backdrops.forEach((plane,i) => {
      plane.visible = i === Number(s.chapter === 1);
      const height = i ? 10 : 10*Math.max(1,(.34+view.y/view.span)/.79);
      plane.scale.set(10*w/h,height,1);
      plane.position.y = 5-height/2;
    });
    setTower(f,s.chapter !== 1);
    setVehicle(f,s.p);
  };
}

function fallback(c,w,h,s) {
  const f = starshipPose(s.chapter,s.p), v = camera(s,f,w,h);
  c.save();
  horizon(c,w,h*(s.chapter===1 ? 1 : Math.max(1,(.34+v.y/v.span)/.79)),s.chapter===1);
  c.restore();
  c.translate(w/2,h/2);
  c.scale(h/v.span,-h/v.span);
  const sx = Math.cos(v.yaw);
  c.translate(-v.x*sx,-v.y);
  const metal = '#dae2e7', dark = '#243848', amber = '#bc751e';
  if (s.chapter!==1) {
    for (const side of sides) {
      line(c,(-24+side*7)*sx,0,(-24+side*7)*sx,144,dark,2.2);
      for (let y=0;y<144;y+=16)
        line(c,(-24+side*7)*sx,y,(-24-side*7)*sx,y+16,dark,.94);
    }
    line(c,0,0,0,12,dark,12);
    line(c,-9,15,9,15,dark,5);
  }
  function draw(x,y,a,height,ship,thrust) {
    c.save();
    c.translate(x*sx,y);
    c.rotate(a);
    if (thrust) path(c,[[-3,0],[0,-15],[3,0]],null,0,'#ffbf5c');
    c.fillStyle = metal;
    c.fillRect(-4.5,0,9,height);
    c.fillStyle = dark;
    c.fillRect(-4.5,0,9,2);
    for (let i=3;i<height;i+=2) c.fillRect(-4.5,i,9,.12);
    if (ship) {
      path(c,[[-4.5,height],[0,50],[4.5,height]],null,0,metal);
      for (const side of sides) path(c,[[4*side,0],[9*side,0],[4*side,16]],null,0,dark);
    } else {
      c.fillRect(-8,65,16,2);
      if (f.ring) c.fillRect(-4.5,68,9,3);
      if (f.exhaust) {
        c.fillStyle = '#ffbd5b';
        c.fillRect(-7,69,14,1);
      }
    }
    c.restore();
  }
  draw(f.x,f.y,f.tilt,68,false,f.boosterEngines);
  if (f.ship) draw(f.shipX ?? f.x,f.shipY ?? f.y+71+f.gap,f.shipTilt ?? 0,40,true,f.shipEngines && f.gap>3);
  if (s.chapter!==1) for (const side of sides) {
    const length = 38*Math.cos(.53*f.open), z = 38*Math.sin(.53*f.open);
    line(c,-15*sx,f.armY-1,(length-15)*sx+side*z*Math.sin(v.yaw),f.armY-1+side*f.open*7,amber,2.6);
  }
}

function action(chapter,p) {
  if (!chapter) return p < 50 ? t('放下星舰','Lower the ship') : p < 70 ? t('两级合上了','Stacked') : t('33 台发动机点火','33 engines fire');
  if (chapter===1) {
    if (p < 12) return t('助推器加速','Climbing');
    if (p < 24) return t('只留中间 3 台','3 engines stay lit');
    if (p < 36) return t('星舰先点火','Ship fires first');
    if (p < 53) return t('两级分开','Stages separate');
    return t('助推器掉头','Booster flips');
  }
  return p < 46 ? t('向下喷气减速','Braking') : p < 82 ? t('“筷子”合拢','Arms closing') :
    p < 96 ? t('凸耳对准机械臂','Fittings aligned') : t('接住助推器了！','Booster caught!');
}

function engineMeter(name,ranks) {
  const cell = element('div','clock'), value = element('b');
  const diagram = svgElement('svg',{viewBox:'-5 -5 10 10','aria-hidden':true});
  diagram.append(svgElement('circle',{r:4.65,fill:'#243644',stroke:'none'}));
  const dots = [];
  for (const rank of ranks) nozzlesOnRing(rank,(cx,cy,r)=>{
    const dot = svgElement('circle',{cx,cy,r:r*.87,stroke:'none'});
    dots.push(dot);
    diagram.append(dot);
  });
  cell.append(diagram,element('div','',name),value);
  let previous;
  cell.show = count => {
    if (count === previous) return;
    previous = count;
    diagram.setAttribute('opacity',count===null ? .4 : 1);
    dots.forEach((dot,i)=>dot.setAttribute('fill',i<count ? '#ffbd50' : '#93a6b0'));
    value.textContent = count===null ? t('飞向太空','In space') : count+' / '+dots.length+t(' 点火',' lit');
  };
  return cell;
}

export function starship(s) {
  if (s.chapter===undefined) Object.assign(s,{chapter:0,p:0,near:false,yaw:0,playing:false});
  const labels = [t('叠放','Stack'),t('热分离','Hot staging'),t('筷子回收','Catch')];
  const play = player(s,()=>{
    if (s.chapter===2 && s.p>=100) {
      s.chapter = 0;
      s.p = 0;
    }
  });
  const chapters = choices(labels.map((label,i)=>[i,label]),s.chapter,key=>{
    s.chapter = key;
    seek([0,32,43][key]);
  },'triple');
  const motion = range('starship-motion',t('慢动作','Slow motion'),0,100,1,s.p,v=>Math.round(v)+'%',seek);
  const zoom = button('starship-zoom','',()=>{ s.near = !s.near; updateZoom(); },'target');
  const booster = engineMeter(t('超重型','Super Heavy'),boosterRanks);
  const ship = engineMeter(t('星舰','Starship'),shipRanks);
  controls(chapters,motion,row('',play,zoom),row('',booster,ship));
  const read = readings(t('助推器高','Booster'),t('星舰高','Ship'),t('直径','Diameter'),t('试飞','Flight'));
  read('≈ 71 m','≈ 50 m','9 m','2024.10.13');

  function updateZoom() {
    zoom.show(s.near ? t('看全景','Full view') : t('看细节','Close up'),'target');
    zoom.setAttribute('aria-pressed',s.near);
  }
  let lastChapter, lastValue;
  function update() {
    if (s.chapter!==lastChapter) {
      chapters.select(s.chapter);
      hint(s.chapter===1 ? t('上拖分离 · 左右转','Drag up · Turn sideways') :
        s.chapter===0 ? t('下拖叠放 · 左右转','Drag down · Turn sideways') :
        t('下拖回收 · 左右转','Drag down · Turn sideways'));
      lastChapter = s.chapter;
    }
    if (lastValue!==Math.round(s.p)) motion.set(lastValue = Math.round(s.p));
    const frame = starshipPose(s.chapter,s.p);
    booster.show(frame.boosterEngines);
    ship.show(frame.ship ? frame.shipEngines : null);
    result(action(s.chapter,s.p));
  }
  function seek(p) {
    if (s.playing) {
      s.playing = false;
      play.sync();
    }
    s.p = clamp(p,0,100);
    update();
  }
  updateZoom();
  update();
  let start;
  return {
    discovered: () => s.chapter===2 && s.p>=96,
    scene:scene=>build(scene,s),
    draw:(c,w,h)=>fallback(c,w,h,s),
    tick(dt) {
      if (!s.playing) return false;
      s.p += dt*18;
      if (s.p >= 100) {
        if (s.chapter === 2) seek(100);
        else {
          s.p -= 100;
          s.chapter++;
        }
      }
      update();
      return s.playing;
    },
    drag(x,y,down) {
      if (down) {
        start = {x,y,p:s.p,yaw:s.yaw};
        return;
      }
      const dx = x-start.x, dy = y-start.y;
      if (Math.hypot(dx,dy)>4) start.vertical ??= Math.abs(dy)>Math.abs(dx);
      if (start.vertical) seek(start.p+dy*(s.chapter===1 ? -.8 : .8));
      else s.yaw = clamp(start.yaw+dx*.005,-.49,1.33);
    },
  };
}
