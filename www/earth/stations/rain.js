import { T, tau, clamp, lerp, random, vec, group, mesh, paint, rock, fire, brass, bronze, oak, walnut,
  box, ball, disc, drum, rod, path, ring, band, bake, particles, pine, ripples, hitBox } from '../craft.js';

const shore=-2.64, sea=1.92;
function terrain(root) {
  const mass=group(root,[0,sea,0]);
  // A common height field keeps the trees, falling water and runnel on
  // the mountain as it is lifted. Two smaller peaks sit behind the summit.
  function profile(x,z) {
    const ridge=(cx,cz,w,d)=>Math.max(0,1-Math.abs(x-cx)/w-Math.abs(z-cz)/d);
    const h=Math.max(ridge(.29,-.09,2.88,3.12),ridge(1.39,-1,2.34,2.54)*.74,
      ridge(-.55,-1.01,2.28,2.37)*.69);
    return h*(1+.053*Math.sin(6*x-4*z)+.029*Math.sin(11*x+4*z));
  }
  const cols=48, rows=24;
  const geo=new T.PlaneGeometry(1,1,cols,rows), pos=geo.attributes.position, colors=[];
  const rand=random(359);
  for (let i=0;i<pos.count;i++) {
    const u=i%(cols+1),v=Math.floor(i/(cols+1));
    const x=lerp(shore,5,(u+(u && u<cols?rand()*.45:0))/cols), z=lerp(-1.8,1.8,v/rows);
    const h=profile(x,z);
    pos.setXYZ(i,x,h,z);
    const tint=h+rand()*.07;
    const shade = tint>.82 ? 0xfffef0 : tint>.68 ? 0x928b7e : tint>.58 ? 0x867865 :
      x>.42 ? (tint>.34?0xb07945:0xdfa953) : (tint>.35?0x557540:0x77a048);
    colors.push(...new T.Color(shade).multiplyScalar(.83+rand()*.27).toArray());
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const summit=hitBox(root,[.29,0,-.09],1.45,1.16,1.35);
  const targets=[summit,mesh(mass,geo,paint(0xffffff,{vertexColors:true,flatShading:true}))];
  for (const [z,offset] of [[1.8,0],[-1.76,-.02]]) {
    const edge=x=>profile(x,z);
    targets.push(
      band(mass,rock(0x9c6740),shore,5,-.01,x=>edge(x)*.7,z+offset,.05),
      band(mass,rock(0xe8b579),shore,5,x=>edge(x)*.7,x=>edge(x)*.83,z+offset,.05),
      band(mass,rock(0x78923e),shore,5,x=>edge(x)*.83,x=>edge(x)+.003,z+offset,.05));
  }
  const landmarks=[];
  for (const [x,z,h,tint] of [[-2.11,-1.23,.94,0],[-2.16,-.58,.61,2],[-1.65,-1.51,.89,1],[-2.34,.6,.59,1],
    [-2.23,1.25,.97,2],[-1.9,.81,.84,0],[-1.65,1.48,.65,0],[-.32,1.57,.65,1],[-.07,1.12,.52,0]]) {
    landmarks.push([pine(root,x,0,z,h,tint),profile(x,z)]);
  }
  // The near edge is a section through the water catchment.
  const stream=group(mass);
  const course=[];
  for (let i=0;i<=12;i++) {
    const z=.1+i*1.705/12, x=-.99-.082*Math.sin(i*.74);
    course.push([x,profile(x,z)+.024-.006*Math.max(0,i-10),z]);
  }
  const river=new T.CatmullRomCurve3(course.map(p=>vec(...p)));
  mesh(stream,new T.TubeGeometry(river,28,.061,9),0x44b8d1);
  const glints=particles(stream,9,0xd9ffff);
  return {profile, stream, targets, summit,
    lift(height) {
      mass.scale.y=height;
      summit.position.y=sea+height-.16;
      for (const [tree,h] of landmarks) tree.position.y=sea+h*height-.036;
    },
    runoff(distance) {
      for (let i=0;i<9;i++) {
        const p=river.getPoint((distance+i/9)%1);
        glints.put(i,p.x,p.y+.051,p.z,.046,.019,.052);
      }
      glints.draw();
    },
  };
}

// Cut the pool into the front of the model. Its water line stays between
// the flume bed and the inlet, even when the peak is all the way down.
const floor=1.08, sill=1.48, spill=3.94, millZ=2.06, paddleRadius=.627;
function mill(root) {
  const stone=rock(0xb6a286), posts=group(root);
  box(posts,stone,[1.545,1.37,2.01],.17,.76,.54,.034);
  box(posts,stone,[2.31,1.60,1.785],1.58,.76,.12,.03);
  box(posts,stone,[2.355,floor-.08,2.01],1.79,.16,.54,.028);
  for (let i=0;i<4;i++) {
    box(posts,stone,[3.12,1.73,.57+i*.36],.352,.59,.358,.023);
    box(posts,walnut,[3.12,2.035,.57+i*.36],.417,.078,.356,.015);
  }
  box(posts,stone,[3.12,1.26,2.01],.29,.38,.54,.025);
  box(posts,oak,[spill-.49,sill-.04,millZ],.98,.08,.49,.019);
  for (const z of [millZ-.215,millZ+.215]) box(posts,walnut,[spill-.49,sill+.043,z],.99,.135,.06,.017);
  for (const x of [3.38,4.07]) rod(posts,bronze,[x,.04,2.186],[3.72,.72,2.186],.082);
  bake(posts);
  const water=paint(0x4d899c,{roughness:.25});
  const pool=box(root,water,[2.31,0,2.016],1.4,1,.454,.024);
  const flume=box(root,water,[spill-.49,0,millZ],1,.12,.39,.021);
  const wheel=group(root,[3.72,.72,millZ]);
  for (const z of [-.126,.183]) {
    ring(wheel,walnut,[0,0,z],.556,.066);
    ring(wheel,brass,[0,0,z+.035],.539,.021);
  }
  for (let i=0;i<12;i++) {
    const a=group(wheel);
    a.rotation.z=i*tau/12;
    box(a,oak,[0,paddleRadius,0],.188,.074,.452,.022);
    if (i%2===0) box(a,walnut,[0,.304,.166],.073,.505,.055);
    disc(a,brass,[0,.563,.251],.03,.018);
  }
  disc(wheel,walnut,[0,0,.1],.184,.496);
  disc(wheel,brass,[0,0,.377],.14,.09);
  disc(wheel,bronze,[0,0,.43],.064,.037);
  bake(wheel);
  return {wheel,pool,flume};
}

function sunshine(root) {
  const sun=group(root,[-4.13,4.41,-1.18]);
  rod(root,brass,[-4.13,sea,-1.18],[-4.13,4.41,-1.18],.031);
  const spokes=group(sun);
  for (let i=0;i<12;i++) {
    const ray=group(spokes);
    ray.rotation.z=i*tau/12;
    drum(ray,brass,[0,.706,0],.093,.285,.021,7);
  }
  ring(sun,brass,[0,0,0],.506,.062);
  bake(spokes);
  const center=ball(sun,fire(0xffad19),[0,0,0],.488,.488,.246);
  return {
    target:hitBox(sun,[0,0,0],1.86,1.86,.43),
    spin(power,time) {
      spokes.rotation.z=time*.115;
      sun.scale.setScalar(.61+power*.48);
      center.material.emissiveIntensity=power*.93;
    },
  };
}

export function rain({root,$,t,showText,sound}) {
  const land=group(root);
  const rockLayers=[0,.32,.57,.76,1.28,1.49,sea];
  [0x765344,0xa37459,0xc7a579,0x986e54,0x635145,0xb49669].forEach((color,i)=>{
    const edge=k=>x=>rockLayers[k]+Math.sin(k*Math.PI/6)*(.103*Math.sin(1.9*x+k*.73)+.055*Math.sin(3.73*x-.932));
    band(land,rock(color),-5,5,edge(i),edge(i+1),1.794,3.58);
  });
  band(land,paint(0x406f7b,{roughness:.27}),-5,shore,.43,sea-.113);
  band(land,paint(0x76a7b1,{roughness:.22}),-5,shore,sea-.113,sea+.009,1.807,3.61);
  const foam=ripples(root,-5,shore,sea+.018,32);
  const rand=random(31);
  for (let i=0;i<23;i++) {
    const r=.1+rand()*.26;
    ball(land,[0xb27745,0xbe8e53,0xaf853d,0x947048][i%4],[3.2+rand()*1.63,sea,r*1.73-1.6+rand()*2.37],r,r*.84,r,true);
  }
  for (const x of [3.03,4.24]) {
    const c=group(land,[x,sea,-.84]);
    drum(c,0x849445,[0,.42,0],.086,.88,.073,10);
    ball(c,0x849445,[0,.859,0],.072,.096,.071);
    for (const s of [1,-1]) path(c,0x849445,[[0,.37,0],[.19*s,.47,0],[.227*s,.715+s*.13,0]],.062);
  }
  bake(land);
  const range=terrain(root);
  const sunlight=sunshine(root);
  const {wheel,pool,flume}=mill(root);
  const clouds=group(root);
  const cloud=paint(0xeef7ff,{roughness:.97});
  for (const [x,y,z,r] of [[-1,-.05,0,.42],[-.61,.09,-.1,.56],[-.14,.221,.013,.721],[.39,.125,-.1,.58],[.87,-.072,0,.415],
    [.36,-.118,.362,.474],[-.43,-.14,.456,.567],[-.826,-.116,.29,.31]]) {
    ball(clouds,cloud,[x,y,z],r*1.2,r*.947,r);
  }
  bake(clouds);
  const vapor=particles(root,72,0x9cced8);
  const rain=particles(root,146,paint(0x278fb6,{metalness:.06}));
  const racing=particles(root,45,0xc5f5ff);
  const jet=particles(root,32,0x4eafcd);
  const trails=group(root);
  for (const y of [2.73,3.02,3.29]) {
    const end=y===3.02 ? -2.36 : -2.62;
    path(trails,0x76abb2,[[-3.64,y-.17,.414],[-3.39,y-.124,.414],[end,y,.414]],.024);
    for (const s of [-1,1]) rod(trails,0x76abb2,[end-.13,y+s*.086,.414],[end,y,.414],.026);
  }
  bake(trails);
  const arrows=hitBox(trails,[-3,2.95,.414],1.57,1.22,.22);
  const seeds=Array.from({length:146},()=>[rand(),rand(),rand(),rand()]);
  const runoff=group(root);
  const route=[[-1.03,sea,1.805],[-.96,1.91,1.947],[-.57,1.89,1.96],[.41,1.86,1.96],
    [1.35,1.83,1.96],[1.68,1.81,1.96]];
  path(root,bronze,route.map(([x,y,z])=>[x,y-.047,z-.067]),.104);
  route.push([1.79,1.78,1.96],[1.84,sill,1.96]);
  path(runoff,0x2795b5,route,.076);
  const channel=new T.CatmullRomCurve3(route.map(([x,y,z])=>vec(x,y,z)));
  const heat=$('#heat'), wind=$('#breeze'), peak=$('#mountain');
  let height, sun, speed, intensity, cloudWater, storage, clock, travel, riverTravel, channelTravel;
  function controls() {
    sun=heat.value/100;
    speed=wind.value/100;
    const h=peak.value/100;
    intensity=sun*Math.sqrt(speed)*(.08+.92*h);
    height=.32+3*h;
    range.lift(height);
    clouds.position.set(-1.34,sea+1.24+2.21*h,.32);
  }
  for (const input of [heat,wind,peak]) {
    input.oninput=controls;
    input.onchange=()=>sound('water');
  }
  return {
    targets:[...range.targets,sunlight.target,arrows],
    overhead:true,
    span:7.86,
    footroom:98,
    reach:4.89,
    reset() {
      heat.value=80;
      wind.value=65;
      peak.value=70;
      controls();
      clock=travel=riverTravel=channelTravel=wheel.rotation.z=0;
      storage=cloudWater=intensity;
    },
    grab(part,point) {
      const input=part===sunlight.target ? heat : part===arrows ? wind : peak;
      if (input===wind && !trails.visible) return null;
      if (input===peak && part!==range.summit && root.worldToLocal(point).y<=sea+.01) return null;
      const from=input.value/100;
      sound('water');
      return {move(dx,dy) {
        input.value=100*clamp(from+(input===wind?dx:dy)/3.2,0,1);
        controls();
      }};
    },
    moving:reduced=>!reduced || Math.abs(cloudWater-intensity)>.001 || Math.abs(storage-intensity)>.002,
    update(dt,reduced) {
      cloudWater=lerp(cloudWater,intensity,1-Math.exp(-dt*2.6));
      storage=lerp(storage,cloudWater,1-Math.exp(-dt*.92));
      const amount=cloudWater<.007?0:cloudWater, flow=storage<.012?0:storage;
      if (!reduced) {
        clock+=dt;
        travel+=dt*(.16+.46*speed);
        riverTravel+=dt*(.36+amount);
        channelTravel+=dt*(.26+amount*.38);
        wheel.rotation.z-=dt*flow*tau*.74;
      }
      const size=Math.min(1.12,Math.sqrt(amount)*1.34);
      sunlight.spin(sun,clock);
      clouds.visible=size>.02;
      clouds.scale.setScalar(size);
      clouds.position.x=-1.33+Math.sin(clock*.853)*.072;
      cloud.color.set(0xfffaf1).lerp(new T.Color(0x849db9),amount*.82);
      trails.visible=speed>.015;
      trails.position.x=.17*Math.sin(travel*7);
      foam.position.x=.06*Math.sin(clock*1.9);
      let drops=0;
      for (let i=0;i<Math.round(sun*72);i++) {
        const [a,b,c,d]=seeds[i], u=(a+travel*(.75+d*.31))%1;
        const x=lerp(-4.83+b*1.38,-1.45+(b-.5)*1.48,u*u*Math.min(1,speed*4));
        const y=lerp(sea+.056,clouds.position.y-.128,u);
        const r=(.037+.046*c)*Math.sin(Math.PI*u);
        vapor.put(drops++,x+.098*Math.sin(u*13+c*6),y,.59+d*.861,r,r*1.55,r);
      }
      vapor.draw(drops);
      drops=0;
      for (let i=0;i<Math.round(amount*146);i++) {
        const [a,b,c,d]=seeds[i], u=(clock*(.9+.7*a)+c)%1;
        const x=clouds.position.x+(b-.57)*2.53*size+speed*.33*u;
        const z=.781+d*.92;
        const ground=sea+range.profile(x,z)*height;
        rain.put(drops++,x,lerp(clouds.position.y-.113,ground+.057,u),z,.023,.084+.042*a,.023,speed*.21);
      }
      rain.draw(drops);
      range.stream.visible=runoff.visible=amount>.02;
      range.runoff(riverTravel);
      pool.scale.y=sill-floor+.29*storage;
      pool.position.y=floor+pool.scale.y/2;
      flume.visible=flow>0;
      flume.scale.y=Math.min(1,flow*2.4);
      flume.position.y=sill+.06*flume.scale.y;
      for (let i=0;i<Math.round(amount*45);i++) {
        const p=channel.getPoint((seeds[i][0]+channelTravel)%1);
        racing.put(i,p.x,p.y+.028,p.z+.064,.058,.021,.024);
      }
      racing.draw(Math.round(amount*45));
      // The jet hits the upper right paddles, runs around the rim, then drops.
      const count=flow ? Math.min(32,Math.ceil(56*flow)):0;
      const impact=Math.PI*.28;
      for (let i=0;i<count;i++) {
        // Space drops independently of the changing number in flight.
        const u=(i*.618034+clock*.98)%1;
        const r=.042+seeds[i][2]*.029;
        const a=impact*clamp((u-.34)/.38,0,1);
        const fall=clamp(u/.34,0,1);
        const x=lerp(spill,wheel.position.x+paddleRadius*Math.cos(impact-a),fall);
        const y=lerp(flume.position.y,wheel.position.y+paddleRadius*Math.sin(impact-a),fall*fall)
          -8.7*Math.max(0,u-.72)**2;
        jet.put(i,x,y,millZ+(seeds[i][1]-.5)*.27,r,r*1.36,r);
      }
      jet.draw(count);
      showText('#rainfall',Math.round(amount*100)+'%');
      showText('#rpm',Math.round(flow*.74*60)+t(' 转/分',' rpm'));
    },
  };
}
