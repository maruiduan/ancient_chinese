import { group, stand, drum, lathe, tube, ring, ball, sprite, texture, flat,
  brass, bronze, gold, jade, steel } from '../model.js';
import { vessel } from '../apparatus.js';
import { clamp, tau } from '../chemistry-core.js';
import { sound } from '../audio.js';
import { fresh, limit, waxRadius, waxHeight, jars, newCandle, advance } from './candle-core.js';

// Wax vapour, combustion products and safety:
// https://highschoolenergy.acs.org/how-do-we-use-energy/combustion-and-burning.html
// https://www.usfa.fema.gov/prevention/arson/prevent-youth-firesetting/
export function guide(t) {
  return [t('火灭了，罩里还有氧气吗？','Is any oxygen left when the flame goes out?'),
    t('只在屏幕上试，不碰真火。点「一起盖」，看哪根指针先到橙色刻度。蜡熔化后沿烛芯上升，变成蜡蒸气。蜡蒸气和氧气充分反应，放出光和热，生成二氧化碳和水。大罩里起初的氧气更多，相同的蜡烛通常能烧得更久。火焰附近的氧气不够时，火就会灭，罩里还剩着氧气。表盘模拟氧气的体积百分比，干燥空气中约为 21%。这里以约 14% 演示熄灭，实际数值和时间会随气流、烛芯等变化。',
      'Screen only. Keep children away from real flames. Tap Both. Which needle reaches the orange mark first? Melted wax travels up the wick and vaporizes. In complete combustion the vapor reacts with oxygen, giving off heat and light and forming carbon dioxide and water. The larger jar traps more oxygen, so the same candle usually lasts longer. The flame can go out while oxygen remains. The dials model oxygen by volume, from about 21% in dry air to an example of 14% at extinction. Airflow and the wick can change the level and timing.')];
}

function candleBody(base) {
  const wax={color:0xf4da9c,roughness:.71}, r=waxRadius, h=waxHeight;
  drum(base,bronze,[0,.06,0],.73,.09,.76);
  drum(base,jade,[0,.16,0],.54,.17,.63);
  ring(base,gold,[0,.23,0],.54,.031);
  // Canvas sorts the entire wax body at one depth. Place it in front of
  // its holder, whose back rim would otherwise show through the wax.
  lathe(base,wax,[[r,.24],[r,h-.045],[r-.012,h],[r-.044,h+.02],[r-.1,h],[r-.17,h-.04],[0,h-.06]]).userData.layer=.05;
  // Irregular runnels of hardened wax around a concave pool.
  for (const [a,size] of [[-.8,.2],[-.55,.12],[.24,.32],[.55,.11],[1.38,.19]]) {
    const x=.96*r*Math.sin(a),z=.96*r*Math.cos(a);
    ball(base,0xf7e3b3,[x,h-size,z],.069,size,.066);
    ball(base,wax,[x,h-1.78*size,z],.071,.086,.072);
  }
  const pool=drum(base,{color:0xd3ad5c,roughness:.17,emissive:0xc67b26},[0,h-.043,0],.32,.019);
  tube(base,0x241c17,[[0,h-.05,0],[0,h+.09,0],[-.051,h+.205,0]],.032);
  const wick=ball(base,flat(0xe95119),[-.051,h+.207,.002],.035);
  // A translucent flame needs to taper from blue at the wick to an amber tip.
  const map=texture(160,320,c=>{
    const color=c.createLinearGradient(0,0,0,320);
    for (const [u,col] of [[0,'#e0481199'],[.42,'#fa7f14'],[.74,'#ffa125'],[.89,'#9693d7'],[1,'#447dcc99']])
      color.addColorStop(u,col);
    c.fillStyle=color;
    c.beginPath(); c.moveTo(91,3);
    c.bezierCurveTo(103,116,169,176,131,267);
    c.bezierCurveTo(119,297,89,330,54,305);
    c.bezierCurveTo(-41,233,76,108,91,3); c.fill();
    c.fillStyle='#ffda4e';
    c.beginPath(); c.moveTo(81,69);
    c.bezierCurveTo(80,123,169,211,93,276);
    c.bezierCurveTo(-10,269,71,151,81,69); c.fill();
    c.fillStyle='#fffce0';
    c.beginPath(); c.moveTo(74,135);
    c.bezierCurveTo(74,163,119,202,91,253);
    c.bezierCurveTo(39,251,72,172,74,135); c.fill();
    c.globalCompositeOperation='destination-out';
    c.fillStyle='#000a';c.beginPath();c.ellipse(77,290,27,53,0,0,tau);c.fill();
  });
  const fire=sprite(base,map,[0,0,.065],.56,1.08);
  const smoke=sprite(base,texture(128,256,c=>{
    c.lineCap='round';
    for (let i=0; i<9; i++) {
      c.strokeStyle='#584c450f';c.lineWidth=2+i;
      c.beginPath();c.moveTo(64,252);
      c.bezierCurveTo(24+i*4,180,145,166,72+i,120);
      c.bezierCurveTo(-12+i*6,70,119-i*7,40,76,9);c.stroke();
    }
  }),[0,0,0],.7,1.19);
  let smokeAge=Infinity;
  return (s,time,dt,reduced,justOut)=>{
    const power=s.lit?Math.sqrt(clamp((s.oxygen-limit)/(fresh-limit))):0;
    const wave=reduced?0:Math.sin(time*11)+.45*Math.sin(time*23);
    const length=(.23+.88*power)*(1+wave*.044);
    pool.material.emissiveIntensity=power*.65;
    fire.visible=wick.visible=s.lit;
    fire.scale.set(.56*(.4+.6*power),length,1);
    fire.position.set(-.02+.028*wave,h+.085+length*.5,.065);
    fire.material.rotation=.052*wave;
    if (justOut) smokeAge=0;
    smokeAge=s.lit?Infinity:smokeAge+dt;
    smoke.visible=!reduced && smokeAge<1.45;
    if (smoke.visible) {
      const size=Math.min(1,.18+smokeAge*1.5);
      smoke.position.set(-.06+.06*Math.sin(smokeAge*7),h+.2+.58*size+.09*smokeAge,.05);
      smoke.scale.y=1.14*size;
      smoke.material.opacity=1-smokeAge/1.45;
    }
    return smoke.visible || (s.lit && !reduced);
  };
}

// The same dial artwork is used by WebGL and the Canvas fallback. Only
// redraw the percentage at whole-number changes, leaving the needle free.
function oxygenDial(root) {
  const dial=group(root), face=texture(384,384,()=>{});
  drum(dial,bronze,[0,0,-.15],1,.26).rotation.x=Math.PI/2;
  ring(dial,gold,[0,0,.005],.941,.07,true);
  ring(dial,bronze,[0,0,.045],.875,.031,true);
  sprite(dial,face,[0,0,.07],1.72,1.72);
  const pivot=group(dial,[0,0,.11]);
  drum(pivot,flat(0xb02312),[0,.291,0],.015,.69,.044);
  ball(dial,gold,[0,0,.165],.089,.089,.062);
  ball(dial,bronze,[0,0,.223],.04);
  const angle=o=>(o/fresh-.5)*Math.PI*.93;
  let last;
  return {dial,set(oxygen) {
    pivot.rotation.z=-angle(oxygen);
    if (last===Math.round(oxygen)) return;
    last=Math.round(oxygen);
    const c=face.image.getContext('2d');
    c.save();c.translate(192,192);
    c.fillStyle='#fff6df';c.beginPath();c.arc(0,0,192,0,tau);c.fill();
    for (let i=0;i<=fresh;i++) {
      c.save();c.rotate(angle(i));
      c.fillStyle=i===limit?'#d35315':i>limit?'#146859':'#74573c';
      const w=i===limit?19:i%7?5:10;
      c.fillRect(-w/2,-171,w,i%7?26:56);
      c.restore();
    }
    c.textAlign='center';c.fillStyle='#29231d';c.font='bold 66px Arial';
    c.fillText('O₂ ≈'+last+'%',0,88);
    c.restore();
    face.needsUpdate=true;
  }};
}

const lift=2.84;
function instrument(root,id) {
  const jar=jars[id], sign=id==='small'?-1:1;
  const base=group(root), glass=group(base), {dial,set}=oxygenDial(root);
  base.userData.pick=dial.userData.pick=id;
  stand(base,jar.radius+.35);
  const flame=candleBody(base);
  vessel(glass,jar.profile);
  const handle=group(glass,[0,jar.height,0]);
  drum(handle,bronze,[0,.08,0],.215,.16,.29);
  ring(handle,gold,[0,.06,0],.253,.023);
  drum(handle,brass,[0,.22,0],.125,.2);
  ball(handle,jade,[0,.36,0],.26,.19,.26);
  ring(handle,brass,[0,.341,0],.256,.018);

  // A telescoping brass track keeps the glass vertical. In the narrow
  // view it stands behind the bell and the dial moves to the front.
  const track=group(base), sleeve=group(track);
  drum(track,bronze,[0,-.32,0],.46,.26,.53);
  drum(track,brass,[0,-.07,0],.27,.26,.4);
  drum(track,brass,[0,jar.height/2,0],.112,jar.height);
  for (const y of [.13,jar.height-.11,jar.height-.03]) ring(track,bronze,[0,y,0],.115,.025);
  const pistonLength=lift+.33;
  drum(sleeve,steel,[0,-pistonLength/2,0],.082,pistonLength).userData.layer=-.8;
  drum(sleeve,bronze,[0,0,0],.156,.29);
  ball(sleeve,gold,[0,.16,0],.14,.073,.14);
  const arm=drum(handle,brass,[0,.17,-.68],.075,1);
  arm.rotation.z=Math.PI/2;arm.userData.rod=true;
  const elbow=drum(handle,brass,[0,.17,-.34],.072,.68);
  elbow.rotation.x=Math.PI/2;elbow.userData.rod=true;
  const joint=ball(handle,bronze,[0,.17,-.68],.115);
  return {base,dial,set,flame,
    layout(narrow) {
      const x=sign*(narrow?jar.radius*.71:jar.radius+1.54);
      track.position.set(x,0,narrow?-2:-.68);
      elbow.position.z=track.position.z/2;
      elbow.scale.y=-track.position.z/.68;
      joint.position.z=arm.position.z=track.position.z;
      arm.scale.y=Math.abs(x);
      arm.position.x=x/2;
      return x;
    },
    move(y) {
      glass.position.y=y;
      sleeve.position.y=y+jar.height+.17;
    },
  };
}

export function candle({root,state,t,controls,button,target,reading,place,request}) {
  const keys=Object.keys(jars);
  const items={}, buttons={}, handles={};
  let unit, held, startY, time=0;
  function freshPair(covered=false) {
    held=null;
    state.paused=false;
    state.race=covered;
    for (const id of keys) {
      state[id]=newCandle(covered);
      items[id].y=lift;
    }
  }
  function select(id,covered=!state[id].covered) {
    state.race=false;
    state[id].covered=covered;
    sound('glass');sync();request();
  }
  for (const id of keys) {
    items[id]=instrument(root,id);
    items[id].y=state[id]?.covered?0:lift;
    handles[id]=target('bell',id,'',key=>select(key));
    buttons[id]=button(controls,'',()=>select(id));
    buttons[id].dataset.candle=id;
  }
  const compare=button(controls,t('一起盖','Both'),()=>{
    freshPair(true);sound('snap');sync();request();
  });
  compare.dataset.candle='both';
  controls.insertBefore(compare,buttons.large);
  const pause=button(controls,'',()=>{
    state.paused=!state.paused;sound();sync();request();
  });
  pause.dataset.candle='pause';

  function sync() {
    for (const id of keys) {
      const down=state[id].covered;
      const text=id==='small'?(down?t('提小罩','Lift small'):t('盖小罩','Cover small')):
        (down?t('提大罩','Lift big'):t('盖大罩','Cover big'));
      buttons[id].textContent=text;
      handles[id].ariaLabel=text;
      buttons[id].setAttribute('aria-pressed',down);
    }
    pause.setAttribute('aria-pressed',state.paused);
    pause.textContent=state.paused?t('继续','Resume'):t('暂停','Pause');
    const out=keys.filter(id=>!state[id].lit);
    const down=keys.filter(id=>state[id].covered);
    if (out.length) {
      const which=out.length===2?t('都灭了','Both out'):
        out[0]==='small'?t('左边灭了','Left flame'):t('右边灭了','Right flame');
      const lifted=out.some(id=>!state[id].covered);
      const result=out.length===2?(lifted?'Fresh air':'O₂ left'):'Out';
      reading(which,t(lifted?'没再点亮':'还有氧气',result),
        state.race?t('大罩里起初的氧气更多','Big jar held more'):
          t('点「一起盖」重新比',lifted?'Both to retry':'O₂ remains'));
    } else if (down.length) {
      reading(down.length===2?t(state.race?'一起盖':'都盖上','Both'):down[0]==='small'?t('小罩','Small jar'):t('大罩','Big jar'),
        t('氧气变少','Less O₂'),t('看氧气表，谁先灭？','Watch dials'));
    } else {
      reading(t('两支蜡烛','Candles'),t('谁先灭？','Which first?'),t('只在屏幕上拖下玻璃罩','Drag jars down'));
    }
  }

  if (!state.small) freshPair();
  sync();
  return {
    reset() {freshPair();sync();},
    layout(w,h) {
      const narrow=w<780, top=narrow?91:w<1130?88:18;
      const margin=narrow?95:52;
      unit=Math.min((h-top-margin)/7.1,w/(narrow?7.22:13.8));
      const baseY=(h+top-margin+7.1*unit)/2;
      const spread=narrow?Math.min(w*.235,unit*2.31):Math.min(w*.156,unit*2.85);
      for (const id of keys) {
        const item=items[id], x=w/2+(id==='small'?-spread:spread);
        const xOffset=item.layout(narrow);
        place(item.base,x,baseY,unit,.145);
        place(item.dial,narrow?x:x+unit*xOffset,narrow?baseY+47:baseY-.7*unit,
          narrow?43:unit*1.17,0,500);
        const height=(jars[id].height+.56+lift)*unit;
        handles[id].position(x,baseY-height/2,(jars[id].radius*2+.24)*unit,height);
      }
    },
    start(id) {held=id;startY=items[id].y;},
    drag(id,p,dx,dy) {
      items[id].y=clamp(startY-dy/unit,0,lift);
    },
    end(id,p,moved,cancel) {
      held=null;
      if (cancel) return;
      select(id,moved?items[id].y<lift/2:!state[id].covered);
    },
    update(dt,elapsed,reduced) {
      let animating=false;
      if (!state.paused) time+=dt;
      for (const id of keys) {
        const item=items[id],s=state[id],endY=s.covered?0:lift;
        if (held!==id) {
          item.y=reduced?endY:item.y+clamp(endY-item.y,-dt*7,dt*7);
          if (item.y!==endY) animating=true;
        }
        item.move(item.y);
        const lit=s.lit, sealed=item.y<.02;
        if (!state.paused) advance(s,jars[id],dt,sealed);
        const justOut=lit && !s.lit;
        if (justOut) {sound('snap');sync();}
        item.set(s.oxygen);
        const moving=item.flame(s,time+(id==='small'?0:4),state.paused?0:dt,reduced,justOut);
        if (!state.paused && (moving || (sealed?s.lit:s.oxygen<fresh))) animating=true;
      }
      return animating;
    },
  };
}
