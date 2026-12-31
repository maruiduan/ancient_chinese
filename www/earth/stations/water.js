import { tau, lerp, random, group, paint, rock, brass, bronze, oak, walnut, enamel, front,
  box, ball, disc, drum, rod, path, band, bake, particles, pine, hitBox, contact } from '../craft.js';
import { aquifer, wellX, cloudX, ground, initialRain } from './aquifer.js';

// USGS: groundwater fills the spaces between grains, a pumping well can
// draw the water table below its intake. See aquifer.js for the flow model.
// https://www.usgs.gov/water-science-school/science/groundwater-wells
// https://www.usgs.gov/water-science-school/science/groundwater-storage-and-water-cycle

const hill=x=>ground+.48*Math.exp(-(((x+3.4)/1.5)**2));
function countryside(root) {
  const fixed=group(root), rand=random(711);
  const clay=x=>.37+.066*Math.sin(x*1.5)+.045*Math.cos(x*2.9);
  const soil=x=>hill(x)-.48+.042*Math.cos(x*2.7);
  const seam=x=>.19+.04*Math.sin(x*1.5+.3);
  band(fixed,rock(0x735345),-5,5,0,seam);
  band(fixed,rock(0xa57559),-5,5,seam,clay);
  band(fixed,rock(0x895432),-5,5,soil,x=>hill(x)-.16);
  band(fixed,rock(0x678e42),-5,5,x=>hill(x)-.16,hill);
  // The gravel stays in place as the area between the grains fills or drains.
  for (let j=0;j<14;j++) {
    for (let x=-4.87;x<4.87;x+=.11+.17*rand()) {
      const y=lerp(clay(x),soil(x),(j+.3+.4*rand())/14), s=.026+rand()**2*.091;
      ball(fixed,[0xa28668,0xd8b585,0xb39776,0xf0ca8f,0x89745c][Math.floor(rand()*5)],
        [x,y,front],s,.74*s,.36*s,true).rotation.z=.9*(rand()-.5);
    }
  }
  for (const x of [-4.2,-3.33,-.29,4.47]) {
    for (const s of [-1,1]) {
      const y=hill(x);
      path(fixed,walnut,[[x,y,front],[x+.06*s,y-.21,front],[x+.19*s,y-.29,front],
        [x+.26*s,y-.465,front]],.022);
    }
  }
  for (const [x,z,h,c] of [[-4.29,-.86,1.9,0],[-4.65,.37,1.22,2],[-3.61,-.49,1.33,1],
    [-.24,-1.21,1.56,2],[.28,-.58,1.16,0],[4.39,-.9,1.49,0],[4.63,.19,1.01,1]]) {
    pine(fixed,x,hill(x)-.08,z,h,c);
  }
  for (let i=0;i<36;i++) {
    const x=i<18 ? rand()*3.8-4.7 : rand()*1.65+3.04, z=.2+1.25*rand();
    const size=.08+rand()*.14;
    ball(fixed,i%2?0x557626:0x909835,[x,hill(x)+.04,z],size,size*.98,size,true);
    if (i%3===0) ball(fixed,i%2?0xffbf25:0xf8f6cf,[x+.04,hill(x)+size+.085,z],.066,.068,.07,true);
  }
  for (let i=0;i<9;i++) {
    const x=-2+i*.74;
    box(fixed,oak,[x,hill(x)+.27,-.84],.116,.69,.12,.018);
    if (i<8) for (const y of [.175,.422]) {
      box(fixed,walnut,[x+.37,hill(x+.37)+y,-.91],.765,.095,.07,.012).rotation.z=
        Math.atan2(hill(x+.74)-hill(x),.74);
    }
  }
  bake(fixed);
  // Fit the sloping water table to every column of the flow calculation.
  let table;
  const line=x=>table?.level(x)??1.54;
  const wet=band(root,rock(0x277e9b),-5,5,clay,line,front,2*front,50);
  const dry=band(root,rock(0xd2a366),-5,5,line,soil,front,2*front,50);
  const edge=band(root,0x8edff3,-5,5,x=>line(x)-.036,x=>line(x)+.036,front+.044,.034,50);
  return model=>{
    table=model;
    for (const layer of [wet,dry,edge]) layer.reshape();
  };
}

function shower(root) {
  const sky=group(root,[cloudX,5.36,.3]), rand=random(82);
  const vapor=paint(0xc3d0d4,{roughness:.92});
  for (const [x,y,z,r] of [[-1.33,-.07,.02,.47],[-.91,.12,-.09,.65],[-.19,.26,-.18,.87],
    [.51,.17,.06,.73],[1.23,.03,-.08,.56],[-.49,-.17,.55,.53],[.14,-.11,.64,.54],[1,-.16,.36,.47]]) {
    ball(sky,vapor,[x,y,z],r*1.1,r*.85,r);
  }
  bake(sky);
  const target=hitBox(sky,[0,0,0],3.93,1.82,1.68);
  const rain=particles(root,90,0x14759b), seep=particles(root,42,0x2d9ec5);
  const seeds=Array.from({length:90},()=>[rand(),rand(),rand()]);
  return {
    target,
    update(table,amount,clock) {
      vapor.color.setRGB(.93-amount*.67,.96-amount*.58,1-amount*.49);
      sky.scale.setScalar(.83+.19*amount);
      let count=Math.round(90*amount);
      for (let i=0;i<count;i++) {
        const [a,b,c]=seeds[i], f=(clock*(.94+b*.38)+c)%1;
        const x=cloudX+(a-.5)*3.13*sky.scale.x;
        rain.put(i,x,lerp(5.11,hill(x)+.03,f),b*1.4,.034,.079+.062*b,.034);
      }
      rain.draw(count);
      count=Math.round(42*table.soaking);
      for (let i=0;i<count;i++) {
        const [a,b,c]=seeds[i], f=(clock*.64+c)%1;
        const x=cloudX+(a-.5)*2.94+.08*Math.sin(f*12+b*7);
        seep.put(i,x,lerp(hill(x),table.level(x),f),front+.05,.044,.076,.026);
      }
      seep.draw(count);
    },
  };
}

function pump(root) {
  const cast=paint(0xab341c,{roughness:.41,metalness:.17});
  const apparatus=group(root,[wellX,ground,1.39]), fixed=group(apparatus);
  contact(fixed,[.05,.021,0],1.68,1.13);
  drum(fixed,rock(0xb69468),[0,.076,0],.67,.15,.63,16);
  drum(fixed,cast,[0,.186,0],.48,.085,.46);
  for (let i=0;i<6;i++) {
    const a=tau*i/6;
    drum(fixed,brass,[.397*Math.cos(a),.242,.397*Math.sin(a)],.05,.05,.05,6);
  }
  drum(fixed,cast,[0,.39,0],.355,.36,.201);
  drum(fixed,cast,[0,1.02,0],.202,1,.202);
  drum(fixed,cast,[0,1.425,0],.295,.6,.272);
  drum(fixed,cast,[0,1.765,0],.328,.126,.173);
  for (const [h,r] of [[.55,.234],[1.135,.326],[1.7,.327],[1.863,.138]]) {
    drum(fixed,brass,[0,h,0],r,.075);
  }
  disc(fixed,bronze,[0,1.42,.29],.153,.032);
  disc(fixed,brass,[0,1.42,.314],.104,.025);
  // Curved cast-iron spout and copper lip.
  path(fixed,cast,[[-.16,1.41,0],[-.68,1.365,0],[-1.04,1.32,0],[-1.14,1.158,0]],.124);
  drum(fixed,brass,[-1.144,1.135,0],.159,.098);
  for (const z of [-.105,.105]) {
    rod(fixed,cast,[.23,1.56,z],[.507,2.127,z],.102,.079);
    rod(fixed,cast,[.193,1.24,z],[.512,2.09,z],.101,.077);
  }
  const arm=group(apparatus,[.51,2.13,0]);
  path(arm,cast,[[-.535,0,0],[.11,0,0],[.91,-.16,0],[1.25,-.26,0]],.09);
  rod(arm,walnut,[1.17,-.24,0],[1.99,-.41,0],.125,.156);
  for (const [x,y] of [[1.17,-.24],[1.97,-.4]]) {
    rod(arm,brass,[x,y,0],[x+.086,y-.017,0],.159);
  }
  for (const x of [0,-.526]) {
    disc(arm,cast,[x,0,0],.145,.315);
    disc(arm,brass,[x,0,.18],.092,.085);
    disc(arm,bronze,[x,0,.23],.036,.028);
  }
  bake(arm);
  const piston=drum(apparatus,brass,[0,1.84,0],.055,.67);
  const target=hitBox(apparatus,[.63,1.53,0],4.07,2.15,.96);
  // Tapered oak bucket with staves, hoops and carrying handle.
  const pail=group(fixed,[-1.144,.017,0]);
  contact(pail,[.05,.002,0],1.25,.96);
  drum(pail,walnut,[0,.302,0],.353,.573,.421,16);
  for (let i=0;i<16;i++) {
    const stave=group(pail);
    stave.rotation.y=i*tau/16;
    box(stave,i%3?oak:walnut,[0,.305,.388],.161,.599,.046,.014).rotation.x=.122;
  }
  for (const [y,r] of [[.127,.409],[.5,.454]]) drum(pail,bronze,[0,y,0],r,.059,r,16);
  path(pail,bronze,[[-.454,.47,.013],[-.311,.7,-.508],[0,.755,-.61],[.311,.7,-.508],[.454,.47,.013]],.024);
  rod(pail,walnut,[-.16,.745,-.596],[.16,.745,-.596],.054);
  bake(fixed);
  const water=paint(0x369abc,{roughness:.27});
  const surface=drum(apparatus,water,[-1.144,.624,0],.395,.025);
  const stream=drum(apparatus,water,[-1.144,.86,0],.061,.512,.091);
  const drops=particles(apparatus,16,0xc8f4ff);
  return {
    target,
    update(active,time,reduced,filled) {
      arm.rotation.z=active ? (reduced ? -.3 : Math.sin(time*6)*.35) : .276;
      piston.position.y=1.801-.526*Math.sin(arm.rotation.z);
      surface.visible=filled;
      stream.visible=active;
      const n=active?16:0;
      for (let i=0;i<n;i++) {
        const u=(i*.611+time*3)%1;
        const a=8.5*i;
        if (i<6) drops.put(i,-1.144+.026*Math.sin(a),1.086-.454*u,.062,.022,.065,.026);
        else drops.put(i,-1.144+u*.257*Math.cos(a),.606+.575*u*(1-u),u*.25*Math.sin(a),.027,.041,.027);
      }
      drops.draw(n);
    },
  };
}

function well(root) {
  const fixed=group(root);
  const ruler=wellX+.61;
  box(fixed,walnut,[ruler,1.75,front+.04],.277,2.56,.086,.027);
  box(fixed,enamel,[ruler,1.75,front+.09],.207,2.51,.024);
  for (let i=0;i<=20;i++) {
    const major=i%4===0;
    box(fixed,major?0xb33114:bronze,[ruler-(major?0:.05),ground-i/8,front+.109],
      major ? .19 : .102,major ? .051 : .024,.015);
  }
  bake(fixed);
  const pipe=group(root,[wellX,ground+.08,front+.09]);
  drum(pipe,bronze,[0,-.5,0],.189,1);
  box(pipe,0x354d52,[0,-.5,.151],.224,1,.104,.017);
  const rising=box(pipe,0x339dc6,[0,-.5,.213],.154,1,.025);
  const inlet=group(root,[wellX,0,front+.116]);
  drum(inlet,brass,[0,.124,0],.271,.092);
  drum(inlet,bronze,[0,.026,0],.229,.141);
  drum(inlet,brass,[0,-.064,0],.252,.064);
  for (let i=-2;i<=2;i++) {
    box(inlet,brass,[i*.064,.024,.215],.024,.131,.04);
  }
  // Double arrow on the depth adjustment knob.
  disc(inlet,bronze,[0,.039,.262],.262,.079);
  disc(inlet,brass,[0,.039,.321],.224,.05);
  const painted=paint(0x137265), dry=paint(0xb52819);
  const button=disc(inlet,painted,[0,.039,.368],.18,.051);
  for (const side of [-1,1]) {
    for (const dx of [-.078,.078]) rod(inlet,enamel,[dx,.039+.049*side,.404],[0,.039+.119*side,.404],.026);
  }
  const target=hitBox(root,[wellX+.14,1.695,front+.202],1.49,2.7,.666);
  const flow=particles(root,26,0xcdf8ff);
  return {
    target,
    update(table,height,pumping,time) {
      pipe.scale.y=ground+.08-height;
      inlet.position.y=height;
      rising.visible=pumping;
      button.material=table.level()>height?painted:dry;
      const n=pumping?26:0;
      for (let i=0;i<n;i++) {
        const f=(time*.83+i/13)%1;
        if (i<13) {
          flow.put(i,wellX,lerp(height+.1,ground+.08,f),front+.322,.041,.055,.023);
        } else {
          const x=wellX+(i%2?1:-1)*lerp(1.94,.14,f);
          const y=lerp(Math.max(.5,table.level(x)-.27),height,f);
          flow.put(i,x,Math.min(y,table.level(x)-.067),front+.069,.069,.038,.034);
        }
      }
      flow.draw(n);
    },
  };
}

function water({root,$,showText,t,sound,announce}) {
  const landscape=countryside(root), rain=shower(root), machine=pump(root), shaft=well(root);
  const depth=$('#water-depth'), rainDial=$('#water-rain'), start=$('#water-pump');
  let table, pumping, filled, stoppedDry, clock;
  const intake=()=>ground-depth.value/20;
  const wet=()=>table.level()>intake();
  function toggle() {
    if (!wet() && !pumping) {
      sound('clink');
      announce(t('井太浅了，点井深条的右端。','Too shallow. Tap the right end of the well depth bar.'));
      return;
    }
    pumping=!pumping;
    stoppedDry=false;
    if (pumping) filled=true;
    sound(pumping?'water':'clink');
    announce(pumping?t('开始抽水，看看水面。','Pumping. Watch the water table.'):t('停泵了。','Pump off.'));
  }
  start.onclick=toggle;
  depth.onchange=()=>sound('clink');
  rainDial.onchange=()=>sound('water');
  return {
    targets:[shaft.target,machine.target,rain.target],
    span:8.18,
    reach:4.65,
    reset() {
      table=aquifer();
      landscape(table);
      pumping=filled=stoppedDry=false;
      clock=0;
      depth.value=42;
      rainDial.value=initialRain*100;
    },
    grab(part) {
      if (part===machine.target) {
        let used=false;
        return {tap:toggle,move() { if (!used) toggle(); used=true; }};
      }
      const sky=part===rain.target;
      const input=sky?rainDial:depth, from=Number(input.value);
      sound(sky?'water':'clink');
      return {
        move(dx,dy) { input.value=from-dy*(sky?52:20); },
        tap() { input.value=sky ? (from>0?0:100) : (from<40?46:20); },
      };
    },
    moving(reduced) {
      const amount=rainDial.value/100;
      return pumping || !table.settled(amount) || (!reduced && amount>0);
    },
    update(dt,reduced) {
      if (!reduced) clock+=dt;
      const amount=rainDial.value/100;
      // Once balanced, keep animating the shower without rebuilding the
      // gravel section or advancing the diffusion solver every frame.
      if (pumping || !table.settled(amount)) {
        const wasPumping=pumping;
        pumping=table.advance(dt,amount,pumping,intake());
        if (wasPumping && !pumping) {
          stoppedDry=true;
          announce(t('管口够不到水，泵停了。','The pump stopped. Water is out of reach.'));
          sound('clink');
        }
        landscape(table);
      }
      rain.update(table,amount,clock);
      machine.update(pumping,clock,reduced,filled);
      shaft.update(table,intake(),pumping,clock);
      const metres=(depth.value/10).toFixed(1)+' m';
      const tooShallow=!wet();
      const action=stoppedDry?t('再抽','Retry'):t('抽水','Pump');
      showText('#water-well',metres);
      showText('#water-table',((ground-table.level())*2).toFixed(1)+' m');
      showText('#water-pump',pumping?t('停泵','Stop'):tooShallow?t('太浅','Dry'):action);
      if (start.disabled!==tooShallow) start.disabled=tooShallow;
      if (start.ariaPressed!==String(pumping)) {
        start.ariaPressed=String(pumping);
        start.className=pumping?'red':'green';
      }
      if (depth.getAttribute('aria-valuetext')!==metres) depth.setAttribute('aria-valuetext',metres);
    },
  };
}

export const exhibit={
  id:'water',title:['地下水','Wells'],
  hint:['点红泵抽水，点井管换深浅。','Tap the pump, then the pipe.'],
  guide:[
    '雨水有一部分会往下渗。蓝色表示沙粒和石子之间的空隙里充满了水，蓝色上沿就是地下水面。点红泵，看看井边的水面怎样凹下去。水面降到管口时，泵就停了。等一等，周围的水会流过来。再点井管换成浅井，试试还能不能抽到水。两个深度都从井口地面往下量。模型放大了水泵、沙粒和石子，加快了渗流。深度和雨量是示意值。',
    'Some rain seeps into the ground. Blue marks water filling the gaps between grains. Its upper edge is the water table. Tap the pump and watch the dip form around the well. Pumping stops when water falls to the intake. Wait for water to flow back in. Tap the pipe to try a shallower well. Both depths are measured from the ground at the well. The gravel and pump are enlarged, time is sped up, and depths and rainfall are illustrative.',
  ],
  readings:`<span><svg><use href="#drop"/></svg><span data-en="Water at">水面深</span><b id="water-table"></b></span>
    <span class="warm"><span data-en="Well">井深</span><b id="water-well"></b></span>`,
  controls:`<label><span><svg><use href="#cloud"/></svg><span data-en="Rain">雨量</span></span><input id="water-rain" type="range" min="0" max="100"></label>
    <label><span data-en="Well depth">井深</span><input id="water-depth" type="range" min="10" max="48"></label>
    <button id="water-pump" class="green"></button>`,
  build:water,
};
