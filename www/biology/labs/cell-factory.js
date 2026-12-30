import { T, vec, tau, sample, group, mesh, ball, tube, sheet, ring, rod, drum, glass, lit, halo,
  shade, label, sunbeam, smooth, mix } from '../shapes.js';
import { cellParts } from '../biology-core.js';

export function nucleus(g) {
  ball(g,glass(0x8760d1,.52),[0,0,0],1);
  ball(g,glass(0xb693f8,.24),[0,0,0],1.052);
  ball(g,0x7441bd,[-.17,.14,.22],.41);
  for (let i=0;i<4;i++) {
    tube(g,i%2?0xf2bcff:0x58229b,sample(49,u=>{
      const a=u*tau, b=i*1.48+Math.sin(a*3)*.31, r=.71+.11*Math.sin(a*7+i);
      return [Math.cos(a)*r,Math.sin(a)*Math.cos(b)*r,Math.sin(a)*Math.sin(b)*r];
    }),.044,true);
  }
  for (let i=0;i<18;i++) {
    const y=2*(i+.5)/18-1, a=2.4*i, r=Math.sqrt(1-y*y);
    const n=vec(r*Math.cos(a),y,r*Math.sin(a));
    const pore=ring(g,0xdfbafa,n.toArray(),.074,.021);
    pore.quaternion.setFromUnitVectors(vec(0,0,1),n);
  }
  halo(g,[0,0,-.4],0x894ff5,3.1,.58);
}

function mitochondrion(g) {
  const path=t=>[1.36*t-.68,.19*Math.sin(Math.PI*t)-.08,0];
  tube(g,0xe9612b,sample(16,path),.39);
  for (const end of [0,1]) ball(g,0xe9612b,path(end),.39);
  ball(g,0xffac44,[0,.01,.238],.92,.31,.16);
  tube(g,0xffed91,sample(60,u=>[1.54*u-.77,.21*Math.sin(u*9*Math.PI)*Math.sin(Math.PI*u)**.25,.384-.13*(u-.5)**2]),.051);
}
function workshop(g) {
  for (let i=0;i<4;i++) {
    const fn=(u,v)=>[1.85*u-.89+.14*Math.sin(i*2),.23*Math.sin(5*u+i*.3)+.32*i-.7-.16*v,.21*Math.sin(u*6+i*.4)+v*.35];
    sheet(g,0x328eab,fn);
    tube(g,0x6ed6de,sample(15,u=>fn(u,1)),.068);
    for(let n=0;n<6;n++) ball(g,0xffd272,fn((n+.45)/6,.97),.087);
  }
}
function chloroplast(g) {
  ball(g,glass(0x42bc38,.47),[0,0,0],1.02,.54,.47);
  ring(g,0x5dba31,[0,0,0],.99,.058).scale.y=.53;
  for (let i=-1;i<=1;i++) {
    for(let k=-2;k<=2;k++) drum(g,k%2?0x298637:0x7dd42a,[i*.49,k*.116,.04],.225,.098);
  }
}

function cutaway(body,plant) {
  const membrane=group(body,[0,0,0],'membrane');
  const lip=plant?0x67ac5a:0xf58269, inner=plant?0xc9e567:0xffc26e;
  const radius=plant?3.04:3.31, aspect=plant?.91:.805;
  const edge=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a)*aspect,z];
  // Open hemisphere facing the viewer. The back wall remains visible when turned.
  const bowl=mesh(membrane,new T.SphereGeometry(1,64,32,Math.PI,Math.PI),
    {...glass(lip,.81),side:T.DoubleSide});
  bowl.scale.set(radius,radius*aspect,1.83);
  const gel=ball(body,glass(plant?0xc6ec97:0xffcab0,.59),[0,0,-.24],radius-.07,radius*aspect-.07,.62);
  gel.material.side=T.FrontSide;
  for (const [offset,color] of [[.06,lip],[-.17,inner]]) {
    ring(membrane,color,[0,0,.022],radius+offset,.097).scale.y=aspect;
  }
  for(let i=0;i<80;i++) {
    const a=i*tau/80;
    const p=edge(a,radius+.058,.08),q=edge(a,radius-.19,.08);
    rod(membrane,0xffdb8a,p,q,.034);
    ball(membrane,i%2?lip:inner,p,.111);
    ball(membrane,inner,q,.078);
  }
  // Membrane transport proteins span the two rows of phospholipid heads.
  for(let i=0;i<7;i++) {
    const a=i*tau/7;
    const gate=group(membrane,edge(a,radius-.06,.11));
    gate.rotation.z=a;
    for(const side of [-1,1]) ball(gate,0x498dac,[0,.14*side,0],.29,.104,.18);
  }
  if (plant) {
    const wall=group(body,[0,0,0],'vacuole');
    const backing=mesh(wall,new T.CircleGeometry(3.95,6),glass(0xa7cf5c,.48),[0,0,-.38]);
    backing.scale.y=.91;
    for (let i=0;i<6;i++) {
      const a=i*tau/6, b=(i+1)*tau/6;
      const A=edge(a,3.97,.09),B=edge(b,3.97,.09);
      tube(wall,0x489647,[A,B],.179);
      ball(wall,0x489647,A,.179);
      rod(wall,0xb5d554,edge(a,3.98,-.13),edge(b,3.98,-.13),.18);
      rod(wall,0xc3e27c,edge(a,4.01,.235),edge(b,4.01,.235),.051);
    }
  }
  for(let i=0;i<43;i++) {
    const a=i*2.4, r=(radius-.4)*Math.sqrt((i+1)/43);
    ball(body,glass(i%2?0xffed99:0xffffff,.62),edge(a,r,.37),.038+.063*(i%4)/3);
  }
  return membrane;
}

function activity(body,plant) {
  const rays=group(body), beam=sunbeam(rays,[-1.42,1.54,.12]);
  const stream=sample(14,(_,i)=>{
    const g=group(rays);
    const particle=ball(g,lit(0xffc32a),[0,0,0],.091);
    halo(g,[0,0,0],0xffc318,.43,.62);
    const tag=label(g,'ATP',[0,.22,0],.2,'#71360b');
    return {g,tag,particle};
  });
  return (id,anchor,time,age)=>{
    rays.visible=age<2.65;
    if (!rays.visible) return;
    const power=id==='mitochondria',filter=id==='membrane';
    rays.position.copy(anchor);
    beam.visible=id==='chloroplast';
    for (const [i,{g,tag,particle}] of stream.entries()) {
      const f=(i*.349+age*.72)%1, a=i*2.4;
      let x=Math.cos(a)*f*1.91, y=Math.sin(a)*f*1.68;
      let color=0xffb900;
      if (id==='nucleus') color=0xb790ff;
      if (id==='ribosome') {
        color=i%2?0x18ced5:0xffb63d;
        x=1.8*f; y=Math.sin(9*f)*.35+f;
      }
      if (filter) {
        const blocked=i%2;
        x=(plant?3:3.25)+(blocked?Math.abs(f*2-1)+.33:1.5-f*3);
        y=blocked?.52:0;
        color=blocked?0xd62d22:0x178e52;
      }
      if (id==='vacuole') {
        x*=.62; y*=.6; color=0x4cbadd;
      }
      g.position.set(x,y,.9+.12*Math.cos(time*4+i));
      g.scale.setScalar(Math.sin(Math.PI*f)**.4*smooth((2.65-age)*4));
      particle.material.color.set(color);
      particle.material.emissive.set(color);
      tag.visible=power && i%5===0;
    }
  };
}

export function cell({ root,portrait,state,segments,t,caption,choices,hear,front }) {
  state.mode ??= 'animal';
  segments([['animal','动物细胞','Animal cell'],['plant','植物细胞','Plant cell']],state.mode,id=>{
    state.mode=id;
    state.part='nucleus';
  });
  const plant=state.mode==='plant', parts=cellParts(state.mode);
  state.part ??= 'nucleus';
  const body=group(root,[0,.07,0]);
  shade(root,[0,plant?-3.22:-2.76,0],7,4,.34);
  const membrane=cutaway(body,plant);
  const pieces={membrane};
  function piece(id,p,size,turn,build) {
    const holder=pieces[id]=group(body,p,id), shape=group(holder);
    shape.rotation.z=turn;
    shape.scale.setScalar(size);
    build(shape);
    halo(holder,[.06,-.24,-.4],0x643421,2.9*size,.23);
  }
  piece('nucleus',plant?[-1.15,.06,.74]:[-.71,.32,.66],plant?.8:1.05,0,nucleus);
  piece('mitochondria',plant?[-.76,-1.49,.6]:[1.32,1.14,.67],plant?.73:.89,plant?-.2:-.49,mitochondrion);
  piece('ribosome',plant?[.8,1.57,.64]:[1.14,-.61,.67],plant?.69:.95,-.33,workshop);
  if (plant) {
    piece('chloroplast',[-.96,1.56,.7],.8,.32,chloroplast);
    piece('vacuole',[1.12,-.31,.46],1,-.26,g=>{
      ball(g,glass(0x23b4d2,.75),[0,0,0],1.04,1.27,.61);
      for(let i=0;i<6;i++) ball(g,glass(0xdeffff,.57),[.71*Math.cos(i),.9*Math.sin(i),.44],i%2?.055:.12);
      ball(g,glass(0xffffff,.65),[-.45,.54,.57],.17,.31,.03);
    });
  } else {
    const second=group(body,[-1.26,-1.31,.62],'mitochondria');
    second.scale.setScalar(.73);
    second.rotation.z=-.46;
    mitochondrion(second);
  }
  const aura=halo(body,[0,0,0],0xffe253,3,.65);
  const animate=activity(body,plant);
  const mark=choices(parts,state.part,select);
  let age=10,focus=0;
  function read() {
    const p=parts.find(p=>p.id===state.part);
    caption(t(...p.name),t(...p.role),t(...p.voice));
    mark(state.part);
  }
  function select(id) {
    state.part=id;
    age=0;
    front();
    read();
    hear(id==='mitochondria'?'pulse':'pop');
  }
  read();
  return {
    size:portrait?[plant?9.7:8.35,9.5]:[11.5,plant?8.5:7.6],pitch:.28,tap:select,
    update(dt,time,reduced) {
      age=reduced && age<2.65 ? 1 : age+dt;
      const id=state.part,anchor=pieces[id].position;
      const k=reduced?1:1-Math.exp(-dt*8);
      focus=mix(focus,smooth(2.45-age),k);
      body.position.x=mix(body.position.x,-anchor.x*focus*.32,k);
      body.position.y=mix(body.position.y,.07-anchor.y*focus*.32,k);
      body.scale.setScalar(1+.087*focus);
      for(const [key,o] of Object.entries(pieces)) {
        const amount=key==='membrane'?.025:key==='vacuole'?.22:.17;
        o.scale.setScalar(mix(o.scale.x,1+(key===id?amount*focus:0),k));
      }
      aura.position.copy(anchor);
      aura.position.z-=.13;
      if (id==='membrane') aura.position.x=plant?3:3.25;
      aura.material.opacity=.52+Math.sin(3*time)*.12;
      animate(id,anchor,time,age);
    },
  };
}
