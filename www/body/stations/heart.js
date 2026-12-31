import { T, group, vec, sample, ball, ring, rod, tube, disc, post, base, bolt, surface,
  brass, gold, bone, jade, clear, glass, lit, artery, vein } from '../model.js';
import { activities, heartCycle, circulation, bloodPosition } from '../body-core.js';

// A continuous rounded wall curves away from the section. Each chamber is
// a separate concave cup with its own rolled lip and contracting floor.
function cup(g,outline,center,coats) {
  const edge=new T.CatmullRomCurve3(outline.map(([x,y])=>vec(x,y,0)),true);
  const border=sample(65,u=>edge.getPoint(u));
  for (const [paint,...levels] of coats) {
    const rows=levels.map(([scale,z])=>border.map(p=>[
      center[0]+(p.x-center[0])*scale,center[1]+(p.y-center[1])*scale,z,
    ]));
    surface(g,paint,rows);
  }
}
function cutaway(g) {
  const outside=[[-.12,1.4],[-.9,1.57],[-1.53,1.41],[-1.91,.8],[-1.85,.03],[-1.43,-.83],
    [-.6,-1.53],[.36,-1.97],[1.17,-2.06],[1.69,-1.45],[1.99,-.22],[1.86,.86],[1.36,1.43],[.56,1.53]];
  cup(g,outside,[0,0],[
    [0x984342,[1,.17],[1.01,-.08],[.92,-.47],[.68,-.82],[.38,-1.01],[0,-1.1]],
    [0xce7f68,[1,.17],[.99,.26],[.96,.32],[.86,.35],[0,.35]],
  ]);
  const chambers=[
    [[-1.16,.9],[[-1.53,.51],[-1.65,1.07],[-1.27,1.36],[-.63,1.26],[-.58,.73],[-.71,.42],[-1.22,.37]]],
    [[1.15,.9],[[.67,.43],[.58,1.18],[1.23,1.33],[1.63,.99],[1.55,.48],[1.2,.37]]],
    [[-.8,-.52],[[-1.61,.04],[-1.39,.24],[-.68,.22],[-.28,.32],[-.09,-.36],[.24,-1.4],[-.5,-1.16],[-1.21,-.6]]],
    [[.96,-.65],[[.21,.29],[.67,.23],[1.39,.21],[1.64,-.2],[1.49,-.95],[1.07,-1.68],[.66,-1.58],[.33,-.72]]],
  ];
  chambers.forEach(([center,outline],i)=>{
    const left=i%2;
    cup(g,outline,center,[
      [left?0xe0a589:0xe8b4a1,[1.12,.38],[1.07,.47],[1,.5],[.94,.49]],
      [left?0xaf4844:0x497894,[.94,.49],[.89,.45],[.76,.402],[.48,.374],[0,.36]],
    ]);
  });
  tube(g,0xe4a58d,[[.02,1.33,.39],[0,.76,.49],[0,.03,.51],[.15,-.68,.48],[.41,-1.38,.47],[.86,-1.91,.36]],.115);
  for (const s of [-1,1]) {
    for (let k=0;k<3;k++) {
      const bottom=s<0?-.98:-1.47;
      tube(g,s<0?0x7097aa:0xd47067,[[s*(1.46-.13*k),-.04,.48],[s*(1.29-.15*k),-.53,.46],
        [s*(.72-.12*k),bottom+.075*k,.45]],.044);
    }
    for (let k=-1;k<=1;k++) {
      rod(g,bone,[s*(1.1+k*.18),.18,.635],[s*(1.08+k*.08),-.52,.58],.012);
    }
    tube(g,0x973e3d,[[s*1.85,.41,.13],[s*1.54,-.62,-.39],[s*.94,-1.36,-.4],[.42,-1.74,-.13]],.067);
  }
}

// Paired hinged leaves in the plane of the cut, with brass hinge pins.
function flap(g,x,y,width,direction) {
  const gates=[];
  for (const sign of [-1,1]) {
    const hinge=group(g,[x+sign*width,y,.79]);
    const leaf=ball(hinge,0xfff6d2,[-sign*width*.52,0,.105],width*.56,.088,.16);
    leaf.rotation.z=-sign*direction*.06;
    ball(hinge,gold,[-sign*width*.92,0,.22],.042);
    bolt(g,[x+sign*width,y,.92],.069);
    gates.push(open=>hinge.rotation.z=-sign*direction*open*1.29);
  }
  return open=>gates.forEach(turn=>turn(open));
}

function exchange(g,side,x,r,floor) {
  post(g,side*x,floor,-.24,-floor-.4,.105);
  const badge=group(g,[side*x,0,0]);
  badge.scale.setScalar(r);
  disc(badge,brass,[0,0,0],1,.24);
  disc(badge,bone,[0,0,.12],.93,.1);
  ring(badge,gold,[0,0,.17],.95,.045);
  ring(badge,brass,[0,0,.175],.84,.013);
  for (const s of [-1,1]) {
    bolt(badge,[s*.9,0,.19],.044);
    if (side<0) {
      const lung=ball(badge,0xcb8174,[s*.325,-.026,.255],.272,.516,.2);
      lung.rotation.z=s*.23;
      tube(badge,bone,[[0,.58,.34],[0,.19,.39],[s*.28,-.04,.469],[s*.38,-.28,.45]],.052);
      rod(badge,bone,[s*.25,-.01,.47],[s*.46,.05,.43],.035);
    } else {
      ball(badge,jade,[0,.52,.24],.17);
      ball(badge,jade,[0,.04,.24],.224,.327,.142);
      tube(badge,jade,[[s*.12,.26,.24],[s*.29,.19,.24],[s*.48,-.095,.24]],.084);
      tube(badge,jade,[[s*.08,-.16,.24],[s*.15,-.34,.24],[s*.235,-.62,.24]],.089);
      tube(badge,s>0?vein:artery,[[s*.036,.22,.385],[s*.042,-.12,.37],[s*.12,-.35,.321],[s*.21,-.6,.31]],.024);
    }
  }
}

// A glass pipe with a glint down its length and a brass union at the join.
function pipe(root,curve,color,r,start,end) {
  const points=sample(46,u=>curve.getPointAt(start+(end-start)*u));
  tube(root,glass(color,.26),points.map(v=>v.toArray()),r).userData.layer=-.12;
  tube(root,clear(0xfffdf5,.68),points.map(v=>[v.x,v.y+.045,v.z+r*.91]),.014);
  for (const u of [start,end]) {
    const p=curve.getPointAt(u);
    const joint=ring(root,brass,p.toArray(),r+.014,.036);
    joint.quaternion.setFromUnitVectors(vec(0,0,1),curve.getTangentAt(u));
  }
}
function route(root,model,side,x,r) {
  const sign=side?1:-1, color=side?artery:vein;
  const narrow=x<4, edge=narrow?2.1:2.4;
  const inlet=sign*1.09, outlet=sign*.315;
  const veinPath=side ?
    [[-x,r,0],[-x,2.12,0],[-x+.56,2.78,0],[-1.1,2.83,-.39],[1.7,2.83,-.39],
      [edge,2.36,-.26],[edge,1.36,.08],[1.85,.94,.43],[1.21,1.01,.58]] :
    [[x,-r,0],[x,-1.78,0],[x-.54,-2.28,0],[1.92,-2.34,-.43],[-1.55,-2.34,-.4],
      [-edge,-1.84,-.28],[-edge,.46,.04],[-1.95,.94,.42],[-1.22,1.01,.58]];
  const vessel=side ?
    [[outlet,1.14,.74],[.49,1.9,.67],[1.06,2.21,.58],[1.87,2.03,.52],
      [x-.52,1.92,.49],[x,1.66,.33],[x,r,0]] :
    [[outlet,1.14,.74],[-.54,1.79,.75],[-1.23,1.93,.73],[-edge,1.66,.59],
      [narrow?-2.63:-x+r+.44,1.08,.32],[narrow?-2.62:-x+r+.38,.28,.17],[-x+r,0,0]];
  const curves=[
    veinPath,
    [veinPath.at(-1),[inlet,.67,.64],[inlet,.29,.67],[inlet,-.16,.68],[sign*.96,-.56,.68]],
    [[sign*.96,-.56,.68],[sign*.71,side?-.95:-.73,.68],[sign*.46,-.58,.68]],
    [[sign*.46,-.58,.68],[outlet,-.16,.74],[outlet,.52,.74],vessel[0]],
    vessel,
  ].map(points=>new T.CatmullRomCurve3(points.map(p=>vec(...p))));
  pipe(root,curves[0],color,.157,0,.92);
  pipe(root,curves[4],color,.16,.47,1);
  // Great vessels, cut open along the front so the blood remains visible.
  for (const [path,a,b] of [[curves[0],.9,1],[curves[4],0,.52],[curves[3],.62,1]]) {
    const points=sample(24,u=>path.getPointAt(a+(b-a)*u));
    tube(root,color,points.map(p=>[p.x,p.y,p.z-.16]),.19);
    tube(root,glass(color,.24),points.map(p=>p.toArray()),.19);
  }
  if (side) {
    for (let k=-1;k<=1;k++) {
      const x=1.03+k*.32;
      rod(root,artery,[x,2.16,.51],[x+k*.105,2.54-.07*k*k,.51],.11,.094);
      ring(root,0xe96a53,[x+k*.105,2.54-.07*k*k,.51],.096,.019,true);
    }
  }
  const transit=Math.round(curves[0].getLength()/1.05);
  const total=transit+1+Math.round(curves[4].getLength()/1.05);
  const drops=Array.from({length:total*2},()=>ball(root,lit(side?0xa82c36:0x224d82,.12),[0,0,0],.107));
  ball(model,sign>0?0x912535:0x284e70,[outlet,.56,.51],.243,.283,.077);
  const first=flap(model,inlet,.285,.328,-1), second=flap(model,outlet,.54,.225,1);
  return beat=>{
    first(beat[circulation[side].inlet]);
    second(beat[circulation[side].outlet]);
    drops.forEach((bead,i)=>{
      const age=beat.phase+Math.floor(i/2);
      const {leg,t}=bloodPosition(age,transit,total,i%2?1:-1);
      curves[leg].getPointAt(t,bead.position);
      bead.scale.setScalar(leg>0 && leg<4?.092:.109);
    });
  };
}

export function heart({root,narrow,reduced,s,t,$,watch,pressed,caption,key,reading,sound,request,specimen}) {
  s.activity ??= 1;
  s.beats ??= .66;
  s.paused ??= reduced;
  const model=group(root);
  let pump;
  if (specimen) {
    caption(t('心脏','Heart'),t('换个速度，看心脏怎么跳。','Watch the beat change.'));
    model.add(specimen);
    pump=beat=>{ specimen.children[0].morphTargetInfluences[0]=beat.squeeze; };
  } else {
    caption(t('心脏与循环','Heart pump'),t('跟着小球看血液往哪走。','Follow a bead.'));
    key(['red',t('含氧多','More O₂')],['blue',t('含氧少','Less O₂')]);
    const x=narrow?3.28:4.25, r=narrow?.71:.91, floor=-2.62;
    base(root,floor,2*x+.64,2.54);
    post(root,0,floor,-.35,1.75,.19);
    cutaway(model);
    for (const side of [-1,1]) exchange(root,side,x,r,floor);
    const routes=circulation.map((_,side)=>route(root,model,side,x,r));
    pump=beat=>{
      model.scale.set(1-.055*beat.squeeze,1-.076*beat.squeeze,1-.06*beat.squeeze);
      for (const update of routes) update(beat);
    };
  }
  const selector=$('#activity'), pause=$('#pause-heart');
  const trace=$('#trace path'), marker=$('#trace circle'), length=trace.getTotalLength();
  selector.replaceChildren();
  s.stopAt ??= 0;
  function show() {
    const bpm=activities[s.activity].bpm;
    reading(bpm,t('次/分','BPM'));
    [...selector.children].forEach((b,i)=>pressed(b,s.activity===i));
    pause.setAttribute('aria-label',s.paused?t('继续跳动','Play'):t('暂停','Pause'));
    pause.querySelector('use').setAttribute('href',s.paused?'#play':'#pause');
  }
  function select(i) {
    s.activity=i;
    if (reduced && s.paused) pulse();
    show();
    request();
  }
  activities.forEach(({id,name},i)=>{
    const b=document.createElement('button');
    b.innerHTML='<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
    b.append(t(...name));
    b.dataset.activity=id;
    b.onclick=()=>select(i);
    selector.append(b);
  });
  // Slide across the four detents or press one directly with the keyboard.
  selector.onpointerdown=e=>{
    if (e.isPrimary && e.button===0) selector.setPointerCapture(e.pointerId);
  };
  function slide(e) {
    const buttons=[...selector.children];
    const index=buttons.findIndex(b=>e.clientX<b.getBoundingClientRect().right);
    const next=index<0 ? buttons.length-1 : index;
    if (next!==s.activity) select(next);
  }
  selector.onpointermove=e=>{ if (selector.hasPointerCapture(e.pointerId)) slide(e); };
  selector.onpointerup=e=>{ if (selector.hasPointerCapture(e.pointerId)) slide(e); };
  function pulse() {
    s.beats=0;
    s.stopAt=1;
    sound('lub');
  }
  pause.onclick=()=>{ s.paused=!s.paused; s.stopAt=0; show(); };
  $('#pulse').onclick=pulse;
  watch(model,{tap:pulse});
  show();
  return {
    size:specimen?[6.4,6.4]:[narrow?8.33:10.85,6.86],pitch:specimen?0:.067,yaw:0,
    update(dt) {
      if (!s.paused || s.stopAt) {
        const last=s.beats;
        s.beats+=dt*activities[s.activity].bpm/60;
        if (s.beats>=s.stopAt && s.stopAt) {
          if (s.paused) s.beats=s.stopAt;
          s.stopAt=0;
        }
        if (Math.floor(last)<Math.floor(s.beats) && !s.paused) sound('lub');
        if (Math.floor(last-.365)<Math.floor(s.beats-.365)) sound('dub');
      }
      const beat=heartCycle(s.beats);
      const point=trace.getPointAtLength(length*((beat.phase+.36)%1));
      marker.setAttribute('cx',point.x);
      marker.setAttribute('cy',point.y);
      pump(beat);
      return !s.paused || !!s.stopAt;
    },
  };
}
