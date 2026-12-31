import { T, group, sample, vec, tau, ball, drum, disc, rod, post, base, bolt, ring, glass, tube,
  lathe, surface, handle, bone, gold, brass, bronze, jade, clear, lit } from '../model.js';
import { clamp, breath, automaticPull } from '../body-core.js';

function gauge(root,x,floor) {
  const y=.38;
  post(root,x,floor,-.27,y-floor,.12);
  const g=group(root,[x,y,0]);
  disc(g,bronze,[0,0,0],1.02,.49).userData.layer=-.5;
  disc(g,brass,[0,0,.25],1.03,.13).userData.layer=-.38;
  disc(g,bone,[0,0,.32],.94,.065).userData.layer=-.24;
  ring(g,gold,[0,0,.35],.955,.064);
  ring(g,bronze,[0,0,.365],.87,.017);
  const mark=(a,r,z=.381)=>[r*Math.sin(a),r*Math.cos(a),z];
  for (let i=-12;i<=12;i++) {
    const a=i*.161;
    rod(g,i===0?0xb73323:0x493322,mark(a,i%3?.728:.63),mark(a,.81),i%3?.012:.023);
  }
  for (const sign of [-1,1]) {
    const color=sign<0?0x1b6284:0xbd3b28;
    tube(g,color,sample(24,u=>mark(sign*(.09+u*1.83),.57)),.033);
    rod(g,color,[sign*.48-.11,-.38,.39],[sign*.48+.11,-.38,.39],.026);
    if (sign>0) rod(g,color,[.48,-.49,.39],[.48,-.27,.39],.026);
  }
  const needle=group(g,[0,0,.441]);
  rod(needle,0xa12420,[0,-.21,0],[0,.75,0],.06,.012);
  bolt(needle,[0,0,.05],.126);
  ball(needle,bronze,[0,-.22,0],.091);
  return pressure=>{ needle.rotation.z=-clamp(pressure*.78,-1.93,1.93); };
}

function jar(g,floor) {
  const profile=[[2.06,-.79],[2.1,-.69],[2.08,-.58],[2.04,-.54],[2.04,1.11],
    [2.02,1.45],[1.95,1.74],[1.84,1.98],[1.67,2.19],[1.42,2.37],[1.13,2.51],
    [.75,2.6],[.51,2.61],[.42,2.67],[.42,2.85]];
  lathe(g,glass(0x87bcc5,.145),[0,0,0],profile,80);
  for (const s of [-1,1]) {
    const curve=profile.map(([r,y])=>[s*r,y,0]);
    tube(g,clear(0x548591,.64),curve,.024);
    tube(g,clear(0xffffff,.9),profile.slice(3,12).map(([r,y])=>[s*r*.95,y,r*.312]),.041);
    tube(g,clear(0xffffff,.8),profile.slice(6,10).map(([r,y])=>[s*r*.87,y,r*.49]),.073);
    post(g,s*2.05,floor,-.15,-.78-floor,.107);
    ball(g,brass,[s*2.05,-.75,-.15],.167);
  }
  for (const y of [-.83,-.69]) ring(g,brass,[0,y,0],2.08,.069,true);
  ring(g,bronze,[0,-.76,0],2.07,.068,true);
  drum(g,brass,[0,2.72,0],.46,.235,.53);
  ring(g,gold,[0,2.815,0],.465,.046,true);
  ring(g,bronze,[0,2.65,0],.505,.048,true);
}

function balloon(g,sign) {
  const lung=group(g,[sign*.76,1.53,0]);
  const profile=[[.04,.14,0],[.24,.12,0],[.45,-.04,.018],[.62,-.35,.056],
    [.75,-.73,.092],[.824,-1.11,.14],[.865,-1.6,.16],[.82,-1.91,.18],
    [.65,-2.07,.18],[.37,-2.14,.18],[.02,-2.16,.18]];
  const rows=profile.map(([r,y,dx])=>sample(57,u=>{
    const a=tau*u;
    return [sign*dx+Math.cos(a)*r,y-sign*Math.cos(a)*r*.15,.8*r*Math.sin(a)];
  }));
  const outline=rows.map(row=>row[0]).concat(rows.map(row=>row[28]).reverse());
  surface(lung,{color:0xce817d,roughness:.56},rows,outline);
  // Shallow lobar fissures, and a small branching bronchial tree.
  tube(lung,0x9c494b,[[sign*.94,-1.52,.23],[sign*.84,-1.53,.46],[sign*.61,-1.57,.594],
    [sign*.32,-1.66,.676],[sign*.15,-1.78,.68]],.023);
  const trunk=[[0,-.21,.38],[0,-.49,.552],[sign*.071,-.95,.656],[sign*.16,-1.57,.70]];
  tube(lung,0xffceab,trunk,.071);
  for (const [i,s] of [[0,-1],[1,1],[2,-1]]) {
    const xx=i*.06*sign, y=-.61-i*.295, z=.59+i*.048;
    tube(lung,0xffd2b5,[[xx,y,z],[xx+s*.23,y-.2,z+.026],[xx+s*.514,y-.4,z-.054]],.045);
    rod(lung,0xffdebf,[xx+s*.24,y-.2,z+.02],[xx+s*.43,y-.127,z-.042],.027);
  }
  return fill=>{
    const w=.675+.325*fill;
    lung.scale.set(w,.61+.39*fill,w);
  };
}

function apparatus(root,watch,action,s) {
  const floor=-2.96;
  const jarX=-.94;
  base(root,floor,7.28,3.33);
  const g=group(root,[jarX,0,0]);
  const dial=gauge(root,2.52,floor);
  tube(root,brass,[[1.04,.26,-.31],[1.47,.26,-.31],[1.53,.33,-.31],[1.72,.42,-.31]],.095);
  jar(g,floor);
  const lungs=[], streams=[];
  drum(g,brass,[0,2.52,0],.162,1.52);
  for (const y of [1.87,2.03,2.19,2.35,2.51,2.96,3.23]) ring(g,gold,[0,y,0],.175,.028,true);
  drum(g,bronze,[0,3.255,0],.251,.067);
  ring(g,gold,[0,3.3,0],.216,.05,true);
  for (const sign of [-1,1]) {
    lungs.push(balloon(g,sign));
    const branch=[[0,1.9,0],[0,1.79,.07],[sign*.23,1.55,.25],[sign*.62,1.35,.44],[sign*.76,1.16,.51]];
    tube(g,brass,branch,.133);
    ball(g,brass,[0,1.78,.07],.188);
    const curve=new T.CatmullRomCurve3([[sign*.079,3.49,.26],[sign*.065,2.21,.24],[sign*.075,1.82,.28],
      [sign*.39,1.48,.5],[sign*.76,1.16,.72],[sign*.83,.72,.81],[sign*.99,.33,.85]].map(p=>vec(...p)));
    streams.push({curve,sign,bubbles:Array.from({length:9},(_,i)=>{
      const bubble=group(g);
      const sphere=ball(bubble,lit(0xffcc35,.35),[0,0,0],i%2?.082:.099);
      ball(bubble,0xfff9d8,[-.028,.029,.078],.025);
      return {bubble,sphere};
    })});
  }

  const rubber=group(g,[0,-.777,0]);
  lathe(rubber,{color:0xa36050,roughness:.59,side:T.DoubleSide},[0,0,0],
    [[.01,-1],[.26,-.976],[.48,-.905],[.7,-.789],[1.14,-.512],[1.7,-.189],[2.08,0]]);
  for (let i=0;i<12;i++) {
    const a=i*tau/12;
    tube(rubber,0xd57856,[[.12,-1],[.48,-.906],[1.13,-.527],[2.08,-.012]]
      .map(([r,y])=>[Math.cos(a)*r,y,Math.sin(a)*r]),.015);
  }
  const pull=group(g);
  drum(pull,bronze,[0,.508,0],.29,.12,.18);
  ring(pull,gold,[0,.51,0],.243,.05,true);
  drum(pull,brass,[0,.41,0],.106,.23);
  ring(pull,gold,[0,0,0],.369,.096);
  handle(pull,[0,0,0],.55);
  watch(pull,action);
  watch(rubber,action);
  let travel=0;
  return (dt,{fill,gas,pressure,flow})=>{
    dial(pressure);
    rubber.scale.y=.09+.99*s.pull;
    pull.position.y=-1.3-rubber.scale.y;
    for (const inflate of lungs) inflate(fill);
    travel+=dt*clamp(Math.abs(flow)*.43,.46,1.34);
    for (const {curve,sign,bubbles} of streams) bubbles.forEach(({bubble,sphere},i)=>{
      bubble.visible=!!gas;
      if (!gas) return;
      const progress=(travel+i/bubbles.length)%1, u=flow>0?progress:1-progress;
      curve.getPointAt(u,bubble.position);
      if (u>.65) {
        bubble.position.x+=sign*Math.sin(11*i)*.26*(u-.65)/.35;
        bubble.position.y-=fill*(u-.65)*1.78;
      }
      const color=flow>0?0xffbc12:0x487aab;
      sphere.material.color.set(color);
      sphere.material.emissive.set(color);
      bubble.scale.setScalar(Math.min(1,u*14,(1-u)*14,Math.abs(flow)*6));
    });
  };
}

export function lungs({root,s,narrow,t,$,caption,reading,watch,key,pressed,specimen}) {
  s.pull ??= .44;
  s.fill ??= s.pull;
  s.time ??= 0;
  s.auto ??= false;
  const slider=$('#pull'), auto=$('#auto');
  let elastic=false, start=0;
  function automatic(on) {
    s.auto=on;
    elastic=false;
    pressed(auto,on);
    auto.querySelector('use').setAttribute('href',on?'#pause':'#play');
  }
  automatic(s.auto);
  slider.oninput=()=>{ automatic(false); s.pull=slider.value/100; };
  auto.onclick=()=>{
    automatic(!s.auto);
    if (s.auto) s.time=Math.acos(1-2*s.pull)*2.5/Math.PI;
  };
  const action={
    start(){ automatic(false); start=s.pull; },
    move(dx,dy){ s.pull=clamp(start-dy/.99); },
    end(){ elastic=true; },
  };
  let update;
  if (specimen) {
    caption(t('肺与呼吸','Lungs'),t('拉动滑杆，让肺吸气。','Slide to breathe in.'));
    root.add(specimen);
    update=(_dt,{fill})=>{ specimen.children[0].morphTargetInfluences[0]=fill; };
  } else {
    caption(t('肺与膈肌','Breathing jar'),t('向下拉金环，再松手。','Pull and release the ring.'));
    key(['gold','O₂'],['blue','CO₂']);
    update=apparatus(root,watch,action,s);
  }
  return {
    size:specimen?[6.6,6.6]:[narrow?7.72:8.2,7.54],pitch:specimen?0:.105,yaw:specimen?0:-.115,
    update(dt) {
      if (s.auto) {
        s.time+=dt;
        s.pull=automaticPull(s.time);
      } else if (elastic) {
        s.pull=Math.max(0,s.pull-dt*1.33);
        if (!s.pull) elastic=false;
      }
      const airflow=breath(s.pull,s.fill,dt);
      const {fill,gas,pressure,flow}=airflow;
      s.fill=fill;
      slider.value=Math.round(s.pull*100);
      update(dt,airflow);
      const label=gas==='O₂'?t('吸气','Inhale'):gas?t('呼气','Exhale'):t('气压差','Pressure');
      reading((pressure>.05?'+':'')+(Math.abs(pressure)<.05?'0.0':pressure.toFixed(1)),label);
      return s.auto || elastic || Math.abs(flow)>.003;
    },
  };
}
