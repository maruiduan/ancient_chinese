import * as THREE from '../../shared/three/three.module.js';
import { TAU, DEG, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, choices, range, player, row, hint, result } from '../ui.js';
import { random, line, disc, path } from '../draw.js';
import { group, box, strut, drum, finish, mesh, texture } from '../space.js';

export const title = ['火星车翻山坡', 'Mars rover drive'];
export const explanation = [
  ['先选平地，让两辆车各转一圈。没有打滑时，车轮滚一圈，走的路正好是轮子的周长。大轮子一圈走得更远。再看起伏路，前轮抬起，后面两轮之间的短摇臂也能转，车身就不用跟着猛抬头。',
    'On level ground, try one turn with each rover. Without slipping, a wheel covers its circumference per turn. Bigger wheels go farther. On bumps, the little arm between the back two wheels pivots, helping the body stay steadier.'],
  ['毅力号在耶泽罗陨石坑钻取岩芯。天问一号于 2021 年 2 月进入火星轨道。5 月着陆一周后，祝融号驶下平台，用雷达探查乌托邦平原地下。它还能主动调节摇臂。这里两车走同一条模拟路，左右轮走一样的坡，忽略打滑和下陷，并加快了行驶。',
    'Perseverance drilled rock cores in Jezero crater. Tianwen-1 entered Mars orbit in February 2021. A week after landing in May, Zhurong rolled off its platform. It probed below Utopia Planitia with radar and could actively adjust its suspension. We speed up both drives on the same simulated road, with equal slopes on both sides and no slipping or sinking.'],
];

// NASA/JPL: mass, dimensions, 52.5 cm wheels with 48 cleats, rocker-bogie layout and landing (UTC).
// https://science.nasa.gov/mission/mars-2020-perseverance/rover-components/
// https://robotics.jpl.nasa.gov/media/documents/ro_final_v1.pdf (wheel width)
// https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/how-we-land-on-mars/
// CNSA: Tianwen-1, mass, height and landing (Beijing time). Ding et al.: deployed size, radar, suspension.
// https://www.cnsa.gov.cn/english/n6465719/c6812390/content.html
// https://www.cnsa.gov.cn/n6758823/n6758838/c6812041/content.html
// https://doi.org/10.1038/s41561-022-00905-6
// 300 mm outer diameter, 200 mm width and 20 cleats:
// https://html.rhhz.net/jqr/html/20220102.htm
// https://www.cjmenet.com.cn/CN/article/downloadArticleFile.do?attachType=PDF&id=26804
// Wheel spacings, pivot offsets and equipment shapes are illustrative, in metres.
export const vehicles = {
  perseverance: { radius:.2625, width:.3356, cleats:48, axle:1.04, track:1.15, lift:.55, bogie:.28,
    height:2.2, mass:1025, landed:'2021-02-18' },
  zhurong: { radius:.15, width:.2, cleats:20, axle:.64, track:.64, lift:.34, bogie:.17,
    height:1.85, mass:240, landed:'2021-05-15' },
};

const sides = [-1,1], end = 8;
const ridges = [[1.9,.79,.22],[4.23,1.06,.29],[6.23,.82,-.15]];
export function soil(x) {
  for (const [centre,span,h] of ridges) {
    const u = (x-centre)/span;
    if (Math.abs(u)<1) return h*.5*(1+Math.cos(Math.PI*u));
  }
  return 0;
}

// Displace the *contact* point one radius along the surface normal. Tabulate
// the wheel centre path and its length so scrubbing backwards is reversible.
function wheelPath(radius) {
  const samples = [];
  for (let i=0; i<=2200; i++) {
    const x = i*.005-1.5;
    const angle = Math.atan((soil(x+.0001)-soil(x-.0001))/.0002);
    const u = x-radius*Math.sin(angle), y = soil(x)+radius*Math.cos(angle);
    const prev = samples.at(-1);
    const length = prev ? prev.length+Math.hypot(u-prev.u,y-prev.y) : -1.5;
    samples.push({u,y,length});
  }
  return x => {
    let lo=0, hi=samples.length-1;
    while (hi-lo>1) {
      const mid = (lo+hi)>>1;
      if (samples[mid].u<x) lo=mid;
      else hi=mid;
    }
    const a=samples[lo], b=samples[hi], f=(x-a.u)/(b.u-a.u);
    return {x,y:a.y+f*(b.y-a.y),length:a.length+f*(b.length-a.length)};
  };
}

// Side elevation. Anchor the front axle, then close both rigid links on
// the ground. On a symmetric route the differential follows the rocker.
export function driveCourse(vehicle, rough) {
  const {radius,axle,lift,bogie} = vehicles[vehicle];
  const at = rough ? wheelPath(radius) : x=>({x,y:radius,length:x});
  const half = axle/2;
  return distance => {
    const front = at(distance+axle);
    let pitch=0, joint=0, mid, rear;
    for (let i=0;i<10;i++) {
      const pinX = front.x-3*half*Math.cos(pitch)-bogie*Math.sin(pitch);
      const x = pinX+bogie*Math.sin(joint);
      mid = at(x+half*Math.cos(joint));
      rear = at(x-half*Math.cos(joint));
      joint = Math.asin((mid.y-rear.y)/axle);
      pitch = Math.asin((front.y-(mid.y+rear.y)/2+bogie*(Math.cos(pitch)-Math.cos(joint)))/(3*half));
    }
    const pivot = [front.x-axle*Math.cos(pitch)-lift*Math.sin(pitch),
      front.y-axle*Math.sin(pitch)+lift*Math.cos(pitch)];
    const wheels = [front,mid,rear];
    wheels.forEach((wheel,i) => { wheel.turn = (wheel.length-(1-i)*axle)/radius; });
    return {pivot,pitch,joint,wheels};
  };
}

// Machine the shallow ribs directly into the wheel skin. All six copies
// share the geometry, including the spring spokes and the ochre index mark.
function wheel(spec,m) {
  const {radius:r,width:w,cleats:n} = spec;
  const root = new THREE.Group();
  const skin = new THREE.CylinderGeometry(r,r,w,n*4,6,true).rotateX(Math.PI/2);
  const pos = skin.attributes.position;
  for (let i=0;i<pos.count;i++) {
    const z = pos.getZ(i);
    const a = Math.atan2(pos.getY(i),pos.getX(i)) + (n===48 ? .042*(2*z/w)**2 : 0);
    const size = r*(i%(n*4+1)%4===0 ? 1 : .966);
    pos.setXYZ(i,size*Math.cos(a),size*Math.sin(a),z);
  }
  skin.computeVertexNormals();
  mesh(root,skin,m.rim);
  drum(root,.97*r,.97*r,w*.33,m.dark).rotation.x = Math.PI/2;
  for (const sign of sides) {
    const face = group(root,0,0,sign*w*.49);
    face.rotation.y = sign===1 ? 0 : Math.PI;
    mesh(face,new THREE.TorusGeometry(.925*r,r*.058,6,48),m.metal);
    for (let k=0;k<8;k++) {
      const spoke = group(face);
      spoke.rotation.z = k*TAU/8;
      strut(spoke,[.18*r,0,-.14*w],[.62*r,.32*r,-.09*w],.048*r,m.metal);
      strut(spoke,[.62*r,.32*r,-.09*w],[.91*r,.36*r,0],.048*r,m.metal);
    }
    drum(face,r*.36,r*.39,w*.65,m.metal,0,0,-.23*w).rotation.x = Math.PI/2;
    drum(face,r*.22,r*.22,w*.1,m.dark,0,0,.14*w,8).rotation.x = Math.PI/2;
    box(face,.2*r,.12*r,.04*r,m.amber,0,.91*r,.055*r);
  }
  return root;
}

function suspension(body,spec,m) {
  const {radius:r,axle:a,track,lift,bogie:b,width} = spec;
  const tire = wheel(spec,m), linkages = [], wheels = [];
  const scale = a/1.04;
  for (const side of sides) {
    const z = (track-width/2-.055)*side;
    const link = group(body,0,0,z);
    const arm = group(link,-a/2,r+b);
    linkages.push(arm);
    const hinge = (base,x,y,size) => {
      drum(base,size,size,.15*scale,m.dark,x,y).rotation.x = Math.PI/2;
      drum(base,size*.79,size*.79,.18*scale,m.metal,x,y,0,12).rotation.x = Math.PI/2;
    };
    strut(link,[0,r+lift,-side*.44*scale],[0,r+lift,0],.087*scale,m.dark);
    // Connect the rocker to the front steering pivot and the bogie pin.
    const knee = [a*.9,r+.4*a,0];
    strut(link,[0,r+lift,0],knee,.057*scale,m.metal);
    strut(link,[0,r+lift,0],[-a/2,r+b,0],.06*scale,m.metal);
    strut(link,[0,r+lift+.067*scale,0],[knee[0],knee[1]+.066*scale,0],.014*scale,m.dark);
    hinge(link,0,r+lift,.122*scale);
    hinge(arm,0,0,.1*scale);
    for (const i of [0,1,2]) {
      const node = i===0 ? link : arm;
      const x = i===0 ? a : (1.5-i)*a, y = i===0 ? r : -b;
      const joint = i===0 ? knee : [x*.91,-b*.19,0];
      if (i!==0) strut(node,[0,0,0],joint,.049*scale,m.metal);
      strut(node,joint,[x,y,0],.052*scale,m.metal);
      hinge(node,joint[0],joint[1],.074*scale);
      const offset = side*track-z;
      strut(node,[x,y,0],[x,y,offset],.076*scale,m.dark);
      const copy = tire.clone();
      copy.position.set(x,y,offset);
      node.add(copy);
      wheels.push(copy);
    }
  }
  return ({pitch,joint,wheels:pose}) => {
    for (const arm of linkages) arm.rotation.z = joint-pitch;
    wheels.forEach((wheel,i) => {
      wheel.rotation.z = -pose[i%3].turn-(i%3===0 ? pitch : joint);
    });
  };
}

function cameraMast(body,m,zhurong) {
  const x = zhurong ? .49 : .67, z = zhurong ? 0 : .38;
  const head = zhurong ? 1.72 : 2.05, deck = zhurong ? .8 : 1.18;
  const stem = group(body,x,deck,z);
  const height = head-deck, metal = zhurong ? m.gold : m.cream;
  drum(stem,.059,.078,height,metal,0,height/2);
  strut(stem,[-.08,0,0],[-.075,height-.19,0],.019,m.dark);
  for (const y of [.04,height*.43,height-.17])
    drum(stem,.095,.095,.048,m.metal,0,y);
  const camera = group(stem,0,height);
  camera.rotation.y = -.38;
  box(camera,.24,.242,.42,metal);
  box(camera,.265,.036,.45,m.dark,0,.123);
  box(camera,.12,.094,.679,m.metal,0,-.045);
  const lens = (y,z,r) => {
    drum(camera,r*1.21,r*1.27,.16,m.dark,.15,y,z).rotation.z = -Math.PI/2;
    drum(camera,r,r,.02,m.metal,.235,y,z).rotation.z = -Math.PI/2;
    drum(camera,r*.79,r*.79,.02,m.glass,.247,y,z).rotation.z = -Math.PI/2;
    drum(camera,r*.21,r*.21,.004,m.metal,.259,y+.32*r,z+.24*r,12).rotation.z = -Math.PI/2;
  };
  for (const side of sides) {
    const z = side*.277;
    box(camera,.2,.152,.153,metal,.052,-.04,z);
    lens(-.043,z,.05);
  }
  lens(.021,0,zhurong ? .042 : .088);
  if (!zhurong) {
    box(camera,.12,.062,.15,m.dark,0,.119,-.12);
    box(stem,.11,.064,.29,m.cream,0,.34,.115);
  }
}

function perseverance(body,m) {
  box(body,1.99,.53,1.4,m.cream,0,.876);
  box(body,2.04,.091,1.51,m.metal,0,1.142);
  box(body,2.03,.067,1.42,m.dark,0,.6);
  for (const side of sides) {
    for (const x of [-.88,-.54,-.19,.15,.48,.82])
      box(body,.302,.019,.224,m.cream,x,1.197,.536*side);
    strut(body,[-.903,1.221,.4*side],[.843,1.221,.4*side],.018,m.dark);
    for (const x of [-.68,.012,.53]) box(body,.057,.045,.094,m.metal,x,1.223,.4*side);
    for (const x of [-.76,-.26,.26,.76]) {
      box(body,.444,.393,.048,m.metal,x,.868,.7*side);
      box(body,.407,.36,.054,m.cream,x,.868,.702*side);
      for (const end of sides)
        box(body,.026,.041,.025,m.dark,x+.17*end,1.026,.727*side);
    }
    strut(body,[-.97,1.116,.753*side],[.95,1.116,.753*side],.017,m.dark);
    box(body,.238,.124,.17,m.dark,.983,1.16,.59*side);
    for (const z of [-.042,.042])
      drum(body,.03,.03,.05,m.glass,1.123,1.16,.59*side+z).rotation.z = Math.PI/2;
    strut(body,[-.95,.69,.61*side],[-1.5,1.01,.34*side],.036,m.dark);
  }
  const badge = texture(512,76,c => {
    c.fillStyle='#273344'; c.fillRect(0,0,512,76);
    c.fillStyle='#f0f0e9'; c.font='bold 56px sans-serif';
    c.textAlign='center'; c.fillText('PERSEVERANCE',256,58);
  });
  mesh(body,new THREE.PlaneGeometry(.909,.135),finish(0xffffff,0,.9,{map:badge}),-.34,.962,.744);
  // Fin-cooled radioisotope power supply and the hexagonal high-gain antenna.
  const rtg = group(body,-1.41,1.076);
  rtg.rotation.z = -.34;
  drum(rtg,.193,.193,.91,m.dark).rotation.z = Math.PI/2;
  for (let i=0;i<4;i++) box(rtg,.838,.034,.86,m.metal).rotation.x = Math.PI*i/4;
  for (const x of [-.398,.398]) drum(rtg,.236,.236,.034,m.metal,x).rotation.z = Math.PI/2;
  const aerial = group(body,-.544,1.508,-.35);
  strut(body,[-.544,1.18,-.35],aerial.position.toArray(),.052,m.dark);
  aerial.rotation.set(.91,.25,.45);
  drum(aerial,.27,.27,.068,m.gold,0,0,0,6);
  drum(aerial,.25,.25,.019,m.cream,0,.04,0,6);
  for (let i=0;i<4;i++) {
    box(body,.196,.079,.273,i===1 ? m.gold : m.cream,-.75+i*.314,1.232,.238);
    box(body,.116,.04,.24,m.dark,-.75+i*.314,1.283,.238);
  }
  // Fold the drill arm across the front for driving.
  const arm = [[1,.858,.526],[1.22,.966,-.584],[1.257,.692,.335]];
  arm.forEach((a,i) => {
    drum(body,.127,.127,.276,m.metal,...a,12).rotation.z = Math.PI/2;
    if (i) strut(body,arm[i-1],a,.074,m.cream);
  });
  drum(body,.197,.201,.325,m.dark,1.331,.815,.438,8);
  for (const y of [.76,.927]) drum(body,.214,.214,.073,m.metal,1.331,y,.438,8);
  box(body,.19,.136,.16,m.gold,1.474,.814,.529);
  cameraMast(body,m,false);
}

function zhurong(body,m) {
  // Small irregular facets give the insulating foil folds in the sidelight.
  const folds=texture(384,160,(c,w,h)=>{
    const rand=random(42);
    c.fillStyle='#f9d388';
    c.fillRect(0,0,w,h);
    for (let i=0;i<560;i++) {
      const x=rand()*w,y=rand()*h,dx=rand()*64-32,dy=rand()*64-32;
      path(c,[[x,y],[x+dx,y+dy],[x+dx*.4+10,y+dy*.6]],'#ffedaf77',1,
        rand()>.5 ? '#fff7bfa1' : '#b766294c');
    }
  });
  box(body,1.43,.427,.904,finish(0xffe0ac,.25,.65,{map:folds}),0,.551);
  box(body,1.49,.049,.972,m.metal,0,.778);
  for (const side of sides) {
    box(body,.53,.087,.057,m.metal,.374,.56,side*.456);
    box(body,1.4,.022,.032,m.dark,0,.695,side*.455);
    for (const x of [-.574,-.173,.238,.62])
      box(body,.05,.055,.048,m.gold,x,.694,side*.455);
    box(body,.033,.177,.199,m.dark,.712,.561,.147*side);
    drum(body,.065,.065,.028,m.metal,.742,.561,.147*side).rotation.z=Math.PI/2;
    drum(body,.048,.048,.028,m.glass,.759,.561,.147*side).rotation.z=Math.PI/2;
    // The two forward radar antennas project beyond the bus.
    strut(body,[.61,.641,side*.36],[1.31,.641,side*.36],.018,m.cream);
    box(body,.19,.087,.099,m.dark,.77,.641,side*.36);
    box(body,.296,.087,.239,m.cream,-.068,.841,side*.193);
    drum(body,.082,.082,.026,m.glass,-.052,.897,side*.193);
  }
  const cells = texture(384,384,c => {
    const rand = random(24);
    c.fillStyle='#a9a998'; c.fillRect(0,0,384,384);
    for (let i=0;i<8;i++) for (let j=0;j<8;j++) {
      c.fillStyle=rand()<.55 ? '#1a345d' : '#223f6b';
      c.fillRect(i*48+1,j*48+1,46,46);
      c.fillStyle='#43648b';
      for (let k=0;k<6;k++) c.fillRect(i*48+3,j*48+5+k*7,42,1);
    }
  });
  const solar = finish(0xffffff,.13,.47,{map:cells});
  for (const side of sides) for (const dir of sides) {
    const wing = group(body,dir*.38,.82,side*.46);
    wing.rotation.y = dir*side*.34;
    wing.rotation.x = -.115*side;
    box(wing,.71,.033,1.013,m.gold,0,0,.51*side);
    box(wing,.676,.04,.967,solar,0,0,.51*side);
    for (const hinge of sides) box(wing,.084,.074,.162,m.metal,.21*hinge,0,0);
    box(wing,.022,.053,.99,m.gold,0,0,.51*side);
  }
  strut(body,[-.48,.75,0],[-.48,1.18,0],.045,m.gold);
  const dish = group(body,-.48,1.166);
  dish.rotation.x = .717;
  drum(dish,.248,.076,.075,m.gold);
  drum(dish,.233,.226,.024,m.cream,0,.044);
  strut(dish,[0,0,0],[0,.212,0],.017,m.gold);
  cameraMast(body,m,true);
}

function horizon(c,w,h) {
  const rand = random(323);
  c.fillStyle='#dfb695';
  c.fillRect(0,0,w,h);
  for (const [offset,size,color] of [[.195,.05,'#cf9f81'],[.24,.035,'#bb856a'],[.27,.021,'#a56851']]) {
    const ridge = [];
    let drift = 0;
    for (let i=0;i<=240;i++) {
      drift = .93*drift+rand()*.34-.17;
      const u = i/240, v = Math.sin(u*19+offset*33)+.56*Math.sin(34*u)+.32*Math.sin(89*u);
      ridge.push([u*w,h*(offset+size*(v*.63+drift))]);
    }
    path(c,[[0,h],...ridge,[w,h]],null,0,color);
    for (const [x,y] of ridge) line(c,x,y+5,x+w*.009,y+11+18*rand(),'#ffd9a81a',w*.004);
  }
  c.fillStyle='#bf8664';
  c.fillRect(0,h*.296,w,h);
  for (let i=0;i<310;i++) {
    const x=rand()*w, y=h*(.295+.026*rand());
    line(c,x,y,x+rand()*.083*w,y+rand()*2,i%2 ? '#f6c59440' : '#68382f29',1.4);
  }
}

// A contact shadow draped across the changing surface, including the dip.
function shadow(parent,mat,width,depth) {
  const geometry = new THREE.PlaneGeometry(width,depth,32,1).rotateX(-Math.PI/2);
  const patch = mesh(parent,geometry,mat);
  const p=geometry.attributes.position;
  return (x,z,ground) => {
    patch.position.set(x,.01,z);
    for (let i=0;i<p.count;i++) p.setY(i,ground(x+p.getX(i)));
    p.needsUpdate=true;
  };
}

function landscape(scene,root) {
  // Keep the dusty horizon at a fixed apparent distance as the ground moves.
  const backdrop = texture(1408,800,horizon);
  const sky = mesh(scene,new THREE.PlaneGeometry(1,10),
    new THREE.MeshBasicMaterial({map:backdrop,fog:false}),0,0,-10);
  scene.fog = new THREE.Fog(0xbf8664,49.6,54.6);
  const rand=random(439);
  const dust=texture(384,384,c=>{
    c.fillStyle='#cc8357';
    c.fillRect(0,0,384,384);
    for (let i=0;i<20500;i++) {
      c.fillStyle=i%2 ? '#ffcb8e49' : '#61292338';
      c.fillRect(rand()*384,rand()*384,1+rand()**4*6,rand()*3);
    }
  });
  dust.wrapS=dust.wrapT=THREE.RepeatWrapping;
  dust.repeat.set(12,10);
  const geometry = new THREE.PlaneGeometry(24,20,320,44).rotateX(-Math.PI/2);
  const v = geometry.attributes.position, colors=[];
  for (let i=0;i<v.count;i++) {
    const x=v.getX(i), z=v.getZ(i);
    const shade=.81+rand()*.16+.076*Math.cos(13*z+Math.sin(x*6));
    colors.push(shade,shade,shade);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  mesh(root,geometry,finish(0xffffff,0,1,{map:dust,vertexColors:true}),4);
  const stone = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),
    finish(0x90563c,0,1,{flatShading:true}),790);
  const tmp = new THREE.Object3D();
  const rocks = Array.from({length:stone.count},(_,i)=>{
    const x=rand()*18-5,z=rand()*12-6;
    const r=.012+rand()**3*(Math.abs(z)<1.48 ? .015 : .208);
    stone.setColorAt(i,new THREE.Color().setScalar(.34+.86*rand()));
    return {x,z,r,angle:rand()*TAU};
  });
  root.add(stone);
  const shadowMap = texture(128,128,c=>{
    for (let i=1;i<=22;i++) {
      const r=i/22;
      disc(c,64,64,64*r,'rgba(47,18,12,'+(.1*r)+')');
    }
  });
  const shade = new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
  const contacts = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4,2.4).rotateX(-Math.PI/2),
    shade,stone.count);
  root.add(contacts);
  const centre = shadow(root,shade,3.56,2.99);
  const points = Array.from({length:6},()=>shadow(root,shade,.79,.666));
  const tracks = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),finish(0x924d35,0,1),620);
  tracks.frustumCulled=false;
  root.add(tracks);
  let ground, vehicle;
  return (w,h,s,frame) => {
    sky.scale.x=10*w/h;
    const spec=vehicles[s.vehicle];
    if (!ground || s.vehicle!==vehicle || (ground===soil)!==s.rough) {
      vehicle=s.vehicle;
      ground=s.rough ? soil : ()=>0;
      const height = (x,z) => {
        const away = THREE.MathUtils.smoothstep(Math.abs(z),1.5,4);
        return ground(x)*(1-away)+away*(.07*Math.sin(x*2+z)+.055*Math.cos(5*z-x));
      };
      for (let i=0;i<v.count;i++) v.setY(i,height(v.getX(i)+4,v.getZ(i)));
      v.needsUpdate=true;
      geometry.computeVertexNormals();
      rocks.forEach(({x,z,r,angle},i)=>{
        tmp.position.set(x,height(x,z),z);
        tmp.rotation.set(.19,angle,angle*.095);
        tmp.scale.set(r,.48*r,.77*r);
        tmp.updateMatrix();
        stone.setMatrixAt(i,tmp.matrix);
        tmp.position.set(x+.12*r,height(x,z)+.007,z);
        tmp.rotation.set(-Math.atan((height(x,z+.02)-height(x,z-.02))/.04),0,
          Math.atan((height(x+.02,z)-height(x-.02,z))/.04));
        tmp.scale.setScalar(r);
        tmp.updateMatrix();
        contacts.setMatrixAt(i,tmp.matrix);
      });
      stone.instanceMatrix.needsUpdate=true;
      contacts.instanceMatrix.needsUpdate=true;
      const spacing=TAU*spec.radius/spec.cleats;
      tmp.scale.set(spacing*.39,.008,spec.width);
      for (let i=0;i<tracks.instanceMatrix.count;i++) {
        const x=Math.floor(i/2)*spacing-spec.axle;
        tmp.position.set(x,ground(x)+.005,sides[i%2]*spec.track);
        tmp.rotation.set(0,0,Math.atan((ground(x+.01)-ground(x-.01))/.02));
        tmp.updateMatrix();
        tracks.setMatrixAt(i,tmp.matrix);
      }
      tracks.instanceMatrix.needsUpdate=true;
    }
    tracks.count=2*Math.floor((frame.wheels[0].x+spec.axle)*spec.cleats/(TAU*spec.radius));
    centre(frame.pivot[0]+.138,-.08,ground);
    points.forEach((put,i)=>put(frame.wheels[i%3].x,sides[i%2]*spec.track,ground));
  };
}

function build(scene,s,current) {
  const m = {
    cream:finish(0xf8f4e6,.12,.61), gold:finish(0xe8ac4a,.4,.42), amber:finish(0xffba46,.19,.5),
    metal:finish(0xbec4c7,.52,.4), dark:finish(0x272b33,.24,.65),
    rim:finish(0x525764,.36,.5,{side:THREE.DoubleSide}), glass:finish(0x144474,.26,.18),
  };
  const stage = group(scene,0,-2.36), ground=group(stage);
  const paint = landscape(scene,ground);
  const models = Object.entries(vehicles).map(([name,spec])=>{
    const pivot=group(ground), body=group(pivot,0,-spec.lift-spec.radius);
    if (name==='perseverance') perseverance(body,m);
    else zhurong(body,m);
    const drive=suspension(body,spec,m);
    return frame=>{
      pivot.visible=s.vehicle===name;
      if (!pivot.visible) return;
      pivot.position.set(...frame.pivot,0);
      pivot.rotation.z=frame.pitch;
      drive(frame);
    };
  });
  return (w,h)=>{
    const frame=current();
    const scale=s.vehicle==='perseverance' ? Math.min(2.65,2.37*w/h) : Math.min(3.02,2.57*w/h);
    stage.scale.setScalar(scale);
    stage.rotation.set(.324,s.yaw,0);
    ground.position.x=-frame.pivot[0];
    paint(w,h,s,frame);
    for (const show of models) show(frame);
  };
}

function fallback(c,w,h,s,{pivot,pitch,wheels}) {
  const zh=s.vehicle==='zhurong', spec=vehicles[s.vehicle], r=spec.radius;
  const k=Math.min(w/(zh ? 3.4 : 4.5),h/(zh ? 2.86 : 3.5));
  horizon(c,w,h);
  c.translate(w/2,h*.812);
  c.scale(k,-k);
  const ground = [];
  for (let i=0;i<=240;i++) {
    const x=(i/240-.5)*w/k;
    ground.push([x,s.rough ? soil(x+pivot[0]) : 0]);
  }
  path(c,[[-w/k,-2],...ground,[w/k,-2]],'#935138',.032,'#a85d3e');
  const rand=random(122);
  for (let i=0;i<620;i++) {
    const x=rand()*18-5, y=(s.rough ? soil(x) : 0)-.05-rand()*.63;
    const d=.006+rand()**3*.031;
    line(c,x-pivot[0],y,x-pivot[0]+d,y,i%2 ? '#683326' : '#d38659',d*.77);
  }
  c.save();
  c.translate(0,pivot[1]);
  c.rotate(pitch);
  const deck = zh ? .29 : .35, mast=spec.height-spec.radius-spec.lift-.13;
  const shell = zh ? '#dfa746' : '#f6efe1';
  c.fillStyle='#67616a';
  c.fillRect(-spec.axle,-.165,2*spec.axle,deck+.18);
  c.fillStyle=shell;
  for (let i=0;i<4;i++) {
    const x=(i/2-1)*spec.axle+.014;
    c.fillRect(x,-.14,spec.axle*.5-.028,deck+.12);
    line(c,x+.055,deck-.085,x+.111,deck-.085,'#74737c',.021);
  }
  line(c,-.37,deck,-.37,deck+.29,'#594854',.04);
  line(c,-.54,deck+.26,-.19,deck+.393,'#ede5cf',.088);
  if (zh) {
    for (const sign of sides) {
      c.save();
      c.scale(sign,1);
      c.translate(.22,deck);
      c.rotate(.17);
      c.fillStyle='#473928'; c.fillRect(0,-.07,.947,.14);
      for (let i=0;i<7;i++) {
        c.fillStyle=i%2 ? '#2a4e75' : '#173756'; c.fillRect(.02+.13*i,-.054,.119,.108);
      }
      c.restore();
    }
  } else {
    c.save();
    c.translate(-.98,.14);
    c.rotate(-.33);
    c.fillStyle='#353741'; c.fillRect(-.83,-.186,.83,.372);
    for (const y of [-.225,-.091,0,.091,.225]) line(c,-.78,y,-.063,y,'#a2a3aa',.042);
    c.restore();
    line(c,.91,.187,1.216,.152,'#59565d',.135);
    disc(c,1.186,.055,.147,'#dbdadd','#4a4143',.041);
  }
  const x=spec.axle*.65;
  line(c,x,deck,x,mast,'#494147',.098);
  line(c,x+.016,deck,x+.016,mast,'#ede6d9',.049);
  for (const y of [deck+.065,mast-.19]) line(c,x-.052,y,x+.052,y,'#494147',.045);
  c.fillStyle=shell; c.fillRect(x-.18,mast-.13,.36,.26);
  c.fillStyle='#333543'; c.fillRect(x+.095,mast-.089,.182,.176);
  disc(c,x+.216,mast,.067,'#1e3b60','#7e9da8',.021);
  disc(c,x-.082,mast,.061,'#253346','#998e80',.021);
  c.restore();

  const pinX=-spec.axle/2*Math.cos(pitch)+(spec.lift-spec.bogie)*Math.sin(pitch);
  const pinY=pivot[1]-spec.axle/2*Math.sin(pitch)-(spec.lift-spec.bogie)*Math.cos(pitch);
  line(c,0,pivot[1],pinX,pinY,'#4a4143',.068);
  wheels.forEach(({x,y,turn},i)=>{
    const u=x-pivot[0];
    line(c,i ? pinX : 0,i ? pinY : pivot[1],u,y,'#4a4143',.068);
    disc(c,u,y,r,'#30313c','#9a9793',.019);
    for (let j=0;j<8;j++) {
      const a=TAU*j/8-turn;
      line(c,u,y,u+.89*r*Math.cos(a),y+.89*r*Math.sin(a),j ? '#d6d4cd' : '#ffbe53',.021);
    }
    disc(c,u,y,.056,'#545867');
  });
  disc(c,0,pivot[1],.072,'#bebdc2','#30313c',.025);
  disc(c,pinX,pinY,.051,'#bebdc2','#30313c',.02);
}

export function rovers(s) {
  if (!s.vehicle) Object.assign(s,{vehicle:'perseverance',rough:true,distance:0,yaw:-.65,playing:false});
  let drive, frame, origin;
  const read = readings(t('着陆日','Landed'),t('质量','Mass'),t('车高','Height'),t('轮径','Wheel diameter'));
  const rover = choices([['perseverance',t('毅力号','Perseverance')],['zhurong',t('天问一号 · 祝融号','Tianwen-1 · Zhurong')]],
    s.vehicle,vehicle=>reset(vehicle,s.rough));
  const road = choices([[true,t('起伏路','Bumpy')],[false,t('平地','Level')],['turn',t('平地转一圈','One turn'),'circle']],
    s.rough,mode=>{
      reset(s.vehicle,mode===true);
      if (mode==='turn') {
        s.goal=TAU*vehicles[s.vehicle].radius;
        s.playing=true;
        play.sync();
      }
    },'triple');
  const distance = range('distance',t('前进距离','Distance'),0,end,.001,s.distance,
    d=>d.toFixed(2)+' m',d=>{ stop(); s.distance=d; });
  const play=player(s,()=>{
    if (s.distance>=end) s.distance=0;
    if (!(s.distance<s.goal)) s.goal=end;
  });
  controls(rover,road,row('with-action',distance,play));
  const view=document.querySelector('#stage').dataset.renderer==='webgl';
  hint(view ? t('左右开车 · 上下转视角','Drag ↔ to drive · ↕ for view') : t('左右拖动开车','Drag to drive'));
  function stop() {
    s.playing=false;
    s.goal=end;
    play.sync();
  }
  function prepare() {
    drive=driveCourse(s.vehicle,s.rough);
    const {landed,mass,height,radius}=vehicles[s.vehicle];
    const zone=s.vehicle==='zhurong' ? t(' 北京时间',' UTC+8') : ' UTC';
    read(landed+zone,mass+' kg',height+' m',radius*200+' cm');
  }
  function reset(vehicle,rough) {
    stop();
    Object.assign(s,{vehicle,rough,distance:0});
    road.select(rough);
    prepare();
  }
  prepare();
  return {
    discovered: () => s.distance>=TAU*vehicles[s.vehicle].radius,
    scene:scene=>build(scene,s,()=>frame),
    draw:(c,w,h)=>fallback(c,w,h,s,frame),
    drag(x,y,start) {
      if (start) {
        stop();
        origin={x,y,distance:s.distance,yaw:s.yaw,width:document.querySelector('#stage').clientWidth};
      }
      s.distance=clamp(origin.distance+end*(x-origin.x)/origin.width,0,end);
      s.yaw=clamp(origin.yaw+(y-origin.y)*2.5/origin.width,-1.4,0);
    },
    tick(dt) {
      if (s.playing) {
        s.distance=Math.min(s.goal,s.distance+dt*.64);
        if (s.distance===s.goal) stop();
      }
      frame=drive(s.distance);
      distance.set(s.distance);
      const angle=Math.round(frame.pitch/DEG);
      const turns=(frame.wheels[0].turn/TAU).toFixed(2);
      if (!s.rough) result(turns==='1.00' ? t('转了一圈！','One turn!') : t('车轮转了 '+turns+' 圈',turns+' turns'));
      else if (angle===0) result(t('车身平稳','Level body'));
      else result((angle>0 ? t('抬头 ','Nose up ') : t('低头 ','Nose down '))+Math.abs(angle)+'°');
      return s.playing;
    },
  };
}
