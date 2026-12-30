import { solutions, reacts, clamp } from '../chemistry-core.js';
import { T, group, stand, rack, gauge, ball, drum, lathe, ring, rod, brass, gold, bronze, glass, flat, dispose } from '../model.js';
import { vessel, graduations } from '../apparatus.js';
import { sound } from '../audio.js';

function pipette(g,tint) {
  const dropper=group(g);
  drum(dropper,{...glass,opacity:.65},[0,.31,0],.082,.58,.056);
  drum(dropper,tint,[0,.26,0],.044,.46);
  drum(dropper,brass,[0,.61,0],.202,.13);
  ball(dropper,0x433029,[0,.81,0],.145,.227,.145);
  return dropper;
}

export function acid({root,state,t,reading,controls,button,target,place,screen,request}) {
  state.sample??='water';
  const lab=group(root),cup=group(lab),flask=group(lab),meter=group(lab,[0,0,-.9]);
  stand(cup,1.68);
  vessel(cup,[[1.19,.05],[1.3,.12],[1.32,.25],[1.32,2.93],[1.38,3]]);
  graduations(cup,1.32,.5,.31,8);
  const juice=drum(cup,{color:solutions[state.sample].color,roughness:.18,transparent:true,opacity:.92},
    [0,.89,0],1.29,1.52);
  const surface=drum(cup,0xffffff,[0,1.66,0],1.286,.032);
  const ripple=ring(cup,flat(0xfff9e8,.75),[0,1.7,0],1,.027);
  const drop=ball(cup,0xffc32c,[0,3,0],.105,.15,.105);
  const pip=pipette(cup,0xfffefa);
  pip.rotation.z=-.48; pip.scale.setScalar(1.55);
  pip.position.set(0,3.35,0);
  stand(meter,1.08);
  rod(meter,brass,[0,0,-.12],[0,2.69,-.12],.12);
  drum(meter,bronze,[0,.12,0],.28,.24,.42);
  const needle=gauge(meter,[0,2.95,0],1.12,'pH');

  stand(flask,1.54);
  vessel(flask,[[1.07,.05],[1.18,.14],[1.17,.32],[.38,1.86],[.36,2.39]]);
  const fill=drum(flask,{...glass,color:0x54c2bd,opacity:.67},[0,.59,0],.743,.92,1.18);
  fill.userData.layer=.035;
  ring(flask,flat(0xe0f9ed,.87),[0,1.06,0],.75,.023);
  const balloon=group(flask,[0,2.31,0]);
  const rubber={color:0xe9472b,roughness:.26};
  ring(flask,rubber,[0,2.3,0],.368,.068);
  drum(flask,rubber,[0,2.44,0],.21,.22,.397);
  const contour=new T.SplineCurve([[.25,.15],[.21,.44],[.33,.54],[.64,.77],[.88,1.06],[1,1.43],
    [.985,1.82],[.83,2.16],[.59,2.4],[.31,2.54],[0,2.58]].map(p=>new T.Vector2(...p)));
  lathe(balloon,rubber,contour.getPoints(40).map(p=>p.toArray())).userData.rubber=true;
  balloon.userData.pick=flask.userData.pick='fizz';
  const bubbles=Array.from({length:64},(_,i)=>{
    const o=ball(flask,{...glass,opacity:.73,color:0xf0ffff},[0,0,0],.05);
    o.renderOrder=1;
    return o;
  });
  const keys=Object.keys(solutions), {tray,width,slots}=rack(root,keys.length);
  const bottles=slots.map((s,i)=>{
    const key=keys[i], {name,tint}=solutions[key];
    s.userData.pick=key;
    const jar=group(s,[0,.065,0]);
    vessel(jar,[[.33,0],[.365,.08],[.365,.6],[.31,.7],[.19,.75],[.19,.86]]);
    drum(jar,{color:tint,roughness:.18},[0,.32,0],.347,.5);
    ring(jar,gold,[0,.798,0],.2,.026);
    pipette(jar,tint).position.y=.27;
    const b=target('drop',key,t(name[0],key==='soda'?'Soda':name[1]),choose);
    b.setAttribute('aria-label',t(...name));
    return b;
  });
  const reaction=button(controls,t('醋 + 小苏打','Vinegar + baking soda'),fizz,'ph');
  reaction.id='fizz';
  const fallDuration=390;
  let unit,preview,dropTime=-Infinity,fizzTime=-Infinity,selected=state.sample;
  let previous=solutions[state.sample].ph,pendingFizz=false;
  const previousColor=juice.material.color.clone();
  function sync() {
    const s=solutions[state.sample];
    reading('pH '+s.ph.toFixed(1),t(...s.name),state.inflated?t('气球里是 CO₂','CO₂ in balloon'):
      t('点小瓶，给紫甘蓝汁变色','Tap a dropper'));
    bottles.forEach(b=>b.setAttribute('aria-pressed',b.value===selected));
  }
  function fizz() {
    pendingFizz=false;
    fizzTime=performance.now();state.inflated=true;
    sync();sound('fizz');request();
  }
  function choose(key,intoFlask=false) {
    if (key==='fizz') return fizz();
    pendingFizz=reacts(selected,key);
    selected=key;
    // A drop released on the flask has already reached its destination.
    // Skip the pipette flight over the separate indicator sample.
    dropTime=performance.now()-(intoFlask?fallDuration:0);
    previous=solutions[state.sample].ph;
    previousColor.copy(juice.material.color);
    drop.material.color.setHex(solutions[key].tint);
    sound('glass');request();
  }
  sync();
  return {
    layout(w,h) {
      unit=Math.min((w-14)/width,h*.144,102);
      const trayY=h-unit*.65-h*.052;
      place(tray,w/2,trayY,unit,.218,900);
      bottles.forEach((b,i)=>b.position(w/2+slots[i].position.x*unit,trayY-.68*unit,1.3*unit,2.16*unit));
      const bottom=trayY-1.64*unit;
      const top=w<800?89:15;
      const scale=Math.min((w-14)/8.6,(bottom-top)/5.65);
      const spread=Math.min(3.65,w/(2*scale)-1.86);
      const baseY=bottom-.62*scale;
      place(lab,w/2,baseY,scale,.13);
      cup.position.x=-spread;
      flask.position.x=spread;
    },
    reset() {
      selected=state.sample='water';
      state.inflated=pendingFizz=false;
      dropTime=fizzTime=-Infinity;
      juice.material.color.setHex(solutions.water.color);
      sync();
    },
    drag(key,p) {
      if (key==='fizz') return;
      preview??=pipette(root,solutions[key].tint);
      place(preview,p.x,p.y+unit*.58,unit*1.48,0,1200);
      preview.rotation.z=-.41;
    },
    end(key,p,moved,cancel) {
      if (preview) {dispose(preview);preview=null}
      if (cancel) return;
      if (!moved) return choose(key);
      if (key==='fizz') return;
      const beaker=screen(juice),reaction=screen(fill),scale=lab.scale.x;
      const overCup=Math.abs(p.x-beaker.x)<2.1*scale && p.y<beaker.y+1.25*scale;
      const overFlask=Math.abs(p.x-reaction.x)<1.6*scale &&
        p.y>reaction.y-2.8*scale && p.y<reaction.y+scale;
      if (overCup) choose(key);
      else if (overFlask && (key==='vinegar' || key==='soda')) choose(key,true);
    },
    update(dt,time,reduced) {
      // Time the impact from release, independent of frame rate. A dropped
      // frame must not delay the reading or stretch a short experiment.
      const now=performance.now();
      const fall=reduced?2:Math.min(2,(now-dropTime)/fallDuration);
      if (fall>=1 && (selected!==state.sample || pendingFizz)) {
        state.sample=selected;
        if (pendingFizz) fizz();
        else sync();
      }
      drop.visible=pip.visible=fall<1;
      drop.position.y=3.34-1.72*fall**2;
      ripple.visible=fall>=1 && fall<2;
      ripple.scale.setScalar(.1+(fall-1)*1.11);
      ripple.material.opacity=(2-fall)*.95;
      const sample=solutions[state.sample],k=clamp(fall-1);
      const mix=k*k*(3-2*k);
      const ph=previous+(sample.ph-previous)*mix;
      needle((ph-1)/13);
      juice.material.color.copy(previousColor).lerp(new T.Color(sample.color),mix);
      surface.material.color.copy(juice.material.color).lerp(new T.Color(0xffffff),.21);
      const age=Math.max(0,(now-fizzTime)/1000),bubbling=Math.max(0,3.4-age);
      // Closed-form damped spring, starting at rest.
      const level=!state.inflated?0:reduced || age>=3.4?1:
        1-Math.exp(-3*age)*(Math.cos(4*age)+.75*Math.sin(4*age));
      balloon.scale.set(.36+.64*level,.27+.73*level,.36+.64*level);
      balloon.rotation.z=(1-level)*-.21+.033*Math.sin(7*time)*clamp(bubbling);
      bubbles.forEach((o,i)=>{
        o.visible=bubbling>0;
        if (!o.visible) return;
        const u=(time*(.6+i%7*.1)+i*.211)%1;
        const r=(.32+.66*(i%6)/6)*(1-.78*u),a=i*2.4+Math.sin(9*time+i)*.2;
        o.position.set(r*Math.cos(a),.18+1.84*u,r*Math.sin(a));
        o.scale.setScalar((.041+.016*(i%5))*Math.sin(Math.PI*u)**.45*clamp(bubbling*2));
      });
      return !reduced && (bubbling>0 || fall<2);
    },
  };
}
