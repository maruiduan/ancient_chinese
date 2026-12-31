import { atoms, ice, makeParticles, phase, phases, pressure, stepParticles, ceiling, waterSites,
  waterBond, hydrogenRadius, chamberRadius, clamp } from '../chemistry-core.js';
import { group, stand, ball, drum, ring, rod, brass, steel, gold, bronze, jade, block, flat, gauge, tube } from '../model.js';
import { vessel, graduations, plume } from '../apparatus.js';
import { sound } from '../audio.js';

export function thermal({root,state,t,reading,controls,button,el,place,request}) {
  const lab=group(root), particles=makeParticles();
  const r=chamberRadius;
  state.temp??=25;
  state.compression??=0;
  stand(lab,2.7).position.y=-1.68;
  for (const x of [-2.16,2.16]) {
    drum(lab,brass,[x,1.24,0],.089,5.86);
    for (const y of [-1.54,-.22,4.06]) drum(lab,gold,[x,y,0],.17,.21);
    ball(lab,brass,[x,4.2,0],.15);
  }
  drum(lab,bronze,[0,-.23,0],r+.12,.31);
  drum(lab,brass,[0,-.06,0],r+.15,.14);
  drum(lab,jade,[0,0,0],r,.05);
  vessel(lab,[[r,0],[r,4.16]]);
  ring(lab,brass,[0,4.15,0],r+.03,.072);
  graduations(lab,r, .35,.3,12);
  const piston=group(lab);
  piston.userData.pick='piston';
  drum(piston,bronze,[0,.07,0],r-.035,.15);
  drum(piston,brass,[0,.19,0],r-.016,.18);
  ring(piston,gold,[0,.24,0],r-.07,.045);
  drum(piston,steel,[0,.74,0],.154,.96);
  drum(piston,brass,[0,.36,0],.48,.19,.58);
  block(piston,jade,[0,1.16,0],2,.31,.56,.13);
  for (const x of [-.82,.82]) block(piston,brass,[x,1.16,0],.18,.325,.58,.08);
  const lamp=group(lab,[0,-1.65,0]);
  lamp.userData.pick='lamp';
  drum(lamp,brass,[0,.1,0],1.03,.16,1.13);
  drum(lamp,jade,[0,.25,0],.72,.19,.96);
  drum(lamp,brass,[0,.41,0],.38,.18,.69);
  ring(lamp,gold,[0,.33,0],.69,.046);
  const heat=plume(lamp,[0,.47,0],.34);
  const frost=group(lamp);
  for (let j=-1;j<=1;j++) {
    const cube=block(frost,{color:0x85d1ed,roughness:.14},[j*.7,.69,0],.64,.63,.66,.14);
    cube.rotation.set(.2,.27,j*.12);
    block(frost,flat(0xebfeff,.83),[j*.7-.14,.86,.31],.16,.06,.06).rotation.z=.27;
  }
  tube(lab,brass,[[1.93,.46,0],[3.39,.48,0],[3.57,.64,0],[3.57,1.46,0]],.106);
  const needle=gauge(lab,[3.57,2.12,.2],1.14,'P');
  let value=pressure(state.temp,state.compression);
  const molecules=particles.map(()=>{
    const molecule=group(lab);
    ball(molecule,atoms.O.color,[0,0,0],.164);
    for (const [x,y] of waterSites.slice(1)) {
      const p=[x*waterBond,y*waterBond,0];
      rod(molecule,steel,[0,0,0],p,.037);
      ball(molecule,atoms.H.color,p,hydrogenRadius);
    }
    return molecule;
  });
  const lattice=group(lab);
  for (const [a,b] of ice.edges) {
    const point=i=>[ice.sites[i].x,ice.sites[i].y,ice.sites[i].z];
    rod(lattice,flat(0x8cd6fc,.7),point(a),point(b),.032);
  }
  let start,unit;
  const presets=el('div',controls);presets.className='presets';
  for (const [n,zh,en] of [[-20,'冰','Ice'],[25,'常温','Room'],[120,'蒸气','Steam']]) {
    const b=button(presets,t(zh,en),()=>set(n,state.compression,true));
    b.dataset.temp=n;
    el('small',b.querySelector('span'),n+'°C');
  }
  const bars=el('div',controls);bars.className='sliders';
  function slider(id,name,min,max) {
    const row=el('label',bars,name);
    const input=el('input',row);
    Object.assign(input,{type:'range',id,min,max,step:1});
    input.oninput=()=>set(+temperature.value,compression.value/100);
    input.onchange=()=>sound(id==='compression'?'wood':state.temp>25?'whoosh':'glass');
    return input;
  }
  const temperature=slider('temperature',t('温度','Heat'),-30,140);
  const compression=slider('compression',t('压缩','Press'),0,100);
  function set(temp,press,audible=false) {
    state.temp=Math.round(clamp(temp,-30,140));
    state.compression=clamp(press);
    temperature.value=state.temp;
    compression.value=Math.round(100*state.compression);
    for (const b of presets.children) b.setAttribute('aria-pressed',+b.dataset.temp===state.temp);
    const mode=phase(state.temp);
    lattice.visible=mode==='ice';
    frost.visible=state.temp<25;
    heat.fire.visible=!frost.visible;
    heat.fire.scale.setScalar(state.temp===25?.19:.26+.0011*state.temp);
    heat.tint(state.temp===25?0x1598fc:0xff7915);
    piston.position.y=ceiling(state.compression);
    reading(state.temp+'°C',t(...phases[mode]),t('上下拖动活塞','Drag piston'));
    if (audible) sound(state.temp>25?'whoosh':'glass');
    request();
  }
  set(state.temp,state.compression);
  return {
    layout(w,h) {
      const top=w<800?90:10;
      unit=Math.min((w-22)/7.75,(h-top-22)/8.1);
      place(lab,w/2-unit*.97,(h+top)/2+unit*1.46,unit,.106);
    },
    reset(){set(25,0)},
    start(id){start=id==='piston'?state.compression:state.temp},
    drag(id,p,dx,dy) {
      if (id==='piston') set(state.temp,start+dy/(1.8*unit));
      else set(start-dy*55/unit,state.compression);
    },
    end(id,p,moved,cancel) {
      if (cancel) return;
      if (!moved) {
        if (id==='piston') set(state.temp,state.compression>.5?0:.92);
        else set(state.temp>=100?-20:120,state.compression,true);
      }
      if (id==='piston' || moved) sound();
    },
    update(dt,time,reduced) {
      const mode=phase(state.temp);
      let hits=0;
      const steps=reduced?40:Math.ceil(dt/.018);
      for (let i=0;i<steps;i++) hits+=stepParticles(particles,state.temp,state.compression,time,reduced?.016:dt/steps);
      molecules.forEach((m,i)=>{
        const p=particles[i];
        m.position.set(p.x,p.y,p.z);
        const spin=mode==='ice'?0:time*(mode==='gas'?3:.84);
        m.rotation.set(.3*Math.sin(i+spin),i*2.4+spin,i+spin*.8);
      });
      const reading=pressure(state.temp,state.compression);
      value=reduced?reading:value+(reading-value)*(1-Math.exp(-dt*7))+Math.min(.015,hits*.002);
      needle(clamp(value,.03,.99));
      if (lattice.visible) for (const link of lattice.children) link.material.opacity=.71+.21*Math.sin(time*4+link.id);
      heat.update(time);
      return !reduced;
    },
  };
}
