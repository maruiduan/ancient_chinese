import { salts, tau, clamp, spectrumX } from '../chemistry-core.js';
import { group, stand, ball, drum, ring, rod, lathe, brass, gold, bronze, steel, jade, enamel, walnut } from '../model.js';
import { burner } from '../apparatus.js';
import { sound } from '../audio.js';

function loop(g) {
  const wire=group(g);
  ring(wire,steel,[0,0,0],.184,.039,true);
  rod(wire,steel,[0,.16,0],[0,1.33,0],.033);
  drum(wire,brass,[0,1.27,0],.09,.25);
  drum(wire,walnut,[0,1.71,0],.117,.75,.107);
  for (const y of [1.4,1.51,2.04]) ring(wire,gold,[0,y,0],.113,.018);
  ball(wire,brass,[0,2.1,0],.118,.06,.118);
  return wire;
}

function spectrum(canvas,salt) {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  canvas.width=w*2;canvas.height=h*2;
  const c=canvas.getContext('2d');
  c.scale(2,2);
  const x=nm=>6+spectrumX(nm)*(w-12);
  const bottom=h-22;
  c.beginPath();c.roundRect(0,0,w,bottom,6);c.fillStyle='#33281d';c.fill();
  const g=c.createLinearGradient(0,0,w,0);
  for (const [nm,color] of [[380,'#9056b8'],[440,'#335fd3'],[490,'#35bcd8'],[530,'#21b372'],[575,'#e7d324'],[620,'#f16e1b'],[690,'#c52e18'],[780,'#731b19']]) g.addColorStop(spectrumX(nm),color);
  c.globalAlpha=.38;c.fillStyle=g;c.fillRect(5,4,w-10,bottom-8);c.globalAlpha=1;
  c.fillStyle='#695337';c.font='12px sans-serif';c.textAlign='center';
  for (let n=400;n<=760;n+=10) {
    c.fillRect(x(n),bottom,1,n%50===0?6:3);
    if (!(n%50)) c.fillText(n,x(n),h-2);
  }
  if (!salt) return;
  for (const nm of salt.lines) {
    const color=nm>750?'#f5341d':'#'+salt.color.toString(16).padStart(6,'0');
    c.shadowColor=c.fillStyle=color;c.shadowBlur=11;
    const width=salt.band?10:3;
    c.fillRect(x(nm)-width/2,2,width,bottom-4);
    c.fillStyle='#fffadb';c.fillRect(x(nm)-.65,3,1.3,bottom-6);
  }
}

export function flame({root,state,t,controls,reading,el,target,place,screen,request}) {
  const lamp=group(root),table=group(root),wheel=group(table);
  stand(lamp,1.72);
  const fire=burner(lamp);
  stand(table,2.93);
  drum(wheel,bronze,[0,.082,0],2.69,.116);
  drum(wheel,brass,[0,.16,0],2.62,.116);
  drum(wheel,jade,[0,.22,0],2.52,.042);
  ring(wheel,gold,[0,.252,0],2.48,.026);
  drum(wheel,brass,[0,.35,0],.5,.22,.62);
  drum(wheel,walnut,[0,.55,0],.37,.26,.42);
  ring(wheel,gold,[0,.66,0],.361,.038);
  ball(wheel,brass,[0,.72,0],.31,.11,.31);
  table.userData.pick='spin';
  const keys=Object.keys(salts), flying=loop(root);
  const samples=keys.map((key,i)=>{
    const a=tau*i/keys.length, {name,color}=salts[key];
    const dish=group(wheel,[1.86*Math.sin(a),.246,1.86*Math.cos(a)]);
    dish.userData.pick=key;
    lathe(dish,enamel,[[.01,0],[.47,.01],[.6,.07],[.69,.26],[.64,.29],[.51,.17],[.01,.16]]);
    ring(dish,gold,[0,.27,0],.67,.024);
    for (let j=0;j<19;j++) {
      const r=.43*Math.sqrt(j/19);
      ball(dish,j%4?0xfff7df:color,[r*Math.cos(j*2.4),.24+.19*(1-r*2),r*Math.sin(j*2.4)],.1);
    }
    // In the projection painter the entire dish sits above the broad disc,
    // including the two dishes on its far edge.
    dish.traverse(o=>{o.userData.layer=2.4/o.scale.x});
    const wire=loop(root);
    wire.userData.pick=key;
    const b=target('salt',key,t(name[0]+' '+key,key),select);
    b.ariaLabel=t(name[0]+' '+key,name[1]+' '+key);
    return {key,dish,wire,b};
  });
  el('strong',controls,t('发射光谱条','Emission spectrum'));
  const strip=el('canvas',controls);
  strip.id='strip';
  const wavelength=el('output',controls);
  wavelength.id='wavelength';
  let unit,plateUnit,mobile,rotation=0,goal=0,origin,held,start;
  let startRotation=0,turnTime=-Infinity,flightTime=-Infinity;
  function spinTo(angle) {
    startRotation=rotation;
    goal=angle;
    turnTime=performance.now();
  }
  function sync() {
    const salt=salts[state.key];
    reading(salt?t(salt.name[0]+' '+state.key,state.key):t('本生灯','Burner'),
      salt?t(...salt.hue):t('蓝焰','Blue'),t('把铂丝环拖进火焰','Drag to flame'));
    for (const {key,b} of samples) b.setAttribute('aria-pressed',key===state.key);
    fire.tint(salt?.color??0x207fff);
    wavelength.textContent=salt?salt.label+' nm':'380–780 nm';
    strip.ariaLabel=wavelength.textContent;
    spectrum(strip,salt);
  }
  function select(key,p) {
    const sample=samples.find(s=>s.key===key);
    origin=p??screen(sample.dish);
    flightTime=performance.now();
    const a=-tau*keys.indexOf(key)/keys.length;
    spinTo(a+tau*Math.round((rotation-a)/tau));
    state.key=key;
    sound('whoosh');sync();request();
  }
  function position(p,angle,scale) {
    place(flying,p.x,p.y,scale,0,1350);
    flying.rotation.z=angle;
  }
  sync();
  return {
    layout(w,h) {
      mobile=w<710;
      if (mobile) {
        plateUnit=Math.min((w-28)/6,h*.082);
        const tableY=h-plateUnit*2.58;
        place(table,w/2,tableY,plateUnit,.7,600);
        unit=Math.min((tableY-plateUnit*2.37-83)/5.4,w/5);
        place(lamp,w/2,tableY-plateUnit*2.37,unit,.17);
      } else {
        plateUnit=Math.min(w*.081,h*.186);
        unit=Math.min((h-62)/5.9,w*.091);
        place(table,w/2+plateUnit*2.05,h*.565,plateUnit,.62,600);
        place(lamp,w/2-plateUnit*2.44,h*.799,unit,.19);
      }
      spectrum(strip,salts[state.key]);
    },
    reset() {
      state.key=null;spinTo(0);held=null;sync();
    },
    start(id) {start=rotation},
    drag(id,p,dx) {
      if (id==='spin') {startRotation=goal=rotation=start+dx/plateUnit;return}
      held=id;
      position(p,-1.14,unit*.91);
    },
    end(id,p,moved,cancel) {
      held=null;
      if (cancel) return;
      if (id==='spin') {
        if (!moved) spinTo(goal+tau/keys.length);
      } else {
        const tip=screen(fire.fire);
        if (!moved || Math.hypot(p.x-tip.x,p.y-tip.y+unit*1.2)<unit*1.95) select(id,moved?p:null);
      }
    },
    update(dt,time,reduced) {
      const now=performance.now();
      const turn=reduced?1:clamp((now-turnTime)/450);
      rotation=goal+(startRotation-goal)*(1-turn)**3;
      wheel.rotation.y=rotation;
      for (const {key,dish,b,wire} of samples) {
        const {x,y}=screen(dish);
        const labelHeight=mobile?22:26;
        // Cover the dish and nameplate. Pick the narrow wire above them in 3D.
        b.position(x,y-.08*plateUnit+labelHeight/2,plateUnit*1.34,plateUnit+labelHeight);
        wire.visible=key!==(held??state.key);
        place(wire,x,y-.44*plateUnit,plateUnit*.61,0,1000);
        wire.rotation.z=x<screen(table).x? .43:-.43;
      }
      flying.visible=!!(state.key || held);
      if (state.key && !held) {
        const progress=reduced?1:clamp((now-flightTime)/380);
        const u=progress**2*(3-2*progress),end=screen(fire.fire);
        const a=origin??end;
        position({x:a.x+(end.x-a.x)*u,y:a.y+(end.y-1.27*unit-a.y)*u-Math.sin(u*Math.PI)*unit},
          -.45-u*1.28,unit*(.62+.38*u));
      }
      fire.update(time);
      return !reduced;
    },
  };
}
