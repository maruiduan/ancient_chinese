import { atoms, recipes, addAtom, freeModel, crystal, sockets, formula, clamp, tau } from '../chemistry-core.js';
import { group, vec, ball, rod, gold, steel, flat, lettering, stand, rack, glow, dispose, ring } from '../model.js';
import { sound } from '../audio.js';

function atom(parent,symbol,p,r,ghost=false) {
  const g=group(parent,p), {color,ink}=atoms[symbol];
  const surface={color,roughness:.21,metalness:.055};
  if (ghost) Object.assign(surface,{opacity:.23,transparent:true,depthWrite:false});
  ball(g,surface,[0,0,0],r);
  if (ghost) g.userData.outline=ring(g,flat(0x926339,.54),[0,0,0],r,.018,true);
  const label=lettering(g,symbol,[0,0,r*1.01],r*(symbol.length===1?.85:.65),ghost?'#533e30':ink);
  g.userData.label=label;
  g.userData.radius=r;
  return g;
}
function join(parent,a,b,order,ghost) {
  const start=vec(...a),delta=vec(...b).sub(start);
  // Canvas paints a whole rod at one depth. Draw it behind both atoms,
  // including when a turn brings one end much closer to the viewer.
  const layer=-delta.length();
  for (let i=0;i<order;i++) {
    const offset=(i-(order-1)/2)*.37;
    const at=t=>start.clone().addScaledVector(delta,t).add(vec(0,offset,0)).toArray();
    const r=order===1?.153:.098;
    const stick=rod(parent,ghost?flat(0x926137,.33):steel,at(.19),at(.82),r);
    stick.userData.layer=layer;
    if (!ghost && order===1) {
      rod(parent,gold,at(.4),at(.447),r*1.19).userData.layer=layer+.5;
      rod(parent,gold,at(.65),at(.696),r*1.19).userData.layer=layer+.5;
    }
  }
}

export function build({root,state,controls,t,button,target,assemble,reading,place,home}) {
  if (!state.pieces) Object.assign(state,{target:'H2O',pieces:[...recipes.H2O.symbols]});
  const base=stand(root,2.91);
  glow(base,[0,.63,3],4.6,.65,0x75441e,.34);
  const frame=group(root),turn=group(frame),dust=group(root);
  const stars=Array.from({length:28},(_,i)=>ball(dust,flat([0xffbf24,0xfff3b2,0x268d74][i%3]),[0,0,0],.1));
  const keys=Object.keys(atoms), {tray,width,slots}=rack(root,keys.length);
  const buttons=slots.map((slot,i)=>{
    const key=keys[i], a=atom(slot,key,[0,.4,0],.482);
    a.rotation.x=-.28;
    slot.userData.pick=key;
    const b=target('atom',key,t(...atoms[key].name),snap);
    b.setAttribute('aria-label',key+' '+b.textContent);
    return b;
  });
  let model,preview,unit,cx,cy,modelHeight,snapTime,showStars=false;
  const choices=[],pretty=id=>id.replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);
  for (const [id,icon] of [['H2O','molecule'],['CO2','co2'],['CH4','methane'],['NaCl','salt'],['free','free']]) {
    const recipe=recipes[id];
    const b=button(controls,recipe?t(...recipe.name):t('自由拼','Free play'),()=>{
      state.target=recipe?id:null;
      sound();reset();
    },icon);
    b.dataset.recipe=id;
    if (recipe) {
      const sub=document.createElement('small');
      sub.textContent=pretty(id);
      b.querySelector('span').append(sub);
    }
    choices.push(b);
  }
  function layout(w,h) {
    cx=w/2;
    unit=Math.min((w-12)/width,h*.151,104);
    const trayY=h-h*.055-unit*.65;
    place(tray,cx,trayY,unit,.28,900);
    buttons.forEach((b,i)=>b.position(cx+slots[i].position.x*unit,trayY-.31*unit,1.29*unit,1.62*unit));
    const bottom=trayY-1.18*unit-10;
    const standSize=Math.min((w-32)/5.95,(h-(w<740?95:0))*.15);
    const baseY=bottom-standSize*1.03;
    place(base,cx,baseY,standSize,.205);
    const top=w<740?96:Math.max(23,h*.05);
    cy=(top+baseY)/2;
    modelHeight=baseY-top;
    const size=Math.min(modelHeight/3.26,(w-26)/5.55);
    place(frame,cx,cy,size,0,450);
    place(dust,cx,cy,size,0,700);
  }
  function rebuild(celebrate=false,animate=true) {
    if (model) dispose(model);
    model=group(turn);
    const {target:id,pieces}=state, recipe=recipes[id];
    const shape=recipe??freeModel(pieces);
    const complete=recipe && pieces.length===recipe.symbols.length;
    const filled=sockets(shape,pieces);
    if (id==='NaCl' && complete) {
      for (const {site,symbol,charge} of crystal()) {
        ball(model,{color:atoms[symbol].color,roughness:.25},site,charge===1?.38:.6);
      }
      model.rotation.set(.32,-.46,.03);
      model.scale.setScalar(.57);
    } else {
      shape.symbols.forEach((s,i)=>{
        if (i && shape.order) join(model,shape.sites[0],shape.sites[i],shape.order,!filled[i] || !filled[0]);
        atom(model,s,shape.sites[i],atoms[s].radius,!filled[i]);
      });
      // Leave all four bonds visible in the initial tetrahedron projection.
      if (shape.symbols.length===5) model.rotation.set(.025,.105,-.19);
      const scale=shape.symbols.length>=4?.67:id==='CO2'?.77:1;
      model.scale.setScalar(scale);
    }
    const name=recipe?t(...recipe.name):t('自由拼','Free play');
    const symbol=id?pretty(id):formula(pieces);
    const value=recipe?(complete?(recipe.angle?'∠ '+recipe.angle+'°':t('立方晶格','Cubic')):pieces.length+' / '+shape.symbols.length):symbol;
    reading(id?t(name+'  '+symbol,symbol):name,value,complete?t('拖动旋转，点原子开拼','Drag to turn'):
      t('拖原子到圆台上','Drag an atom'));
    choices.forEach(b=>b.setAttribute('aria-pressed',b.dataset.recipe===(id??'free')));
    buttons.forEach((b,i)=>b.toggleAttribute('data-needed',!!recipe && !complete && !!sockets(recipe,[...pieces,keys[i]])));
    assemble.hidden=!recipe;
    snapTime=animate?performance.now():-Infinity;
    showStars=celebrate;
    home();
  }
  function reset() {
    state.pieces=[];
    rebuild(false,false);
  }
  function snap(key) {
    const next=addAtom(state,key);
    if (next.pieces===state.pieces) {
      const recipe=recipes[state.target], filled=sockets(recipe,state.pieces);
      const need=recipe.symbols[filled.indexOf(false)];
      reading(pretty(state.target),state.pieces.length+' / '+recipe.symbols.length,
        t('试试'+atoms[need].name[0]+'原子','Try '+need+' next'));
      sound();return;
    }
    Object.assign(state,next);
    const done=state.pieces.length===recipes[state.target]?.symbols.length;
    sound(done?'done':'snap');
    rebuild(done);
  }
  assemble.onclick=()=>{
    state.pieces=[...recipes[state.target].symbols];
    sound('done');rebuild(true);
  };
  rebuild(false,false);
  return {
    reset,layout,turn,
    drag(key,p) {
      preview??=atom(root,key,[0,0,0],.5);
      place(preview,p.x,p.y,unit*1.23,0,1200);
    },
    end(key,p,moved,cancel) {
      if (preview) {dispose(preview);preview=null}
      if (!cancel && (!moved || Math.abs(p.x-cx)<frame.scale.x*3.8 && Math.abs(p.y-cy)<modelHeight*.93)) snap(key);
    },
    update(dt,time,reduced) {
      const progress=reduced?1:clamp((performance.now()-snapTime)/740);
      const a=clamp(progress*3);
      // Fit a vertical CO₂ just as carefully as the horizontal one. Hide
      // labels that would cross a nearer sphere when looking down a bond.
      const pose=turn.quaternion.clone().multiply(model.quaternion), face=pose.clone().invert();
      let halfHeight=0,halfWidth=0;
      const labels=[];
      for (const child of model.children) {
        const {label,radius}=child.userData;
        if (!label && child.geometry?.type!=='SphereGeometry') continue;
        const center=child.position.clone().applyQuaternion(pose);
        halfHeight=Math.max(halfHeight,Math.abs(center.y)+(radius??child.scale.x));
        halfWidth=Math.max(halfWidth,Math.abs(center.x)+(radius??child.scale.x));
        if (!label) continue;
        labels.push({label,radius,...center});
        label.position.set(0,0,radius*1.01).applyQuaternion(face);
        child.userData.outline?.quaternion.copy(face);
      }
      for (const p of labels) p.label.visible=!labels.some(q=>q.z>p.z &&
        Math.hypot(q.x-p.x,q.y-p.y)<q.radius+.35*p.radius);
      const scale=frame.scale.x*model.scale.x;
      const fit=Math.min(modelHeight/(2*Math.max(.1,halfHeight)*scale),(cx-8)/(Math.max(.1,halfWidth)*scale));
      turn.scale.setScalar(Math.min(fit,1-(1-a)**2*Math.cos(5*a)*.31));
      dust.visible=showStars && progress<1;
      if (dust.visible) stars.forEach((s,i)=>{
        const theta=i*tau/stars.length, r=(1.1+progress*2.5)*(1+i%4*.1);
        s.position.set(r*Math.cos(theta),.63*r*Math.sin(theta)+progress*(1-progress*1.5),0);
        s.scale.setScalar((1-progress)*(.048+i%4*.02));
      });
      return progress<1;
    },
  };
}
