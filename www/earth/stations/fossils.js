import { T, tau, lerp, clamp, smoothstep, random, group, rock, paint, fire, brass, bronze, oak, walnut,
  box, ball, drum, rod, path, disc, ring, carve, band, bake, particles, pine, hitBox } from '../craft.js';

const ivory=paint(0xffebba,{roughness:.51}), fossil=paint(0xdcb274), dark=0x573322;
const cols=[0xbb9163,0x945e46,0x546067];
const findings=[['恐龙骨 · 较新','Dino bones · Youngest'],['菊石 · 中层','Ammonite · Middle'],['三叶虫 · 最老','Trilobite · Oldest']];
const levels=[3.564,2.164,.763];
// Only loose grains can be compacted. For solid samples the same button
// becomes a separate weathering action, with its own icon and label.
const samples={
  loose:{name:['松散沉积物','Loose sediment'],load:0,heat:0,compact:'sedimentary'},
  sedimentary:{name:['沉积岩','Sedimentary'],load:.85,heat:0,compact:'loose',fire:'metamorphic'},
  metamorphic:{name:['变质岩','Metamorphic'],load:1,heat:.54,compact:'loose',fire:'melt'},
  melt:{name:['岩浆','Magma'],load:.75,heat:1,cool:'igneous'},
  igneous:{name:['岩浆岩','Igneous'],load:.75,heat:0,compact:'loose',fire:'metamorphic'},
};
const outcomes={
  loose:['岩石风化，碎成松散沉积物。','The rock weathered into loose sediment.'],
  sedimentary:['沉积物压实、胶结，变成沉积岩。','The sediment packed and cemented together into sedimentary rock.'],
  metamorphic:['加热加压，岩石变成变质岩。','Heat and pressure made metamorphic rock.'],
  melt:['岩石熔化，变成岩浆。','The rock melted into magma.'],
  igneous:['岩浆冷却结晶，变成岩浆岩。','The magma cooled and formed crystals in igneous rock.'],
};

function dinosaur(g) {
  function bone(a,b,r=.045) {
    rod(g,ivory,[...a,.063],[...b,.063],r);
    for (const p of [a,b]) ball(g,ivory,[...p,.063],r*1.4);
  }
  const skull=group(g,[1.2,.278,.05]);
  skull.rotation.z=-.11;
  carve(skull,ivory,[[-.31,.05],[-.24,.22],[.03,.234],[.427,.083],[.442,-.041],[-.16,-.061]],.079,.1,.039);
  ball(skull,dark,[-.143,.114,.125],.072,.079,.038);
  ball(skull,dark,[.302,.043,.116],.039,.032,.019);
  for (let i=0;i<6;i++) drum(skull,ivory,[-.032+i*.075,-.104,.038],.008,.097,.033,7);
  bone([.957,.192],[1.389,.038],.032);
  const spine=[[-1.97,.17],[-1.55,.009],[-1.19,.018],[-.77,.132],[-.5,.22],[-.18,.239],[.28,.142],[.57,.1],[.84,.236],[.99,.301]];
  path(g,ivory,spine.map(([x,y])=>[x,y,.03]),.047);
  for (let i=0;i<spine.length-1;i++) {
    for (let j=0;j<3;j++) {
      const [x,y]=spine[i].map((v,k)=>lerp(v,spine[i+1][k],j/3));
      ball(g,fossil,[x,y,.044],.042,.049+Math.sin((i+j/3)/spine.length*Math.PI)*.045,.054);
    }
  }
  for (let i=0;i<6;i++) {
    const x=-.3+i*.135, y=.222-i*.02;
    path(g,ivory,[[x,y,.073],[x+.077,.024,.086],[x+.036,y-.32+i*.019,.055]],.033);
  }
  ball(g,ivory,[-.574,.143,.085],.187,.113,.072);
  for (const [x,a] of [[-.61,-.24],[-.47,.25]]) {
    bone([x,.13],[x+a,-.156],.063);
    bone([x+a,-.156],[x+a-.19,-.437]);
    bone([x+a-.19,-.437],[x+a+.026,-.447],.038);
  }
  bone([.394,.098],[.619,-.101],.035);
  bone([.619,-.101],[.785,-.072],.023);
}

function ammonite(g) {
  const point=a=>{
    const radius=.044*Math.exp(.194*a);
    return [radius*Math.cos(a),radius*Math.sin(a),.041];
  };
  ball(g,fossil,[0,.022,0],.5,.506,.073);
  const points=[];
  for (let i=0;i<=120;i++) points.push(point(i*.107));
  path(g,ivory,points,.094);
  for (let i=0;i<35;i++) {
    const a=6.28+i*.188, [x,y]=point(a);
    const rib=ball(g,fossil,[x,y,.112],.081,.017,.034);
    rib.rotation.z=a-.15;
  }
  g.scale.x=1.11;
  for (const [x,y,s] of [[-1.34,.018,.77],[1.43,-.086,.619]]) {
    const leaf=group(g,[x,y,.046]);
    leaf.rotation.z=x>0?-.72:.72;
    leaf.scale.setScalar(s);
    path(leaf,ivory,[[0,-.501,0],[.045,.01,0],[0,.49,0]],.025);
    for (let i=0;i<6;i++) {
      for (const d of [-1,1]) {
        const h=.266-i*.026;
        const rib=ball(leaf,fossil,[.038+d*h*.787,-.239+i*.126,.01],h,.063,.054);
        rib.rotation.z=d*.53;
      }
    }
  }
}

function trilobite(g) {
  g.rotation.z=-.11;
  const shell=paint(0xd0a16c);
  ball(g,0x694224,[0,0,0],1.072,.461,.094);
  ball(g,shell,[-.69,0,.063],.484,.51,.136);
  ball(g,ivory,[-.777,0,.167],.31,.161,.088);
  for (const sign of [-1,1]) {
    path(g,ivory,[[-1.126,.018,.094],[-.95,sign*.369,.123],[-.707,sign*.46,.093],[-.104,sign*.475,.059]],.041);
    ball(g,dark,[-.728,sign*.271,.168],.082,.067,.077);
    ball(g,ivory,[-.749,sign*.271,.23],.036);
  }
  for (let i=0;i<11;i++) {
    const x=-.411+i*.136, h=.439-.31*(i/10)**2;
    for (const sign of [-1,1]) {
      const segment=ball(g,shell,[x+.038,h*.545*sign,.08],.08,h*.53,.076);
      segment.rotation.z=-sign*.34;
    }
    ball(g,ivory,[x,0,.143],.075,h*.381,.101);
  }
}

function strata(root) {
  const base=group(root);
  const rand=random(527);
  const covers=[], bones=[];
  const wave=x=>.047*Math.sin(1.73*x)+.029*Math.sin(3.1*x+.16);
  for (let i=0;i<3;i++) {
    const h=levels[i], color=cols[i];
    band(base,rock(color),-5,1,x=>h-.676+wave(x),x=>h+.645+wave(x),1.647,3.447);
    band(base,rock([0xf6cd85,0xf0a165,0xa78066][i]),-5,1,x=>h+.596+wave(x),x=>h+.688+wave(x),1.791,3.589);
    band(base,rock([0x764027,0x7d4426,0x503f36][i]),-5,1,x=>h+.689+wave(x),x=>h+.747+wave(x),1.782,3.58);
    // Each veneer is swept to the right. Reliefs and stones underneath
    // never have to be rebuilt during the brush animation.
    const cover=band(root,rock(color),-5,1,x=>h-.65+wave(x),x=>h+.596+wave(x),1.994,.348);
    covers.push(cover);
    const relief=group(root,[-2,h,1.69]);
    [dinosaur,ammonite,trilobite][i](relief);
    bones.push(bake(relief));
    const flecks=group(root);
    for (let j=0;j<57;j++) {
      const size=.031+rand()*.064;
      const x=rand()*5.88-4.94;
      const y=h+rand()*1.04-.551+wave(x);
      const tint=j%3?0xf2ba79:0x73402a;
      ball(flecks,tint,[x,y,2.006],size,size*.568,.026,true);
      if (Math.abs(x+2)>2.16) ball(base,tint,[x,y,1.655],size,size*.6,.02,true);
    }
    cover.flecks=bake(flecks);
  }
  band(base,rock(0x655136),-5,1,0,x=>.086+wave(x));
  band(base,rock(0x97a34d),-5,1,x=>4.3+wave(x),x=>4.43+wave(x));
  for (const [x,z,h,tint] of [[-4.31,-.75,.839,0],[-3.648,-.54,.619,1],[-.492,-.88,1.118,2],[.286,-.93,.85,1]]) {
    pine(base,x,4.389,z,h,tint);
  }
  for (let j=0;j<42;j++) {
    const x=rand()*5.6-4.8,r=rand()*.179+.083;
    ball(base,[0xb88054,0xd0a370,0xa05b34,0x728341][j%4],[x,4.442+wave(x),rand()*2.869-1.456],r*1.38,r,r,true);
  }
  bake(base);
  return {covers,bones};
}

function brush(parent) {
  const g=group(parent);
  drum(g,oak,[0,1.31,0],.157,1.158,.111);
  ball(g,walnut,[0,1.892,0],.124,.113,.124);
  for (const y of [.713,.837,1.728,1.81]) drum(g,brass,[0,y,0],y>1 ? .126 : .161,.054);
  box(g,brass,[0,.613,0],.681,.358,.286,.064);
  for (const y of [.51,.731]) box(g,bronze,[0,y,0],.689,.034,.289,.015);
  for (let j=0;j<11;j++) {
    const tuft=box(g,[0xf5dca0,0xffedbe,0xdeb170][j%3],[(j-5)*.066,.24,0],.067,.55-.07*Math.sin(j*.842),.244,.025);
    tuft.rotation.z=(j-5)*.032;
  }
  return bake(g);
}

function press(root) {
  const frame=group(root,[3.087,0,0]);
  const posts=group(frame);
  box(posts,walnut,[0,.163,0],3.367,.317,2.82,.097);
  box(posts,brass,[0,.317,0],3.226,.121,2.65,.046);
  box(posts,walnut,[0,3.794,0],3.453,.32,1.936,.096);
  box(posts,brass,[0,3.571,0],3.38,.137,1.854,.052);
  for (const s of [-1,1]) {
    const x=1.387*s;
    drum(posts,brass,[x,2,0],.12,3.174);
    for (const y of [.492,3.388]) {
      drum(posts,bronze,[x,y,0],.219,.263);
      drum(posts,brass,[x,y,0],.237,.08);
    }
    disc(posts,brass,[x,3.783,.977],.11,.027);
    disc(posts,bronze,[x,3.783,1.013],.049,.049);
  }
  box(posts,bronze,[0,.482,0],2.531,.244,2.05,.053);
  box(posts,brass,[0,.644,0],2.491,.135,2,.048);
  drum(posts,bronze,[0,4.032,0],.369,.187);
  drum(posts,brass,[0,4.137,0],.306,.092);
  drum(posts,bronze,[0,4.317,0],.146,.41);
  bake(posts);
  const handle=group(frame,[0,4.537,0]);
  const rim=ring(handle,0xb84628,[0,0,0],.921,.106);
  rim.rotation.x=Math.PI/2;
  for (let i=0;i<4;i++) rod(handle,brass,[0,0,0],[Math.cos(i*tau/4)*.912,0,Math.sin(i*tau/4)*.912],.057);
  drum(handle,brass,[0,0,0],.252,.224);
  drum(handle,walnut,[.914,.184,0],.096,.413,.116);
  ball(handle,brass,[.914,.405,0],.114,.047,.114);
  bake(handle);

  drum(frame,brass,[0,3.168,0],.164,.786);
  const stamp=group(frame);
  drum(stamp,brass,[0,.602,0],.193,.813);
  for (let i=0;i<9;i++) drum(stamp,bronze,[0,.232+i*.096,0],.216,.04);
  box(stamp,bronze,[0,.172,0],2.523,.214,2.028,.043);
  box(stamp,brass,[0,.066,0],2.586,.134,2.066,.052);
  bake(stamp);
  const lamp=fire(0xc53217);
  for (let i=-2;i<=2;i++) box(frame,lamp,[.448*i,.48,1.028],.271,.096,.032,.014);

  const specimen=group(frame,[0,.717,0]);
  function layered(colors,fold) {
    const layers=group(specimen);
    const contour=i=>x=>{
      const u=i/colors.length;
      return 2*u+Math.sin(u*Math.PI)*fold*(Math.sin(4*x+.7*u)+.34*Math.sin(6*x+u));
    };
    colors.forEach((color,i)=>band(layers,rock(color),-1.085,1.085,contour(i),contour(i+1),.873,1.746,39));
    return bake(layers);
  }
  const sedimentary=layered([0xae683f,0xe69f63,0xffcb86,0xaf6f43,0xf4c389,0xcd8747,0xfbd79e],.046);
  const metamorphic=layered(Array.from({length:19},(_,i)=>[0x613749,0xa66b6a,0xefc190,0x633d4e,0xc08577][i%5]),.252);
  const magma=group(specimen);
  box(magma,fire(0xee3612),[0,1,0],2.196,1.99,1.731,.301);
  const rand=random(28);
  for (let i=0;i<5;i++) {
    const y=.249+.342*i;
    const route=[];
    for (let j=0;j<=8;j++) route.push([-.927+j*.227,y+rand()*.244,.837]);
    path(magma,fire(0xff9324),route,.069);
  }
  bake(magma);
  const igneous=group(specimen);
  const matrix=rock(0x555763);
  box(igneous,matrix,[0,1,0],2.185,1.98,1.72,.093);
  const spots=Array.from({length:125},()=>({
    x:rand()*1.904-.952, y:.112+rand()*1.765, size:.037+rand()*.123, angle:rand()*tau, start:rand()*.67,
  }));
  const crystals=[0xf5e4bf,0xdc9686,0xadc3c3,0x30323f].map(color=>
    particles(igneous,32,color,new T.OctahedronGeometry(1)));
  // Build from the top down so the press can replace the lowest grains
  // with cemented layers first. Weathering reveals the grains in reverse.
  const grains=[0x9e6037,0xeeb471,0xffda9c,0xca824d].map(color=>particles(specimen,84,rock(color)));
  let shade=0;
  for (let i=0;i<336;i++) {
    const row=Math.floor(i/48), col=i%8, depth=Math.floor(i/8)%6;
    const x=(col-3.5)*(.215+.009*row)+(rand()-.5)*.09;
    const y=1.84-row*.285+(rand()-.5)*.07;
    const z=(depth-2.5)*(.224+.011*row)+(rand()-.5)*.08;
    const r=.143+.056*rand();
    if (i%4===0) shade=Math.floor(rand()*4);
    grains[(i+shade)%4].put(Math.floor(i/4),x,y,z,r,r*.91,r,rand()*tau);
  }
  const cold=new T.Color(0x555763), hotStone=new T.Color(0xf04813);
  const solids={sedimentary,metamorphic,igneous,melt:magma};
  const bubbles=particles(specimen,18,0xffcd44);
  function operate(from,to,progress,time) {
    const mix=smoothstep(progress,0,1);
    const squeezing=to==='sedimentary' || to==='metamorphic';
    const load=lerp(samples[from].load,samples[to].load,mix)+(squeezing ? .46*Math.sin(Math.PI*mix) : 0);
    const hot=lerp(samples[from].heat,samples[to].heat,mix);
    handle.rotation.y=load*4.84;
    specimen.scale.y=1-.293*load;
    stamp.position.y=.717+2*specimen.scale.y;
    lamp.color.set(0x78432e).lerp(new T.Color(0xff4c17),hot);
    lamp.emissiveIntensity=hot;
    const loose=to==='loose' ? (from==='loose'?1:mix) : from==='loose' ? 1-smoothstep(progress,.34,.94) : 0;
    const phase=to==='loose' || (to==='metamorphic' && mix<.5) ? from : to;
    for (const batch of grains) batch.draw(Math.round(84*loose));
    for (const [key,item] of Object.entries(solids)) {
      item.visible=key===phase && loose<1;
      item.scale.y=1-loose;
    }
    for (let i=0;i<18;i++) {
      const u=(time*.484+i/18)%1;
      bubbles.put(i,Math.sin(i*37.9)*.876,.18+u*1.63,.94,Math.sin(u*Math.PI)*.087);
    }
    bubbles.draw(phase==='melt' ? 18:0);
    // Crystals nucleate at different times while the melt loses heat.
    if (phase==='igneous') {
      const cooled=from==='melt'?progress:1;
      matrix.color.copy(hotStone).lerp(cold,cooled);
      const counts=[0,0,0,0];
      for (const [i,p] of spots.entries()) {
        const r=p.size*smoothstep(cooled,p.start,1);
        if (r>.002) crystals[i%4].put(counts[i%4]++,p.x,p.y,.876,r,r*1.46,r,p.angle);
      }
      crystals.forEach((batch,i)=>batch.draw(counts[i]));
    }
  }
  return {
    operate,frame,
    padding:[hitBox(frame,[0,1.98,0],3.4,3.96,2.1),hitBox(handle,[0,.14,0],2.24,.84,2.24)],
  };
}

export function fossils({root,$,showText,t,sound,announce}) {
  const assembly=group(root);
  const {covers,bones}=strata(assembly);
  const tool=brush(assembly);
  const machine=press(assembly);
  const dust=particles(root,59,0xe9bc79);
  let time,found,cut,goal,phase,destination,transition;
  function uncover(count) {
    const i=Math.floor(count);
    cut=count;
    for (const [k,cover] of covers.entries()) {
      const u=clamp(count-k,0,1);
      cover.visible=cover.flecks.visible=u<1;
      bones[k].visible=u>0;
      if (cover.visible) {
        cover.reshape(-5+u*6,1);
        cover.flecks.scale.x=1-u;
        cover.flecks.position.x=u;
      }
    }
    if (found!==i) {
      if (i>found) sound('clink');
      found=i;
    }
  }
  function dig() {
    if (goal===3 && cut===3) {
      goal=0;
      uncover(0);
      sound();
    } else if (goal<3) {
      goal++;
      sound('brush');
    }
  }
  function transform(action) {
    const next=samples[phase][action];
    if (!next || transition<1) return;
    destination=next;
    transition=0;
    sound(next==='igneous'?'water':next==='melt'?'eruption':next==='loose'?'brush':'clink');
  }
  $('#dig').onclick=dig;
  const actions=['compact','fire','cool'];
  for (const action of actions) $('#'+action).onclick=()=>transform(action);
  return {
    // Raycaster ignores visibility. Pick the actual surfaces on pointerdown
    // so even a partially swept layer can only intercept what it still covers.
    get targets() {
      const targets=[];
      assembly.traverseVisible(part=>{
        if (!part.isMesh || part.material.transparent) return;
        if (part.isInstancedMesh) part.computeBoundingSphere();
        targets.push(part);
      });
      return targets;
    },
    fallbackTargets:[...machine.padding,hitBox(tool,[0,1,0],.83,2.16,.53)],
    span:7.684,
    reset() {
      time=found=goal=0;
      phase=destination='loose';
      transition=1;
      uncover(0);
    },
    grab(part) {
      if (machine.frame.getObjectById(part.id)) {
        return {tap:()=>transform(phase==='loose'?'compact':phase==='melt'?'cool':'fire')};
      }
      const from=cut;
      let moved=false;
      return {tap:dig,move(dx,dy) {
        if (cut===3) return;
        if (!moved) {goal=Math.min(3,found+1);sound('brush');moved=true;}
        const next=Math.min(goal,from+Math.hypot(dx,dy)/4.1);
        if (next>cut) uncover(next);
      }};
    },
    moving:reduced=>goal!==cut || transition<1 || (phase==='melt' && !reduced),
    update(dt,reduced) {
      time+=dt;
      if (cut<goal) uncover(Math.min(goal,cut+(reduced?1:dt*1.38)));
      if (cut<goal) {
        const u=cut%1, x=-5+6*u, y=levels[found]+Math.sin(u*23)*.323;
        tool.position.set(x,y,2.218);
        tool.rotation.set(.19,0,-.612+.233*Math.sin(u*23));
        for (let i=0;i<59;i++) {
          const a=(i/59+time*2)%1;
          dust.put(i,x-a*.742,y+Math.sin(i*3)*a*.726-a*a*.406,2.094+.216*a,.054*(1-a));
        }
        dust.draw();
      } else {
        dust.draw(0);
        tool.position.set(-3.21,4.548,1.075);
        tool.rotation.set(-.28,0,-1.456);
      }
      transition=Math.min(1,transition+(reduced?1:dt));
      machine.operate(phase,destination,transition,time);
      if (transition===1 && phase!==destination) {
        phase=destination;
        announce(t(...outcomes[phase]));
      }
      showText('#rock',t(...samples[phase].name));
      $('#cycle').dataset.rock=phase;
      showText('#find',found?t(...findings[found-1]):t('化石 0 / 3','Fossils 0 / 3'));
      showText('#dig span',found===3?t('埋回去','Bury'):t('挖化石','Dig'));
      const weather=samples[phase].compact==='loose';
      showText('#compact span',weather?t('风化','Crumble'):t('压实','Press'));
      $('#compact use').setAttribute('href',weather?'#crumble':'#press');
      showText('#fire span',phase==='metamorphic'?t('熔化','Melt'):t('加热加压','Heat + press'));
      for (const action of actions) $('#'+action).disabled=transition<1 || !samples[phase][action];
    },
  };
}
