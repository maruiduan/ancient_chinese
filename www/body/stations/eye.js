import { T, vec, tau, group, mesh, ball, drum, disc, rod, tube, ring, plate, sample, link,
  base, post, bolt, handle, lathe, texture, surface, brass, gold, bronze, jade, bone, glass, clear,
  halo, lit, walnut } from '../model.js';
import { optics, rail, clamp, smooth } from '../body-core.js';

function target(g) {
  const tree=group(g), blocks=group(g);
  const wood=walnut();
  rod(tree,wood,[0,-1.09,0],[0,.59,0],.148,.085);
  for (const s of [-1,1]) rod(tree,wood,[0,-.47,0],[s*.48,.17,0],.063,.042);
  for (const [x,y,z,r,color] of [
    [0,.59,0,.563,0x607d56],[-.45,.23,0,.468,0x859e69],[.395,.26,.035,.477,0x4f735c],
    [0,.21,.31,.465,0x6e8e5e],[-.17,.65,.19,.373,0x87975f],
  ]) ball(tree,color,[x,y,z],r,r*1.1,r);
  for (const p of [[-.54,.27,.442],[.02,.54,.61],[.432,.101,.49]]) ball(tree,0xdc442a,p,.108);
  drum(tree,jade,[0,-1.04,0],.53,.095);
  function shape(points,color) { plate(blocks,color,points,.77,.04); }
  shape([[-.79,-1.06],[-.02,-1.06],[-.02,-.25],[-.79,-.25]],0xdc6444);
  shape([[.06,-1.06],[.84,-1.06],[.84,-.25],[.06,-.25]],0xdb9d2b);
  shape([[-.49,-.16],[.49,-.16],[.49,.48],[-.49,.48]],0x258276);
  shape([[-.72,.57],[.72,.57],[0,1.26]],0xd85238);
  disc(blocks,bone,[0,.17,.442],.137,.03);
  return near=>{ tree.visible=!near; blocks.visible=near; };
}

// The curved retinal insert and the magnifier share one live texture.
// Average shifted projections over a disc the size of the defocus circle.
// This works in Canvas implementations without a blur filter.
function projection(g,$,t) {
  const map=texture(192,192,()=>{});
  const screen=map.image, c=screen.getContext('2d');
  screen.id='projection';
  screen.setAttribute('aria-label',t('视网膜上的倒像','Inverted retinal image'));
  $('#projection')?.remove();
  $('.meter').prepend(screen);
  const source=document.createElement('canvas');
  source.width=source.height=192;
  const ink=source.getContext('2d',{willReadFrequently:true});
  const rows=sample(17,v=>sample(17,u=>[(u-.5)*1.2,(v-.5)*1.2,-.44*((u-.5)**2+(v-.5)**2)]));
  const patch=surface(g,new T.MeshBasicMaterial({map,toneMapped:false}),rows);
  patch.userData.screen={w:1.2,h:1.2};
  patch.rotation.y=-.48;
  const border=group(g);
  border.rotation.y=-.48;
  for (const sign of [-1,1]) {
    tube(border,brass,sample(17,u=>[(u-.5)*1.2,.6*sign,-.44*((u-.5)**2+.25)]),.025);
    tube(border,brass,sample(17,u=>[.6*sign,(u-.5)*1.2,-.44*((u-.5)**2+.25)]),.025);
  }
  let previous;
  return (near,result)=>{
    const {blur,retina}=result;
    const signature=[near,blur,retina].join('/');
    if (signature===previous) return;
    previous=signature;
    patch.position.set(retina-.59,0,-.54);
    border.position.copy(patch.position);
    ink.save();
    ink.fillStyle='#ffe4ad';
    ink.fillRect(0,0,192,192);
    ink.translate(96,96);
    ink.rotate(Math.PI);
    if (near) {
      ink.fillStyle='#c84b32';
      ink.fillRect(-49,16,46,47);
      ink.beginPath();
      ink.moveTo(-46,-34); ink.lineTo(46,-34); ink.lineTo(0,-73); ink.fill();
      ink.fillStyle='#d49421';
      ink.fillRect(3,16,46,47);
      ink.fillStyle='#207963';
      ink.fillRect(-30,-30,60,41);
      ink.fillStyle='#fff6d2';
      ink.beginPath(); ink.arc(0,-9,9,0,tau); ink.fill();
    } else {
      ink.fillStyle='#733e1f';
      ink.fillRect(-8,-27,16,89);
      ink.fillStyle='#27714c';
      ink.fillRect(-29,58,58,6);
      for (const [x,y,r,color] of [[0,-38,32,'#548842'],[-26,-14,26,'#81a84b'],
        [23,-16,27,'#327345'],[0,-11,26,'#548842'],[-28,-13,6,'#cb321c'],
        [2,-32,6,'#cb321c'],[26,-6,6,'#cb321c']]) {
        ink.beginPath(); ink.arc(x,y,r,0,tau); ink.fillStyle=color; ink.fill();
      }
    }
    ink.restore();
    const radius=clamp(blur*144,0,55);
    c.fillStyle='#ffe4ad';
    c.fillRect(0,0,192,192);
    const count=radius<2?1:72;
    for (let i=0;i<count;i++) {
      const a=i*2.4, r=radius*Math.sqrt(i/count);
      c.globalAlpha=1/(i+1);
      c.drawImage(source,Math.cos(a)*r,Math.sin(a)*r);
    }
    c.globalAlpha=1;
    map.needsUpdate=true;
  };
}

function eyeball(g) {
  const chamber=group(g,[-.67,0,0]);
  const edge=(a,r,z)=>[1.62+1.71*r*Math.cos(a),1.87*r*Math.sin(a),z];
  const arc=(r,z)=>sample(77,u=>edge(tau*u,r,z));
  const bowl=sample(22,u=>arc(Math.cos(u*Math.PI/2),-1.57*Math.sin(u*Math.PI/2)));
  // In the silhouette painter the rim of a hollow bowl lies in front of
  // its contents. Sort its filled interior at the depth of the back wall.
  surface(chamber,bone,bowl).userData.layer=-1.57;
  surface(chamber,0xf1a069,sample(16,u=>arc(.947*Math.cos(u*Math.PI/2),-.011-1.36*Math.sin(u*Math.PI/2)))).userData.layer=-1.36;
  surface(chamber,glass(0x96d5df,.33),sample(16,u=>arc(.849*Math.cos(u*Math.PI/2),-.98*Math.sin(u*Math.PI/2)))).userData.layer=-.98;
  for (const [r,color,w] of [[1,bone,.125],[.938,0x9a4839,.053],[.879,0xf8bf7e,.063]]) {
    tube(chamber,color,arc(r,.028).slice(1),w,true);
  }
  // Curved retinal wall and the bundle of optic nerve fibres behind it.
  tube(chamber,0xc18156,sample(42,u=>edge((u-.5)*2.77,.918,.109)),.078);
  for (let k=0;k<3;k++) {
    tube(chamber,k===1?0xf0bf6d:0xf5d193,[[3.22,-.38+k*.1,-.62],[3.63,-.49+k*.12,-.69],
      [3.96,-.79+k*.15,-.54],[4.3,-.91+k*.13,-.77]],.114);
  }
  for (let i=0;i<7;i++) {
    const a=-1.1+.351*i;
    tube(chamber,i%2?0xc96849:0xc54839,[edge(a,.885,-.07),edge(a+.03,.813,-.36),edge(a+.14,.74,-.6)],.019);
  }
  const cornea=ball(g,glass(0x57bace,.34),[-.51,0,0],.414,1.254,1.15);
  const curve=sample(33,u=>[-.48-.438*Math.cos((u-.5)*3.06),1.249*Math.sin((u-.5)*3.06),.02]);
  tube(g,clear(0x438b9f,.85),curve,.029);
  tube(g,clear(0xf8ffff,.94),curve.slice(19,28).map(([x,y])=>[x+.084,y,.27]),.038);
  cornea.material.roughness=.1;
  const iris=group(g,[-.46,0,0]);
  iris.rotation.y=Math.PI/2;
  ring(iris,jade,[0,0,0],.841,.182);
  ring(iris,0x4ca595,[0,0,-.092],.91,.108);
  ring(iris,0x3e5043,[0,0,-.05],.628,.057);
  for (let i=0;i<36;i++) {
    const a=i*tau/36;
    rod(iris,i%2?0x92b886:0x1f7c72,[.69*Math.sin(a),.69*Math.cos(a),-.141],
      [Math.sin(a),Math.cos(a),-.11],.019);
  }

  const lens=ball(g,glass(0x64c7e1,.61),[0,0,0],.2,.93,.83);
  const profile=ring(g,clear(0x4388a1,.92),[0,0,.07],1,.036);
  const muscles=[];
  for (const sign of [-1,1]) {
    const band=group(g,[0,sign*1.295,.08]);
    const flesh=ball(band,0xb25442,[0,0,0],.411,.17,.56);
    flesh.rotation.z=sign*.4;
    for (let i=-1;i<=1;i++) {
      tube(band,0xef825c,[[-.31,-sign*.09,i*.165],[0,-sign*.146,i*.21],[.29,sign*.089,i*.19]],.032);
    }
    const fibres=Array.from({length:5},()=>link(g,bone,.021));
    muscles.push(value=>{
      band.position.y=sign*(1.295-.158*value);
      band.scale.y=1+.32*value;
      fibres.forEach((line,i)=>line([(i-2)*.104,band.position.y,.24],
        [(i-2)*(.047+value*.062),sign*(.879-.113*value-i%2*.04),.134]));
    });
  }
  return (result,curvature)=>{
    chamber.scale.x=(result.retina+.67)/3.17;
    profile.scale.set(.159+.224*curvature,.93-.12*curvature,1);
    lens.scale.set(profile.scale.x,profile.scale.y,.85);
    for (const pull of muscles) pull(curvature);
  };
}

function spectacle(g) {
  const ax=-rail.spectacle;
  const hinge=group(g,[ax,-1.925,0]);
  post(g,ax,-2.57,0,.66);
  disc(g,brass,[ax,-1.93,0],.225,.29);
  bolt(g,[ax,-1.93,.18],.11);
  rod(hinge,brass,[0,0,0],[0,.91,0],.077);
  const rim=group(hinge,[0,1.925,0]);
  rim.rotation.y=Math.PI/2;
  ring(rim,brass,[0,0,0],1.09,.07);
  ring(rim,gold,[0,0,-.029],1.028,.026);
  const convex=ball(rim,glass(0x59abcc,.58),[0,0,0],1,1,.208);
  const concave=lathe(rim,glass(0x6baacb,.58),[0,0,0],
    [[1.04,-.2],[.74,-.119],[.4,-.068],[0,-.05],[0,.05],[.4,.068],[.74,.119],[1.04,.2]]);
  concave.rotation.x=Math.PI/2;
  concave.material.side=T.DoubleSide;
  const edges=[];
  for (const sign of [-1,1]) {
    for (const inward of [false,true]) {
      const edge=tube(hinge,clear(0x3b838c,.92),sample(25,u=>{
        const y=u*2-1;
        return [sign*(inward?.05+.15*y*y:.208*Math.sqrt(1-y*y)),y+1.925,.1];
      }),.023);
      edges.push({edge,inward});
    }
  }
  return (angle,glass)=>{
    hinge.rotation.x=-Math.PI*.5*(1-smooth(angle));
    hinge.visible=angle>.001;
    const minus=glass==='concave';
    for (const {edge,inward} of edges) edge.visible=inward===minus;
    convex.visible=!minus;
    concave.visible=minus;
  };
}

function light(g) {
  const rays=[-.48,0,.48].map(height=>({
    height,lines:Array.from({length:5},()=>link(g,lit(0xf4a420,.28),.023)),
    sparks:Array.from({length:5},()=>ball(g,lit(0xffdd7f,.78),[0,0,0],.057)),
  }));
  const focus=group(g);
  ball(focus,lit(0xffb304,1.1),[0,0,0],.091);
  halo(focus,[0,0,.03],0xffc32b,.62);
  return (result,time)=>{
    focus.position.set(result.focus,0,.34);
    for (const {height,lines,sparks} of rays) {
      const pts=result.path.map(([x,y])=>[x,y*height,.29]);
      const lengths=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]));
      const total=lengths.reduce((a,b)=>a+b);
      lines.forEach((line,i)=>line(pts[i]||pts.at(-1),pts[i+1]||pts.at(-1)));
      sparks.forEach((spark,i)=>{
        let d=total*((time*.48+i/sparks.length)%1), j=0;
        while (j<lengths.length-1 && d>lengths[j]) d-=lengths[j++];
        spark.position.fromArray(pts[j]).lerp(vec(...pts[j+1]),d/lengths[j]);
      });
    }
  };
}

export function eye({root,s,t,$,caption,watch,pressed,reading,reduced,specimen,turn}) {
  if (specimen) {
    caption(t('眼球切面','Inside the eye'),t('转一转，找找晶状体。','Turn to find the lens.'));
    root.add(specimen);
    const angles={front:Math.PI/2,section:.29,back:-Math.PI/2};
    for (const button of $('#eye-angles').children) {
      button.onclick=()=>turn(angles[button.dataset.angle]);
    }
    return {size:[6.5,5.2],pitch:.08,yaw:angles.section,update:()=>false};
  }
  s.position ??= 0;
  s.curvature ??= 0;
  s.myopia ??= false;
  s.glass ??= 'none';
  caption(t('晶状体对焦','Eye focus'),t('移动小树，调清倒像。','Bring the tree into focus.'));
  const axis=group(root,[.975,.375,0]);
  base(root,-2.235,10.22,2.47);
  post(axis,.91,-2.56,-.35,.89,.19);
  const track=group(axis,[-3.8,-1.961,0]);
  for (const sign of [-1,1]) {
    rod(track,brass,[-2.52,0,sign*.29],[2.06,0,sign*.29],.087);
    post(track,sign*2.037-.22,-.61,0,.63,.148);
  }
  rod(track,bronze,[-2.44,-.13,.337],[2.04,-.13,.337],.069);
  for (let i=0;i<=28;i++) {
    const x=-2.21+i*.144;
    rod(track,gold,[x,-.16,.401],[x,i%4?-.06:.023,.401],.014);
  }
  const carriage=group(axis);
  post(carriage,0,-1.92,0,.8);
  drum(carriage,brass,[0,-1.92,0],.514,.26);
  drum(carriage,gold,[0,-1.158,0],.671,.121);
  bolt(carriage,[0,-1.92,.534],.117);
  handle(carriage,[0,0,0],1.079);
  const object=target(carriage), showImage=projection(axis,$,t);
  const adjust=eyeball(axis), swing=spectacle(axis), illuminate=light(axis);
  const distance=$('#distance'), curvature=$('#curvature'), myopia=$('#myopia');
  let picked, arm=Number(s.glass!=='none'), lastGlass=s.glass, time=0;
  const glasses=[...$('#glasses').children];
  function sync() {
    distance.value=Math.round(100*s.position);
    curvature.value=Math.round(100*s.curvature);
    pressed(myopia,s.myopia);
    for (const b of glasses) pressed(b,b.dataset.glass===s.glass);
  }
  distance.oninput=()=>{ s.position=distance.value/100; };
  curvature.oninput=()=>{ s.curvature=curvature.value/100; };
  myopia.onclick=()=>{
    s.myopia=!s.myopia;
    s.position=s.curvature=0;
    s.glass='none';
    sync();
  };
  for (const b of glasses) b.onclick=()=>{ s.glass=b.dataset.glass; sync(); };
  watch(carriage,{
    start(){ picked=s.position; },
    move(dx){ s.position=clamp(picked+dx/(rail.far-rail.near)); sync(); },
  });
  sync();
  return {
    size:[11.45,5.95],pitch:.036,yaw:0,
    update(dt) {
      time+=dt;
      const goal=Number(s.glass!=='none');
      arm=reduced?goal:clamp(arm+Math.sign(goal-arm)*dt*2.95);
      if (goal) lastGlass=s.glass;
      swing(arm,lastGlass);
      const result=optics(s.position,s.curvature,s.myopia,arm>.91?lastGlass:'none');
      const near=s.position>=.5;
      object(near);
      carriage.position.x=-result.distance;
      adjust(result,s.curvature);
      showImage(near,result);
      illuminate(result,time);
      reading({clear:t('清晰','In focus'),front:t('焦点偏前','In front'),behind:t('焦点偏后','Behind')}[result.status]);
      return !reduced;
    },
  };
}
