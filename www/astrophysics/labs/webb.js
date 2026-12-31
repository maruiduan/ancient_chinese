import * as THREE from '../../shared/three/three.module.js';
import { clamp, DEG, TAU } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, choices, range, row, button, player, result, hint, instruments } from '../ui.js';
import { disc, line, path, random, ink, steel, white } from '../draw.js';
import { group, finish, mesh, box, drum, strut, texture, line3 } from '../space.js';

export const title = ['韦布的金镜', 'Webb’s gold mirror'];
export const explanation = [
  ['韦布太宽，得把两翼折到背后才能装进火箭。2022 年 1 月 5 日，次镜支架展开。7 日和 8 日，主镜两翼先后展开、锁定。18 块镀金镜片拼成一面大凹镜，把红外光反射到前方的圆形次镜。',
    'Webb folded both wings back to fit inside its rocket. In January 2022 the secondary mirror tripod opened on the 5th, then the two wings unfolded and latched on the 7th and 8th. The 18 gold-coated beryllium segments form a concave mirror that reflects infrared light to the round secondary mirror.'],
  ['为什么一颗星有 18 个像？每块镜片都能单独成像。2 月，工程师每次调整 6 块镜片，让星像在相机上重合。还要精调镜片的高度，才能像一面镜子那样看清远方。这里拉大了镜缝，快放了展开和叠像过程。',
    'Why 18 images of a single star? Each segment makes its own image. In February, engineers aimed six segments at a time to stack the images on the camera sensor. Fine adjustments to their heights still had to follow. Gaps are exaggerated and the motions sped up.'],
];

// NASA, SI units and mission dates. This replay starts with the sunshield
// tensioned and the secondary mirror already in place.
// https://science.nasa.gov/mission/webb/webbs-mirrors/
// https://science.nasa.gov/mission/webb/webbs-sunshield/
// https://science.nasa.gov/blogs/webb/2022/01/05/secondary-mirror-deployment-confirmed/
// https://science.nasa.gov/blogs/webb/2022/01/07/first-of-two-primary-mirror-wings-unfolds/
// https://science.nasa.gov/blogs/webb/2022/01/08/primary-mirror-wings-deployed-all-major-deployments-complete/
// https://science.nasa.gov/blogs/webb/2022/02/25/webb-mirror-alignment-continues-successfully/
// Nominal 103° hinge stroke from JWST Mission Operations Concept, MO-675:
// https://spacese.spacegrant.org/JWST_Mission_Operations_Concept_Document.pdf#page=172
const pitch = 1.32;
const radius = pitch / Math.sqrt(3);
const pivot = 2.25 * radius;
const sides = [-1, 1];
const hex = Array.from({ length:6 }, (_,i) => [Math.cos(i*TAU/6), Math.sin(i*TAU/6)]);
const smooth = THREE.MathUtils.smoothstep;

// Work in the plane of the primary mirror, looking along +Z towards the
// secondary. The port wing (+X) is on the viewer's right in a head-on view.
export const segments = [];
for (let column = -2; column <= 2; column++) {
  const n = 5-Math.abs(column);
  for (let j=0; j<n; j++) {
    const x = 1.5*radius*column, y = pitch*(j-(n-1)/2);
    if (!x && !y) continue;
    // A shallow, segmented bowl. Depth and support details are schematic.
    segments.push({ x,y,z:(x*x+y*y)/32,wing:Math.trunc(column/2) || 0 });
  }
}

// Two hinges then three groups of six images. Group membership illustrates
// the stacking principle, it does not prescribe the actual actuator sequence.
export function deployment(step) {
  const port = smooth(step,0,90), starboard = smooth(step,100,190);
  const stacked = segments.map((_,i) => smooth(step,200+i%3*40,240+i%3*40));
  return {
    angle: side => side*103*DEG*(1-(side>0 ? port : starboard)),
    inPlace: 12 + (step>=100 ? 3 : 0) + (step>=200 ? 3 : 0),
    stacked, count:stacked.filter(x => x===1).length,
  };
}

// In a dark environment real gold would be very dark too. Use a broad
// reflected studio light so that the direction of each wing stays legible.
// Each segment has the normals of its own patch of the curved mirror.
function goldSurface() {
  return new THREE.ShaderMaterial({
    vertexShader:`
      varying vec3 n;
      void main(){
        n = normalMatrix * normalize(vec3(-position.xy/16.,1.));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      void main(){
        vec3 r = reflect(vec3(0.,0.,-1.),normalize(n));
        float u = r.y*.84 - r.z*.54;
        float panel = smoothstep(-.84,-.37,u) * (1.-smoothstep(-.35,-.29,u));
        float edge = 1.-smoothstep(.002,.078,abs(u+.38));
        float side = smoothstep(-.28,.18,u);
        vec3 gold = vec3(.52,.19,.023) * (.69+.38*r.z);
        gold += vec3(.77,.5,.118) * (panel+.78*side);
        gold += vec3(.48,.42,.32) * (.68*edge+.45*pow(max(0.,r.y),5.));
        gl_FragColor = vec4(gold,1.);
        #include <colorspace_fragment>
      }`,
  });
}

function primary(root, { steel,carbon,black,brass }) {
  const wings = new Map();
  const gold = goldSurface();
  for (const side of sides) {
    const wing = group(root,side*pivot,0,-.39);
    wings.set(side,wing);
    box(wing,.12,3.1,.15,carbon,side*.52,0,.09);
    for (const y of [-1.04,1.04]) {
      box(root,.59,.13,.2,carbon,side*(pivot-.3),y,-.39);
      box(wing,.64,.15,.15,steel,side*.31,y);
      drum(wing,.11,.11,.48,black,0,y);
      for (const dy of [-.23,.23]) drum(wing,.116,.116,.064,brass,0,y+dy);
    }
  }
  for (const {x,y,z,wing} of segments) {
    const base = group(wings.get(wing) || root,x-wing*pivot,y,z+(wing ? .39 : 0));
    base.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(-x/16,-y/16,1).normalize());
    // Gold-coated face inside a thin silver bevel and graphite hexagonal cell.
    const plate = (r,d,offset,mat) => {
      const part = drum(base,r,r,d,mat,0,0,offset,6);
      part.rotation.set(Math.PI/2,Math.PI/6,0);
    };
    plate(radius,.19,-.16,carbon);
    plate(radius-.018,.052,-.041,steel);
    const face = new THREE.CircleGeometry(radius-.036,6);
    mesh(base,face,gold);
    drum(base,.29,.29,.22,black,0,0,-.35,12).rotation.x = Math.PI/2;
    for (let i=0;i<6;i+=2) {
      const [u,v] = hex[i];
      strut(base,[u*.54,v*.54,-.25],[u*.23,v*.23,-.46],.037,steel);
    }
  }
  return frame => {
    for (const [side,wing] of wings) wing.rotation.y = frame.angle(side);
  };
}

function telescope(root, mat) {
  const { carbon,black,steel,brass } = mat;
  const tube = (top,bottom,length,z,material,n=36) => {
    const part = drum(root,top,bottom,length,material,0,0,z,n);
    part.rotation.x = Math.PI/2;
    return part;
  };
  // Central aft optics baffle, open aperture and secondary mirror assembly.
  tube(.61,.68,.57,.21,black,6).rotateY(Math.PI/6);
  tube(.32,.54,1.03,.92,carbon,12);
  tube(.34,.34,.05,1.44,steel);
  tube(.29,.29,.06,1.45,black);
  tube(.37,.37,.07,7.04,brass);
  tube(.39,.39,.2,7.17,carbon);
  tube(.34,.35,.07,7.3,steel);
  tube(.265,.305,.17,7.39,black,12);
  tube(.12,.12,.05,7.5,steel);
  for (const [x,y] of [[0,3.35],[-1.5,-2.43],[1.5,-2.43]]) {
    const a = [x,y,.36], b = [x*.108,y*.108,7.19];
    box(root,.28,.26,.54,carbon,x,y,.15);
    strut(root,a,b,.048,carbon);
    for (const t of [.03,.49,.94]) {
      const p = q => a.map((v,i)=>v+q*(b[i]-v));
      strut(root,p(t),p(t+.034),.062,steel);
      strut(root,p(t+.012),p(t+.022),.067,black);
    }
  }
  // The science instruments and radiators sit behind the primary.
  box(root,2.42,4.5,1.91,black,0,-.49,-1.37);
  for (const side of sides) {
    box(root,.98,3.91,.22,carbon,side*.57,-.5,-2.42);
    for (let j=0;j<6;j++) {
      box(root,.9,.51,.05,steel,side*.57,j*.6-1.95,-2.54);
    }
    strut(root,[side,1.38,-2.37],[side,-2.21,-.33],.07,carbon);
  }
  drum(root,.57,.57,2.28,steel,0,-3.64,-.86,12);
  for (const y of [-3.4,-3.75,-4.1]) drum(root,.6,.6,.09,black,0,y,-.86,12);
}

// The shield is 21.197 by 14.162 metres, with separated membranes that
// diverge towards their edges. Subtle creases break up the foil reflection.
const shield = [[2,10.6],[7.08,0],[2,-10.6],[-2,-10.6],[-7.08,0],[-2,10.6]];
function sunshield(root,{ steel,carbon,brass,black }) {
  const rand = random(1189);
  for (let layer=0;layer<5;layer++) {
    const scale = 1-layer*.014;
    const edge = shield.map(([x,z])=>[x*scale,-5.19+.26*layer,z*scale]);
    const foil = finish([0xbb7774,0x998c9c,0xbcc0cd,0xacaebc,0xdee0e2][layer],.37,.49,{
      side:THREE.DoubleSide,flatShading:true,
    });
    const vertices = [], indices = [];
    for (let i=0;i<6;i++) {
      const a = edge[i], b = edge[(i+1)%6];
      const p = (r,u) => [
        (a[0]+(b[0]-a[0])*u)*r,
        (-4.91+layer*.075)*(1-r) + a[1]*r,
        (a[2]+(b[2]-a[2])*u)*r,
      ];
      const n = a[2]===b[2] ? 8 : 22;
      const base = vertices.length/3;
      for (let j=0;j<=12;j++) {
        for (let k=0;k<=n;k++) {
          const v = p(j/12,k/n);
          if (j>0 && j<12 && k && k<n) v[1] += (rand()-.5)*.054;
          vertices.push(...v);
          if (j && k) {
            const m = base+j*(n+1)+k;
            indices.push(m,m-1,m-n-2,m,m-n-2,m-n-1);
          }
        }
      }
      if (layer===4) {
        for (let k=0;k<n;k+=4) line3(root,[p(0,0),p(1,k/n)],0x5d6b79,.5);
        strut(root,[a[0],-5.2,a[2]],a,.038,brass);
      }
      strut(root,a,b,.023,steel);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    mesh(root,geo,foil);
  }
  box(root,3.44,1.37,3.47,carbon,0,-5.76);
  box(root,3.58,.17,3.54,brass,0,-6.36);
  for (const side of sides) {
    box(root,.18,.86,2.41,steel,side*1.77,-5.8);
    strut(root,[0,-5.6,0],[side*7.1,-5.19,0],.085,black);
    for (const z of [-10.6,10.6]) {
      strut(root,[side,-5.47,0],[side*2,-5.2,z],.07,carbon);
    }
  }
  // Power array on the warm, sun-facing side.
  box(root,2.38,.11,6.75,steel,0,-6.36,-5.05);
  const photovoltaic = finish(0x223d65,.24,.36);
  for (let i=0;i<8;i++) box(root,2.28,.14,.79,photovoltaic,0,-6.36,-2.1-.84*i);
}

// The two views share the same projection including in the canvas fallback.
// Fit the deployed envelope, not the moving wing, to keep the hinge stationary.
function framing(s,w,h) {
  const bounds = new THREE.Box3();
  const rot = new THREE.Euler(s.pitch,s.yaw,0,'XYZ');
  const include = (x,y,z) => bounds.expandByPoint(new THREE.Vector3(x,y,z).applyEuler(rot));
  for (const {x,y,z} of segments) for (const [u,v] of hex) include(x+radius*u,y+radius*v,z);
  for (const j of sides) for (const k of sides) {
    include(j*.39,k*.39,7.5);
    include(j*1.95,k*2.26,-2.6);
    if (s.full) include(j*1.8,-6.46,k*8.5);
  }
  if (s.full) for (const [x,z] of shield) {
    include(x,-5.2,z);
    include(x,-4.1,z);
  }
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const width = 10*w/h;
  const meter = smooth(s.step,190,200)*Math.min(3.9,width*.32);
  const scale = Math.min((width-.84-meter)/size.x, 7.55/size.y);
  const x = -center.x*scale-meter/2, y = -center.y*scale-.48;
  return { rot,scale,x,y,meter };
}

// A schematic NIRCam image cutout. Dots show the same star, once for
// each segment, initially arranged in the hexagonal calibration pattern.
function sensor(c,frame) {
  c.clearRect(0,0,256,256);
  disc(c,128,128,124,'#060e1e','#abbccc',3);
  disc(c,128,128,107,null,'#435068',2);
  for (const sign of sides) {
    line(c,128+105*sign,128,128+12*sign,128,'#435068',2);
    line(c,128,128+105*sign,128,128+12*sign,'#435068',2);
  }
  for (const [i,{ x,y }] of segments.entries()) {
    const k = 32*(1-frame.stacked[i]);
    const u = 128+k*x, v = 128-k*y;
    disc(c,u,v,8,'#ffc24d44');
    disc(c,u,v,4.4,white);
  }
  if (frame.count) disc(c,128,128,6+frame.count*.27,white);
}

function scene(root,s,current) {
  const body = group(root);
  const materials = {
    steel:finish(0xb9c4cc,.42,.45), carbon:finish(0x394459,.26,.47),
    black:finish(0x141c26,.21,.41), brass:finish(0xe7a555,.41,.3),
  };
  const fold = primary(body,materials);
  telescope(body,materials);
  sunshield(body,materials);
  const map = texture(256,256,()=>{});
  const detector = mesh(root,new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,
  }));
  let previous;
  return (w,h) => {
    const frame = current();
    const { rot,x,y,scale,meter } = framing(s,w,h);
    body.rotation.copy(rot);
    body.scale.setScalar(scale);
    body.position.set(x,y,0);
    fold(frame);
    detector.visible = !!meter;
    if (meter) {
      detector.position.set(5*w/h-.25-meter/2,0,22);
      detector.scale.setScalar(meter);
      if (s.step!==previous) {
        sensor(map.image.getContext('2d'),frame);
        map.needsUpdate = true;
        previous = s.step;
      }
    }
  };
}

function flat(c,w,h,s,frame) {
  const { rot,x,y,scale,meter } = framing(s,w,h);
  const project = (u,v,z,side=0) => {
    const p = new THREE.Vector3(u,v,z);
    if (side) {
      const axis = new THREE.Vector3(side*pivot,0,-.39);
      p.sub(axis).applyAxisAngle(new THREE.Vector3(0,1,0),frame.angle(side)).add(axis);
    }
    p.applyEuler(rot).multiplyScalar(scale);
    return [w/2+(x+p.x)*h/10,h/2-(y+p.y)*h/10,p.z];
  };
  const unit = h*scale/10;
  const beam = (a,b,d,color) => path(c,[project(...a),project(...b)],color,d*unit);
  beam([0,-5.72,-1],[0,-5.72,1],1.5,'#465469');
  for (let j=0;j<5;j++) {
    const k = 1-j*.014;
    path(c,shield.map(([x,z])=>project(x*k,-5.19+j*.26,z*k)),steel,1,j===4 ? '#a2b3c6' : '#596979');
  }
  for (const [x,z] of shield) beam([0,-4.61,0],[x*.944,-4.15,z*.944],.035,'#79869a');
  beam([0,-4.61,-.86],[0,-2,-.86],1.1,'#394559');
  beam([0,-4.61,-.86],[0,-2,-.86],.67,steel);
  beam([0,-2.3,-.92],[0,1.35,-.92],2.65,'#273347');
  for (const side of sides) {
    for (const y of [-1.04,1.04]) {
      beam([side*1.2,y,-.39],[side*pivot,y,-.39],.14,steel);
      beam([side*pivot,y,-.39],[side*2.29,y,.21,side],.14,steel);
    }
  }
  const tiles = segments.map(({x,y,z,wing}) => ({
    depth:project(x,y,z,wing)[2],fill:wing ? '#ffc868' : '#e8a43a',
    points:hex.map(([u,v])=>project(x+radius*u,y+radius*v,z,wing)),
  }));
  for (const tile of tiles.sort((a,b)=>a.depth-b.depth)) path(c,tile.points,ink,1.6,tile.fill);
  beam([0,0,0],[0,0,1.41],.76,'#283244');
  const [a,b] = project(0,0,1.41);
  disc(c,a,b,.32*unit,ink,steel,1.2);
  const [u,v] = project(0,0,7.2);
  for (const [x,y] of [[0,3.35],[-1.5,-2.43],[1.5,-2.43]]) {
    const [a,b] = project(x,y,.36);
    line(c,a,b,u,v,ink,3);
    line(c,a,b,u,v,steel,1);
  }
  disc(c,u,v,.039*h*scale,ink,steel,2);
  if (meter) {
    const factor = h*meter/2560;
    c.save();
    c.translate(w-(.25+meter)*h/10,h/2-128*factor);
    c.scale(factor,factor);
    // The cutout is opaque, so preserve the underlying scene around its rim.
    c.beginPath();
    c.arc(128,128,126,0,TAU);
    c.clip();
    sensor(c,frame);
    c.restore();
  }
}

export function webb(s) {
  if (s.step===undefined) Object.assign(s,{ step:0,playing:false,full:false,yaw:-.63,pitch:.23 });
  let frame,drag,lastStep;
  const show = instruments([t('主镜就位','In place'),''],['2022','']);
  const read = readings(t('主镜口径','Primary'),t('镜片对边距','Segment width'),t('次镜直径','Secondary'),t('遮阳板','Sunshield'));
  read('≈ 6.5 m','1.32 m','0.74 m',t('5 层','5 layers'));

  function seek(step) {
    s.playing = false;
    s.step = step;
    play.sync();
  }
  function advance() {
    const goal = [100,200,240,280,320].find(t => s.step<t);
    if (!goal) seek(0);
    else if (s.playing) seek(goal);
    else {
      s.goal = goal;
      s.playing = true;
      play.sync();
    }
  }
  const views = choices([[false,t('主镜特写','Mirror')],[true,t('望远镜全景','Observatory')]],s.full,
    full=>s.full=full);
  const position = range('deployment',t('任务进度','Progress'),0,320,1,s.step,
    n=>Math.floor(n/3.2)+'%',seek);
  const play = player(s,()=>{
    if (s.step>=320) s.step=0;
    s.goal = 320;
  },true);
  const next = button('webb-next','',advance,'next','primary');
  controls(views,position,row('launch',next,play));
  hint(t('拖动旋转，点一下继续','Drag to turn, tap to step'));

  return {
    discovered: () => s.step===320,
    scene:root=>scene(root,s,()=>frame),
    draw:(c,w,h)=>flat(c,w,h,s,frame),
    drag(x,y,start) {
      if (start) drag = { x,y,yaw:s.yaw,pitch:s.pitch };
      s.yaw = drag.yaw + (x-drag.x)*.01;
      s.pitch = clamp(drag.pitch+(y-drag.y)*.007,-.36,.88);
    },
    tap:advance,
    tick(dt) {
      if (s.playing) {
        s.step = Math.min(s.goal,s.step+dt*(s.step<200 ? 36 : 26));
        if (s.step===s.goal) seek(s.goal);
      }
      if (s.step===lastStep) return s.playing;
      lastStep = s.step;
      position.set(Math.floor(s.step));
      frame = deployment(s.step);
      const {inPlace,count} = frame;
      show(inPlace+'/18',s.step<=100 ? t('1月7日','Jan 7') : s.step<200 ? t('1月8日','Jan 8') : t('2月','Feb'));
      const action = s.step<100 ? t('展开第一翼','Open first wing') : s.step<200 ? t('展开第二翼','Open other wing') :
        s.step<320 ? t('合并 6 个星像','Stack six images') : t('再试一次','Try again');
      if (action!==next.textContent) next.show(action,'next');
      result(s.step<100 ? t('两翼各有 3 块镜片','3 per wing') :
        s.step<200 ? t('还差一翼','One wing left') :
        !count ? t('一颗星，18 个像','One star, 18 images') :
        s.step<320 ? t(count+' 个像已重合',count+' images stacked') : t('18 个像合成一个！','18 images in one!'));
      return s.playing;
    },
  };
}
