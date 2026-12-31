import { T, tau, clamp, lerp, random, group, rock, paint, fire, brass, bronze, enamel, oak, walnut,
  box, ball, path, disc, drum, rod, ring, carve, band, bake, particles, pine, contact, hitBox } from '../craft.js';

const ground=2.06, focus=.95;
function tower(parent,x,isolated) {
  const plinth=group(parent,[x,ground,0]);
  const building=group(parent,[x,ground+.39,0]);
  const floors=group(building);
  floors.matrixAutoUpdate=false;
  const g=group(floors);
  const color=isolated?0x325e58:0x9a4933;
  const tiles=isolated?0x537b71:0xbb674b;
  const bearing=[];
  contact(plinth,[.165,.011,-.16],3.56,2.97);
  box(plinth,walnut,[0,.053,0],2.39,.106,1.92,.035);
  box(plinth,brass,[0,.121,0],2.32,.044,1.85,.018);
  if (isolated) {
    for (let i=0;i<5;i++) {
      const layer=group(parent,[x,ground+.159+i*.044,0]);
      for (const side of [-.81,0,.81]) for (const z of [-.64,.64])
        drum(layer,i%2?brass:0x283432,[side,0,z],.158,.044,.158,16);
      bearing.push(bake(layer));
    }
  } else {
    box(plinth,rock(0x968673),[0,.24,0],2.26,.23,1.8,.025);
    for (let i=-2;i<=2;i++) disc(plinth,bronze,[.45*i,.237,.904],.043,.02);
  }
  bake(plinth);
  box(building,walnut,[0,.011,0],2.25,.117,1.87,.033);
  const glass=paint(0x8cb4b6,{roughness:.21,metalness:.23});
  const height=.745;
  for (const side of [-1,1]) {
    for (const z of [-.765,.765]) box(g,oak,[side*.973,1.13,z],.146,2.24,.148,.014);
    for (const z of [-.36,.36]) box(g,glass,[side*.941,1.13,z],.083,2.15,.626,.02);
    box(g,walnut,[side*.986,1.136,0],.1,2.12,.09);
  }
  for (let i=0;i<3;i++) {
    const h=i*height;
    box(g,enamel,[0,h+.4,.1],1.88,.685,1.18,.034);
    for (let k=-1;k<=1;k++) {
      const mid=k*.585;
      box(g,walnut,[mid,h+.39,.704],.465,.508,.065,.022);
      box(g,glass,[mid,h+.39,.746],.395,.43,.03,.012);
      box(g,oak,[mid,h+.39,.77],.027,.451,.035);
      box(g,oak,[mid,h+.463,.77],.402,.031,.035);
      box(g,oak,[mid,h+.133,.761],.511,.052,.093,.022);
    }
    box(g,walnut,[0,h+.752,0],2.13,.087,1.754,.022);
    box(g,oak,[0,h+.786,0],2.18,.071,1.795,.026);
    for (const a of [-1,1]) {
      const from=[a*.996,h+.075,-.697], to=[a*.996,h+.697,.697];
      rod(g,oak,from,to,.047);
      rod(g,oak,[from[0],from[1],to[2]],[to[0],to[1],from[2]],.047);
      disc(g,brass,[a*.974,h+.713,.882],.045,.029);
    }
  }
  const cracks=group(floors);
  for (const d of [-1,1]) {
    const h=d>0?0:.748;
    path(cracks,0x432d1f,[[d*.75,h+.761,.883],[d*.62,h+.57,.864],[d*.68,h+.399,.842],[d*.49,h+.35,.84],[d*.399,h+.08,.835]],.029);
    path(cracks,0x432d1f,[[d*.68,h+.399,.842],[d*.836,h+.32,.847],[d*.87,h+.2,.846]],.017);
  }
  bake(cracks);
  const weight=group(floors,[0,2.56,.48]);
  if (isolated) {
    box(g,color,[0,2.306,0],2.41,.125,1.973,.045);
    for (const s of [-1,1]) {
      box(g,walnut,[s*.922,2.55,.486],.086,.5,.37,.026);
      box(g,brass,[s*.922,2.79,.486],.114,.101,.4,.015);
    }
    rod(g,bronze,[-.922,2.57,.491],[.922,2.57,.491],.05);
    box(weight,brass,[0,0,0],.68,.362,.56,.077);
    for (const a of [-1,1]) box(weight,bronze,[a*.214,0,0],.039,.39,.58,.016);
    box(g,tiles,[0,2.864,.4],2.214,.106,.88,.037);
  } else {
    carve(g,enamel,[[-1,2.245],[1,2.245],[0,2.835]],.81,1.62);
    disc(g,bronze,[0,2.481,.818],.149,.04);
    disc(g,brass,[0,2.481,.844],.098,.024);
    for (const s of [-1,1]) {
      const roof=group(g,[s*.576,2.565,0]);
      roof.rotation.z=-s*.51;
      box(roof,color,[0,0,0],1.403,.139,1.976,.043);
      for (let i=-5;i<=5;i++) box(roof,tiles,[0,.067,i*.183],1.407,.067,.068,.03);
    }
    rod(g,color,[0,2.925,-1],[0,2.925,1],.087);
  }
  bake(g);
  return (base,sway,damage)=>{
    const lateral=isolated?base*.096:base;
    plinth.position.x=x+base;
    building.position.x=x+lateral;
    // Shear x by height above the sill. Both ends of the sill stay seated.
    floors.matrix.makeShear(0,0,sway*.283,0,0,0);
    floors.matrixWorldNeedsUpdate=true;
    for (const [i,part] of bearing.entries()) part.position.x=x+lerp(base,lateral,i/4);
    weight.position.x=-sway*4.2;
    cracks.visible=!isolated && damage;
  };
}

// Use short tangent segments on the exposed face so the rings can leave
// through the floor or the surface without appearing in the air.
function waves(root,color,speed) {
  const segments=100;
  const pool=particles(root,3*segments,color,new T.BoxGeometry(1,1,1));
  return (elapsed,amplitude)=>{
    let n=0;
    for (let i=0;i<3;i++) {
      const r=((elapsed-i*.82)%2.46)*speed;
      if (elapsed<i*.82 || elapsed>5.4 || r<.2 || r>5.2 || elapsed-r/speed>3.25) continue;
      for (let k=0;k<segments;k++) {
        const a=k*tau/segments, x=r*Math.cos(a), y=focus+r*Math.sin(a);
        if (y<.06 || y>ground-.085 || Math.abs(x)>4.96) continue;
        pool.put(n++,x,y,1.851,.035+amplitude*.024,r*tau/segments*1.05,.03,a);
      }
    }
    pool.draw(n);
  };
}

export function quake({root,$,showText,sound,t,announce}) {
  const earth=group(root);
  const crust=group(earth);
  const layers=[0,.41,.56,.86,1.18,1.31,1.62,1.93,ground].map((h,i)=>
    x=>h+(Math.sin(x*2.48+i*.6)*.077+Math.sin(x+.7)*.127)*Math.sin(i*.4));
  [0x685143,0xd1aa72,0x8f6649,0xac825a,0xe2c89f,0x915f45,0x5a4539,0x889961].forEach((color,i)=>
    band(crust,rock(color),-5,5,layers[i],layers[i+1]));
  const rand=random(483);
  for (let i=0;i<106;i++) {
    const x=rand()*9.9-4.95, y=.16+rand()*1.65;
    const s=.019+rand()*.06;
    ball(crust,i%2?0xf2bb7f:0x754328,[x,y,1.807],s,s*.56,.014,true);
  }
  for (const side of [-1,1]) {
    for (const [x,z,h] of [[4.61,-1,1.53],[4.167,-.312,1.96],[4.657,.56,1.01],[.564,-.948,1.376],[.203,.565,.657]]) {
      pine(crust,x*side,ground,z,h,Math.round(x*h)%3);
    }
    for (let i=0;i<16;i++) {
      const s=.1+.14*rand();
      ball(crust,i%2?0x5c813c:0xa3b84a,[side*(3.86+.94*rand()),ground+s*.32,rand()*2.76-1.3],s,s*.88,s,true);
    }
  }
  path(crust,0x603323,[[-.83,.04,1.818],[-.29,.52,1.818],[-.38,.637,1.818],[.519,1.418,1.818],[.41,1.544,1.818],[.921,2.03,1.818]],.056);
  disc(crust,bronze,[0,focus,1.88],.296,.111);
  ring(crust,brass,[0,focus,1.932],.263,.045);
  bake(crust);
  const source=ball(earth,fire(0xe83317,.45),[0,focus,1.952],.223,.223,.149);
  const guide=group(earth);
  ring(guide,0xffdf73,[0,focus,1.854],.745,.028);
  ring(guide,0x7adbd4,[0,focus,1.862],.506,.031);
  const pWave=waves(earth,fire(0xffd452),3.9), sWave=waves(earth,fire(0x43d7d4),2.26);
  const surface=particles(earth,100,0xfff4b6);
  const ordinary=tower(root,-2.29,false), isolated=tower(root,2.29,true);
  const choices=[...document.querySelectorAll('[data-power]')];
  const line=$('#line'),pen=$('#pen');
  let power,time,peakA,peakB;
  function choose(value) {
    power=value;
    choices.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.power===power));
  }
  function shake() {
    time=peakA=peakB=0;
    announce('');
    sound('quake');
  }
  for (const b of choices) b.onclick=()=>{choose(+b.dataset.power);shake();};
  $('#shake').onclick=shake;
  function motion(t) {
    if (t<=0 || t>=5.5) return 0;
    const energy=clamp(t*4,0,1)*Math.exp(-Math.max(0,t-2.6)*1.64);
    return energy*(Math.sin(t*15)*.7+Math.sin(t*21.15)*.21+.09*Math.cos(t*29));
  }
  // Sample in simulation time, independent of how often a frame is drawn.
  function trace(amplitude) {
    const end=clamp(time/6,0,1)*129|0;
    let d='M4 21', y=21;
    for (let i=0;i<=end;i++) {
      y=21-amplitude*motion(i*6/129-.26)*18;
      d+='L'+(4+i)+' '+y.toFixed(1);
    }
    line.setAttribute('d',d);
    pen.setAttribute('cx',4+end);
    pen.setAttribute('cy',y);
  }
  return {
    targets:[hitBox(earth,[0,focus,1.95],1.56,1.56,.32)],
    span:7.5,
    reach:4.25,
    reset() {
      time=-1;
      peakA=peakB=0;
      choose(2);
    },
    grab() {
      let triggered=false;
      return {tap:shake,move() { if (!triggered) shake(); triggered=true; }};
    },
    moving:()=>time>=0 && time<6,
    update(dt,reduced) {
      const amp=[0,.23,.55,1][power];
      const previous=time;
      if (time>=0) time=Math.min(6,time+dt);
      const damp=reduced ? .52 : 1;
      const movement=amp*motion(time-.44)*damp;
      earth.position.x=.189*movement;
      guide.visible=time<0 || time>=5.4;
      source.scale.setScalar(.223+Math.abs(movement)*.112);
      pWave(time,amp);
      sWave(time,amp);
      let n=0;
      if (time>.26 && time<5.6) {
        for (let i=0;i<100;i++) {
          const x=i*.1-4.95, u=time-.26-Math.abs(x)*.54;
          if (u<0 || u>2.6) continue;
          surface.put(n++,x,ground+.015+motion(u)*.143*amp*damp,1.821,.071,.033,.04);
        }
      }
      surface.draw(n);
      const response=t=>amp*motion(t-.642);
      const displacement=response(time)*damp;
      ordinary(earth.position.x,displacement,time>1.24 && power===3);
      isolated(earth.position.x,displacement*.106,false);
      for (let at=previous;at<=time;at+=.01) {
        const sway=Math.abs(response(at));
        peakA=Math.max(peakA,sway*18);
        peakB=Math.max(peakB,sway*1.92);
      }
      const fixed=peakA.toFixed(1), damped=peakB.toFixed(1);
      showText('#fixed',fixed+' cm');
      showText('#isolated',damped+' cm');
      if (previous<6 && time===6) {
        announce(t(`普通楼摇了${fixed}厘米，隔震楼只摇了${damped}厘米。`,
          `The fixed tower swayed ${fixed} cm. The isolated tower swayed only ${damped} cm.`));
      }
      trace(amp);
    },
  };
}
