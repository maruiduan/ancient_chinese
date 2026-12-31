import { T, group, mesh, surface, sample, tube, vec } from '../model.js';
import { shade } from '../../biology/shapes.js';
import { clamp, smooth } from '../body-core.js';

// Cleveland Clinic, tooth functions and tissues, including the root covering
// https://my.clevelandclinic.org/health/articles/24655-teeth
// https://my.clevelandclinic.org/health/body/24659-tooth-pulp
// Scheid & Weiss, Woelfel's Dental Anatomy, ch. 5, mandibular second molar
// https://downloads.lww.com/wolterskluwer_vitalstream_com/sample-content/9781608317462_Scheid/samples/Chapter05.pdf
// Root variations https://www.ncbi.nlm.nih.gov/books/NBK589696/
// Original enlarged lower permanent teeth. Only canals in the plane of the
// section are shown. Coordinates describe a teaching model, not measurements.
const teethByShape={
  incisor:{
    name:['门牙','Incisor'], job:['切断','cuts'], title:['门牙能切断食物','Incisors cut food'],
    crown:[[.58,.28,.72],[.68,.68,.76],[.84,1.39,.55],[.95,2.15,.24],
      [.91,2.47,.13],[.81,2.55,.08],[.42,2.57,.04],[0,2.55,0]],
    dentin:[[.48,.32],[.63,1.28],[.74,2.15],[.56,2.23],[.18,2.16]],
    pulp:[[.14,.28],[.21,1.24],[.32,1.79],[.12,1.71]],
    travel:1.38,
  },
  canine:{
    name:['犬牙','Canine'], job:['撕开','tears'], title:['犬牙能撕开食物','Canines tear food'],
    crown:[[.64,.52,.81],[.79,1,.84],[.91,1.63,.72],[.83,2.02,.54],
      [.52,2.34,.34],[.12,2.65,.104],[0,2.68,0]],
    dentin:[[.57,.56],[.69,1.38],[.63,1.88],[.37,2.06],[.08,2.31]],
    pulp:[[.15,.52],[.24,1.36],[.16,1.73],[.036,1.96]],
    travel:1.36,
  },
  molar:{
    name:['磨牙','Molar'], job:['磨碎','grinds'], title:['磨牙能磨碎食物','Molars grind food'],
    crown:[[1.23,.49,1.17],[1.37,.87,1.35],[1.48,1.42,1.45],[1.44,1.89,1.37],
      [1.31,2.17,1.19],[1.06,2.32,.99],[.78,2.32,.74],[.33,2.29,.32],[0,2.27,0]],
    dentin:[[1.14,.52],[1.24,1.25],[1.11,1.87],[.79,2.06],[.34,1.91]],
    pulp:[[.73,.23],[.71,.74],[.81,1.52],[.46,1.32],[.18,1.26]],
    travel:1.89,
  },
};
const tissues={
  enamel:{color:0xf5efe2,roughness:.25,name:['牙釉质','Enamel'],role:['保护牙冠','protects crown']},
  cementum:{color:0xe0c5a2,roughness:.58,name:['牙骨质','Cementum'],role:['覆盖牙根','covers root']},
  dentin:{color:0xedb361,roughness:.59,name:['牙本质','Dentin'],role:['支撑外层','supports enamel']},
  pulp:{color:0xc76156,roughness:.54,name:['牙髓','Pulp'],role:['有血管和神经','vessels & nerves']},
};

// A faint tooth-grain on the section, with lines radiating from the pulp.
// Use model x/y as UVs so grains line up on opposite sides of the cut.
function grain(kind) {
  const w=256, h=448, pixels=new Uint8Array(w*h*4);
  let seed=14;
  for (let i=0;i<w*h;i++) {
    const x=(i%w/w-.5)*3.3, y=(Math.floor(i/w)/h-.5)*5.8;
    const f=kind==='molar'?.64:0;
    const angle=Math.atan2(y-.8,x-f*Math.tanh(2*x));
    seed=seed*16807%2147483647;
    const grain=225+seed%23+8*Math.cos(96*angle+.5*Math.sin(y*18));
    pixels.set([grain,grain-3,grain-6,255],4*i);
  }
  const map=new T.DataTexture(pixels,w,h);
  map.offset.set(.5,.5);
  map.repeat.set(1/3.3,1/5.8);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function face(g,paint,outline,z,map=null) {
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
  const {color,roughness}=paint;
  const part=mesh(g,new T.ShapeGeometry(shape),{color,roughness,side:T.DoubleSide,map},[0,0,z]);
  part.userData.outline=outline.map(([x,y])=>[x,y,0]);
}

// Sweep a sequence of rounded cross sections from the neck of the tooth.
// Both the exterior and its cut face share the same sampled edge.
function shell(g,paint,profile,point,paired=false) {
  const curve=new T.CatmullRomCurve3(profile.map(p=>vec(...p)));
  const columns=sample(37,u=>-Math.cos(Math.PI*u));
  // Where two roots join the trunk the shared rim has matching vertices.
  const steps=paired?[...columns.map(u=>(u-1)/2),...columns.slice(1).map(u=>(u+1)/2)]:columns;
  const rings=curve.getPoints(36);
  // Collapse the tip to one point exactly. A near-zero radius from spline
  // rounding can leave sliver triangles with undefined ray interpolation.
  rings[rings.length-1]=curve.points.at(-1);
  const rows=rings.map(p=>steps.map(u=>point(p,u)));
  const edge=rows.map(row=>row[0]).concat(rows.map(row=>row.at(-1)).reverse());
  const skin=surface(g,{color:paint.color,roughness:paint.roughness},rows,edge);
  skin.userData.strips=rows;
  face(g,paint,edge,0);
  return skin;
}

function crown(g,kind,c) {
  shell(g,c,teethByShape[kind].crown,({x:r,y,z:d},u)=>{
    const flat=kind==='incisor'?3.5:kind==='canine'?2.1:2.8;
    const p=2+(flat-2)*smooth((y-.58)/.67);
    const x=r*u;
    let z=d*Math.pow(1-Math.abs(u)**p,1/p);
    if (kind==='molar') {
      // Four cusps, separated by the central and buccolingual grooves.
      const ridge=v=>Math.exp(-(((Math.abs(v)-.78)/.49)**2));
      const cusp=smooth((y-1.7)/.6);
      y+=cusp*(.37*ridge(x)*ridge(z)+.07*ridge(x)-.071*Math.exp(-40*x*x));
      y+=cusp*(.052*x-.054*z+.032*Math.sin(6*x+z));
      z*=1-smooth(y-.91)*(.054*Math.exp(-27*x*x)+.016*Math.sin(7*x-.55*y));
    } else if (kind==='incisor') {
      y+=.024*Math.cos(7*x)*smooth((y-2)/.52);
      z*=1+.027*Math.cos(7*x)*smooth(y-.28);
    } else {
      y-=x*.10*smooth(y-1);
      z*=1-.08*x*smooth(y-.52);
    }
    return [x,y,z];
  });
}

function roots(g,kind,c) {
  const [width,neck,depth]=teethByShape[kind].crown[0];
  if (kind!=='molar') {
    shell(g,c,[[width,neck,depth],[width*.95,-.38,depth*.93],[.4,-1.48,.56],
      [.22,-2.35,.29],[.11,-2.61,.14],[0,-2.68,0]],({x:r,y,z:d},u)=>
      [r*u+.25*smooth((-y-1.06)/1.62),y,d*Math.sqrt(1-u*u)]);
    return;
  }
  // Narrow the centre of the root trunk to meet two separate roots.
  const trunk=shell(g,c,[[width,neck,depth],[1.19,.18,1.10],[1.18,-.18,.98]],
    ({x:r,y,z:d},u)=>{
      const fork=smooth((neck-y)/(neck+.18));
      const z=Math.sqrt(1-u*u+fork*(u*u-(2*Math.abs(u)-1)**2));
      return [r*u,y,d*z];
    },true);
  for (const side of [-1,1]) {
    const root=shell(g,c,[[.59,-.18,.98],[.52,-.61,.88],[.37,-1.54,.65],
      [.2,-2.36,.33],[.1,-2.59,.15],[0,-2.66,0]],({x:r,y,z:d},u)=>{
      const f=clamp((-y-.18)/2.48);
      const x=.59*side+side*.39*Math.sin(f*2.15)+.17*f*f;
      return [x+r*u,y+.08*f*side,d*Math.sqrt(1-u*u)];
    });
    const upper=trunk.geometry.attributes.normal, lower=root.geometry.attributes.normal;
    const offset=upper.count-(side===1?37:73);
    for (let i=0;i<37;i++) {
      const n=vec().fromBufferAttribute(upper,offset+i)
        .add(vec().fromBufferAttribute(lower,i)).normalize();
      upper.setXYZ(offset+i,n.x,n.y,n.z);
      lower.setXYZ(i,n.x,n.y,n.z);
    }
  }
}

function inside(groups,kind,map) {
  const {dentin,pulp}=teethByShape[kind];
  const molar=kind==='molar';
  const right=molar?[[1.12,-.37],[1.23,-1.6],[1.11,-2.51],[.88,-1.61],[.48,-.63],[.13,-.08]]:
    [[.43,-.78],[.34,-1.45],[.31,-2.35],[.25,-2.58]];
  const left=molar?[[-1.12,-.37],[-1.11,-1.6],[-.76,-2.64],[-.64,-1.61],[-.42,-.63],[-.13,-.08]]:
    [[-.43,-.78],[-.31,-1.45],[.10,-2.35],[.22,-2.58]];
  const sides=(upper,a,b)=>[...upper.map(([x,y])=>[-x,y]).reverse(),...b,...a.reverse(),...upper];
  function section(id,outline,z) {
    const curve=new T.CatmullRomCurve3(outline.map(([x,y])=>vec(x,y,0)),true);
    face(groups[id],tissues[id],curve.getPoints(120),z,map);
  }
  section('dentin',sides(dentin,right,left),.009);
  section('pulp',sides(pulp,molar?
    [[.82,-.35],[1.04,-1.65],[1.09,-2.45],[.87,-1.47],[.53,-.5],[.24,.19]]:
    [[.1,-1],[.23,-2.48]],molar?
    [[-.82,-.35],[-.91,-1.65],[-.76,-2.55],[-.75,-1.47],[-.5,-.5],[-.24,.19]]:
    [[-.1,-1],[.20,-2.48]]),.018);

  // A nerve and two vessels enter through each root tip, branching in the pulp.
  for (const sign of molar?[-1,1]:[0]) {
    const path=molar?[[sign===1?1.08:-.76,-2.66+.08*sign],[sign*.96+.07,-1.65],
      [sign*.74+.02,-.64],[sign*.57,.15],[sign*.47,.72],[sign*.60,1.17]]:
      [[.25,-2.68],[.09,-1.65],[.008,-.64],[0,.15],[.02,.72],[0,1.48]];
    for (const [i,color] of [0x364d7a,0xffc34b,0xaa1823].entries()) {
      const points=path.map(([x,y],j)=>[x+(i-1)*(.025+.012*j),y,.043+.012*Math.sin(i*3+j*2)]);
      tube(groups.pulp,color,points,.019);
      const [x,y,z]=points[4];
      const dx=molar?-sign*(.27+.065*i):i===1?-.13:.11;
      const branch=[x+dx,y+.22+.06*i,.05];
      tube(groups.pulp,color,[[x,y,z],[x+dx*.46,y+.07*i,.04],branch],.012);
      tube(groups.pulp,color,[branch,[x+dx*.91,y+.33+.04*i,.04],[x+dx*.71,y+.42+.02*i,.04]],.009);
      if (molar) {
        const [ox,oy,oz]=points[3];
        tube(groups.pulp,color,[[ox,oy,oz],[ox*.6,.46,.04],[ox*.3,.54-.055*i,.05],
          [ox*.08,.74-.08*i,.05]],.012);
      }
    }
  }
}

export function makeTooth(parent,kind) {
  const map=grain(kind);
  const sides=[-1,1].map(sign=>{
    const half=group(parent);
    const groups={};
    for (const id of Object.keys(tissues)) groups[id]=group(half);
    // The front half faces outward towards +Z. A reflected group reverses
    // just the outside shells, leaving the cut surfaces facing each other.
    const top=group(groups.enamel), bottom=group(groups.cementum);
    top.scale.z=bottom.scale.z=-1;
    crown(top,kind,tissues.enamel);
    roots(bottom,kind,tissues.cementum);
    inside(groups,kind,map);
    half.scale.z=sign;
    return {half,sign,groups};
  });
  const {travel}=teethByShape[kind];
  return {
    sides,travel,
    separate(value) {
      const amount=clamp(value);
      for (const {half,sign,groups} of sides) {
        half.position.x=sign*travel*amount;
        half.position.z=-sign*.078*smooth(amount/.12);
        groups.dentin.visible=groups.pulp.visible=amount>0;
      }
    },
  };
}

export function teeth({root,s,t,caption,reading,key,watch,controls,note,pressed,sound,webgl}) {
  s.tooth ??= 'molar';
  s.open ??= 1;
  const choices=document.createElement('div');
  choices.className='choices';
  const track=document.createElement('label'), slider=document.createElement('input');
  track.className='track';
  slider.type='range';
  slider.id='tooth-section';
  slider.setAttribute('aria-label',t('分开牙齿模型','Separate the tooth model'));
  const start=document.createElement('span'), end=document.createElement('span');
  start.textContent=t('合上','Close');
  end.textContent=t('分开','Open');
  track.append(start,slider,end);
  controls.replaceChildren(choices,track);
  note(t('牙齿里面也有神经吗？','Can a tooth feel?'),
    t('咬一口苹果，薄薄的门牙能切断果肉，尖尖的犬牙能撕开食物，后面宽大的磨牙能把食物磨碎。模型放大了三种下排恒牙，恒牙里还有前磨牙。比一比，哪颗的咀嚼面像小山丘？',
      'Imagine biting an apple. The thin edge of an incisor cuts it, a pointed canine can tear it and broad molars grind the pieces. These are enlarged examples of three lower permanent teeth. Adults have premolars too. Which tooth has little hills for chewing?'),
    t('牙冠外面坚硬的牙釉质保护牙齿，下面的牙本质支撑它。牙根外面覆盖着牙骨质。沿着牙根找一找，血管和神经从根尖进入牙髓，牙齿也能感到冷热。切面只画了经过这里的根管，牙根和根管的数量会有差别。',
      'Hard enamel coats the crown. Dentin supports the enamel. Cementum covers the root. Follow the vessels and nerves from the root tips into the pulp. Those nerves help us feel heat and cold. The section only shows canals in the cut plane. The number of roots and canals can vary.'));
  const models=new Map();
  function move(value) {
    s.open=clamp(value);
    models.get(s.tooth).separate(s.open);
    slider.value=Math.round(100*s.open);
    if (s.open<.5 && s.tissue) identify(null);
  }
  slider.oninput=()=>move(slider.value/100);
  function identify(id) {
    s.tissue=id;
    const part=id?tissues[id]:teethByShape[s.tooth];
    reading(t(...part.name),t(...(part.role??part.job)));
    for (const {groups} of models.get(s.tooth).sides) {
      for (const [key,g] of Object.entries(groups)) g.traverse(part=>{
        if (!part.material) return;
        part.material.color.set(part.userData.base);
        if (id) part.material.color.multiplyScalar(key===id?1.38:.55);
      });
    }
  }
  // Tapping the same physical tissue or cycling with the keyboard shows
  // identical information. Keep the selected tissue in view when possible.
  const layers=document.createElement('button');
  layers.textContent=t('认一认','Layers');
  layers.onclick=()=>{
    const ids=[...Object.keys(tissues),null];
    move(1);
    identify(ids[(ids.indexOf(s.tissue)+1)%ids.length]);
  };
  for (const [kind,{name}] of Object.entries(teethByShape)) {
    const model=makeTooth(root,kind);
    models.set(kind,model);
    for (const {half,sign,groups} of model.sides) {
      shade(half,[0,-2.94,0],4,3,.36);
      half.traverse(o=>{ if (o.material) o.userData.base=o.material.color.getHex(); });
      for (const [id,g] of Object.entries(groups)) {
        let origin;
        watch(g,{
          start(){ origin=s.open; },
          move(dx){ move(origin+sign*dx/model.travel); },
          tap(){ identify(id); sound('tap'); },
        });
      }
    }
    const button=document.createElement('button');
    button.dataset.tooth=kind;
    button.textContent=t(...name);
    button.onclick=()=>select(kind,null);
    choices.append(button);
  }
  choices.append(layers);
  function select(kind,current) {
    s.tooth=kind;
    for (const b of choices.querySelectorAll('[data-tooth]')) pressed(b,b.dataset.tooth===kind);
    for (const [id,{sides}] of models) for (const {half} of sides) half.visible=id===kind;
    caption(t(...teethByShape[kind].title),t('点“认一认”看每一层','Tap Layers to look inside.'));
    move(s.open);
    identify(current);
  }
  key(['gold',t('牙本质','Dentin')],['red',t('牙髓','Pulp')]);
  select(s.tooth,s.tissue??null);
  return {
    size:[7.56,6.6],yaw:-.21,pitch:.29,
    update(){
      if (!webgl) {
        // The canvas renderer sorts whole faces. Keep the near shell opaque
        // and sort the exposed section from the outside towards the nerve.
        const axis=vec(1,0,0).applyQuaternion(root.quaternion);
        const depth=vec(0,0,1).applyQuaternion(root.quaternion);
        for (const {sign,groups} of models.get(s.tooth).sides) {
          const cut=sign*depth.z>0;
          for (const [id,g] of Object.entries(groups)) g.traverse(o=>{
            if (!o.material) return;
            const {strips}=o.userData;
            o.visible=cut || !!strips;
            if (strips) {
              const left=[], right=[];
              for (const row of strips) {
                const xs=row.map(([x,,z])=>axis.x*x-sign*depth.x*z);
                left.push(row[xs.indexOf(Math.min(...xs))]);
                right.push(row[xs.indexOf(Math.max(...xs))]);
              }
              o.userData.outline=left.concat(right.reverse());
            }
            const layer=id==='dentin'?3:id==='pulp'?o.userData.outline?6:9:strips?-4:0;
            o.userData.layer=cut?layer-12:0;
          });
        }
      }
      return false;
    },
  };
}
