// NOAA, What causes tides? M / d³ gives a solar/lunar ratio of about 0.46.
// https://oceanservice.noaa.gov/education/tutorial_tides/media/supp_tide02.html
// https://oceanservice.noaa.gov/facts/springtide.html
// NASA, Tides (two bulges, rotating observer and limits of equilibrium tides)
// https://science.nasa.gov/moon/tides/
const pi=Math.PI, turn=2*pi, solar=.46;

// Equatorial section of an ideal ocean with both bodies in the equatorial plane.
// https://courses.seas.harvard.edu/climate/eli/Courses/EPS131/Sources/more/Tides/equilibrium-tides.pdf
// The variable part of 3 cos²(delta) - 1 is proportional to cos(2 delta).
// Combine the two harmonics BEFORE finding the extremes at this lunar angle.
// All angles in radians, increasing counterclockwise from the Sun (on the left).
export function tideAt(moon,coast) {
  const x=Math.cos(2*moon)+solar, y=Math.sin(2*moon);
  const range=Math.hypot(x,y)/(1+solar); // fraction of maximum spring range
  const axis=Math.atan2(y,x)/2;
  const level=angle=>range*Math.cos(2*(angle-axis));
  return {range,level,height:level(coast),rising:Math.sin(2*(coast-axis))<0};
}

const ink='#293d43', paper='#fff9e7', vermilion='#b6402a';
const shapes=new Map();
function path(c,d,fill,stroke,width=1) {
  if (!shapes.has(d)) shapes.set(d,new Path2D(d));
  const shape=shapes.get(d);
  if (fill) { c.fillStyle=fill; c.fill(shape); }
  if (stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(shape); }
}
function disc(c,x,y,r,fill,stroke,width=1) {
  c.beginPath();
  c.arc(x,y,r,0,turn);
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(); }
}
function lighthouse(c,small=false) {
  path(c,'M-10 0L-6 -42H6L10 0Z',paper,ink,1.6);
  path(c,'M-8 -22L-7 -34H7L8 -22Z M-9 -6L-8 -15H8L9 -6Z',vermilion);
  path(c,'M3 -41L5 0H9L5 -41Z','#36302f40');
  path(c,'M-10 -40H10L7 -36H-7Z M-6 -50H6V-41H-6Z',ink,ink,1.5);
  path(c,'M-4 -49H3V-43H-4Z','#ffc450');
  path(c,'M-8 -51L0 -57L8 -51Z',vermilion,ink,1.4);
  if (!small) {
    path(c,'M0 -59v3 M-9 -40v-5h18v5 M-2 0v-6h4v6 M0 -26v-4 M0 -17v-2',null,ink,1.5);
    path(c,'M-4 -48H-2V-45H-4Z',paper);
  }
}

function globe(c,coast) {
  c.save();
  c.rotate(pi-coast);
  disc(c,0,0,39,'#2c7798',ink,1.7);
  c.clip();
  // Land and polar ice, seen from above the North Pole.
  path(c,'M-33 -36L-28 -23L-22 -25L-15 -18L-17 -12L-22 -14L-24 -6L-21 -8L-18 -4L-25 0L-26 6L-32 9L-20 7L-17 12L-21 15L-15 21L-9 18L-6 21L-8 25L-4 25L5 13L10 14L12 7L17 11L18 16L23 11L27 13L31 9L27 6L30 3L40 7L42 47H-48V-40Z','#8caf72');
  path(c,'M-20 -40L-14 -25L-11 -29L-8 -20L-4 -22L0 -18L6 -14L8 -7L16 -10L17 -7L22 -10L19 -14L25 -12L32 -24L31 -13L39 -16L46 -34Z','#9eb86e');
  path(c,'M-42 -20L-28 -16L-31 -5L-42 1Z M-7 43L-18 34L-10 28L0 33L5 29L17 33L14 44Z','#cfb97c');
  path(c,'M-9 -9L0 -13L5 -8L10 -8L10 1L4 6L-2 5L-7 10L-11 6L-13 0Z M5 -18L14 -25L19 -20L15 -15L8 -13Z','#eff9ea');
  path(c,'M-25 -22q8 2 14 8 M-32 -20l5 2 M-24 12q4 6 11 9 M11 26q7 1 14 -4 M22 -12q6 -3 9 -10',null,'#f8fff0af',2.4);
  c.restore();

  // A matching red tower marks the shore we are watching.
  c.save();
  c.rotate(pi*1.5-coast);
  c.translate(0,-35);
  c.scale(.54,.54);
  path(c,'M-19 2L-10 -3H11L17 3Z','#85553b',ink,2);
  lighthouse(c,true);
  c.restore();
}

function orbit(c,view,moon,coast,tide) {
  const {x,y,r,sunX}=view;
  c.save();
  c.translate(x,y);
  c.scale(r/100,r/100);
  const sx=(sunX-x)*100/r;
  c.setLineDash([5,4]);
  disc(c,0,0,100,null,'#6b756b',1.3);
  c.setLineDash([]);
  c.save();
  c.translate(sx,0);
  c.beginPath();
  c.moveTo(37,0); c.lineTo(-sx,0);
  c.strokeStyle='#b28030'; c.lineWidth=1.5; c.stroke();
  for (let i=0;i<16;i++) {
    path(c,i%2?'M32 0H39':'M32 0H46',null,'#c17b26',2.8);
    c.rotate(turn/16);
  }
  disc(c,0,0,27,'#f2ab32','#ae671f',1.6);
  path(c,'M-20 -8Q-14 -23 4 -21M14 -17L17 -14',null,'#ffda78',4);
  c.restore();
  c.save();
  c.rotate(-moon);
  path(c,'M-100 0H80',null,'#516064',1.6);
  c.restore();

  // The water outline and the tide post sample exactly the same function.
  c.beginPath();
  for (let i=0;i<=160;i++) {
    const a=i/160*turn;
    const radius=59+11.7*tide.level(a);
    c.lineTo(-radius*Math.cos(a),radius*Math.sin(a));
  }
  c.fillStyle='#81ccce'; c.fill();
  c.strokeStyle='#216b80'; c.lineWidth=1.9; c.stroke();
  c.save();
  c.clip();
  c.strokeStyle='#e7ffef'; c.lineWidth=5; c.stroke();
  c.setLineDash([4,4]);
  disc(c,0,0,59,null,'#236e78',1);
  c.restore();
  globe(c,coast);

  // Both the Moon and the two arrows sit on the draggable orbital track.
  const mx=-100*Math.cos(moon), my=100*Math.sin(moon);
  c.save();
  c.translate(mx,my);
  disc(c,0,0,19.6,paper,'#93432d',2);
  disc(c,0,0,16,'#e7e2d3','#6d6456',1.2);
  for (const [u,v,d] of [[-6,-6,4.2],[4,-9,1.7],[-10,3,2.5],[2,6,4.6],[10,-1,3]]) {
    disc(c,u,v,d,'#b5b2a8');
    disc(c,u+.7,v+.7,d*.8,'#c8c6bb');
  }
  path(c,'M0 -16A16 16 0 0 1 0 16Z','#27384496');
  c.rotate(-moon);
  path(c,'M-2 25L5 34L10 24M-2 -25L5 -34L10 -24',null,'#943c26',3.2);
  c.restore();
  c.restore();
}

// A small coastal section. Use the same drawing units for the level, hull,
// gauge and high/low markers so their alignment survives screen resizing.
function coastland(c) {
  path(c,'M0 0H360V180H0Z','#daebe6');
  path(c,'M0 63L24 56L53 66L101 57L118 59L140 52L175 65L204 69L222 62L238 63L276 50L302 56L332 41L360 51V180H0Z','#aac3b7');
  path(c,'M0 73L71 69L102 59L138 69L165 74L198 76L223 70L246 72L279 65L302 66L331 53L360 56V180H0Z','#78988e');
  path(c,'M112 34q1 -6 9 -6q4 -10 16 -5q12 -19 28 0q13 -2 15 6l10 4Z M276 23q3 -5 12 -5q8 -17 22 -3q16 -2 19 7Z','#fffdf3');
  path(c,'M98 17q5 -3 9 3q2 -7 8 -6 M119 10q4 -1 7 3q1 -4 6 -4 M265 37q6 -2 10 4q2 -6 7 -6',null,'#44585c',1.5);
  path(c,'M0 60L21 53L45 59L64 61L83 60L90 64L98 66L105 85L100 90L115 113L113 122L128 128L138 158L0 157Z','#ac835a');
  path(c,'M0 84L23 91L49 87L77 95L98 83L86 105L64 114L38 104L19 113L0 107Z M84 76L91 83L93 91L86 85Z','#836547');
  path(c,'M0 113L21 118L26 109L46 113L51 119L78 117L99 100L113 119L105 125L120 123L132 140L154 153L0 177Z','#695a48');
  path(c,'M0 61L24 52L49 57L83 59L97 65L91 70L73 70L61 77L42 67L29 71L0 66Z','#687e48');
  path(c,'M0 58L22 52L42 60L74 57L87 60L67 62L51 66L26 62L10 64Z','#98a653');
  path(c,'M0 74L19 78L24 88 M39 74L52 85L61 84L72 90 M31 97L44 95 M98 112L84 119 M73 73L80 80',null,'#ddad75',2);
  path(c,'M4 61L8 48H5L14 29L22 47H19L27 62Z M28 61L36 38L42 54H40L45 61Z','#315d4e');
  c.save();
  c.translate(68,60);
  c.scale(.89,.89);
  lighthouse(c);
  c.restore();
  path(c,'M29 60V49L36 40H54V60Z','#f2d9a5',ink);
  path(c,'M26 50L35 40H53L59 50H41L35 44L30 50Z',vermilion,ink);
  path(c,'M33 60V52H37V60M45 52H50V56H45Z',ink);
}

function cutter(c) {
  path(c,'M-27 -14L3 -54L29 -12M-25 -21H-20V-32H-10V-21M5 -17V-32H21V-18',null,ink,1.2);
  path(c,'M-8 -21V-39H14L18 -21Z',paper,ink,1.5);
  path(c,'M-10 -38H16M3 -39V-55',null,ink,2.4);
  path(c,'M4 -55L20 -51L4 -47Z',vermilion);
  path(c,'M-5 -35H1V-29H-5Z M5 -35H12L13 -29H5Z','#345968');
  path(c,'M-35 -18Q4 -15 40 -22L27 -2L18 2H-25Z','#253f4b',ink,1.8);
  path(c,'M-34 -17Q4 -14 38 -21L35 -16Q2 -10 -32 -13Z','#f6dfb6');
  path(c,'M-28 -6L29 -8L23 0H-24Z','#c65234');
  disc(c,-15,-18,6,vermilion,paper,1.5);
  disc(c,-15,-18,2.7,ink);
  for (const x of [1,11,21]) disc(c,x,-12,1.4,paper);
}

function harbor(c,pane,tide) {
  const {x,y,w,h}=pane;
  c.save();
  c.translate(x,y);
  c.beginPath();
  c.roundRect(0,0,w,h,11);
  c.clip();
  c.scale(w/360,h/180);
  coastland(c);
  const level=112-36*tide.height;
  c.save();
  c.translate(199,level);
  cutter(c);
  c.restore();
  // The hull floats at the top of the water. At low tide more rock appears.
  c.fillStyle='#367e8c'; c.fillRect(0,level,360,180-level);
  c.fillStyle='#55a4aa'; c.fillRect(0,level,360,8);
  c.fillStyle='#286476'; c.fillRect(0,level+24,360,180-level-24);
  for (let i=0;i<62;i++) {
    c.fillStyle=i%2?'#a2d8cc8c':'#1e586e96';
    c.fillRect((i*179.3+i*i*.68)%360,level+3+(i*13.1)%100,4+i*17%23,1.4);
  }
  c.save();
  c.translate(199,level);
  path(c,'M-43 0H43M-35 4H-7M4 5H31M-50 8H-35M34 10H39',null,'#e1f8e8',1.8);
  path(c,'M-20 8H22M-24 12H15M-14 17H20M-12 22H4',null,'#183e50ac',2.3);
  c.restore();

  // The gold bracket marks this Moon position's upper and lower limits.
  path(c,'M289 61L297 56L305 61V171H289Z','#9c6a3e',ink,1.3);
  path(c,'M292 63H302V161H292Z',paper);
  c.fillStyle=vermilion;
  for (let i=0;i<13;i++) c.fillRect(292,68+i*7.2,i%2 ? 6 : 10,3.6);
  c.save();
  c.translate(310,112-36*tide.range);
  for (let i=0;i<2;i++) {
    path(c,'M0 0H20V6 M-3 0L3 -3V3Z',paper,ink,4);
    path(c,'M0 0H20V6 M-3 0L3 -3V3Z','#ffdfa5','#ffdfa5',1.8);
    c.translate(0,72*tide.range);
    c.scale(1,-1);
  }
  c.restore();
  c.beginPath();
  c.moveTo(330,112-36*tide.range+3);
  c.lineTo(330,112+36*tide.range-3);
  c.lineWidth=3.8; c.strokeStyle=ink; c.stroke();
  c.lineWidth=1.8; c.strokeStyle='#ffdfa5'; c.stroke();
  c.translate(288,level);
  path(c,'M0 0L-12 -7H-21V7H-12Z',vermilion,paper,1.6);
  c.restore();
}

function layout(w,h) {
  const stacked=w<h*1.8;
  const space=stacked?w:w*.48, height=stacked?h*.55:h;
  const r=Math.min(space*.247,height*.395);
  // Keep the harbor near its 2:1 drawing proportions on tablets too.
  const available=h*(stacked ? .43 : .92);
  const pw=Math.min(stacked ? w*.95 : w*.48,available*2.3);
  const ph=Math.min(available,pw/1.65);
  const pane={x:w*(stacked ? .5 : .74)-pw/2,y:h*(stacked ? .775 : .5)-ph/2,w:pw,h:ph};
  return {x:space*.615,y:height/2,r,sunX:space*.145,pane};
}

export const exhibit={
  id:'tides', title:['海洋潮汐','Tides'], flat:true,
  hint:['拖月球，看小船升降。','Drag the Moon. Watch the boat.'],
  guide:[
    '让地球转一圈，数数灯塔旁的船升起几次。月球对地球各处的引力不同，海水在朝向和背向月球的两侧隆起。太阳也能引起潮汐，作用约是月球的 46%。新月、满月时两者叠加，上弦、下弦时部分抵消。金色括号标出高潮和低潮的高度差，模型里最大的潮差算作 100%。图中从上方看，月球向阳的一半是亮的。按钮上的月相是从地球看见的。这里夸大了起伏，转地球时固定月球，忽略了海岸、海底形状和潮水涨落的延迟。真实潮时和潮高要查当地潮汐表。',
    'Spin Earth once. How many times does the boat rise? The Moon pulls unevenly on Earth, making the ocean bulge on both the near and far sides. The Sun’s tide-raising effect is about 46% as strong. The effects reinforce each other at new and full moons and partly cancel at quarter moons. The gold bracket marks the range between high and low water. The largest range in this model counts as 100%. We look down on a half-lit Moon. The buttons name its phases as seen from Earth. We exaggerate the bulges and hold the Moon still as Earth spins. Coastlines, seabed shape and tidal lag matter in real life. Check local tide tables for actual times and heights.',
  ],
  readings:`<span><b id="tides-kind"></b></span>
    <span><span data-en="Range">潮差</span><b id="tides-range"></b></span>
    <span class="warm"><b id="tides-height"></b></span>`,
  controls:`<div class="strength" role="group" aria-label="月相" data-label="Moon phase">
      <button id="tides-new" data-en="New">新月</button>
      <button id="tides-quarter" data-en="Quarter">上弦</button>
      <button id="tides-full" data-en="Full">满月</button>
    </div><button class="green" id="tides-spin"></button>`,
  build({$,t,showText,sound,announce}) {
    const spin=$('#tides-spin');
    const phases=[$('#tides-new'),$('#tides-quarter'),$('#tides-full')];
    let view,moon,coast,spinning;
    function report() {
      const tide=tideAt(moon,coast);
      const kind=tide.range>.99?t('大潮','Spring'):tide.range<.39?t('小潮','Neap'):t('中等','Between');
      const height=Math.abs(tide.height)>.98*tide.range
        ? (tide.height>0?t('高潮','High'):t('低潮','Low'))
        : (tide.rising?t('涨潮','Rising'):t('落潮','Falling'));
      const range=Math.round(tide.range*100)+'%';
      showText('#tides-range',range);
      showText('#tides-kind',kind);
      showText('#tides-height',height);
      showText('#tides-spin',spinning?t('暂停','Pause'):t('转地球','Spin'));
      phases.forEach((b,i)=>{
        const pressed=String(moon===i*pi/2);
        if (b.ariaPressed!==pressed) b.ariaPressed=pressed;
      });
      return {tide,kind,height,range};
    }
    function speak() {
      const {kind,height,range}=report();
      announce(kind+t('，潮差 ',', range ')+range+t('，',', ')+height);
    }
    phases.forEach((button,i)=>{
      button.onclick=()=>{
        moon=i*pi/2;
        sound('water');
        speak();
      };
    });
    spin.onclick=()=>{ spinning=!spinning; sound(); speak(); };
    return {
      reset() { spinning=false; moon=coast=pi; },
      moving() { return spinning; },
      draw(c,w,h,dt) {
        if (spinning) coast=(coast+turn*dt/12)%turn;
        view=layout(w,h);
        const {tide}=report();
        orbit(c,view,moon,coast,tide);
        harbor(c,view.pane,tide);
      },
      grab(x,y) {
        if (!view) return;
        const {pane}=view;
        if (x>=pane.x && x<=pane.x+pane.w && y>=pane.y && y<=pane.y+pane.h) {
          return {tap:spin.onclick};
        }
        const angle=(a,b)=>Math.atan2(b-view.y,view.x-a);
        const distance=Math.hypot(x-view.x,y-view.y);
        const earth=distance<view.r*.72;
        if (distance>view.r+Math.max(26,view.r*.3)) return;
        spinning=false;
        const start=coast-angle(x,y);
        function move(a,b) {
          if (Math.hypot(a-view.x,b-view.y)<5) return;
          const value=(angle(a,b)+turn)%turn;
          if (earth) coast=value+start;
          else {
            const nearest=Math.round(value/(pi/2))*pi/2;
            moon=Math.abs(value-nearest)<.095?nearest%turn:value;
          }
        }
        sound('water');
        return {move,tap() { if (earth) coast+=pi/2; else move(x,y); },end(cancelled) { if (!cancelled) speak(); }};
      },
    };
  },
};
