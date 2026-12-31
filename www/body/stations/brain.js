import { T, group, ball, tube, rod, drum, ring, post, base, sample, vec, tau, handle,
  brass, jade, dispose } from '../model.js';
import { clamp, smooth } from '../body-core.js';

// Lobe functions and nerves: Johns Hopkins Medicine, Brain Anatomy and How the Brain Works.
// https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain
// Sensory relays: https://pmc.ncbi.nlm.nih.gov/articles/PMC3690246/
// Fine touch and corticospinal pathways: NCBI Bookshelf NBK507888, NBK535423.
// The bends are schematic waypoints in display space, with one example per sense.
// Equal time between stops lets a child follow each relay, regardless of distance.
const thalamus=[[1.13,.39,.29],'丘脑','Thalamus'];
const stem=[[1.14,-.95,.14],'脑干','Brainstem'];
const cord=[[2.38,-2.48,0],'脊髓','Spinal cord'];
export const routes={
  sight:{
    name:['看见','See'],title:['眼睛看见光','Seeing light'],area:['枕叶','Occipital'],
    steps:[
      [[-2.36,-.36,.3],'视网膜','Retina'],[[-.76,-.67,.17],'视神经','Optic nerve'],
      thalamus,[[3.49,.47,1.35],'枕叶','Occipital lobe'],
    ],
  },
  hearing:{
    name:['听见','Hear'],title:['耳朵听见声音','Hearing sound'],area:['颞叶','Temporal'],
    steps:[
      [[-3.2,-.74,.35],'耳蜗','Cochlea'],[[-1.21,-1.1,.53],'听神经','Hearing nerve'],
      stem,thalamus,[[.34,.18,2.04],'颞叶','Temporal lobe'],
    ],
  },
  touch:{
    name:['触摸','Feel'],title:['指尖摸到东西','A fingertip touch'],area:['顶叶','Parietal'],
    steps:[
      [[-2.86,1.05,.12],'皮肤','Skin'],[[-2.92,-1.32,.12],'感觉神经','Sensory nerve'],
      cord,stem,thalamus,[[1.53,1.75,1.9],'顶叶','Parietal lobe'],
    ],
  },
  move:{
    name:['挥手','Wave'],title:['挥一挥手','Waving a hand'],area:['额叶','Frontal'],
    steps:[
      [[.85,1.76,1.82],'额叶','Frontal lobe'],stem,cord,
      [[-.62,-2.05,.24],'运动神经','Motor nerve'],[[-2.93,-1.59,.17],'肌肉','Muscles'],
    ],
  },
};

// A single time coordinate drives the brass bead, labels, manual scrubbing and
// hand movement. Keep the caption on each waypoint through half of the next leg.
export function signalAt(route,position) {
  const end=route.steps.length-1;
  const phase=clamp(position,0,end);
  const leg=Math.floor(phase), u=leg+smooth(phase-leg);
  return {u:u/end,step:Math.round(u),done:phase===end};
}

function notes(note,t) {
  const section=note(t('感觉传进来，动作传出去','Signals in, movements out'),
    t('眼睛的视网膜感受光，内耳像蜗牛壳的耳蜗感受声音振动，指尖皮肤能感受轻触。这些信号沿神经传递，经过丘脑等中转站，分别送到大脑的枕叶、颞叶和顶叶。试着把金珠往回拖，找找哪几条路经过同一站。',
      'Light reaches the retina. Sound vibrations reach the spiral cochlea in the inner ear. Receptors in a fingertip detect fine touch. These signals travel along nerves and relay through the thalamus to the occipital, temporal and parietal lobes respectively. Drag the bead back to find a shared stop.'),
    t('想挥右手时，左侧额叶的运动区发出信号，经脑干和脊髓，再由运动神经带给肌肉。许多脑区会一起工作。绿色只标出参与的一个区域，箭头示意信号方向，省略了一些中转和左右交叉。器官的相对位置、大小和播放速度都做了调整。',
      'To wave your right hand, the motor cortex in your left frontal lobe sends signals through the brainstem and spinal cord. Motor nerves carry the message to muscles. Many areas work together. Green marks one region involved. The arrows skip some relays and crossings. Positions, sizes and playback speed are illustrative.'));
  const credit=document.createElement('p');
  credit.className='credit';
  function link(url,label) {
    const a=document.createElement('a');
    a.href=url;
    a.textContent=label;
    return a;
  }
  credit.append(link('https://sketchfab.com/3d-models/human-brain-c9c9d4d671b94345952d012cc2ea7a24','Human Brain'),
    ' · AH (agher08) · Sketchfab · ',link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0'),
    t('。已精简网格索引和贴图，调整方向与材质，添加脑区标色。',
      '. Repacked indices, reduced texture set, rotated, adjusted materials and highlighted regions.'));
  section.append(credit);
}

// The eye, cochlea and hand are movable teaching specimens mounted beside the brain.
function eye(parent) {
  const g=group(parent,[-2.97,-.36,0]);
  ball(g,0xfff4df,[0,0,0],.89);
  const iris=group(g);
  iris.rotation.y=-.57;
  iris.rotation.x=-.08;
  ball(iris,0x453528,[0,0,.8],.48,.48,.122);
  ball(iris,0x946334,[0,0,.82],.435,.435,.119);
  for (let i=0;i<48;i++) {
    const a=tau*i/48, c=Math.cos(a), s=Math.sin(a);
    const r=.399+.021*Math.cos(13*i);
    rod(iris,i%3?0x613a22:0xd79a54,[c*.19,s*.19,.934],[c*r,s*r,.867],.011,.006);
  }
  ball(iris,0x221c17,[0,0,.94],.206,.206,.048);
  ball(iris,0xfff9eb,[-.092,.139,.976],.066,.062,.023);
  for (let i=0;i<11;i++) {
    const a=tau*i/11;
    const vessel=(b,angle)=>[.894*Math.cos(angle)*Math.sin(b),.894*Math.sin(angle)*Math.sin(b),.894*Math.cos(b)];
    tube(iris,0xcb8274,sample(10,u=>vessel(1.75-u*(.72+.17*Math.cos(3*i)),a+.034*Math.sin(9*u+i))),.009);
  }
  post(g,0,-2.47,0,1.63);
  drum(g,brass,[0,-.866,0],.322,.112,.196);
  return g;
}

function innerEar(parent) {
  const ear=group(parent,[-3,-.36,0]);
  post(ear,0,-2.47,0,1.44);
  const enamel=0xdfb17a;
  const vestibule=[.26,.08,0];
  for (const [rx,ry,rz] of [[-.56,.25,-.37],[.91,.24,.47],[-1.33,-.9,.96]]) {
    const canal=group(ear,vestibule);
    canal.rotation.set(rx,ry,rz);
    tube(canal,enamel,sample(26,u=>[.48*Math.sin(u*tau),.62-.59*Math.cos(u*tau),0]),.093);
    ball(canal,enamel,[-.27,.14,0],.173,.24,.153).rotation.z=.6;
  }
  ball(ear,enamel,vestibule,.41,.32,.33);
  // The cochlear spiral tapers from its broad base to the apex.
  const spiral=u=>{
    const a=1.05-u*tau*2.5, r=.67*(1-u);
    return [-.22+r*Math.cos(a),-.42+r*Math.sin(a),u*.62];
  };
  for (let i=0;i<10;i++) {
    const path=sample(10,u=>spiral((i+u)/10));
    const r=.214-.012*i;
    tube(ear,enamel,path,r);
    ball(ear,enamel,path.at(-1),r);
  }
  return ear;
}

function hand(parent) {
  const g=group(parent,[-2.97,-1.28,0]);
  post(g,0,-1.55,0,.77);
  const skin=0xd9946d;
  rod(g,skin,[0,-.92,0],[0,.04,0],.431,.352);
  drum(g,jade,[0,-.926,0],.472,.157);
  ring(g,brass,[0,-.96,0],.458,.028,true);
  const palm=group(g);
  ball(palm,skin,[0,.533,0],.657,.84,.236);
  ball(palm,skin,[.263,.442,.146],.337,.547,.129).rotation.z=-.22;
  ball(palm,skin,[-.324,.577,.094],.305,.564,.123).rotation.z=.163;
  for (const [x,y,l,w,a] of [
    [-.466,.875,.911,.136,.18],[-.183,1.025,1.115,.144,.086],
    [.118,1.075,1.27,.147,.009],[.419,.984,1.195,.151,-.086],[.397,.357,.981,.18,-.846],
  ]) {
    const digit=group(palm,[x,y,.044]);
    digit.rotation.z=a;
    rod(digit,skin,[0,0,0],[0,l,0],w,w*.82);
    ball(digit,skin,[0,0,0],w,w*1.17,w);
    ball(digit,skin,[0,l,0],w*.82,w*.887,w*.82);
    for (const k of [.45,.748]) {
      tube(digit,0xae674c,sample(7,u=>[(u-.5)*w*1.19,l*k+.016*Math.sin(Math.PI*u),w*(.893-.6*(u-.5)**2)]),.011);
    }
  }
  return {g,palm};
}

// Contact shadow and carved ridges keep the fallback legible in the Canvas
// projection as well as while the local asset is loading.
const origin=[1.08,.45,0];
function sketch(parent) {
  const g=group(parent,origin);
  const flesh=0xda9382, soft=0xe9ab91;
  for (const side of [-1,1]) {
    ball(g,flesh,[0,.37,.96*side],2.61,1.58,.998);
    ball(g,flesh,[.22,-.59,1.06*side],1.71,.863,.922);
    for (let i=0;i<15;i++) {
      const x=(i-7)*.354;
      const r=Math.sqrt(1-(x/2.76)**2);
      const path=sample(23,u=>{
        const a=(u-.63)*Math.PI;
        return [x+.118*Math.cos(a*6+i),.316+1.588*r*Math.sin(a),
          side*(.989+.963*r*Math.cos(a)+.048*Math.sin(a*7+i))];
      });
      tube(g,i%2?soft:0xe7a68e,path,.189);
    }
    ball(g,flesh,[1.42,-1.064,.536*side],.902,.715,.713);
    for (let i=0;i<11;i++) {
      const y=.11*(i-5), r=Math.sqrt(1-(y/.72)**2);
      tube(g,soft,sample(20,u=>[1.42+.886*r*Math.cos(tau*u),y-1.074,side*(.536+.731*r*Math.sin(tau*u))]),.054);
    }
  }
  tube(g,soft,[[0,-.63,0],[0,-1.41,0],[.49,-2,0],[1.294,-2.91,0]],.293);
  ball(g,soft,[0,-1.49,0],.49,.592,.492);
  return g;
}

let pending;
function specimen(root,webgl,request,canvas) {
  const fallback=sketch(root);
  const marker=ball(root,0x158777,[0,0,0],.35);
  let selected, cortex;
  function highlight(route) {
    selected=route;
    const [p]=route===routes.move?route.steps[0]:route.steps.at(-1);
    marker.position.fromArray(p);
    if (!cortex) return;
    const {position,color}=cortex.geometry.attributes;
    const strip=route===routes.touch || route===routes.move;
    for (let i=0;i<position.count;i++) {
      const dy=position.getY(i)+origin[1]-p[1];
      const dx=-position.getZ(i)+origin[0]-p[0]-(strip?.29*dy:0);
      const dz=position.getX(i)-p[2];
      const radius=Math.hypot(dx/(strip?.27:.68),dy/(strip?.72:.48),dz/.89);
      const v=1-smooth((radius-.78)/.29);
      color.setXYZ(i,1-.97*v,1+.85*v,1+1.17*v);
    }
    color.needsUpdate=true;
  }
  if (!webgl) return highlight;
  pending ??= import('../../shared/three/addons/loaders/GLTFLoader.js')
    .then(({GLTFLoader})=>new GLTFLoader().loadAsync(new URL('../assets/models/brain.glb',import.meta.url).href))
    .catch(()=>{ pending=null; return null; });
  pending.then(asset=>{
    if (!asset || !root.parent) return;
    const specimen=asset.scene.clone();
    specimen.traverse(child=>{
      if (child.isMesh && child.material.name==='BRAIN_LOW_1001') cortex=child;
    });
    if (!cortex) return;
    // Region tints are per mount. Keep the cached specimen immutable.
    cortex.geometry=cortex.geometry.clone();
    const n=cortex.geometry.attributes.position.count;
    cortex.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));
    cortex.material=cortex.material.clone();
    cortex.material.vertexColors=true;
    highlight(selected);
    specimen.rotation.y=-Math.PI/2;
    specimen.position.fromArray(origin);
    dispose(fallback);
    dispose(marker);
    root.add(specimen);
    canvas.dataset.model='brain';
    request();
  });
  return highlight;
}

// Draw the route as an annotation over the opaque cortex. Colour, depth order
// and hit targets are shared with the Canvas fallback.
function ink(color) {
  return new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthTest:false,depthWrite:false});
}
function overlay(part,layer) {
  part.renderOrder=layer;
  part.userData.layer=layer*10;
  return part;
}
function trail(parent,route) {
  const curve=new T.CatmullRomCurve3(route.steps.map(([point])=>vec(...point)));
  const dark=ink(0x184c43), ivory=ink(0xfff7db);
  const line=group(parent);
  overlay(tube(line,ivory,curve,.057),1);
  overlay(tube(line,dark,curve,.032),2);
  for (const [i,[p]] of route.steps.entries()) {
    overlay(ball(line,dark,p,.102),3);
    overlay(ball(line,ivory,p,.063),4);
    if (!i) continue;
    const u=(i-.36)/(route.steps.length-1);
    const point=curve.getPoint(u), dir=curve.getTangent(u);
    const a=point.clone().addScaledVector(dir,-.12), b=point.clone().addScaledVector(dir,.175);
    overlay(rod(line,dark,a.toArray(),b.toArray(),.117,.003),3);
  }
  return {curve,line};
}
function bead(parent) {
  const g=group(parent);
  overlay(ball(g,ink(0x764319),[0,0,0],.207),5);
  overlay(ball(g,ink(0xffc44c),[0,0,0],.166),6);
  overlay(ball(g,ink(0xfff9d7),[-.04,.058,.041],.061),7);
  handle(g,[0,0,0],.476);
  return g;
}

export function brain({root,s,webgl,canvas,t,request,watch,caption,reading,key,sound,controls,note,pressed,reduced}) {
  s.route ??= 'sight';
  s.time ??= 0;
  s.playing ??= false;
  notes(note,t);
  base(root,-2.83,8.52,2.64);
  post(root,2.425,-2.83,0,.343,.181);
  const highlight=specimen(root,webgl,request,canvas);
  const {g:handModel,palm}=hand(root);
  const models={sight:eye(root),hearing:innerEar(root),touch:handModel,move:handModel};
  const pulse=bead(root);
  const buttons=new Map();
  let route, curve, line;
  function start() {
    s.time=0;
    s.playing=true;
    request();
  }
  function choose(id) {
    route=routes[id];
    s.route=id;
    caption(t(...route.title),t('点一下或拖动金珠。','Tap or drag the bead.'));
    key(['gold',t('信号','Signal')],['teal',t(...route.area)]);
    for (const [name,b] of buttons) pressed(b,name===id);
    for (const model of Object.values(models)) model.visible=model===models[id];
    if (line) dispose(line);
    ({curve,line}=trail(root,route));
    highlight(route);
  }
  for (const [id,item] of Object.entries(routes)) {
    const button=document.createElement('button');
    button.textContent=t(...item.name);
    button.dataset.route=id;
    button.onclick=()=>{ if (s.route!==id) choose(id); start(); };
    controls.append(button);
    buttons.set(id,button);
  }
  choose(s.route);

  const replay=()=>{ sound('tap'); start(); };
  for (const model of new Set(Object.values(models))) watch(model,{tap:replay});
  // Recover the pointer's projected displacement from the studio's rotated
  // axis deltas. Select the closest point along the visible route.
  let startPoint;
  watch(pulse,{
    tap:replay,
    start() {
      s.playing=false;
      startPoint=pulse.position.clone().applyQuaternion(root.quaternion);
    },
    move(dx,dy) {
      const axis=vec(1,0,0).applyQuaternion(root.quaternion);
      const x=startPoint.x+dx*Math.max(.15,axis.x**2)/(axis.x||1);
      const y=startPoint.y+dy*vec(0,1,0).applyQuaternion(root.quaternion).y;
      let best=Infinity;
      const p=vec();
      for (let i=0;i<=40*(route.steps.length-1);i++) {
        const time=i/40;
        curve.getPoint(signalAt(route,time).u,p).applyQuaternion(root.quaternion);
        const distance=(p.x-x)**2+(p.y-y)**2;
        if (distance<best) { best=distance; s.time=time; }
      }
    },
  });
  return {
    size:[9.43,7.55],pitch:.091,yaw:.054,
    update(dt) {
      const end=route.steps.length-1;
      if (s.playing) s.time=Math.min(end+1.36,s.time+dt*1.23);
      const {u,step,done}=signalAt(route,s.time);
      const [,zh,en]=route.steps[step];
      reading(t(zh,en));
      curve.getPoint(u,pulse.position);
      const wave=route===routes.move && done && !reduced;
      palm.rotation.z=wave?Math.sin((s.time-end)*tau/1.36)*.276:0;
      if (done && (!wave || s.time>=end+1.36)) s.playing=false;
      return s.playing;
    },
  };
}
