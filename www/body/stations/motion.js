import { T, group, vec, tau, link, ball, ring, rod, tube, drum, disc, plate, lathe, sample, surface,
  post, base, bolt, handle, brass, gold, bronze, bone, jade, walnut, glass, lit, halo } from '../model.js';
import { lever, reflex, clamp } from '../body-core.js';

// Tapered shafts flare into rounded, paired condyles at the joints.
function longBone(g,a,b,r) {
  const axis=vec(...b).sub(vec(...a)), h=axis.length();
  const part=group(g,a);
  part.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize());
  const shape=[[.54,0],[1.36,.035],[1.49,.075],[1.09,.137],[.82,.23],
    [.72,.49],[.79,.72],[1.07,.84],[1.45,.92],[1.42,.96],[.81,1]];
  lathe(part,bone,[0,0,0],shape.map(([w,y])=>[w*r,y*h]),28);
  for (const y of [0,h]) for (const side of [-1,1]) {
    ball(part,bone,[r*.69*side,y,0],r*.974,r*.99,r*1.17);
  }
}

// A bowed, fusiform belly wrapped in longitudinal muscle fibres. The two
// tendon ends follow separate bone anchors as the joint rotates.
function muscle(g,color,bow) {
  const pivot=group(g), belly=group(pivot);
  const point=(u,a,r=1)=>{
    const fullness=Math.sin(u*Math.PI)**.84;
    return [fullness*(r*Math.cos(a)+bow),u,fullness*r*.79*Math.sin(a)];
  };
  const rows=sample(25,u=>sample(29,v=>point(u,tau*v)));
  surface(belly,{color,roughness:.52},rows,rows.map(row=>row[0]).concat(rows.map(row=>row[14]).reverse()));
  for (let i=0;i<20;i++) {
    const a=i*tau/20;
    tube(belly,i%2?0xf3946f:0xa13528,sample(16,u=>point(.032+u*.944,a+.086*u,1.003)),.021);
  }
  const top=rod(pivot,bone,[0,0,0],[0,1,0],.051,.125);
  const tip=rod(pivot,bone,[0,0,0],[0,1,0],.132,.061);
  return (a,b,r)=>{
    const dx=b[0]-a[0], dy=b[1]-a[1], h=Math.hypot(dx,dy);
    pivot.position.fromArray(a);
    pivot.rotation.z=Math.atan2(-dx,dy);
    belly.scale.set(r,h-.51,r);
    belly.position.y=.25;
    top.scale.y=.54;
    top.position.y=.27;
    tip.scale.y=.56;
    tip.position.y=h-.28;
  };
}

function handAndLoad(g) {
  const wrist=group(g,[3.36,0,0]);
  ball(wrist,bone,[-.254,0,0],.36,.214,.194);
  rod(wrist,brass,[0,-.33,-.38],[0,.32,.38],.103);
  for (let i=-2;i<=1;i++) {
    const y=i*.106+.05;
    const finger=group(wrist,[.015,y,.158]);
    finger.rotation.z=i*.07;
    ball(finger,bone,[-.05,0,0],.206,.081,.137);
    ball(finger,bone,[.117,-.025,-.071],.105,.079,.141);
  }
  ball(wrist,bone,[-.16,.146,.24],.223,.101,.11).rotation.z=-.39;
  const weight=group(wrist);
  ring(weight,gold,[0,-.265,-.136],.192,.046);
  drum(weight,brass,[0,-.53,-.136],.092,.23);
  const body=group(weight,[0,-1.15,-.136]);
  lathe(body,brass,[0,0,0],[[0,0],[.394,0],[.428,.042],[.428,.135],[.378,.188],
    [.357,.52],[.289,.585],[.115,.609],[0,.618]]);
  for (const [r,y] of [[.422,.075],[.374,.207],[.365,.501],[.151,.608]]) ring(body,gold,[0,y,0],r,.025,true);
  drum(body,bronze,[0,.329,0],.378,.134);
  return angle=>{ weight.rotation.z=-angle; };
}
function indicator(g,x,y,z,up) {
  const arrow=group(g,[x,y,z]);
  arrow.rotation.z=up?0:Math.PI;
  plate(arrow,gold,[[-.054,-.243],[.054,-.243],[.054,.07],[.145,.07],[0,.263],[-.145,.07],[-.054,.07]],.042,.017);
  return arrow;
}
function arm({root,s,t,$,caption,reading,watch,key}) {
  s.contraction ??= .48;
  caption(t('手臂肌肉杠杆','Arm lever'),t('拖动手臂，举起砝码。','Drag the arm to lift the weight.'));
  key(['red',t('肱二头肌','Biceps')],['gold',t('支点','Pivot')]);
  const floor=-2.73, x=-.922, y=-.354;
  base(root,floor,7.38,2.64);
  const joint=group(root,[x,y,0]), forearm=group(joint);
  const {shoulder}=lever(0);
  post(root,x,floor,-.39,y-floor,.161);
  post(root,x+shoulder[0],floor,-.667,y-floor+shoulder[1],.111);
  rod(joint,brass,[...shoulder,-.682],[...shoulder,.01],.156);
  longBone(joint,[...shoulder,0],[0,0,0],.234);
  ball(joint,bone,[shoulder[0]-.121,shoulder[1]+.074,0],.381,.365,.355);
  ball(joint,bone,[0,.14,0],.395,.371,.33);
  longBone(forearm,[.156,.178,0],[2.72,.103,0],.139);
  longBone(forearm,[-.23,-.112,0],[2.72,-.111,0],.129);
  const biceps=muscle(joint,0xc83226,-.92);
  const triceps=muscle(joint,0xbf5836,1.24);
  // A triangular fulcrum and a protractor with effort and load arrows.
  const bracket=group(joint,[0,0,.307]);
  plate(bracket,brass,[[-.414,-.554],[.414,-.554],[0,.107]],.122);
  disc(joint,bronze,[0,0,.381],.325,.146);
  ring(joint,gold,[0,0,.481],.295,.036);
  bolt(joint,[0,0,.55],.188);
  const arc=u=>-.37+u*1.49;
  const point=(a,r)=>[r*Math.cos(a),r*Math.sin(a),-.217];
  tube(joint,brass,sample(30,u=>point(arc(u),1.244)),.044);
  for (let i=0;i<=16;i++) rod(joint,bronze,point(arc(i/16),1.236),point(arc(i/16),i%4?1.14:1.063),.019);
  indicator(forearm,.83,.5,.51,true);
  const loadArrow=indicator(forearm,2.735,-.554,.26,false);
  const load=handAndLoad(forearm);
  handle(forearm,[3.24,0,0],.55);
  const slider=$('#contraction');
  let start;
  slider.value=Math.round(100*s.contraction);
  slider.oninput=()=>{ s.contraction=slider.value/100; };
  watch(forearm,{
    start(){ start=s.contraction; },
    move(dx,dy) {
      s.contraction=clamp(start+dy/3.36);
      slider.value=Math.round(100*s.contraction);
    },
  });
  return {
    size:[8.19,7.02],pitch:.108,yaw:-.134,
    update(){
      const pose=lever(s.contraction);
      forearm.rotation.z=pose.angle;
      load(pose.angle);
      loadArrow.rotation.z=Math.PI-pose.angle;
      biceps([...pose.flexorOrigin,.266],[...pose.biceps,.266],pose.flexorRadius);
      triceps([...pose.extensorOrigin,.076],[...pose.triceps,.076],pose.extensorRadius);
      reading(pose.degrees+'°',t('屈肘','Flexion'));
      return false;
    },
  };
}

function stool(root,floor) {
  const wood=walnut();
  const stool=group(root,[-2.39,-.13,0]);
  for (const x of [-1,1]) for (const z of [-1,1]) {
    const a=[.664*x,0,.59*z], b=[.87*x,floor+.218,.797*z];
    rod(stool,wood,a,b,.127,.099);
    rod(stool,brass,b,[b[0]*.98,b[1]+.28,b[2]*.98],.109,.127);
  }
  ring(stool,brass,[0,-1.58,0],1.08,.051,true);
  drum(stool,wood,[0,0,0],1.22,.28);
  ring(stool,brass,[0,-.092,0],1.22,.039,true);
  drum(stool,jade,[0,.17,0],1.195,.116);
  ring(stool,jade,[0,.195,0],1.172,.066,true);
}

function spine(root) {
  const cord=group(root,[-2.32,2.16,-.215]);
  disc(cord,brass,[0,0,0],.97,.25);
  disc(cord,0xe6c6a8,[0,0,.13],.89,.11);
  ring(cord,gold,[0,0,.17],.919,.05);
  ball(cord,glass(0xffca77,.44),[0,0,.18],.906,.779,.251);
  for (const side of [-1,1]) {
    tube(cord,0xb0694f,[[side*.419,.43,.269],[side*.16,.101,.291],[side*.16,-.102,.291],
      [side*.371,-.417,.253]],.134);
    tube(cord,0xf3965f,[[side*.31,.326,.388],[0,.048,.404],[side*.365,-.259,.395]],.087);
  }
  disc(cord,bone,[0,0,.412],.117,.062);
  halo(cord,[0,0,.32],0xffd66f,1.93,.49);
  const flash=group(cord,[.219,0,.68]);
  for (let i=0;i<9;i++) {
    const a=tau*i/9;
    rod(flash,lit(0xffd743),[.158*Math.cos(a),.158*Math.sin(a),0],[.534*Math.cos(a),.534*Math.sin(a),0],.035,.012);
  }
  halo(flash,[0,0,0],0xffdb46,1.89);
  ball(flash,lit(0xfff2b0),[0,0,0],.182);
  return amount=>{ flash.visible=amount>0; flash.scale.setScalar(amount); };
}
function nerve(root,color,points) {
  const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
  tube(root,glass(color,.48),path,.107);
  tube(root,color,path,.061);
  const impulse=group(root);
  const head=group(impulse);
  ball(head,lit(0xffe549,1.72),[0,0,0],.158);
  halo(head,[0,0,.079],0xffca2d,.84);
  const tail=Array.from({length:7},(_,i)=>ball(impulse,lit(0xffb51a,1),[0,0,0],.113-i*.012));
  return progress=>{
    impulse.visible=progress>0 && progress<1;
    if (!impulse.visible) return;
    path.getPointAt(progress,head.position);
    tail.forEach((p,i)=>path.getPointAt(Math.max(0,progress-.019*(i+1)),p.position));
  };
}

function knee({root,t,$,caption,reading,watch,key,sound,reduced}) {
  caption(t('膝跳反射','Knee reflex'),t('敲一下，追着亮点看。','Tap the hammer and follow the spark.'));
  key(['gold',t('感觉','Sensory')],['teal',t('运动','Motor')]);
  const floor=-2.702;
  base(root,floor,8.24,2.78);
  stool(root,floor);
  post(root,-2.33,.075,-.374,2.03);
  const hip=[-2.527,.546,0], knee=[.492,.484,0];
  longBone(root,hip,knee,.25);
  ball(root,bone,hip,.456,.428,.395);
  ball(root,bone,knee,.452,.385,.38);
  const leg=group(root,knee);
  longBone(leg,[0,-.195,0],[0,-2.473,0],.199);
  longBone(leg,[-.218,-.332,.154],[-.183,-2.449,.168],.088);
  ball(leg,bone,[.233,-2.535,.025],.556,.219,.312);
  for (let i=-2;i<=2;i++) {
    const l=.731-i*.043;
    rod(leg,bone,[.246,-2.568,.116*i],[l,-2.693,.149*i],.123,.081);
    ball(leg,bone,[l,-2.693,.149*i],.107);
  }
  disc(root,brass,[.493,.484,.3],.284,.118);
  bolt(root,[.493,.484,.382],.146);
  ball(root,bone,[.833,.461,.123],.202,.243,.235);
  const tendon=link(root,0xe8946b,.092);
  const quad=muscle(root,0xcf4232,-.86);
  const flash=spine(root);
  const sensory=nerve(root,0xdf8c13,[[.178,.829,.473],[.62,1.29,.46],[.368,1.88,.27],
    [-.588,2.52,.19],[-1.355,2.57,.22],[-2.078,2.26,.325]]);
  const motor=nerve(root,0x148576,[[-2.078,2.074,.325],[-1.376,1.898,.27],[-.61,1.921,.261],
    [-.12,1.613,.345],[-.325,1.117,.459],[-.807,.922,.532]]);
  ball(root,0xe68e13,[.178,.829,.473],.117);
  ball(root,0x167a71,[-.807,.922,.532],.122);
  const hammer=group(root,[2.71,1.52,.23]);
  post(root,2.71,floor,-.271,1.52-floor);
  rod(root,brass,[2.71,1.52,-.36],[2.71,1.52,.28],.144);
  rod(hammer,brass,[0,0,0],[-1.434,-1.414,0],.082,.111);
  rod(hammer,walnut(),[-.114,-.112,0],[-.754,-.737,0],.142,.119);
  rod(hammer,0x34423c,[-1.852,-1.433,0],[-1.341,-1.433,0],.142,.291);
  rod(hammer,gold,[-1.362,-1.433,0],[-1.21,-1.433,0],.305,.305);
  rod(hammer,0x9f3828,[-1.21,-1.433,0],[-.999,-1.433,0],.308,.315);
  handle(hammer,[-1.32,-1.44,0],.552);
  disc(hammer,brass,[0,0,0],.264,.221);
  bolt(hammer,[0,0,.171],.155);
  let elapsed=-1;
  const strike=()=>{ elapsed=0; };
  $('#hammer').onclick=strike;
  watch(hammer,{tap:strike});
  const phases={
    ready:t('反射弧','Reflex'),swing:t('敲击','Tap'),sensory:t('传入','In'),
    synapse:t('脊髓','Cord'),motor:t('传出','Out'),kick:t('踢腿','Kick'),done:t('反射弧','Reflex'),
  };
  return {
    size:[9.05,7.04],pitch:.125,yaw:-.128,
    update(dt) {
      const before=reflex(elapsed);
      if (elapsed>=0) elapsed+=dt;
      const r=reflex(elapsed);
      if (before.phase==='swing' && r.phase==='sensory') sound('tap');
      hammer.rotation.z=.909*(1-r.hammer)+.49*r.kick;
      sensory(r.sensory);
      motor(r.motor);
      flash(r.spark);
      leg.rotation.z=(reduced?.55:1.074)*r.kick;
      const insertion=vec(.148,-.575,.183).applyQuaternion(leg.quaternion).add(leg.position);
      tendon([.848,.356,.173],insertion.toArray());
      quad([-2.66,.732,.284],[.804-.29*r.twitch,.62+.176*r.twitch,.284],.362+.124*r.twitch);
      reading(r.ms+' ms',phases[r.phase]);
      return r.phase!=='ready' && r.phase!=='done';
    },
  };
}
export function motion(ui) {
  return ui.s.mode==='reflex'?knee(ui):arm(ui);
}
