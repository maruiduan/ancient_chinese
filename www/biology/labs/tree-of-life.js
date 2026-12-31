import { T, tau, vec, sample, mix, clamp, smooth, group, mesh, sheet, gradient, ball, rod, drum, ring, tube,
  brass, glass, lit, label, halo, sunbeam, pedestal, shade, capsid } from '../shapes.js';
import { species } from '../biology-core.js';
import { sound } from '../audio.js';

function bubble(g,p,size) {
  const b=group(g,p);
  ball(b,glass(0x78dedf,.37),[0,0,0],size);
  ball(b,lit(0xffffff),[-.34*size,.46*size,.77*size],.19*size);
  return b;
}

// A rounded head tapering to a narrow tail stock. Each fin has an articulated
// root, a curved membrane and a fan of fine raised rays.
function goldfish(g) {
  const body=group(g,[-.25,0,0]);
  const flank=ball(body,{color:0xffffff,roughness:.32},[0,0,0],1.12,.84,.69);
  const pos=flank.geometry.attributes.position;
  for (let i=0; i<pos.count; i++) {
    const x=pos.getX(i), f=1-.28*x;
    pos.setXYZ(i,x,pos.getY(i)*f,pos.getZ(i)*f);
  }
  flank.geometry.computeVertexNormals();
  gradient(flank,0xffedb0,0xda692b,(x,y)=>smooth((y+.96)*1.24));
  function fin(base,p,fn,count=8) {
    const hinge=group(base,p);
    const m=sheet(hinge,{color:0xffffff,roughness:.38},fn);
    gradient(m,0xc95421,0xe5a952,(x,y)=>Math.hypot(x,y)*.78);
    for (let i=0; i<count; i++) {
      const v=(i+.55)/count;
      tube(hinge,0xffcd70,sample(10,u=>fn(.12+.84*u,v)),.009);
    }
    return hinge;
  }
  const tail=group(body,[.86,.02,0]);
  for (const side of [-1,1]) {
    fin(tail,[0,0,0],(u,v)=>[
      u*(1.45-.48*v+.11*Math.sin(6*v)),side*(.08+u*(1.05-v)+.12*Math.sin(u*5+v*2)),
      .17*Math.sin(5*u+v*2)*u+side*.14*u,
    ],10);
  }
  fin(body,[-.74,.48,0],(u,v)=>[
    1.48*v+u*(.38+.11*Math.sin(v*6)),.19+.58*Math.sin(Math.PI*v)**.65*u-.34*v,.09*Math.sin(v*6)*u,
  ]);
  const fins=[];
  for (const side of [-1,1]) {
    const face=group(body);
    face.scale.z=side;
    const eye=group(face,[-.71,.22,.57]);
    eye.rotation.y=-.48;
    ball(eye,0xffac26,[0,0,-.03],.286,.29,.134);
    ball(eye,0xfff4da,[0,0,.02],.25,.26,.12);
    ball(eye,{color:0x281d21,roughness:.18},[-.033,.014,.088],.19,.206,.104);
    ball(eye,lit(0xffffff),[-.085,.082,.18],.052);
    ball(eye,0xfff9ec,[.034,-.038,.183],.023);
    ball(face,0xff8465,[-.73,-.09,.63],.125,.065,.043);
    tube(face,0xd85216,[[-.34,.36,.65],[-.22,.07,.704],[-.28,-.24,.687],[-.44,-.39,.65]],.017);
    for (let row=-1; row<=1; row++) {
      for (let k=0; k<4; k++) {
        const x=-.14+k*.241+(row===0?0:.1), y=row*.24+.2;
        if (x>.6 && row===1) continue;
        tube(face,0xffad36,sample(7,u=>{
          const a=x+.085*Math.sin(u*Math.PI), b=y+.21*(u-.5);
          return [a,b,.69*Math.sqrt(Math.max(.01,(1-.25*a)**2*(1-(a/1.12)**2)-(b/.84)**2))+.003];
        }),.011);
      }
    }
    fins.push(fin(face,[-.16,-.18,.661],(u,v)=>[
      u*(.34+.56*v)+.23*u*Math.sin(v*Math.PI),-u*(.62-.32*v),u*(.18+.32*v)+.08*Math.sin(v*4)*u,
    ],6));
    fin(face,[.04,-.54,.16],(u,v)=>[u*(.25+.5*v),-u*(.6-.29*v),u*.15],5);
  }
  const mouth=ring(body,0xf87234,[-1.103,-.126,0],.114,.033);
  mouth.rotation.y=-Math.PI/2;
  mouth.scale.y=.61;
  const bubbles=sample(6,(_,i)=>bubble(g,[0,0,0],.055+(i%3)*.038));
  return (time,action)=>{
    const wave=Math.sin(time*3.5+action*2.2);
    body.rotation.set(.05,.43+.1*wave+.28*action,-.06+.05*wave+.13*action);
    body.position.y=.075*Math.sin(time*2)+.28*action;
    body.position.x=-.25-.15*action;
    tail.rotation.y=Math.sin(time*4)*( .35+.65*action);
    fins.forEach(f=>f.rotation.x=.37*wave);
    mouth.scale.y=.64+.19*wave;
    bubbles.forEach((b,i)=>{
      const t=(.34*time+i/6)%1;
      b.visible=i<3 || action>.05;
      b.position.set(-1.28-.19*Math.sin(t*5+i),.14+1.6*t,.84);
      b.scale.setScalar(Math.sin(t*Math.PI));
    });
  };
}

function leaf(g,p,angle,length,paint=0x487447) {
  const stem=group(g,p);
  stem.rotation.z=angle;
  stem.scale.setScalar(length);
  const fn=(u,v)=>[u,(v-.5)*Math.sin(Math.PI*u)**.73*.8,.15*Math.sin(u*3.8)-.2*Math.abs(v-.5)*Math.sin(u*3.14)];
  sheet(stem,paint,fn);
  tube(stem,0x9aa856,sample(10,u=>fn(u*.94,.5)),.016);
  return stem;
}
function flower(g) {
  tube(g,0x406136,[[0,-1.24,0],[.08,-.65,0],[-.1,-.1,0],[.05,.76,0]],.082);
  const leaves=[leaf(g,[.08,-.81,0],.58,1.25),leaf(g,[.02,-.56,0],2.78,1.24,0x6a9244),
    leaf(g,[0,-1.04,0],3.06,.82),leaf(g,[-.03,-.23,-.1],.21,.78,0x879945)];
  ball(g,0x83522a,[0,-1.26,0],.57,.16,.41);
  for (let i=0;i<6;i++) ball(g,0x6a9d38,[Math.cos(i)*.47,-1.24,Math.sin(i)*.29],.18,.1,.16);
  const head=group(g,[0,.71,.045]);
  for (let i=0;i<22;i++) {
    const a=i*tau/22, r=i%2?.56:.48;
    const petal=ball(head,i%2?0xc78516:0xe1ad32,[r*Math.cos(a),r*Math.sin(a),i%2?0:.05],.342,.14,.094);
    petal.rotation.z=a;
  }
  ball(head,0x713313,[0,0,.11],.43,.43,.17);
  for (let i=0;i<49;i++) {
    const r=.38*Math.sqrt(i/49);
    ball(head,i%4?0x9e531b:0x582510,[r*Math.cos(2.4*i),r*Math.sin(2.4*i),.28-.55*r*r],.056);
  }
  const sun=sunbeam(g,[1.48,1.52,.16]);
  const oxygen=sample(6,(_,i)=>{
    const o=bubble(g,[0,0,0],.159);
    label(o,'O₂',[0,0,.16],.14,'#146a65');
    return o;
  });
  return (time,action)=>{
    head.rotation.set(-.21,.14*Math.sin(time*2),.14*Math.sin(time)+action*.46);
    leaves.forEach((l,i)=>l.rotation.x=-.3+Math.sin(time*3+i)*(.18+action*.29));
    sun.visible=action>0;
    sun.scale.setScalar(smooth(action*4));
    oxygen.forEach((o,i)=>{
      const f=(time*.62+i*.19)%1;
      o.visible=action>0;
      o.scale.setScalar(Math.sin(f*Math.PI)*smooth(action*5));
      o.position.set((i%2?1:-1)*(1+.23*Math.sin(i+6*f)),2.4*f-.63,.8);
    });
  };
}

function mushroom(g) {
  const stalk=group(g);
  stalk.rotation.z=-.11;
  ball(stalk,0xffdfa2,[0,-.56,0],.49,.91,.46);
  drum(stalk,0xffedca,[0,-.24,0],.35,.29,.57);
  ball(stalk,0xf4c98b,[0,.2,0],1.23,.21,1.23);
  for (let i=0;i<32;i++) {
    const a=tau*i/32;
    rod(stalk,0xf9e2b7,[.31*Math.cos(a),.034,.31*Math.sin(a)],[1.14*Math.cos(a),.147,1.14*Math.sin(a)],.02);
  }
  const hat=mesh(stalk,new T.SphereGeometry(1,48,24,0,tau,0,1.64),0xae422a,[0,.23,0]);
  hat.scale.set(1.26,1.19,1.26);
  for (let i=0; i<19;i++) {
    const a=i*2.4,y=.19+.8*i/19,r=Math.sqrt(1-y*y);
    const n=vec(Math.cos(a)*r,y,Math.sin(a)*r);
    const spot=ball(stalk,0xffecbb,[1.25*n.x,.232+1.19*y,1.25*n.z],.11+.052*(i%3),.044,.12+.04*(i%3));
    spot.quaternion.setFromUnitVectors(vec(0,1,0),n);
  }
  const cloud=sample(35,()=>ball(g,lit(0xffb411),[0,0,0],.046));
  return (time,action)=>{
    stalk.rotation.z=-.11+action*.15*Math.sin(12*time);
    cloud.forEach((o,i)=>{
      const f=(time*.54+i*.37)%1,r=.73+f;
      o.visible=action>0;
      o.position.set(r*Math.cos(i*2.4),-.29+2.13*f,r*Math.sin(i*2.4));
      o.scale.setScalar(.049*Math.sin(f*Math.PI)*smooth(6*action));
    });
  };
}

function bacterium(g) {
  const bodies=sample(2,()=>{
    const b=group(g);
    mesh(b,new T.CapsuleGeometry(.64,1.12,10,24),glass(0x377e6c,.78));
    tube(b,0x24574f,sample(34,u=>[.24*Math.cos(18*u),1.63*u-.77,.22*Math.sin(18*u)]),.052);
    for(let i=0;i<18;i++) {
      const a=i*2.4, y=i*.07-.6;
      ball(b,0xb4ca86,[.5*Math.cos(a),y,.5*Math.sin(a)],.062);
      rod(b,0x34988b,[.6*Math.cos(a),y,.6*Math.sin(a)],[.78*Math.cos(a),y+.1,.78*Math.sin(a)],.023);
    }
    const tail=group(b,[0,-1.15,0]);
    tube(tail,0x168574,sample(36,t=>[Math.sin(15*t)*.19,-1.22*t,Math.cos(15*t)*.16]),.041);
    return { b,tail };
  });
  return (time,action)=>{
    const split=smooth(action*1.45);
    bodies.forEach(({b,tail},i)=>{
      b.visible=!i || split>.01;
      b.position.set(.27+split*(i?1:-1)*.8, .2+split*(i?-.3:.3),0);
      b.rotation.z=-.89+.1*Math.cos(3*time)+split*.55;
      b.scale.setScalar((i?split:1)*(1-.36*split));
      tail.rotation.y=time*8;
    });
  };
}
function paramecium(g) {
  const cell=group(g);
  cell.rotation.z=-.71;
  ball(cell,glass(0x7e749c,.44),[0,0,0],.91,1.62,.86);
  ball(cell,0x624d75,[.04,.06,.13],.39,.67,.41).rotation.z=-.24;
  const sacs=sample(9,(_,i)=>ball(cell,i%2?0xffbf49:0x66d5d9,[0,0,0],i%2?.098:.185));
  const hairs=sample(54,(_,i)=>{
    const a=i*tau/54;
    const h=group(cell,[.89*Math.cos(a),1.6*Math.sin(a),0]);
    tube(h,0x5a4f7e,[[0,0,0],[.14,.019,0],[.21,.08,.04]],.019);
    return h;
  });
  return (time,action)=>{
    cell.rotation.y=.28*Math.sin(2*time);
    hairs.forEach((h,i)=>h.rotation.z=i*tau/54+Math.sin(i+time*7)*(.25+action*.65));
    sacs.forEach((o,i)=>{
      const a=i*tau/9+time*.24+action*.55;
      o.position.set(.62*Math.cos(a),1.19*Math.sin(a),.28*Math.sin(3*a));
    });
  };
}
function virus(g,specimen) {
  const shell=group(g);
  const {shell:sketch}=capsid(shell,1.35);
  specimen(sketch,'virus',3.1);
  return (time,action)=>shell.rotation.set(.2*time,time*.34+action*2,.4);
}

function ruler(root,portrait) {
  const fixed=group(root);
  const rack=group(fixed,[0,portrait?-3.78:-2.46,3.8]);
  const width=portrait?6.1:7.5;
  const bar=mesh(rack,new T.BoxGeometry(width+.46,.38,.13),0xe4b366);
  const mark=group(rack);
  const position=n=>(n/8-.5)*width;
  for (let i=0;i<=40;i++) {
    const x=position(i/5);
    rod(bar,0x67442c,[x,.185,.071],[x,i%5?.1:-.01,.071],.011);
  }
  for (const [i,unit] of [[0,'100 nm'],[1,'1 μm'],[4,'1 mm'],[7,'1 m']])
    label(rack,unit,[position(i),-.33,.15],portrait?.27:.23,'#57341f');
  rod(mark,0xaa3922,[0,.02,.12],[0,.43,.12],.034);
  ball(mark,0xcb4727,[0,.45,.12],.081);
  return microns=>{
    fixed.quaternion.copy(root.quaternion).invert();
    rack.visible=!!microns;
    if (microns) mark.position.x=position(Math.log10(microns)+1);
  };
}

export function tree({ root,portrait,state,t,choices,button,modes,caption,badges,badge,hear,front,specimen }) {
  state.selected ??= 'animal';
  // Each mount is [x, specimen centre, depth, half-width of stand].
  const mounts=portrait ? [
    [0,.02,.61,2.06],[-2.38,2.49,-.8,.86],[0,2.95,-1.2,.84],[2.38,2.49,-.8,.86],
    [-2.64,-1.93,1,.79],[2.64,-1.93,1,.79],
  ] : [
    [0,.41,.8,2.34],[-3.36,1.42,-.41,1.02],[-5.5,-.45,.13,1.08],
    [3.36,1.42,-.41,1.02],[5.5,-.45,.13,1.08],[3.39,-1.04,1,.84],
  ];
  const tree=group(root);
  const branch=0x895134;
  mounts.forEach(([x,y,z,r],i)=>{
    const top=y-(i?r*.9:r*.82);
    const base=pedestal(tree,[x,top,z],r,!!i);
    if (!i) return;
    if (i===5 || (portrait && i===4)) {
      drum(base,brass,[0,-.27,0],.42,.23,.56);
      shade(base,[0,-.41,0],r*3,r*3);
      return;
    }
    const s=Math.sign(x)||1;
    const stem=portrait ? [[0,-1.97,-1],[s*.8,-1.33,-1.74],[x*.71,.5,-1.85],[x,top-.49,z],[x,top-.1,z]]
      : [[s*1.31,-1.91,-.06],[s*2,-1.52,-.24],[x*.87,top-.76,z-.2],[x,top-.42,z],[x,top-.08,z]];
    tube(tree,branch,stem,.139);
    drum(base,brass,[0,-.18,0],r*.36,.21,.18);
    if (portrait && i===2) return;
    const twig=group(tree,stem[2]);
    twig.scale.x=s;
    leaf(twig,[0,0,0],.31,.74,0x5d824a);
    leaf(twig,[.24,.08,0],.94,.45,0x94a965);
  });
  const showScale=ruler(root,portrait);
  const build=[goldfish,flower,mushroom,bacterium,paramecium,virus];
  const specimens=species.map(({id},i)=>{
    const model=group(tree,[0,0,0],id);
    const animate=build[i](model,specimen);
    return {id,model,animate};
  });
  // The selected specimen trades places with the previous one. The virus
  // normally sits on its own foot, outside the living branches.
  const slots=state.slots ??= species.map(s=>s.id);
  const toggle=button(modes,t('大小比例尺','Scale'),()=>{
    state.scale=!state.scale;
    front();
    sound();
    read();
  },'ruler');
  toggle.id='scale';
  const mark=choices(species,state.selected,select);
  let age=10;
  function read() {
    const index=species.findIndex(s=>s.id===state.selected);
    const item=species[index], n=item.microns;
    const size=n<1?n*1000+' nm':n<1000?n+' μm':n<1000000?n/10000+' cm':n/1000000+' m';
    caption(t(...item.name),t(...item.group)+(state.scale?'  ≈ '+size:''),t(...item.voice),'0'+(index+1)+' / 06');
    toggle.setAttribute('aria-pressed',!!state.scale);

    badges.replaceChildren();
    badge(t('自己造食物','Makes food'),item.food);
    badge(t('细胞核','Nucleus'),item.nucleus);
    badge(t('细胞','Cells'),item.cells);
    mark(item.id);
  }
  function select(id) {
    const slot=slots.indexOf(id);
    [slots[0],slots[slot]]=[id,slots[0]];
    state.selected=id;
    age=0;
    front();
    read();
    hear('pop');
  }
  read();
  return {
    size:portrait?[7.48,10.66]:[13.86,7.55], pitch:.206, tap:select,
    update(dt,time,reduced) {
      age=reduced && age<3.4 ? 1.7 : age+dt;
      showScale(state.scale ? species.find(s=>s.id===state.selected).microns : 0);
      const k=dt && !reduced ? 1-Math.exp(-dt*9) : 1;
      tree.position.y=mix(tree.position.y,state.scale&&!portrait?.53:0,k);
      for (const {model,id,animate} of specimens) {
        const i=slots.indexOf(id), [x,y,z,r]=mounts[i];
        const scale=i ? r*(id==='animal'?.43:.579) : (portrait?1.18:1.34);
        model.position.lerp(vec(x,y,z),k);
        model.scale.setScalar(mix(model.scale.x,scale,k));
        animate(time,i?0:Math.sin(Math.PI*clamp(age/3.4)));
      }
    },
  };
}
