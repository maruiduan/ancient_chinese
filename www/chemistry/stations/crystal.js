import { T, vec, group, mesh, texture, stand, sprite, rod, drum, ring, flat, ball,
  brass, bronze, gold, jade, walnut } from '../model.js';
import { vessel, graduations } from '../apparatus.js';
import { sound } from '../audio.js';
import { clamp, tau } from '../chemistry-core.js';
import { alumFaces, alumGrowth } from './crystal-core.js';

export function guide(t) {
  return [
    t('水少了，明矾怎么长大了？','How does losing water grow a crystal?'),
    t('点「蒸发」，对照线上的小晶体和放大镜。杯里的水已经溶满了明矾。水慢慢蒸发，多出来的明矾在晶种表面有序排列，晶体就长大了。加水又能溶掉一部分。点「数晶面」，再点「翻转」找齐八个三角形。明矾（KAl(SO₄)₂·12H₂O）晶体通常无色透明，图中借反光区分晶面。模型假设温度不变，始终保留一颗晶种。时间和尺寸是示意，真实晶体还可能长出小切面。',
      'Tap Evaporate. Compare the seed on the thread with the magnified view. The water already holds as much dissolved alum as it can. As water slowly evaporates, excess alum joins the seed in an orderly pattern. Adding water can dissolve some of it again. Tap Count, then Turn to find all eight triangular faces. Potassium alum (KAl(SO₄)₂·12H₂O) is usually clear and colorless. Reflections distinguish its faces. This model keeps one seed at constant temperature. Size and time are illustrative. Real crystals may develop extra small faces.')
  ];
}

// A frosted rim, faint growth steps and reflections of the studio windows.
// Shade each flat facet as it turns. Both the WebGL view and Canvas fallback
// use exactly the same texture in the local coordinate frame of the triangle.
function reflection(map,n) {
  const c=map.image.getContext('2d'),w=c.canvas.width,h=c.canvas.height;
  c.clearRect(0,0,w,h);
  c.save();
  c.scale(w,h);
  function polygon(points,fill,stroke,width) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.closePath();
    if (fill) {c.fillStyle=fill;c.fill()}
    if (stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  const face=[[.5,0],[1,1],[0,1]];
  const sky=clamp(.42+n.y*.44-n.x*.19+n.z*.13);
  const tint=new T.Color(0x396783).lerp(new T.Color(0xd9f6f3),sky**2);
  polygon(face,tint.getStyle());
  c.clip();
  const shift=.3*n.x+.11*n.y;
  polygon([[.5,0],[.6+shift,.58],[.26+shift,1],[0,1]],'#f9ffff40');
  polygon([[.5,0],[.6+shift,.58],[1,1]],'#29577844');
  polygon([[0,1],[.51-shift,.7],[1,1]],'#faf1dc54');
  polygon([[.16+shift,.22],[.27+shift,.22],[.87+shift,1],[.76+shift,1]],'#ffffff35');
  polygon([[.29+shift,.22],[.31+shift,.22],[.91+shift,1],[.89+shift,1]],'#ffffff55');
  // Narrow parallel striations near the edges.
  for (const f of [.05,.083,.092,.133,.147,.159,.25,.26,.287,.298]) {
    polygon([[.5,2*f/3],[1-f/2,1-f/3],[f/2,1-f/3]],null,'#ffffff34',.003);
  }
  polygon(face,null,'#233e5180',.033);
  polygon(face,null,'#ecfeff',.017);
  c.restore();
  map.needsUpdate=true;
}

function numberBadge(g,n) {
  const map=texture(128,128,c=>{
    c.beginPath();c.arc(64,64,58,0,tau);
    c.fillStyle='#174c48';c.fill();
    c.strokeStyle='#ffe2a0';c.lineWidth=8;c.stroke();
    c.font='bold 82px Arial';c.textAlign='center';
    c.fillStyle='#fffaf0';c.fillText(n,64,94);
  });
  const badge=sprite(g,map,[0,0,0],1,1);
  // The number stays upright while the triangular face tilts underneath.
  badge.material.depthTest=false;
  badge.renderOrder=5;
  badge.userData.layer=5;
  return badge;
}

function octahedron(parent,large) {
  const body=group(parent);
  body.rotation.set(.23,-.38,-.09);
  const facets=alumFaces.map(triangle=>{
    const [tip,left,right]=triangle.map(p=>vec(...p));
    const base=left.clone().lerp(right,.5);
    const x=right.clone().sub(left).normalize(),y=tip.clone().sub(base).normalize();
    const normal=x.clone().cross(y);
    const center=base.clone().lerp(tip,.5);
    // Collapse the top corners onto a single apex for a true triangular mesh.
    // The original extent lets Canvas project the transparent texture exactly.
    const geometry=new T.PlaneGeometry(left.distanceTo(right),base.distanceTo(tip));
    for (const i of [0,1]) {
      geometry.attributes.position.setX(i,0);
      geometry.attributes.uv.setX(i,.5);
    }
    const material=flat(0xffffff);
    material.alphaTest=.26;
    const w=large?320:96;
    const map=material.map=texture(w,Math.round(w*Math.sqrt(.75)),()=>{});
    const facet=mesh(body,geometry,material,center.toArray());
    facet.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,normal));
    return {facet,normal,map};
  });
  const badges=large?alumFaces.map((_,i)=>numberBadge(body,i+1)):[];
  const world=vec();
  function update(radius,seen,onDiscover) {
    body.scale.setScalar(radius);
    body.updateWorldMatrix(true,false);
    const size=Math.min(.4,34/body.getWorldScale(world).x);
    for (const badge of badges) badge.visible=false;
    for (const [id,{facet,normal,map}] of facets.entries()) {
      world.copy(normal).transformDirection(body.matrixWorld);
      facet.visible=world.z>0;
      if (!facet.visible) continue;
      const key=[world.x,world.y,world.z].map(n=>Math.round(n*80)).join();
      if (facet.userData.light!==key) {
        reflection(map,world);
        facet.userData.light=key;
      }
      if (!seen || world.z<.56) continue;
      if (!seen.includes(id)) onDiscover(id);
      const badge=badges[seen.indexOf(id)];
      badge.position.copy(normal).multiplyScalar(.6);
      badge.scale.set(size,size,1);
      badge.visible=true;
    }
  }
  return {body,update,facets};
}

// An adjustable observation lens with a dark field behind the clear specimen.
function loupe(root) {
  const rim=group(root);
  const backing=drum(rim,flat(0x213f49),[0,0,-.11],2.51,.14);
  backing.rotation.x=Math.PI/2;
  ring(rim,bronze,[0,0,0],2.55,.115,true);
  ring(rim,brass,[0,0,.05],2.52,.092,true);
  ring(rim,gold,[0,0,.09],2.47,.035,true);
  ring(rim,flat(0x86a4a3),[0,0,.01],2.31,.009,true);
  const marks=texture(768,768,(c,w)=>{
    c.translate(w/2,w/2);
    c.strokeStyle='#fbda98';
    for (let i=0;i<120;i++) {
      c.rotate(tau/120);
      c.lineWidth=i%5?1.4:2.5;
      c.beginPath();c.moveTo(0,379);c.lineTo(0,i%5?374:366);c.stroke();
    }
  });
  sprite(rim,marks,[0,0,.02],4.88,4.88);
  const base=stand(root,1.91),stem=group(root);
  drum(stem,brass,[0,.5,0],.18,1);
  drum(base,bronze,[0,.14,0],.44,.28,.59);
  drum(base,gold,[0,.27,0],.39,.12);
  return {rim,base,stem};
}

function beaker(root) {
  const jar=group(root);
  jar.userData.pick='level';
  stand(jar,1.91);
  vessel(jar,[[1.35,.07],[1.45,.16],[1.46,.31],[1.46,4.02],[1.54,4.1]]);
  graduations(jar,1.45,.57,.24,14);
  const water=drum(jar,flat(0x64b9c5,.56),[0,0,0],1.43,1);
  const surface=group(jar);
  drum(surface,flat(0xb7e6e6,.7),[0,0,0],1.43,.018);
  ring(surface,flat(0xf2ffff),[0,0,0],1.439,.026);
  const float=group(surface,[-1.57,0,.27]);
  ball(float,brass,[0,0,0],.28);
  ball(float,jade,[0,0,.11],.236);
  for (const side of [-1,1]) for (const tip of [-1,1]) {
    rod(float,flat(0xfffce2),[0,side*.145,.315],[tip*.088,side*.06,.33],.018);
  }
  rod(jar,walnut,[-1.8,4.22,0],[1.8,4.22,0],.101);
  for (const x of [-.05,0,.05]) ring(jar,gold,[x,4.22,0],.106,.022,true).rotation.y=Math.PI/2;
  rod(jar,flat(0x695539),[0,1.06,0],[0,4.19,0],.014);
  const seed=octahedron(group(jar,[0,1.06,0]),false);
  return {jar,water,surface,seed};
}

export function crystal({root,state,t,reading,controls,button,place,home,request}) {
  const initial=.34;
  state.fraction??=initial;
  state.seen??=[];
  const {rim,base,stem}=loupe(root),frame=group(root),turn=group(frame),sample=octahedron(turn,true);
  const {jar,water,surface,seed}=beaker(root);
  let speed=0,dragStart,spin;
  const keys=[
    ['evaporate',t('蒸发','Evaporate')],['water',t('加水','Add water')],
    ['count',t('数晶面','Count')],['turn',t('翻转','Turn')]
  ];
  const actions={};
  for (const [key,label] of keys) {
    const b=button(controls,label,()=>choose(key));
    b.dataset.crystal=key;
    actions[key]=b;
  }

  function sync() {
    const n=state.seen.length;
    if (state.counting) {
      reading(n===8?t('八面体','Octahedron'):t('三角形','Faces'),n+' / 8',
        n===8?t('八个面都找到了','All eight faces!'):t('点「翻转」找新面','Tap Turn'));
    } else {
      const value=speed>0?t('正在长大','Growing'):speed<0?t('正在溶解','Dissolving'):
        state.fraction===1?t('大晶体','Grown'):state.fraction===0?t('小晶种','Seed'):t('晶体','Crystal');
      reading(t('明矾','Alum'),value,t('点「蒸发」或「加水」','Evaporate or add water'));
    }
    actions.evaporate.setAttribute('aria-pressed',speed>0);
    actions.water.setAttribute('aria-pressed',speed<0);
    actions.count.setAttribute('aria-pressed',!!state.counting);
    request();
  }
  function choose(key) {
    if (key==='turn') {
      const id=alumFaces.findIndex((_,i)=>!state.seen.includes(i));
      const from=sample.body.quaternion.clone();
      const to=from.clone();
      if (state.counting && id!==-1) {
        const n=sample.facets[id].normal.clone().applyQuaternion(from).applyQuaternion(turn.quaternion);
        const swing=new T.Quaternion().setFromUnitVectors(n,vec(0,0,1));
        to.premultiply(turn.quaternion).premultiply(swing).premultiply(turn.quaternion.clone().invert());
      } else to.premultiply(new T.Quaternion().setFromAxisAngle(vec(0,1,0),Math.PI/2));
      spin={from,to,progress:0};
    } else if (key==='count') {
      state.counting=!state.counting;
      speed=0;
    } else {
      state.counting=false;
      const next=key==='evaporate'?1:-1;
      speed=next===speed?0:next;
    }
    sound('glass');
    sync();
  }
  sync();
  return {
    turn,
    layout(w,h) {
      const narrow=w<Math.min(610,h+18);
      const unit=narrow?Math.min(w*.143,(h-104)/8.55):Math.min((w-22)/10.8,(h-24)/6.89);
      const scale=narrow?Math.min(w*.092,(h-82)/12.9):unit;
      const bottom=narrow?h-scale*.99:Math.min(h-scale*.99,(h+5.85*unit)/2+35);
      const cx=narrow?w/2+1.38*scale:w/2+2.18*unit;
      const cy=narrow?88+2.67*unit:bottom-3.05*unit;
      const left=narrow?cx-4.35*scale:w/2-3.04*unit;
      place(jar,left,bottom,scale,.132,260);
      place(base,cx,bottom,scale,.153);
      place(stem,cx,bottom,scale,0,-.23*unit);
      stem.scale.y=bottom-cy-2.49*unit;
      place(rim,cx,cy,unit);
      place(frame,cx,cy,unit,0,185);
    },
    reset() {
      state.fraction=initial;
      state.seen=[];
      state.counting=false;
      spin=null;
      speed=0;
      sample.body.rotation.set(.23,-.38,-.09);
      home();
      sync();
    },
    start() {
      dragStart=state.fraction;
      speed=0;
      sync();
    },
    drag(id,p,dx,dy) {
      const before=state.fraction;
      state.fraction=clamp(dragStart+dy/(1.78*jar.scale.x));
      if (state.counting || before!==state.fraction && (before===0 || before===1 || state.fraction===0 || state.fraction===1)) {
        state.counting=false;
        sync();
      }
    },
    end(id,p,moved,cancel) {
      if (!moved && !cancel) choose(state.fraction>=.95?'water':'evaporate');
      else sound();
    },
    update(dt,time,reduced) {
      if (speed) {
        state.fraction=clamp(state.fraction+speed*(reduced?1:dt*.32));
        if (state.fraction===1 || state.fraction===0) {
          speed=0;
          sync();
        }
      }
      if (spin) {
        spin.progress=clamp(spin.progress+(reduced?1:dt*2));
        sample.body.quaternion.slerpQuaternions(spin.from,spin.to,.5-.5*Math.cos(spin.progress*Math.PI));
        if (spin.progress===1) spin=null;
      }
      const {radius,dissolved}=alumGrowth(state.fraction);
      surface.position.y=.13+dissolved*1.78/26;
      water.scale.y=surface.position.y-.13;
      water.position.y=.13+water.scale.y/2;
      seed.update(radius*.75);
      sample.update(radius*2.23,state.counting?state.seen:null,id=>{
        state.seen.push(id);
        if (state.seen.length===8) sound('done');
        sync();
      });
      return !!speed || !!spin;
    },
  };
}
