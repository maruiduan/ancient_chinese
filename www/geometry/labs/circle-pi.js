import { clamp, distance, pizza as interleave, polar, rolling, TAU } from '../geometry-core.js';
import { drawWheel, drawSectors } from '../paper.js';
import { formula, options, player, t } from '../ui.js';
import { sound } from '../audio.js';

export function roll({ stage, state:s, read, controls, hint, insight }) {
  s.d ??= 1.5;
  s.progress ??= 0;
  const diameter = options('diameter',{
    1:['d = 1','d = 1'], '1.5':['d = 1.5','d = 1.5'], '2.0':['d = 2','d = 2'],
  },s.d===2?'2.0':s.d,key => {
    s.d = Number(key);
    sound('snap');
    update();
  },'picks');
  const motion = player(stage,'roll',t('滚动','One turn'),t('滚一圈','Roll'),s.progress,n => {
    if (Math.floor(n*24)!==Math.floor(s.progress*24)) sound(n===1?'snap':'tick');
    s.progress = n;
    update();
  },3100);
  controls.append(diameter,motion.slider,motion.play);
  let previous, grab, pick;
  function update() {
    const { length,circumference } = rolling(s.d,s.progress);
    const key = [s.d,length.toFixed(2),s.progress===1].join();
    if (key===previous) return stage.draw();
    previous = key;
    read(formula('C = π × '+s.d+' ≈ '+circumference.toFixed(2)),t('滚过 ','Distance ')+length.toFixed(2));
    hint(t('沿尺子拖动轮子','Drag the wheel'));
    insight(s.progress===1 ?
      t('白点又落地了！轮子滚过的距离是直径的 π 倍，π 约等于 3.14159。','The white stud is back on the track. One turn measures π diameters. π is about 3.14159.') :
      t('红带记录轮子滚过的距离。换一个直径，看看滚一圈有多远。','The ribbon measures how much rim has touched the track. Change the diameter and compare one full turn.'),
      t('给自行车轮做个记号。数一数它转了几圈，就能知道骑了多远。','Mark your bike wheel. Count its turns to find out how far you rode.'));
    stage.draw();
  }
  stage.build = b => {
    const { T,root,group,box,rod,ring,cylinder,mesh,wood,brass,bronze,finish,stamp } = b;
    const red = finish('#ce3020','lacquer'), walnut = wood('#814023');
    const oak = wood('#d29249'), ink = finish('#482819','ink');
    const start = -Math.PI/2, end = -start;
    const chassis = group(root), wheel = group(chassis);
    wheel.name = 'wheel';
    b.ground.position.y = -.392;
    // Dimensions here are in diameters. The entire instrument is scaled by
    // d so both the tire and the ruler always share the same physical unit.
    function rim(mat,r,tube,z=0) {
      const hoop = ring(wheel,mat,0,0,z,r,tube,96);
      hoop.rotation.x = 0;
    }
    function hub(mat,r,z,depth) {
      const obj = cylinder(wheel,mat,0,0,z,r,depth,r,56);
      obj.rotation.x = Math.PI/2;
      return obj;
    }
    const profile = [[.365,-.061],[.37,-.079],[.44,-.079],[.466,-.053],[.466,.053],
      [.44,.079],[.37,.079],[.365,.061],[.365,-.061]];
    const woodRim = mesh(wheel,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96),oak);
    woodRim.rotation.x = Math.PI/2;
    rim(red,.463,.037);
    for (const sign of [-1,1]) {
      rim(brass,.445,.011,.076*sign);
      rim(brass,.368,.012,.073*sign);
      rim(walnut,.396,.005,.08*sign);
    }
    for (let i=0; i<12; i++) {
      const spoke = group(wheel);
      spoke.rotation.z = i*TAU/12;
      cylinder(spoke,i%2?oak:walnut,0,.231,0,.024,.29,.04,16);
      cylinder(spoke,brass,0,.34,0,.033,.052,.027,16);
      cylinder(spoke,brass,0,.136,0,.039,.024,.043,16);
      const rivet = cylinder(spoke,brass,0,.418,.083,.014,.016);
      rivet.rotation.x = Math.PI/2;
    }
    hub(walnut,.128,0,.192);
    rim(brass,.111,.018,.089);
    hub(brass,.091,.104,.065);
    hub(finish('#305b77','lacquer'),.068,.141,.032);
    hub(brass,.037,.16,.025);
    box(wheel,bronze,.046,.011,.006,0,0,.173).rotation.z = .43;
    const marker = hub(red,.042,.092,.027);
    marker.position.y = -.43;
    const dot = hub('#fff7da',.025,.11,.012);
    dot.position.y = -.43;
    dot.name = 'rim-marker';
    // Two rails, chamfered bed, painted ribbon and an inclined brass scale.
    b.panel(chassis,walnut,4.16,1.08,-.383,.14,.11,.034);
    b.panel(chassis,brass,4.1,1.045,-.257,.036,.095,.009);
    b.panel(chassis,oak,4.08,1.02,-.225,.079,.088,.021);
    b.panel(chassis,walnut,4.05,.41,-.16,.117,.058,.02);
    for (const z of [-.145,.145]) rod(chassis,brass,[-1.99,-.022,z],[1.99,-.022,z],.026);
    const ruler = group(chassis,0,-.076,.347);
    ruler.rotation.x = .36;
    b.panel(ruler,brass,4.04,.35,-.05,.05,.04,.01);
    const divisions = [];
    for (let i=0; i<=62; i++) {
      const x = start+i/20, depth = i%20===0 ? .135 : i%10===0 ? .093 : i%2===0 ? .065 : .034;
      divisions.push([i%20===0 ? .012 : .006,.005,depth,x,.002,-.163+depth/2]);
      if (i%20===0) stamp(ruler,i ? i/20+'d' : '0',x,.008,.062,.247);
    }
    b.marks(ruler,ink,divisions);
    box(ruler,red,.019,.008,.337,end,.006,0);
    stamp(ruler,'πd',end+.193,.01,.009,.219,'#922714');
    for (const side of [-1,1]) {
      b.screw(ruler,side*1.932,.003,.018,.045);
      b.screw(chassis,side*1.91,-.143,-.348,.05);
    }
    const plate = group(chassis,end-.12,-.277,.557);
    plate.rotation.x = -.25;
    box(plate,red,.89,.189,.04);
    stamp(plate,'3.14159d',0,0,.024,.17,'#fff4cb').rotation.x = 0;
    const ribbon = group(chassis,start,0,0);
    ribbon.name = 'ribbon';
    box(ribbon,finish('#ad3217','ink'),1,.024,.226,.5,-.013,0);
    box(ribbon,finish('#fb5428','ink'),1,.01,.176,.5,0,0);
    for (const z of [-.079,.079]) box(ribbon,finish('#ffd976','ink'),1,.008,.011,.5,.009,z);
    const rulerD = group(chassis,0,1.153,0);
    for (const sign of [-1,1]) {
      rod(rulerD,ink,[sign*.5,0,0],[sign*.11,0,0],.006);
      rod(rulerD,ink,[sign*.5,-.038,0],[sign*.5,.038,0],.007);
    }
    stamp(rulerD,'d',0,.01,0,.236).rotation.x = 0;
    const wheelPlane = new T.Plane(new T.Vector3(0,0,1),0);
    pick = p => {
      const ray = b.aim(p);
      const hit = ray.ray.intersectPlane(wheelPlane,new T.Vector3());
      if (!hit || (wheel.worldToLocal(hit).length()>.57 && !ray.intersectObject(wheel,true).length)) return 0;
      return b.project([s.d*Math.PI,0,0])[0]-b.project([0,0,0])[0];
    };
    return (w,h) => {
      const { length,angle } = rolling(s.d,s.progress);
      chassis.scale.setScalar(s.d);
      b.ground.position.y = -.385*s.d;
      const zoom = 4.52+(2-s.d)*.46;
      b.view(zoom*s.d,2.55*s.d,w/h<1.2 ? .54 : .39,w/h<1.2 ? -.47 : -.24,[0,.326*s.d,0]);
      wheel.position.set(start+length/s.d,.5,0);
      wheel.rotation.z = -angle;
      rulerD.position.x = wheel.position.x;
      ribbon.visible = length>0;
      ribbon.scale.x = length/s.d;
    };
  };
  stage.paper = (c,w,h) => {
    const { axle, radius, span } = drawWheel(c,w,h,s);
    pick = p => distance(p,axle)<=radius+6 ? span : 0;
  };
  function move([x]) {
    motion.set(clamp(grab.progress+(x-grab.x)/grab.span,0,1));
  }
  stage.drag(p => {
    const span = pick(p);
    if (!span) return false;
    motion.stop();
    grab = { x:p[0],progress:s.progress,span };
  },move,(p,cancelled) => {
    if (!cancelled) move(p);
    grab = null;
  });
  update();
}

export function pizza({ stage, state:s, controls, read, hint, insight }) {
  s.slices ??= 12;
  s.progress ??= 0;
  const choices = Object.fromEntries([4,8,12,16,24].map(n=>[n,[n+' 块',String(n)]]));
  const slices = options('wedges',choices,s.slices,key => {
    s.slices = +key;
    sound('snap');
    update();
  },'picks');
  const motion = player(stage,'interleave',t('拼成长方形','Rearrange'),t('拼一拼','Fit slices'),s.progress,n => {
    if (n===1 && s.progress!==1) sound('clack');
    s.progress = n;
    update();
  },2450,true);
  controls.append(slices,motion.slider,motion.play);
  let last;
  function update() {
    const key = [s.slices,s.progress===1].join();
    if (key===last) return stage.draw();
    last = key;
    read(formula(t('圆面积 = πr²','Area = πr²')),s.slices+t(' 块',' slices')+' · πr × r');
    hint(t('拖动滑块拼扇形','Slide to fit slices'));
    insight(s.progress===1 ?
      t(s.slices+' 块拼好了。切得越细，边越平，长接近 πr，高接近 r。',s.slices+' slices fit! Thinner slices make straighter edges, approaching πr across and r high.') :
      t('让两排尖角错开。上面一排弯边加起来正好是半圈，长为 πr。','Nest the tips of the two rows. The upper arcs add up to exactly half a circle, of length πr.'),
      t('两张披萨哪张够大家吃？量一量半径，就能比一比大小。','Which pizza will feed more friends? Measure the radius to compare their sizes.'));
    stage.draw();
  }
  stage.build = b => {
    const { root,group,slab,brass,wood,finish,stamp,rod } = b;
    const r = 1.85, ink = finish('#543422','ink');
    b.board(root,9.38,6.56,'#e0cba5');
    const pie = group(root), guides = group(root), radial = group(root);
    let count, pieces;
    function measure(x,z,length,text,vertical) {
      const rule = group(guides,x,.049,z);
      if (vertical) rule.rotation.y = Math.PI/2;
      for (const end of [-length/2,length/2]) {
        rod(rule,ink,[end,0,-.114],[end,0,.114],.017);
        rod(rule,ink,[end,0,0],[Math.sign(end)*.31,0,0],.014);
      }
      if (vertical) stamp(guides,text,x,.075,z,.51);
      else stamp(rule,text,0,.03,0,.51);
    }
    measure(0,1.81,r*Math.PI,'πr',false);
    measure(3.75,0,r,'r',true);
    rod(radial,ink,[0,.34,0],[0,.34,-r],.025);
    stamp(radial,'r',.23,.36,-r/2,.5);
    b.cylinder(radial,brass,0,.34,0,.105,.075);
    function build() {
      count = s.slices;
      b.clear(pie);
      const half = Math.PI/count;
      const points = [[0,0],...Array.from({length:25},(_,i)=>polar(r,half*(i/12-1)))];
      pieces = Array.from({length:count},(_,i)=>{
        const piece = group(pie);
        piece.name = 'sector-'+i;
        const mat = wood(i%2 ? '#ca4a2d' : '#f4ad34');
        slab(piece,mat,points,.239,0,.024,.003);
        const arc = Array.from({length:17},(_,j)=>{
          const [x,z] = polar(r-.123,half*(j/8-1)*.85);
          return [x,.24,z];
        });
        b.tube(piece,finish('#ffe1a1'),arc,.02);
        return piece;
      });
    }
    return () => {
      if (count!==s.slices) build();
      b.view(10.4,7.23,1.06,-.055);
      const { wedges } = interleave(count,r,s.progress);
      const raised = clamp(Math.min(s.progress/.1,(.75-s.progress)/.15),0,1);
      pieces.forEach((piece,i) => {
        const { tip:[x,z],angle } = wedges[i];
        piece.position.set(x,.021+raised*(i%2 ? .55 : .11),z);
        piece.rotation.y = -angle;
      });
      guides.visible = s.progress>=.94;
      radial.visible = s.progress===0;
    };
  };
  stage.paper = (c,w,h) => drawSectors(c,w,h,s);
  stage.tap(() => motion.play.click());
  update();
}
