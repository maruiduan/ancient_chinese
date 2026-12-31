import { T, vec, tau, sample, group, mesh, ball, tube, ring, rod, drum, glass, brass, lit, halo, label,
  pedestal, shade, smooth, clamp, mix, dispose } from '../shapes.js';
import { matches, complements, sequence, loci, inherit, traits } from '../biology-core.js';
import { sound } from '../audio.js';
import { nucleus } from './cell-factory.js';

const colors={ A:0x216b58, T:0xa3462d, C:0x785384, G:0x305881 };
const backbones=[0x326773,0xb16e3c];
function helix(g) {
  for (let i=0;i<2;i++) {
    const point=u=>{
      const a=u*tau*1.85+i*Math.PI;
      return [1.13*Math.cos(a),6.4*u-3.2,-1.13*Math.sin(a)];
    };
    tube(g,backbones[i],sample(90,point),.148);
    for (let j=0;j<=18;j++) {
      const u=j/18, p=point(u), base=sequence[j%4];
      rod(g,colors[i?complements[base]:base],p,[0,p[1],0],.112);
      ball(g,backbones[i],p,.197);
      if (!i) ball(g,0xffefc4,[0,p[1],0],.119);
    }
  }
}
function chromosome(g) {
  for(const side of [-1,1]) {
    const a=side===1?0x72537b:0x4c4969;
    const point=u=>[side*(.29+1.03*u*u),u*2.4,.2*Math.sin(u*4)];
    tube(g,a,sample(28,u=>point(2*u-1)),.38);
    tube(g,side===1?0xba96b6:0x9c93b9,sample(300,u=>{
      const [x,y,z]=point(2*u-1);
      return [x+.333*Math.sin(u*20*tau),y,z+.36*Math.cos(u*20*tau)];
    }),.087);
    for (const end of [-1,1]) ball(g,a,point(end),.38);
  }
  ball(g,0xaf7533,[0,0,.09],.46,.31,.47);
}
function zoom({root,state,portrait,caption,controls,t,el,button,hear,specimen}) {
  state.zoom ??= 0;
  const objects=[nucleus,chromosome,helix].map(build=>{
    const g=group(root);
    if (build===helix) {
      const sketch=group(g);
      helix(sketch);
      specimen(sketch,'dna',6.35);
    } else build(g);
    return g;
  });
  shade(root,[0,-3.16,0],6,4,.3);
  const stages=[
    ['细胞核','Nucleus','细胞核里，长长的 DNA 和蛋白质缠在一起。','Long DNA strands wrap around proteins inside the nucleus.'],
    ['染色体','Chromosome','细胞分裂时，复制好的染色体可以卷成 X 形。','When a cell divides, a copied chromosome can curl up into an X shape.'],
    ['DNA 双螺旋','DNA helix','两股 DNA 像扭起来的梯子，横档是成对的碱基。','DNA looks like a twisted ladder with a pair of bases on each rung.'],
  ];
  const stops=el('div','','stops');
  const input=el('input');
  input.type='range'; input.id='zoom';
  input.min=0; input.max=100; input.value=state.zoom;
  input.setAttribute('aria-label',t('放大观察','Zoom in'));
  const buttons=stages.map(([zh,en],i)=>button(stops,t(zh,en),()=>set(i*50,true)));
  controls.append(input,stops);
  function set(value,play) {
    const index=Math.round(value/50), [zh,en,line,english]=stages[index];
    state.zoom=value;
    input.value=value;
    input.setAttribute('aria-valuetext',t(zh,en));
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',index===i));
    caption(t(zh,en),t('逐层放大','Zoom in'),t(line,english));
    if (play) hear('pop');
  }
  input.oninput=()=>set(+input.value,false);
  input.onchange=()=>hear('pop');
  set(state.zoom,false);
  let amount=state.zoom/50;
  return {
    size:portrait?[7.25,10.3]:[10.6,8.35], pitch:.1,
    update(dt,time,reduced) {
      amount=mix(amount,state.zoom/50,reduced?1:1-Math.exp(-dt*8));
      for (const [i,g] of objects.entries()) {
        const d=amount-i;
        const scale=(i===0?2.42:1)*Math.exp(1.73*Math.min(d,.5));
        const fade=smooth((.79-d)/.57)*smooth((d+1)/.8);
        g.visible=fade>.005;
        if (!g.visible) continue;
        g.scale.setScalar(scale);
        g.position.x=-(portrait?1.8:3.15)*d;
        g.rotation.set(.04,.28*Math.sin(time*.62)+(i===2?time*.36:0),[-.16,.17,portrait?-.32:-.84][i]);
        g.traverse(o=>{
          if (!o.material) return;
          const m=o.material;
          m.userData.original ??= { opacity:m.opacity,transparent:m.transparent };
          m.opacity=m.userData.original.opacity*fade;
          m.transparent=fade<1||m.userData.original.transparent;
          m.depthWrite=!m.transparent;
        });
      }
    },
  };
}

// A/T have a triangular tab and socket, C/G a rounded one. Mirroring the
// right-hand piece makes the two complementary profiles share one seam.
function block(parent,base,right=false,ghost=false) {
  const g=group(parent), shape=new T.Shape();
  shape.moveTo(-.72,-.36).lineTo(.72,-.36).lineTo(.72,-.21);
  const sign=base==='A'||base==='C'?1:-1;
  if (base==='A'||base==='T') shape.lineTo(.72+sign*.24,0).lineTo(.72,.21);
  else shape.bezierCurveTo(.72+sign*.32,-.22,.72+sign*.32,.22,.72,.21);
  shape.lineTo(.72,.36).lineTo(-.72,.36).closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.23,bevelThickness:.056,bevelSize:.038,bevelSegments:4});
  const piece=mesh(g,geo,ghost?glass(0xfff9c0,.66):{color:colors[base],roughness:.29},[0,0,-.1]);
  if (right) piece.scale.x=-1;
  label(g,ghost?'?':base,[0,0,.23],.59,ghost?'#71451e':'#fffef2');
  return g;
}
function pairs({root,state,portrait,button,controls,caption,badges,badge,t,hear}) {
  state.filled ??= 0;
  const strand=group(root), tiles={}, rows=[], rails=[];
  const top=portrait?2.58:2.32;
  const slot=i=>vec(.796,top-i*1.06,0);
  for (let i=0;i<4;i++) {
    const row=group(strand,[0,slot(i).y,0]);
    const left=block(row,sequence[i]);
    left.position.x=-.796;
    const right=block(row,complements[sequence[i]],true);
    right.position.x=.796;
    rows.push({row,right});
    for (const s of [-1,1]) ball(row,backbones[s===1?1:0],[s*1.7,0,0],.212);
  }
  for(const s of [-1,1]) {
    const color=backbones[s===1?1:0];
    for(let i=0;i<3;i++) {
      const link=drum(strand,color,[0,0,0],.113,1);
      rails.push({link,i,s});
    }
    for (const end of [0,3]) {
      const y=slot(end).y, dir=end?-1:1;
      tube(strand,color,[[1.7*s,y,0],[1.61*s,y+.44*dir,0],[1.24*s,y+.7*dir,.29*s]],.113);
    }
  }
  const ghost=group(root);
  const highlight=halo(ghost,[0,0,-.23],0x795326,2.05,.4);
  const holes=Array.from(sequence,b=>block(ghost,complements[b],true,true));
  const tray=group(root);
  let flight,twist=0,celebration=0;
  const y=portrait?-2.36:-2.38;
  Object.keys(complements).forEach((base,i)=>{
    const tile=group(tray,[(i-1.5)*1.85,y,0],base);
    block(tile,base,true);
    shade(tray,[tile.position.x,y-.5,0],2,1.2,.39).rotation.x=-1.18;
    halo(tile,[0,0,-.24],colors[base],1.96,.33);
    const b=button(controls,base,()=>attempt(base));
    b.dataset.base=base;
    tiles[base]={ tile,home:tile.position.clone(),button:b };
  });
  const again=button(controls,t('再拼一次','Pair again'),()=>{
    state.filled=0;
    celebration=twist=0;
    resetTile();
    read();
    sound();
  },'replay');
  function read(wrong=false) {
    const n=state.filled, done=n===sequence.length;
    const prompt=sequence[n];
    badges.replaceChildren();
    caption(done?t('配对成功！','All paired!'):wrong?t('再试一次','Try again'):prompt+'  +  ?',
      t('碱基配对','Base pairs')+'  ·  '+n+' / 4',done?t('你拼好了四对碱基，双螺旋转起来啦！','All four pairs fit, so the double helix can spin!'):
        wrong?t(prompt+' 的好伙伴是 '+complements[prompt]+'，再找找。','Look for '+complements[prompt]+' to pair with '+prompt+'.'):
          t('给 '+prompt+' 找个搭档，A 配 T，C 配 G。','Find a partner for '+prompt+'. A goes with T and C goes with G.'));
    if (!done) badge('A ↔ T   ·   C ↔ G');
    ghost.visible=!done;
    if (!done) ghost.position.copy(slot(n));
    holes.forEach((o,i)=>o.visible=i===n);
    again.hidden=!done;
    for(const {button} of Object.values(tiles)) button.hidden=done;
    tray.visible=!done||!!flight;
  }
  function resetTile() {
    if (flight) {
      const {tile,home}=tiles[flight.base];
      tile.position.copy(home);
      tile.rotation.z=0;
      flight=null;
    }
  }
  function attempt(base) {
    if (state.filled===4) return;
    resetTile();
    const n=state.filled, correct=matches(sequence[n],base);
    flight={base,correct,n,start:tiles[base].tile.position.clone(),age:0};
    if (correct) state.filled++;
    read(!correct);
    if (correct) sound('snap');
    else hear('boing');
  }
  read();
  return {
    size:portrait?[7.96,10.76]:[10,8.53], fixed:true,pitch:0,
    tap:attempt,
    grab(id) {
      if (!id || state.filled===4) return;
      resetTile();
      const {tile,home}=tiles[id], dest=slot(state.filled);
      return {
        move(p) {
          const d=Math.hypot(p.x-dest.x,p.y-dest.y);
          tile.position.set(p.x,p.y,.75).lerp(dest,smooth(1-d/1.32));
        },
        drop(p) {
          if (Math.hypot(p.x-dest.x,p.y-dest.y)<1.38) attempt(id);
          else this.cancel();
        },
        cancel() { tile.position.copy(home); },
      };
    },
    update(dt,time,reduced) {
      if (flight) {
        flight.age+=dt;
        const {n,base,correct,start}=flight, {tile,home}=tiles[base];
        const u=reduced?1:clamp(flight.age/(correct?.37:.67));
        const f=correct?1-(1-u)**3:Math.sin(Math.PI*u);
        tile.position.copy(start).lerp(home,smooth(u)).lerp(slot(n),f);
        tile.position.z+=.54*Math.sin(Math.PI*u);
        tile.rotation.z=correct?0:.31*Math.sin(tau*u)*f;
        if (u>=1) {
          resetTile();
          if (correct) twist=1;
          if (state.filled===4) {
            celebration=1;
            tray.visible=false;
            hear('win');
          }
        }
      }
      highlight.material.opacity=.33+.10*Math.sin(time*5);
      const complete=state.filled===4&&!flight;
      twist=Math.max(0,twist-dt*1.6);
      celebration=reduced?0:Math.max(0,celebration-dt*.7);
      strand.rotation.y=reduced?0:Math.sin(twist*Math.PI)*.44+tau*smooth(1-celebration);
      strand.position.y=complete?-.46:0;
      for (const [i,{row,right}] of rows.entries()) {
        right.visible=i<state.filled && flight?.n!==i;
        row.rotation.y=complete?(i-1.5)*.69*smooth(1-celebration):(i-1.5)*.098;
      }
      for (const {link,i,s} of rails) {
        const at=j=>vec(s*1.7,0,0).applyEuler(rows[j].row.rotation).add(rows[j].row.position);
        const a=at(i),b=at(i+1);
        link.position.copy(a).lerp(b,.5);
        link.scale.y=a.distanceTo(b);
        link.quaternion.setFromUnitVectors(vec(0,1,0),b.sub(a).normalize());
      }
    },
  };
}

function kitten(g,genes,collar) {
  const {ginger,pointed}=traits(genes);
  const coat=ginger?0xc68443:0xfff5df, stripe=0xb64d1c, milk=0xfff3d6, ink=0x3e2622;
  const body=group(g,[0,-.4,0]);
  ball(body,coat,[0,0,0],.73,.89,.56);
  ball(body,milk,[0,-.15,.23],.51,.64,.41);
  const tail=group(body,[.46,-.53,-.18]);
  tube(tail,coat,[[0,0,0],[.5,.08,0],[.89,.47,.04],[.97,1.09,0],[.81,1.21,.03]],.157);
  ball(tail,milk,[.81,1.21,.03],.174);
  ring(body,collar,[0,.33,0],.62,.09,true);
  ball(body,brass,[0,.228,.69],.167);
  const head=group(g,[0,.61,.09]);
  ball(head,coat,[0,0,0],1.062,.89,.82);
  for (const s of [-1,1]) {
    const side=group(head);
    side.scale.x=s;
    const ear=group(side,[.69,.53,0]);
    ear.rotation.z=pointed?-.29:-1.32;
    ear.rotation.x=pointed?-.12:.45;
    const outline=new T.Shape();
    outline.moveTo(-.39,-.04);
    outline.quadraticCurveTo(-.39,.13,.015,.69);
    outline.quadraticCurveTo(.13,.83,.22,.62);
    outline.lineTo(.38,.005).quadraticCurveTo(0,-.29,-.39,-.04);
    const form=new T.ExtrudeGeometry(outline,{depth:.156,bevelSize:.066,bevelThickness:.1,bevelSegments:6});
    mesh(ear,form,coat,[0,0,-.1]);
    mesh(ear,form,0xf49489,[0,.031,.091]).scale.set(.63,.71,.64);
    ball(side,coat,[.51,-.226,.12],.54,.49,.54);
    ball(side,milk,[.172,-.243,.716],.29,.219,.134);
    const eye=group(side,[.47,.019,.713]);
    ball(eye,0x694726,[0,0,0],.154,.19,.093);
    ball(eye,0x2a2021,[0,.023,.031],.14,.16,.087);
    ball(eye,lit(0xffffff),[-.048,.085,.114],.044);
    ball(eye,lit(0xffefcc),[.043,-.033,.108],.019);
    ball(side,0xff9a86,[.657,-.187,.609],.125,.064,.04);
    tube(side,ink,[[0,-.257,.867],[.035,-.329,.862],[.11,-.336,.86],[.154,-.29,.86]],.015);
    for (const k of [0,1]) tube(side,ink,[[.54,-.29-k*.086,.689],[.805,-.284-k*.138,.631],[1.14,-.25-k*.23,.51]],.01);
    for (const i of [0,1]) {
      ball(body,i?milk:coat,[s*(i?.32:.58),-.65,i?.41:.11],.261,.267,.32);
    }
    if (ginger) ball(side,stripe,[.265,.615,.547],.082,.214,.043).rotation.z=-.33;
  }
  if (ginger) ball(head,stripe,[0,.605,.579],.088,.251,.041);
  ball(head,0xc95d56,[0,-.191,.854],.098,.072,.061);
  return time=>{
    tail.rotation.z=.17*Math.sin(time*2);
    head.rotation.z=.062*Math.sin(time*1.71);
    head.position.y=.61+.028*Math.sin(time*2.7);
  };
}
function capsule(parent,text,p,color,id) {
  const node=group(parent,p,id);
  const shape=mesh(node,new T.CapsuleGeometry(.226,.49,8,20),color);
  shape.rotation.z=Math.PI/2;
  label(node,text,[0,0,.258],.345);
  return node;
}
function mixer({root,portrait,state,t,el,controls,button,caption,badges,badge,hear}) {
  state.parents ??= [{ coat:'Bb',ears:'Ee' },{ coat:'bb',ears:'ee' }];
  const {parents}=state;
  const side=portrait?1.91:4.17, y=portrait?1.47:.08, scale=portrait?.74:1.12;
  const center=portrait?-1.85:-.21;
  const ribbons=[0x25877e,0xd85432];
  const names=[t('亲本 A','Parent A'),t('亲本 B','Parent B')];
  const anchors=[],parentControls=[];
  const nest=group(root,[0,center,0]);
  pedestal(nest,[0,portrait?-1.12:-1.35,0],portrait?1.45:1.81);
  const merger=group(nest,[0,.21,0],'combine');
  helix(merger);
  merger.scale.setScalar(portrait?.29:.42);
  let child,flight=[],age=10;
  function read() {
    const born=!!state.result;
    const result=born?traits(state.result.child):null;
    const coat=born?(result.ginger?t('橘毛','Ginger'):t('白毛','White')):'';
    const ears=born?(result.pointed?t('尖耳','Pointed'):t('折耳','Folded')):'';
    caption(born?t('小猫宝宝','Kitten'):t('遗传混搭机','Kitten mixer'),t('简化模型','Toy model'),
      born?t('宝宝从双亲各拿到一份基因，这次是'+coat+'、'+ears+'。','The kitten got genes from both parents and has '+coat.toLowerCase()+' fur and '+ears.toLowerCase()+' ears.'):
        t('点一点切换小猫的毛色和耳朵，再把双亲的基因组合起来。','Tap to change fur and ears, then mix the parents’ genes.'));
    badges.replaceChildren();
    if (born) {
      badge(coat+' '+state.result.child.coat);
      badge(ears+' '+state.result.child.ears);
    }
  }
  function refresh(i) {
    if (anchors[i]) dispose(anchors[i].model);
    const model=group(root,[i?side:-side,y,0]);
    const cat=group(model,[0,.12,0],'coat'+i);
    cat.scale.setScalar(scale);
    cat.rotation.y=i?-.23:.23;
    const animate=kitten(cat,parents[i],ribbons[i]);
    const floor=.12-1.31*scale;
    pedestal(model,[0,floor,0],1.51*scale);
    for (const [key,x] of [['coat',-.55],['ears',.55]]) {
      const item=capsule(model,parents[i][key],[x,floor-.23,1.44*scale],ribbons[i],key+i);
      if (portrait) item.scale.setScalar(.92);
      const b=parentControls[i][key], {ginger,pointed}=traits(parents[i]);
      const text=key==='coat'?(ginger?t('橘毛','Ginger'):t('白毛','White')):(pointed?t('尖耳','Pointed'):t('折耳','Folded'));
      b.replaceChildren(text,el('b',parents[i][key]));
      b.setAttribute('aria-label',names[i]+' '+b.innerText);
    }
    anchors[i]={model,animate};
  }
  function clear() {
    for (const fly of flight) dispose(fly);
    flight=[];
    if (child) dispose(child.model);
    child=null;
    state.result=null;
    age=10;
  }
  function change(i,key) {
    clear();
    const options=loci[key];
    parents[i][key]=options[(options.indexOf(parents[i][key])+1)%options.length];
    refresh(i);
    read();
    sound('pop');
  }
  parents.forEach((_,i)=>{
    const row=el('div',names[i],'parent');
    controls.append(row);
    parentControls[i]={};
    for (const key of Object.keys(loci)) {
      const b=button(row,'',()=>change(i,key));
      b.dataset.parent=i;
      b.dataset.gene=key;
      parentControls[i][key]=b;
    }
    refresh(i);
  });
  function hatch() {
    const model=group(nest,[0,0,0],'combine');
    child={model,animate:kitten(model,state.result.child,0x7754b9)};
    read();
  }
  function combine() {
    clear();
    state.result=inherit(...parents);
    age=0;
    flight=state.result.gametes.map((genes,i)=>capsule(root,genes,[0,0,0],ribbons[i]));
    hatch();
    child.model.visible=false;
    sound('pulse');
  }
  const buttonMix=button(controls,t('组合','Combine'),combine,'dna');
  buttonMix.id='combine';
  buttonMix.className='primary';
  if (state.result) hatch();
  else read();
  return {
    size:portrait?[7.55,10.74]:[13.4,8.8],pitch:.17,fixed:true,
    tap(id) {
      if (id==='combine') combine();
      else change(+id.slice(-1),id.slice(0,-1));
    },
    update(dt,time,reduced) {
      const before=age;
      age+=reduced?2:dt;
      anchors.forEach(({animate},i)=>animate(time+i*2));
      merger.visible=!child||age<.94;
      merger.rotation.set(0,time*1.9,-.34);
      for(const [i,fly] of flight.entries()) {
        const k=smooth(age/.87);
        fly.visible=k<1;
        fly.position.set((i?side:-side)*(1-k),mix(y-1,center+.19,k)+Math.sin(k*Math.PI),1.3);
        fly.rotation.z=(i?1:-1)*k*Math.PI*2;
      }
      if (!child) return;
      const pop=clamp((age-.8)/.55);
      child.model.visible=pop>0;
      child.model.scale.setScalar((portrait?.84:1)*(smooth(pop)+.2*Math.sin(Math.PI*pop)));
      child.animate(time);
      if (before<.83 && age>=.83) hear('win');
    },
  };
}

export function dna(ui) {
  ui.state.mode ??= 'zoom';
  ui.segments([['zoom','放大','Zoom'],['pairs','碱基配对','Pair DNA'],['mixer','小猫遗传','Kittens']],
    ui.state.mode,id=>ui.state.mode=id);
  return {zoom,pairs,mixer}[ui.state.mode](ui);
}
