import * as THREE from '../../shared/three/three.module.js';
import { clamp, TAU } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, choices, range, button, row, player, instruments, hint, result } from '../ui.js';
import { random, earth, planet, path, line, disc, gold, white, steel, ink } from '../draw.js';
import { group, mesh, drum, box, orb, finish, strut, texture, atmosphere } from '../space.js';

export const title = ['阿波罗 11 号','Apollo 11'];
export const explanation = [
  ['土星五号有三级。第一级用煤油和液氧，后两级用液氢和液氧。扔掉用完的箭体，后面的发动机就能推动更轻的飞船。第三级点火两次，先让飞船绕地球飞，再送它去月球。',
    'Saturn V used kerosene and liquid oxygen in stage one, then liquid hydrogen and liquid oxygen. Each discarded stage left less mass to accelerate. Stage three fired twice, first to reach Earth orbit and again to head for the Moon.'],
  ['鹰号登月舱藏在飞船下面。哥伦比亚号指令舱连着服务舱，掉头对接后把鹰号拉出来。1969 年 7 月 20 日，阿姆斯特朗和奥尔德林在静海着陆，柯林斯留在月球轨道。三人于 7 月 24 日返回地球。任务钟变速，间距与背景为示意。月球图来自 NASA LRO / SVS，地球与云图改自 Solar System Scope（CC BY 4.0）。',
    'The command module Columbia and its service module turned around to dock with the lunar module Eagle and pull it free. Armstrong and Aldrin landed in the Sea of Tranquility on July 20, 1969 while Collins orbited the Moon. All three returned on July 24. Time runs at variable speed. Gaps and backgrounds are schematic. Moon map by NASA LRO / SVS. Earth and clouds adapted from Solar System Scope (CC BY 4.0).'],
];

// NASA SP-4029, Apollo 11 Timeline, ground elapsed time rounded to seconds.
// https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm
// https://www.nasa.gov/history/apollo-11-mission-overview/
// The crew reported gear down at GET 98:45. The opening is slowed for
// inspection immediately before that report, not a timed measurement.
// https://www.nasa.gov/wp-content/uploads/2026/01/as11-pao.pdf#page=311
// https://www.nasa.gov/wp-content/uploads/static/history/alsj/LM04_Lunar_Module_ppLV1-17.pdf#page=16
// Retiming knots stretch the few minutes of transposition so a child can
// reverse the manoeuvre. Only the milestones are historical observations.
const knots = [
  [0,0],[10,162],[17,192],[18,198],[24,549],[31,699],[32,709],
  [35,9856],[39,10203],[44,11723],[49,11825],[72,12244],[76,15423],
  [83,272990],[84,355470],[86,355500],[87,360720],[92,369185],[97,369802],[100,369940],
];
const { smoothstep: ease, lerp: mix } = THREE.MathUtils;
const sides = [-1,1];

function burning(seconds) {
  if (seconds<162) return seconds<135 ? 5 : 4;
  if (seconds>=164 && seconds<548) return seconds<461 ? 5 : 4;
  if (seconds>=552 && seconds<699 || seconds>=9856 && seconds<10203) return 1;
  return 0;
}

export function apolloFrame(p) {
  const next = knots.findIndex(([k])=>k>p);
  const [a,start] = knots[next<0 ? knots.length-2 : next-1];
  const [b,end] = knots[next<0 ? knots.length-1 : next];
  const elapsed = Math.round(mix(start,end,(p-a)/(b-a)));
  const turn = ease(p,52,64);
  const gap = 9*(ease(p,44,52)-ease(p,64,72)) + 36*ease(p,87,92);
  return {
    p,elapsed,turn,gap,
    first:100*ease(p,10,22), ring:90*ease(p,17,23), tower:36*ease(p,18,23),
    second:65*ease(p,24,33), panels:ease(p,44,51), third:30*ease(p,76,81),
    gear:ease(p,84,86), landing:ease(p,92,100), engines:burning(elapsed),
  };
}

const milestones = [
  [0,'土星五号起飞','Saturn V lifts off'],
  [10,'第一级分离','Stage 1 drops away'],
  [17,'级间环脱落','Interstage released'],
  [18,'抛掉逃逸塔','Escape tower away'],
  [24,'第二级分离','Stage 2 drops away'],
  [31,'第三级熄火','Stage 3 shuts down'],
  [32,'绕地球飞行','In Earth orbit'],
  [35,'再次点火，奔向月球','Stage 3 fires again'],
  [39,'鹰号藏在哪儿？','Where is Eagle?'],
  [44,'打开外壳，找到鹰号','Panels reveal Eagle'],
  [52,'指令服务舱掉头','Columbia turns'],
  [64,'舱门对舱门','Hatch to hatch'],
  [72,'对接成功','Docked!'],
  [76,'把鹰号拉出来','Pull Eagle out'],
  [81,'一起飞向月球','Together to the Moon'],
  [83,'绕月飞行','In lunar orbit'],
  [84,'展开四条腿','Extend the legs'],
  [87,'鹰号分离','Eagle undocks'],
  [92,'减速降落','Slow down to land'],
  [100,'鹰号落在静海！','Tranquility Base!'],
];

// Approximate station lines in metres up from the F-1 exits. Diameters,
// stage lengths and adapter geometry from NASA's Apollo 11 press kit and
// Saturn V/Apollo configuration drawing, fig. 2-3 (inches, STA -115.36).
// https://science.nasa.gov/wp-content/uploads/2023/09/Apollo_11.pdf
// https://ntrs.nasa.gov/api/citations/19730060772/downloads/19730060772.pdf#page=24
const R = 5.03, r = 3.30, tip = 363*.3048, port = 91.35;
const skin = 1.955;
function livery(number) {
  return texture(1024,1024,(c,w,h)=>{
    c.fillStyle = '#f7f6ec';
    c.fillRect(0,0,w,h);
    for (let i=0;i<4;i++) {
      const x = w*(.25*i+.125);
      c.fillStyle = '#1c222b';
      if (number===1) c.fillRect(x-64,h*.61,128,h*.39);
      else if (number===2) c.fillRect(x-64,0,128,h*.19);
      else c.fillRect(x-64,h*.79,128,h*.21);
      if (number===3) continue;
      const size = number===1 ? 57 : 44;
      const text = number===1 ? 'USA' : 'UNITED STATES';
      c.fillStyle = '#bb3021';
      c.textAlign = 'center';
      c.font = 'bold '+size+'px sans-serif';
      c.save();
      c.translate(x,number===1 ? 210 : 270);
      c.scale(1,number===1 ? 1.1 : 1.27);
      [...text].forEach((letter,i)=>c.fillText(letter,0,i*size));
      c.restore();
      if (number===1) {
        for (let j=0;j<13;j++) {
          c.fillStyle = j%2 ? 'white' : '#c1342a';
          c.fillRect(x-48,70+j*3.6,96,3.7);
        }
        c.fillStyle = '#234071';
        c.fillRect(x-48,70,40,25);
        c.fillStyle = 'white';
        for (let j=0;j<50;j++) c.fillRect(x-47+(j%10)*4,71+Math.floor(j/10)*5,2,2);
      }
    }
    for (let y=0;y<h;y+=64) {
      c.fillStyle = '#444e633b';
      c.fillRect(0,y,w,2);
    }
    for (const y of number===1 ? [0,h*.5,h*.88] : [0,h*.88]) {
      for (let x=0;x<w;x+=6) {
        c.fillStyle = '#11182855';
        c.fillRect(x,y,2,h*.12);
      }
    }
  });
}

function engine(parent,alloy,carbon,x,y,z,radius,h) {
  const nozzle = group(parent,x,y,z);
  const profile = [[1,0],[.94,.18],[.78,.44],[.45,.73],[.32,.91],[.46,1]];
  mesh(nozzle,new THREE.LatheGeometry(profile.map(([u,v])=>new THREE.Vector2(radius*u,h*v)),24),carbon);
  for (const [u,v] of profile.slice(0,4)) drum(nozzle,radius*u,radius*u,h*.036,alloy,0,h*v);
  drum(nozzle,radius*.92,radius*.92,h*.04,carbon,0,-.002*h);
  return nozzle;
}

function saturn(root,m) {
  const { ivory,alloy,carbon } = m;
  const stages = [group(root),group(root),group(root)];
  const [one,two,three] = stages, jets = [];
  const interstage = group(root);
  const band = (node,radius,start,end,mat) => drum(node,radius,radius,end-start,mat,0,(start+end)/2,0,64);
  [[3,42.07,R],[47.64,63.56,R],[72.7,84.80,r]].forEach(([base,end,radius],i)=>{
    const node = stages[i];
    mesh(node,new THREE.CylinderGeometry(radius,radius,end-base,64),
      finish(0xffffff,.14,.65,{map:livery(i+1)}),0,(base+end)/2).rotation.y = -.75*Math.PI;
    band(node,radius*1.007,base,base+.3,carbon);
    band(node,radius*1.007,end-.24,end,carbon);
    for (const d of sides) box(node,.26,end-base,.27,alloy,d*radius,(base+end)/2);
    for (let j=0;j<(i<2 ? 5 : 1);j++) {
      const a = Math.PI*(j/2+.25), d = j ? (i===0 ? 4.15 : 2.67) : 0;
      const radius = i===0 ? 1.88 : 1.02;
      const nozzle = engine(node,alloy,carbon,d*Math.sin(a),[0,43.4,67.8][i],d*Math.cos(a),radius,[3.8,4.6,5.2][i]);
      const jet = group(nozzle);
      drum(jet,radius*.86,0,10,new THREE.MeshBasicMaterial({
        color:i ? 0x95cbfa : 0xff943f, transparent:true, opacity:.73, depthWrite:false,
      }),0,-5);
      drum(jet,radius*.73,0,6,new THREE.MeshBasicMaterial({color:i ? 0xe2f0ff : 0xfff3cb}),0,-3);
      jets.push({jet,i,j});
    }
  });
  // The S-II's hollow aft skirt drops later than the spent first stage.
  mesh(interstage,new THREE.CylinderGeometry(R,R,5.57,64,1,true),carbon,0,44.855);
  for (let i=0;i<4;i++) {
    const fin = group(one);
    fin.rotation.y = (i+.5)*TAU/4;
    drum(fin,.06,1.89,8.5,ivory,0,7.28,4.15);
    const shape = new THREE.Shape();
    shape.moveTo(0,0);
    shape.lineTo(3.45,0);
    shape.lineTo(3.45,.83);
    shape.lineTo(0,5.27);
    mesh(fin,new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:false}),alloy,-.08,3.02,4.9).rotation.y = -TAU/4;
    mesh(interstage,new THREE.CylinderGeometry(R+.02,R+.02,3.1,16,1,true,TAU*i/4-.39,.78),ivory,0,46.09);
  }
  drum(two,r,R,3.35,carbon,0,65.235);
  mesh(two,new THREE.CylinderGeometry(r,r,5.79,48,1,true),ivory,0,69.805);
  band(three,r,84.80,85.71,carbon);
  for (const d of sides) {
    box(three,.64,1.8,.95,alloy,d*r,74);
    box(three,.23,1.5,.43,ivory,d*r,84);
  }
  const tower = group(root);
  drum(tower,.45,skin+.07,3.55,ivory,0,99.96);
  for (const d of sides) for (const e of sides) {
    const a = [.71*d,100.1,.71*e], b = [.32*d,105,.32*e];
    strut(tower,a,b,.087,ivory);
    strut(tower,a,[-b[0],b[1],b[2]],.054,ivory);
    strut(tower,b,[a[0],a[1],-a[2]],.054,ivory);
  }
  band(tower,.43,104.7,109.43,ivory);
  band(tower,.45,104.7,105.04,carbon);
  drum(tower,.025,.43,tip-109.43,ivory,0,(109.43+tip)/2);
  const panels = [];
  for (let i=0;i<4;i++) {
    const axle = group(three,0,85.71);
    axle.rotation.y = TAU*i/4;
    const pivot = group(axle,0,0,r);
    const panel = mesh(pivot,new THREE.CylinderGeometry(skin,r,8.53,20,1,true,-TAU/8,TAU/4),
      finish(0xf1f3ec,.24,.45,{side:THREE.DoubleSide}),0,4.265,-r);
    panels.push(panel);
  }
  return (f,xray)=>{
    for (const [i,delta] of [f.first,f.second,f.third].entries()) {
      stages[i].position.y = -delta;
      stages[i].visible = delta<[99,64,29][i];
    }
    interstage.position.y = -f.ring;
    interstage.visible = f.ring<89;
    tower.position.set(f.tower*.36,f.tower,0);
    tower.visible = f.tower<35;
    jets.forEach(({jet,i,j})=>{
      jet.visible = i===(f.p<10 ? 0 : f.p<24 ? 1 : 2) && (f.engines===5 || f.engines===1 || f.engines===4 && !!j);
      jet.scale.y = (.93+.07*Math.sin(f.p*14+j))*[1.12,1,.68][i];
    });
    panels.forEach(panel=>{
      panel.parent.rotation.x = f.panels*1.4;
      panel.parent.position.z = r+38*f.panels**2;
      panel.visible = f.panels<1 && !xray;
    });
  };
}

function foilMap() {
  // The foil wraps an octagonal descent stage. Keep the aspect of the
  // unwrapped blanket so the facets remain small on the broad walls.
  return texture(1024,132,(c,w,h)=>{
    const rand = random(1969);
    c.fillStyle = '#f4cb83';
    c.fillRect(0,0,w,h);
    for (let i=0;i<9400;i++) {
      const x = w*rand(), y = h*rand();
      path(c,[[x,y],[x+rand()*13,y-rand()*11],[x+rand()*6,y+rand()*17]],null,0,
        i%3 ? '#ffedaf87' : '#773d17a0');
    }
    for (let i=0;i<16;i++) line(c,i*w/16,0,i*w/16,h,'#5e381384',3);
  });
}

function columbia(root,m) {
  const { ivory,alloy,carbon,foil } = m;
  const ship = group(root);
  engine(ship,alloy,carbon,0,-5.25,0,1.2,2.95);
  drum(ship,skin,skin,3.95,alloy,0,-.475,0,64);
  for (let i=0;i<6;i++) {
    const side = group(ship);
    side.rotation.y = i*TAU/6;
    mesh(side,new THREE.CylinderGeometry(skin+.015,skin+.015,1.13,12,1,true,-.49,.98),ivory,0,-1.72);
    box(side,.032,3.92,.035,carbon,.98,-.475,1.68).rotation.y = TAU/12;
    for (let j=-3;j<=3;j++) {
      const rib = group(side);
      rib.rotation.y = j*.13;
      box(rib,.032,1.08,.036,alloy,0,-1.72,skin+.016);
    }
  }
  for (let i=0;i<4;i++) {
    const side = group(ship);
    side.rotation.y = (i+.3)*TAU/4;
    box(side,.5,.57,.38,foil,0,.57,2.06);
    for (const d of sides) {
      drum(side,.11,.16,.26,carbon,0,.57+d*.39,2.12).rotation.z = d>0 ? Math.PI : 0;
      drum(side,.11,.16,.25,carbon,d*.35,.57,2.12).rotation.z = d*TAU/4;
    }
  }
  drum(ship,skin+.012,skin,.2,carbon,0,1.6);
  drum(ship,.54,skin,3.20,alloy,0,3.3,0,64);
  for (const angle of [-.68,0,.68]) {
    const window = group(ship);
    window.rotation.y = angle;
    box(window,.48,.54,.09,carbon,0,2.82,1.46).rotation.x = -.42;
    box(window,.32,.4,.1,m.glass,0,2.82,1.48).rotation.x = -.42;
  }
  drum(ship,.53,.53,.35,carbon,0,5.075);
  drum(ship,.55,.55,.09,ivory,0,5.2);
  const antenna = group(ship,-1.6,-2.43);
  strut(antenna,[0,0,0],[-1.54,-1.42,0],.055,alloy);
  for (const d of sides) for (const e of sides)
    drum(antenna,.41,.12,.17,alloy,-1.54+d*.4,-1.42+e*.4,0).rotation.x = 1.1;
  return (f,yaw)=>{
    ship.visible = f.p<92;
    ship.position.y = port+5.25+f.gap;
    ship.rotation.set(0,yaw*(1-2*f.turn),Math.PI*f.turn,'ZYX');
    antenna.visible = f.p>48;
    antenna.rotation.z = .81*(1-ease(f.p,48,51));
  };
}

function eagle(root,m) {
  const { ivory,alloy,carbon,foil } = m;
  const ship = group(root,0,port-7);
  engine(ship,alloy,carbon,0,.38,0,.78,1.06);
  drum(ship,2.16,2.16,1.74,foil,0,2.26,0,8).rotation.y = TAU/16;
  drum(ship,2.18,2.18,.085,carbon,0,1.41,0,8).rotation.y = TAU/16;
  drum(ship,2.17,2.17,.18,carbon,0,3.19,0,8).rotation.y = TAU/16;
  const legs = [];
  for (let i=0;i<4;i++) {
    const side = group(ship);
    side.rotation.y = i*TAU/4;
    const leg = group(side,0,2.93,2.0);
    legs.push(leg);
    box(side,.71,.35,.48,carbon,0,2.91,2.07);
    strut(leg,[0,0,0],[0,-2.75,2.04],.105,alloy);
    strut(leg,[0,0,0],[0,-1.75,1.3],.163,foil);
    for (const d of sides) {
      strut(leg,[1.04*d,-1.38,-.3],[0,-2.42,1.79],.061,foil);
      strut(leg,[1.04*d,-1.38,-.3],[0,-1.04,.8],.048,carbon);
      if (!i) strut(leg,[d*.31,0,.45],[d*.31,-2.37,2.23],.04,alloy);
    }
    if (!i) {
      box(leg,.48,.32,.08,alloy,0,-.35,.31).rotation.x = -.64;
      for (let k=0;k<9;k++) {
        const y = -k*.28;
        box(leg,.69,.056,.093,ivory,0,y,.45-.75*y);
      }
    }
    drum(leg,.51,.36,.21,foil,0,-2.82,2.04);
  }
  // Faceted thermal blankets around the pressurised cabin, forward hatch
  // between the triangular windows, and an upper docking tunnel.
  box(ship,3.25,2.39,1.42,carbon,0,4.63,-.88);
  strut(ship,[0,4.81,-.86],[0,4.81,1.23],1.71,alloy);
  box(ship,1.17,1.25,.28,carbon,0,4,1.33);
  box(ship,.96,1.04,.32,alloy,0,4,1.35);
  for (let i=0;i<4;i++) box(ship,.066,.23,.06,carbon,-.29+i*.19,4.21,1.51);
  box(ship,.42,.048,.14,ivory,.18,3.8,1.53);
  box(ship,1.33,.09,.89,alloy,0,3.36,1.8);
  for (const d of sides) {
    const tank = mesh(ship,new THREE.DodecahedronGeometry(.97),d<0 ? alloy : carbon,d*1.44,4.52,.04);
    tank.scale.set(.89,1.27,.99);
    const pane = new THREE.Shape();
    pane.moveTo(0,.57);
    pane.lineTo(.91*d,-.39);
    pane.lineTo(.05*d,-.47);
    const glass = mesh(ship,new THREE.ShapeGeometry(pane),m.glass,d*.31,5.38,1.27);
    glass.material.side = THREE.DoubleSide;
    strut(ship,[.41*d,5.96,1.29],[1.29*d,4.98,1.29],.046,carbon);
    strut(ship,[.65*d,3.42,1.74],[.63*d,4.72,1.34],.038,ivory);
    strut(ship,[.61*d,4.75,1.33],[1.45*d,4.71,1.14],.038,carbon);
    strut(ship,[1.49*d,4.71,1.14],[1.27*d,5.45,.96],.038,carbon);
    box(ship,.32,.23,.16,ivory,1.14*d,4.54,1.21);
    box(ship,.19,.12,.18,foil,1.14*d,4.54,1.21);
    for (const e of sides) {
      box(ship,.6,.43,.48,carbon,d*1.92,3.81,e*.83);
      drum(ship,.26,.11,.43,alloy,d*1.92,4.24,e*.83);
      drum(ship,.24,.12,.48,carbon,d*1.92,3.81,e*1.29).rotation.x = e*TAU/4;
    }
    strut(ship,[d*.76,5.7,0],[d*.92,6.54,0],.038,carbon);
    const dish = group(ship,d*.92,6.51);
    dish.rotation.x = .98;
    dish.rotation.z = -.67*d;
    const radius = d<0 ? .56 : .45;
    mesh(dish,new THREE.LatheGeometry([new THREE.Vector2(0,0),
      new THREE.Vector2(.29,.052),new THREE.Vector2(radius,.21)]),ivory);
    drum(dish,.085,.05,.09,carbon,0,.51);
    strut(dish,[0,0,0],[0,.51,0],.034,carbon);
  }
  drum(ship,.63,.81,.53,carbon,0,6.59);
  drum(ship,.63,.63,.14,ivory,0,6.93);
  return f=>{
    ship.visible = f.p>=39;
    legs.forEach(leg=>leg.rotation.x = .56*(1-f.gear));
  };
}

function surface(scene,lander) {
  const ground = group(scene);
  const geo = new THREE.PlaneGeometry(34,30,120,100);
  const points = geo.attributes.position, colors = [], rand = random(77);
  const pits = Array.from({length:60},()=>[34*rand()-17,30*rand()-15,.18+rand()**2*2]);
  for (let i=0;i<points.count;i++) {
    const x = points.getX(i), y = points.getY(i);
    const edge = ease(Math.hypot(x,y),4,6);
    let z = .16*Math.sin(x)+.09*Math.cos(y*.9);
    for (const [u,v,radius] of pits) {
      const q = ((u-x)**2+(v-y)**2)/radius**2;
      if (q<1.6) z += (.13*Math.exp(-20*(q-.94)**2)-.32*Math.max(0,1-q))*radius;
    }
    points.setZ(i,edge*z+.054*(rand()-.5));
    const tone = (.27+.18*rand()+z*edge*.12);
    colors.push(tone,tone,tone*.97);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  mesh(ground,geo,finish(0xffffff,0,1,{vertexColors:true})).rotation.x = -TAU/4;
  // Project Eagle onto the nearly level landing patch along the key light.
  // The legs are already extended by descent. Share geometry with the LM.
  const projection = group(ground), silhouette = lander.clone();
  const shade = new THREE.MeshBasicMaterial({color:0x24232a,side:THREE.DoubleSide});
  silhouette.traverse(node=>{ if (node.isMesh) node.material = shade; });
  projection.add(silhouette);
  projection.matrixAutoUpdate = false;
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.2),finish(0x888780,0,1),230);
  const tmp = new THREE.Object3D();
  for (let i=0;i<stones.count;i++) {
    tmp.position.set(20*rand()-10,0,14*rand()-7);
    tmp.rotation.set(rand(),rand(),rand());
    tmp.scale.set(1,.55,.8).multiplyScalar(.06+rand()**3);
    tmp.updateMatrix();
    stones.setMatrixAt(i,tmp.matrix);
  }
  ground.add(stones);
  return f=>{
    ground.visible = f.p>92;
    ground.position.y = port-7 - 10*(1-f.landing);
    const y = ground.position.y;
    projection.matrix.set(1,.65,0,-.65*y, 0,.0001,0,.035, 0,-.43,1,.43*y, 0,0,0,1);
    silhouette.rotation.y = lander.rotation.y;
  };
}

// Track the surviving stages. Once the S-IVB restarts, bring the camera in
// close enough to see the two hatches meet rather than shrinking the LM.
function framing(f,w,h,xray) {
  const { p } = f;
  const a = ease(p,14,22), b = ease(p,27,33), close = ease(p,39,44);
  const dock = ease(p,64,77), land = ease(p,87,93);
  const center = xray ? 93.6 : 55.3+17.7*a+11.5*b+9*close+3*ease(p,44,52)-3.4*dock-5.25*ease(p,87,90);
  const span = xray ? 20 : 111-49*a-22*b-20*close+12*ease(p,44,52)-11*dock+4*ease(p,79,84);
  const aspect = Math.min(w/h,1.55);
  const angle = Math.atan2(.78*aspect,.62)*(1-land);
  const scale = mix(10*Math.hypot(.78*aspect,.62)/span,Math.min(.87,aspect*.94),land);
  const pitch = -.22+.09*close+.34*land;
  const radius = .95+.48*ease(p,39,55)+15*ease(p,79,93);
  const moon = [-3.1*aspect,1.21-4*land-1.1*(radius-1),radius];
  const home = [5*aspect,-18.2-6*ease(p,35,64),16];
  return { angle,scale,pitch,center,moon,home };
}

function build(scene,s,refresh,layout) {
  const m = {
    ivory:finish(0xfffcf1,.17,.64,{side:THREE.DoubleSide}),
    alloy:finish(0xc9ced0,.55,.35),
    carbon:finish(0x25262a,.34,.73,{side:THREE.DoubleSide}),
    foil:finish(0xffbc50,.24,.48,{map:foilMap()}),
    glass:finish(0x123451,.23,.2),
  };
  const base = group(scene,0,-.59);
  const pivot = group(base), root = group(pivot);
  const stack = group(root), lander = group(root);
  const stage = saturn(stack,m), csm = columbia(root,m), lm = eagle(lander,m);
  const horizon = surface(root,lander);
  // Reuse the atlas maps (https://www.solarsystemscope.com/textures/
  // for Earth and clouds). The canvas fallback needs no assets.
  const load = name=>{
    const url = new URL('../../astro/assets/textures/'+name+'.webp',import.meta.url);
    const map = new THREE.TextureLoader().load(url.href,refresh);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };
  const globe = group(scene);
  orb(globe,16,finish(0xbde1f7,0,.98,{map:load('earth')}));
  orb(globe,16.02,new THREE.MeshBasicMaterial({
    color:0xbed6ea, map:load('earth_clouds'), blending:THREE.AdditiveBlending, transparent:true, depthWrite:false,
  }));
  atmosphere(globe,16.05,0x69b5ed,8);
  const moon = orb(scene,1,finish(0xd1cfc9,0,.96,{map:load('moon')}));
  moon.rotation.y = -TAU/4;
  return (w,h)=>{
    const f = apolloFrame(s.p), camera = layout(f,w,h);
    base.rotation.z = -camera.angle;
    base.scale.setScalar(camera.scale);
    pivot.rotation.x = camera.pitch;
    root.position.y = -camera.center;
    stack.rotation.y = .21+s.yaw;
    lander.rotation.y = s.yaw-.45;
    stage(f,s.xray);
    csm(f,s.yaw);
    lm(f);
    horizon(f);
    globe.rotation.set(.91,-.76+s.p*.012,.34);
    globe.position.set(camera.home[0],camera.home[1],-23);
    const [x,y,radius] = camera.moon;
    moon.position.set(x,y,-21);
    moon.scale.setScalar(radius);
    moon.visible = s.p<92;
  };
}

function fallback(c,w,h,s,layout) {
  const f = apolloFrame(s.p), camera = layout(f,w,h);
  const k = h/10;
  function position([x,y,r]) { return [w/2+k*x,h/2-k*y,k*r]; }
  earth(c,...position(camera.home));
  if (s.p<92) planet(c,...position(camera.moon),'moon');
  c.translate(w/2,h*.559);
  c.rotate(camera.angle);
  c.scale(k*camera.scale,-k*camera.scale);
  c.translate(0,-camera.center);
  const band = (y,dy,r,color,x=0)=>{ c.fillStyle = color; c.fillRect(x-r,y,2*r,dy); };
  const black = '#303745', shadow = '#17213645';
  function tank(y,h,r) {
    band(y,h,r,white);
    band(y,h,r*.19,shadow,r*.81);
    band(y,h,r*.08,shadow,r*.92);
    for (const f of [.04,.14,.87,.96]) band(y+f*h,.09,r,steel);
  }
  function jets(y,r,n,single=false) {
    for (const x of single ? [0] : [-2*r,0,2*r]) {
      if (n && (n!==4 || x)) {
        const length = n===1 ? 7 : 10;
        path(c,[[x-r,y],[x,y-length],[x+r,y]],null,0,n===1 ? '#9fd7ff' : '#ff8738');
        path(c,[[x-.73*r,y],[x,y-length*.6],[x+.73*r,y]],null,0,white);
      }
      path(c,[[x-r*.47,y+3.9],[x-r,y],[x+r,y],[x+r*.47,y+3.9]],null,0,black);
      band(y,.18,r,steel,x);
    }
  }
  if (s.p<22) {
    c.save();
    c.translate(0,-f.first);
    jets(0,1.87,s.p<10 ? f.engines : 0);
    tank(3,39,R);
    for (const y of [3,41]) band(y,1,R,black);
    for (const d of sides) {
      band(4,14,1.15,black,d*2.49+Math.sin(s.yaw));
      path(c,[[4*d,3],[8*d,3],[4*d,10]],null,0,steel);
    }
    band(34,2.1,1.94,'#b73229',Math.sin(s.yaw)*2);
    band(35,1.1,.82,'#284479',Math.sin(s.yaw)*2-.97);
    c.restore();
  }
  jets(43.55-f.second,1.11,s.p>=10 && s.p<24 ? f.engines : 0);
  band(42-f.ring,5.7,R,black);
  tank(47.6-f.second,16,R);
  path(c,[[-R,63.6-f.second],[R,63.6-f.second],[r,67-f.second],[-r,67-f.second]],null,0,black);
  jets(68-f.third,1,s.p>=24 ? f.engines : 0,true);
  tank(67-f.second,5.8,r);
  tank(72.7-f.third,13,r);
  band(84.7-f.third,1,r,black);
  if (s.p<23) {
    for (const d of sides) line(c,d*1.2,100+f.tower,-d*.4,105+f.tower,white,.22);
    band(105+f.tower,5.6,.45,white);
  }
  if (s.p>92) {
    const top = port-6.38-10*(1-f.landing), rand = random(76);
    band(top,-12,20,'#8c8b89');
    for (let i=0;i<200;i++) {
      const radius = rand()**4*.24;
      band(top-rand()*2.8,-.02-radius*.31,radius,i%2 ? '#565454' : '#b9b6ae',rand()*20-10);
    }
    band(top-.54,-.18,3,'#595656');
  }
  if (s.p>=39) {
    band(port-5.6,1.8,2.1,gold);
    band(port-5.6,.23,2.1,'#a76d37');
    band(port-4,.26,2.12,black);
    band(port-6,.4,.79,black);
    path(c,[[-1.69,port-3.8],[-1.69,port-1.57],[-.8,port-.66],[.8,port-.66],[1.69,port-1.57],[1.69,port-3.8]],null,0,steel);
    band(port-.8,.8,.51,black);
    band(port-.15,.15,.56,white);
    band(port-3.77,1.14,.57,black);
    band(port-3.69,.98,.48,steel);
    for (const d of sides) {
      const foot = d*(2.46+1.55*f.gear);
      line(c,d,port-5.12,foot*.91,port-6.61,steel,.09);
      line(c,d*1.9,port-4,foot,port-7,gold,.15);
      band(port-7,.17,.4,gold,foot);
      band(port-3.58,.47,.34,black,d*1.77);
      path(c,[[d*.31,port-1.2],[d*.35,port-2.24],[d*1.26,port-2.11]],null,0,ink);
    }
    line(c,.81,port-1.13,1.24,port-.39,black,.09);
    disc(c,1.24,port-.39,.33,steel,white,.07);
    const x = 1.68*Math.sin(s.yaw);
    for (const d of sides) line(c,x+d*.3,port-4,x+d*.3,port-6.48,steel,.05);
    for (let i=0;i<9;i++) band(port-4.24-i*.25,.057,.31,white,x);
  }
  if (s.p<92) {
    c.save();
    c.translate(0,port+5.25+f.gap);
    c.rotate(Math.PI*f.turn);
    band(-2.45,4,skin,steel);
    band(-2.35,1.2,skin,white);
    for (const d of sides) band(.46,.47,.25,black,skin*d);
    band(-2.45,4,.3,shadow,1.65);
    path(c,[[-skin,1.55],[skin,1.55],[.5,5.25],[-.5,5.25]],null,0,white);
    path(c,[[-.62,-2.45],[.62,-2.45],[1.1,-5.25],[-1.1,-5.25]],null,0,steel);
    band(1.55,.21,skin,black);
    for (const x of [-.77,0,.77]) disc(c,x,2.77,.21,ink);
    if (s.p>48) {
      line(c,-1.6,-2.31,-2.9,-3.5,steel,.09);
      for (const d of sides) disc(c,-2.9+d*.38,-3.5,.37,steel);
    }
    c.restore();
  }
  if (!s.xray && s.p<49)
    path(c,[[-r,85.7],[r,85.7],[skin,94.24],[-skin,94.24]],null,0,white);
}

function clock(p) {
  const seconds = apolloFrame(p).elapsed;
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}

export function apollo(s) {
  if (s.p==null) Object.assign(s,{p:0,yaw:0,xray:false,playing:false});
  const read = readings(t('全箭高度','Height'),t('第一级','Stage 1'),t('第二级','Stage 2'),t('第三级','Stage 3'));
  read('110.6 m','5 × F-1','5 × J-2','1 × J-2');
  const show = instruments([t('任务日期 · UTC','Date · UTC'),''],[t('飞行焦点','In view'),'']);
  const seek = range('apollo-time',t('飞行时间','Elapsed'),0,100,.1,s.p,clock,jump);
  const play = player(s,()=>{
    if (s.p>=100) s.p=0;
    s.xray = false;
  });
  const peek = button('inside','',()=>jump(42,!s.xray));
  const stops = choices([[0,t('土星五号','Saturn V')],[14,t('分级','Stages')],[58,t('掉头','Turn')],[72,t('对接','Dock')],[86,t('展腿','Legs')],[100,t('登月','Land')]],
    0,value=>jump(value),'triple');
  controls(row('',play,peek),seek,stops);
  hint(t('横拖快进，竖拖转动','Across for time, up spins'));
  let start, width, height, lastPeek, lastStop;
  function jump(p,xray=false) {
    Object.assign(s,{p,xray,playing:false});
    play.sync();
  }
  function layout(f,w,h) {
    width = w;
    height = h;
    return framing(f,w,h,s.xray);
  }
  return {
    discovered: () => s.p===100,
    scene:(scene,refresh)=>build(scene,s,refresh,layout),
    draw:(c,w,h)=>fallback(c,w,h,s,layout),
    drag(x,y,down) {
      if (down) start = { x,y,p:s.p,yaw:s.yaw };
      else if (Math.abs(x-start.x)>Math.abs(y-start.y)) jump(clamp(start.p+110*(x-start.x)/width,0,100));
      else s.yaw = start.yaw+(start.y-y)/height*TAU;
    },
    tap() {
      jump([14,28,42,58,72,80,86,100].find(p=>p>s.p) ?? 0);
    },
    tick(dt) {
      if (s.playing) {
        s.p = Math.min(100,s.p+5*dt);
        if (s.p===100) jump(100);
      }
      const {p,elapsed} = apolloFrame(s.p);
      const [,zh,en] = milestones.findLast(([k])=>k<=p);
      seek.set(p);
      const stop = [0,14,58,72,86,100].findLast(k=>k<=p);
      if (stop!==lastStop) stops.select(lastStop=stop);
      if (lastPeek!==s.xray) {
        lastPeek = s.xray;
        peek.setAttribute('aria-pressed',String(s.xray));
        peek.show(s.xray ? t('合上外壳','Close shell') : t('找登月舱','Find lander'),'wedges');
      }
      const day = 16+Math.floor((elapsed+48720)/86400);
      show('1969.7.'+day,p<10 ? t('土星五号','Saturn V') : p<24 ? t('第二级','Stage 2') : p<39 ? t('第三级','Stage 3') :
        s.xray || p>=76 ? t('鹰号','Eagle') : t('哥伦比亚号','Columbia'));
      result(s.xray ? t('找到鹰号登月舱！','Here is Eagle!') : t(zh,en));
      return s.playing;
    },
  };
}
