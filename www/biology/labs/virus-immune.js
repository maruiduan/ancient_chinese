import { T, vec, tau, sample, group, ball, tube, ring, rod, glass, lit, halo, capsid,
  clamp, smooth, mix } from '../shapes.js';
import { advance, defense } from '../biology-core.js';
import { sound, speak } from '../audio.js';

function cellSurface(root) {
  const tissue=group(root,[0,-.73,0]);
  const cell=ball(tissue,glass(0x6bdaa6,.84),[0,-8,-1],8.3,8,4.1);
  const lipids=group(tissue);
  for (let i=-20;i<=20;i++) {
    const a=.069*i;
    const column=group(lipids,[8.3*Math.sin(a),8*(Math.cos(a)-1),0]);
    column.rotation.z=-a;
    rod(column,0xffda69,[0,-.15,0],[0,-.51,0],.059);
    ball(column,0x239481,[0,-.6,0],.256);
    ball(column,0x72ca75,[0,.015,0],.283);
    ball(column,0xadef8c,[.254,-.12,-.57],.28);
  }
  for (let i=0;i<29;i++) {
    const x=5.65*Math.cos(i*2.4);
    ball(tissue,glass(0xd0ffad,.49),[x,-1.07-(i%6)*.418-x*x*.066,2],.1+.128*(i%4)/3);
  }
  const receptor=group(tissue,[0,.22,.46],'dock');
  tube(receptor,0x14817e,[[0,-.94,0],[0,-.2,0],[0,.17,0]],.29);
  tube(receptor,0x27669a,[[-.52,.72,0],[-.46,.29,0],[0,.15,0],[.46,.29,0],[.52,.72,0]],.191);
  for (const side of [-1,1]) ball(receptor,0x48b8d4,[side*.52,.72,0],.204);
  const target=ring(receptor,lit(0xffbd26),[0,.66,0],.767,.045,true);
  const lamp=halo(tissue,[0,-1.14,1],0xffb311,6.52,.85);
  const green=new T.Color(0x57d99c),amber=new T.Color(0xff9941);
  return (alert,waiting,time)=>{
    target.visible=waiting;
    target.scale.setScalar(1+.11*Math.sin(time*5));
    cell.material.color.copy(green).lerp(amber,alert);
    lamp.material.color.copy(green).lerp(amber,alert);
    lamp.material.opacity=.4+.26*alert*(1+Math.sin(time*6));
  };
}

function antibody(parent) {
  const y=group(parent);
  rod(y,0x2355a6,[0,-.59,0],[0,.02,0],.118);
  for(const side of [-1,1]) {
    rod(y,0x2078cb,[0,-.05,0],[side*.364,.45,0],.115);
    rod(y,0x57c3e6,[.18*side,.006,0],[.51*side,.408,0],.065);
    ball(y,lit(0xffbe23),[side*.364,.45,0],.13);
  }
  ball(y,0x205ea9,[0,-.59,0],.119);
  halo(y,[0,0,-.11],0x62cef4,1.77,.39);
  return y;
}
function whiteCell(root) {
  const g=group(root);
  ball(g,glass(0xf8ffff,.86),[0,0,0],1.27,1.16,1.09);
  ball(g,glass(0xcde9ff,.47),[0,0,0],1.38,1.25,1.17);
  ball(g,0x926dbd,[.35,.32,.16],.64,.55,.47);
  const lobes=sample(14,(_,i)=>{
    const a=i*tau/14;
    return ball(g,glass(0xe4f9ff,.82),[1.07*Math.cos(a),.96*Math.sin(a),0],.36);
  });
  for(const side of [-1,1]) {
    ball(g,0x342642,[side*.38,.08,1.13],.098,.139,.065);
    ball(g,0xffffff,[side*.38-.022,.118,1.185],.032);
    ball(g,0xff9d95,[side*.61,-.08,1.045],.132,.07,.029);
  }
  tube(g,0x342642,[[-.19,-.12,1.163],[0,-.23,1.171],[.19,-.12,1.163]],.035);
  return {g,wobble(time) {
    lobes.forEach((o,i)=>o.scale.setScalar(.337+.084*Math.sin(i*1.3+time*5)));
  }};
}

export function immune({root,state,portrait,controls,button,t,caption,badges,badge}) {
  state.step ??= 0;
  const bench=cellSurface(root);
  const virus=group(root,[0,0,0],'dock');
  capsid(virus,1.02);
  const home=vec(portrait?-1.88:-3.07,portrait?2.03:1.65,.46), lock=vec(0,1.02,.46);
  const dots=sample(6,()=>ball(root,lit(0xf59622),[0,0,0],.08));
  const ribbon=tube(root,lit(0xff7e12),sample(60,u=>[.32*Math.sin(5*tau*u),-.35-2.23*u,3.5+.25*Math.cos(5*tau*u)]),.075);
  const copies=sample(3,(_,i)=>{
    const carrier=group(root,[0,0,0],'antibody');
    const {tips}=capsid(carrier,.58);
    const tags=[25,19].map(j=>{
      const direction=vec(...tips[j]).normalize();
      const y=antibody(carrier);
      y.scale.setScalar(.82);
      y.quaternion.setFromUnitVectors(vec(0,1,0),direction.clone().negate());
      const tip=vec(...tips[j]).multiplyScalar(.58);
      // Attach an arm tip, leaving the stem pointing out as a tag.
      const offset=vec(.364,.45,0).multiplyScalar(.82).applyQuaternion(y.quaternion);
      return {y,end:tip.sub(offset),start:vec((i-1)*1.8+(j===25?-2:2),5,0)};
    });
    return {carrier,tags};
  });
  const white=whiteCell(root);
  const stars=sample(40,(_,i)=>ball(root,lit(i%2?0xffb820:0x1eb98f),[0,0,0],.057));
  const action=button(controls,'',run);
  action.className='primary';
  action.id='defend';
  const replay=button(controls,t('重置再玩','Play again'),reset,'replay');
  replay.id='again';
  let playing=false, age=0, start=home.clone(), grabbed=false, spring=0;
  const durations=[.64,2.46,1.14,2.63];
  function read() {
    const i=state.step, step=defense[i];
    caption(t(...step.role),t('免疫大战','Immune defense'),t(...step.voice),Math.min(i+1,4)+' / 4');
    action.dataset.step=step.id;
    action.textContent=t(...step.name);
    action.disabled=playing;
    replay.hidden=i===4;
    badges.replaceChildren();
    if (i===0) badge(t('拖动或点病毒','Drag or tap virus'));
  }
  function reset() {
    playing=grabbed=false;
    state.step=advance(state.step,'reset');
    start.copy(home);
    age=spring=0;
    sound();
    read();
  }
  function run() {
    if (playing) return;
    if (state.step===4) return reset();
    start.copy(virus.position);
    age=0;
    playing=true;
    const step=defense[state.step];
    sound(['pop','pulse','pop','pulse'][state.step]);
    speak(t(...step.voice));
    read();
  }
  read();
  return {
    size:portrait?[7.94,10.55]:[12.9,8.2], pitch:.09,fixed:true,
    tap:run,
    grab(id) {
      if (!id||playing||state.step!==0) return;
      return {
        move(p) {
          grabbed=true;
          virus.position.set(p.x,p.y,.46);
          virus.position.lerp(lock,smooth(1-virus.position.distanceTo(lock)/1.7));
        },
        drop() {
          grabbed=false;
          if (virus.position.distanceTo(lock)<1.48) run();
          else this.cancel();
        },
        cancel() { grabbed=false; spring=1; },
      };
    },
    update(dt,time,reduced) {
      age+=dt;
      const i=state.step;
      const f=playing?(reduced?1:clamp(age/durations[i])):0;
      const progress=n=>i>n?1:i===n?f:0;
      const dock=progress(0), invade=progress(1), shoot=progress(2), clean=progress(3);
      const alert=smooth(invade*3)*(1-smooth((clean-.58)/.42));
      bench(alert,i===0,time);
      if (!grabbed) {
        if (spring>0 && !playing && !reduced) {
          virus.position.lerp(home,1-Math.exp(-dt*12));
          spring-=dt;
        } else {
          virus.position.copy(start).lerp(lock,smooth(dock));
          virus.position.y+=(1-dock)*.104*Math.sin(2*time);
        }
      }
      virus.rotation.z=(1-dock)*(.26+.18*Math.cos(time));
      virus.visible=invade<.68;
      virus.scale.setScalar(1-smooth((invade-.26)/.42));
      dots.forEach((dot,j)=>{
        dot.visible=!i&&!playing&&!grabbed;
        dot.position.copy(home).lerp(vec(0,.27,.49),.4+j*.076);
        dot.scale.setScalar(.07+.02*Math.sin(time*5-j));
      });
      ribbon.visible=invade>0&&invade<.77;
      ribbon.scale.y=smooth(invade*2.1);
      ribbon.position.y=-(smooth((invade-.5)/.27))*1.4;
      const eat=smooth(clean*1.14);
      const span=portrait?2.09:2.67;
      white.g.visible=clean>0;
      white.g.position.set(mix(-span-2.1,span+.5,eat)-smooth((clean-.84)/.16)*(span+.5),1.16+.17*Math.sin(time*3),4.9);
      white.wobble(time);
      copies.forEach(({carrier,tags},j)=>{
        const born=smooth((invade-.35-j*.084)*4);
        const emerge=smooth((invade-.66-j*.03)*4.1);
        const engulf=smooth((white.g.position.x-(j-1)*span+.94)/1.25);
        carrier.visible=born>0&&clean<.83;
        carrier.scale.setScalar(born*(1-engulf));
        carrier.position.set((j-1)*span,mix(-1.52+.24*j,.91+.17*(j%2),emerge),3.69);
        tags.forEach(({y,start,end},k)=>{
          const a=smooth((shoot-.065*(k+j))/.75);
          y.visible=a>0;
          y.position.copy(start).lerp(end,a);
        });
      });
      stars.forEach((star,j)=>{
        const a=2.4*j,r=clamp((clean-.49)*1.88);
        star.visible=r>0&&r<1;
        star.position.set(Math.cos(a)*r*4,1+Math.sin(a)*r*2.55,5.2);
        star.scale.setScalar(.08*Math.sin(r*Math.PI));
      });
      if (playing && f===1) {
        playing=false;
        state.step=advance(i,defense[i].id);
        sound(['snap','pulse','lock','win'][i]);
        read();
      }
    },
  };
}
