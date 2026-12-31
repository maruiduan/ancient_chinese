// Approximate layer boundaries and phenomena (the diagram stops in the exosphere).
// https://science.nasa.gov/earth/earth-atmosphere/earths-atmosphere-a-multi-layered-cake/
// https://www.nasa.gov/image-article/earths-atmospheric-layers-3/
// https://spaceplace.nasa.gov/whats-in-the-atmosphere/
// https://www.weather.gov/upperair/factsheet
// https://www.nasa.gov/reference/international-space-station/
const bounds=[0,12,50,85,600,1000];
const layers=[
  ['对流层','Troposphere','#bfdfdf','大多数天气出现在这里','Most weather is here'],
  ['平流层','Stratosphere','#85bed3','臭氧吸收紫外线','Ozone absorbs UV rays'],
  ['中间层','Mesosphere','#396182','流星常在这里划过','Meteors streak by'],
  ['热层','Thermosphere','#203e59','极光常出现在这里','Auroras shine here'],
  ['外逸层','Exosphere','#13253d','气体粒子很少相撞','Gas particles rarely meet'],
];

// Geometric altitude (km) and temperature (K), sampled from U.S. Standard
// Atmosphere 1976, NASA tables A-6-1 through A-6-3. Interpolate between rows.
// https://ntrs.nasa.gov/api/citations/20070022273/downloads/20070022273.pdf#page=536
// Include lapse-rate transitions, converted to geometric altitude.
// https://www.eoas.ubc.ca/books/Practical_Meteorology/mse3/Ch01-Atmos.pdf
const samples=[
  [0,288.15],[10,223.252],[11.02,216.65],[20.06,216.65],[30,226.509],[32.16,228.65],
  [35,236.513],[45,264.164],[47.35,270.65],[51.41,270.65],[55,260.771],
  [70,219.585],[71.8,214.65],[75,208.399],[85,188.893],[86,186.87],[90,186.87],[95,188.42],
  [100,195.08],[120,360],[140,559.63],[160,696.29],[180,790.07],
  [200,854.56],[300,976.01],[400,995.83],[500,999.24],[600,999.85],
  [800,999.99],[1000,1000],
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Give each layer the same space on the ruler, especially the first 12 km.
export function skySample(position) {
  const p=clamp(position,0,5), index=Math.min(4,Math.floor(p));
  const km=bounds[index]+(p-index)*(bounds[index+1]-bounds[index]);
  const row=samples.findIndex(([height])=>height>=km);
  const [a,t]=samples[Math.max(0,row-1)], [b,u]=samples[row];
  const celsius=t+(u-t)*(km-a)/(b-a || 1)-273.15;
  return {km,index,celsius};
}
function shape(c,d,color,edge,width=1) {
  const p=new Path2D(d);
  if (color) { c.fillStyle=color; c.fill(p); }
  if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(p); }
}
function disc(c,x,y,r,color) {
  c.beginPath(); c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=color; c.fill();
}
function line(c,x,y,u,v,color,width=1) {
  c.strokeStyle=color; c.lineWidth=width;
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
}
function stamp(c,x,y,s,paint,angle=0) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s);
  paint(c);
  c.restore();
}

function probe(c) {
  const ink='#603326';
  shape(c,'M-6 1L-14 13V21L-6 17H6L14 21V13L6 1Z','#ce5136',ink,1.6);
  shape(c,'M-5 14H5L7 20H-7Z','#455663',ink,1.2);
  shape(c,'M0 -24Q-14 -11 -7 15H7Q14 -11 0 -24Z','#fcf5de',ink,1.6);
  shape(c,'M0 -23Q12 -11 6 14H1Q7 -10 0 -23Z','#bbc8c5');
  shape(c,'M-7.5 -12Q-5 -19 0 -24Q5 -19 7.5 -12Z','#cd4e33',ink,1.4);
  shape(c,'M-8 8H8L7 12H-7Z','#c04a32');
  disc(c,0,-3,5.7,ink); disc(c,0,-3,4.5,'#deb46f');
  disc(c,0,-3,3.4,'#316989'); disc(c,-1.2,-4,1.2,'#edffff');
}

function balloon(c) {
  shape(c,'M-7 4L1 17L6 4M1 17L3 24',null,'#634728',1.4);
  shape(c,'M-2 7C-23 -4 -16 -26 0 -26C17 -26 21 -4 2 7L3 10H-3Z','#f6d88f','#825125',1.25);
  shape(c,'M0 -25C15 -20 11 -5 1 6C18 -4 16 -25 0 -25Z','#d58e49');
  shape(c,'M-9 -12Q-9 -19 -2 -21',null,'#fffae7',3);
  shape(c,'M-3 18H6V25H-3Z','#fef9e6','#5f4936',1.3);
  shape(c,'M0 19H4V22H0Z','#b04c31');
}

function satellite(c) {
  line(c,-25,0,25,0,'#f5db9e',4);
  for (const s of [-1,1]) {
    c.save(); c.scale(s,1);
    shape(c,'M16 -10H59V10H16Z','#376599','#dce6dc',1.6);
    for (let x=22;x<59;x+=6) line(c,x,-10,x,10,'#aecdda',.8);
    line(c,16,0,59,0,'#abc4dd',.8);
    c.restore();
  }
  shape(c,'M-10 -12L-6 -16H8L11 -11V10L6 13H-8L-10 10Z','#dfab57','#ffdc90',1.6);
  shape(c,'M-10 -11H6V10H-10Z','#ffdf94');
  shape(c,'M-8 -7H-1V7H-8Z M2 -7H6V7H2Z','#936137');
  shape(c,'M-11 13Q0 6 11 13L1 22Z','#e8eadc','#869bac');
  shape(c,'M-11 13L1 22L11 13Q0 19 -11 13Z','#93a6ae');
  disc(c,1,22,2,'#f2d287');
}

function station(c) {
  line(c,-51,0,51,0,'#c6d5df',5);
  for (const s of [-1,1]) {
    c.save(); c.scale(s,1);
    for (const x of [25,36,51,62]) {
      line(c,x,-18,x,18,'#edcf8b',9);
      for (const y of [-17,-10,5,12]) line(c,x,y,x,y+5,'#98523a',7);
    }
    line(c,7,0,14,0,'#8fa7bc',9);
    line(c,11,-10,11,10,'#ecf1e4',5);
    c.restore();
  }
  line(c,0,-15,0,17,'#b3c0ca',9);
  line(c,-2,-13,-2,14,'#fafbee',4);
  for (const y of [-10,4,11]) line(c,-5,y,4,y,'#678395',2);
}

function meteor(c) {
  shape(c,'M-50 8Q-66 0 -52 -6L72 0Z','#dc7744');
  shape(c,'M-49 6Q-61 1 -50 -5L47 0Z','#f6bc52');
  shape(c,'M-50 4Q-58 0 -49 -4L16 0Z','#fff7d6');
  shape(c,'M-41 -10L-30 -9M-16 8L7 7M51 -4H74',null,'#f6db92',1.7);
  disc(c,-50,0,5,'#fffbe1');
}

function jet(c) {
  shape(c,'M-42 -18L-29 -15L-20 -5H26L37 -1Q49 5 30 6H-24L-39 1Z','#f9f9ec','#3c6075',1.5);
  shape(c,'M-42 -18L-30 -15L-22 -5H-39Z M-38 1H40Q36 6 26 6H-24Z','#b15036');
  shape(c,'M-5 3H14L-10 21H-22Z M27 -4H31L37 -1H27Z','#587586','#3c6075');
  for (let x=-19;x<=20;x+=5) disc(c,x,-1,1.3,'#355066');
}

function cloud(c) {
  shape(c,'M-49 12Q-57 0 -39 -1Q-32 -16 -17 -10Q-6 -36 16 -19Q25 -17 25 -7Q40 -11 44 2Q57 4 50 12Z','#fffdf1');
  shape(c,'M-48 12Q-26 6 -15 9Q3 0 14 6Q23 4 30 9L50 12Z','#d7e4dc');
}
function mountain(c) {
  shape(c,'M-105 0L-64 -24L-47 -28L-35 -41L-24 -40L-5 -63L3 -66L28 -35L37 -38L71 -13L97 0Z','#698a96');
  shape(c,'M-5 -63L3 -66L28 -35L45 -24L5 -38L19 -22L44 0H-35L-9 -35L-39 -26Z','#476673');
  shape(c,'M-35 -41L-24 -40L-5 -63L3 -66L28 -35L13 -43L7 -41L-2 -55L-19 -34L-23 -37L-37 -31Z','#fbfbef');
  shape(c,'M-59 -22L-42 -21L-39 -25L-26 -29L-35 -21L-16 -26L-39 -10Z M21 -20L43 -24L55 -14Z','#82a09e');
}

function peaks(c,w,base,unit,start,time) {
  const range=w-start, scale=Math.min(unit/90,range/190);
  for (let x=start+70*scale;x<w+90*scale;x+=140*scale) {
    stamp(c,x,base,scale*(.8+.2*Math.sin(x)),mountain);
  }
  for (let k=0;k<3;k++) {
    const y=base+2+k*5;
    c.fillStyle=['#80a386','#577d6c','#325850'][k];
    c.beginPath(); c.moveTo(0,base+40);
    for (let x=0;x<=w+8;x+=8) c.lineTo(x,y+4*Math.sin(x*.025+k*3)+1.5*Math.sin(x*.06-1.2*k));
    c.lineTo(w+8,base+40); c.fill();
  }
  for (let x=17;x<w;x+=7) {
    const top=base+5+4*Math.sin(x*.07)+5*Math.sin(x*.79);
    c.beginPath(); c.moveTo(x,top); c.lineTo(x-4,top+13); c.lineTo(x+5,top+13); c.fill();
  }
  stamp(c,start+range*.27+3*Math.sin(time*.24),base-.55*unit,Math.min(range/190,unit/64),cloud);
  if (range>260) stamp(c,start+range*.86,base-.44*unit,unit/52,cloud);
  if (range>420) stamp(c,start+range*.43,base-.72*unit,unit/80,cloud);
  stamp(c,start+range*.65,base-.72*unit,Math.min(range/215,unit/62),jet,-.09);
}

// Fine vertical strokes keep the folds of the aurora distinct at phone scale.
function aurora(c,start,w,y,unit,time) {
  for (let x=start;x<w;x+=2) {
    const p=(x-start)/(w-start);
    const fold=Math.sin(p*19+time*.45)+.4*Math.sin(p*47-time*.25);
    const base=y-unit*(.14+.058*fold);
    const h=unit*(.30+.12*fold+.06*Math.sin(p*131));
    line(c,x,base,x+5,base-h,'#75bdc0a0',1.5);
    line(c,x,base,x+2,base-h*.46,'#73d8aa',1.7);
    line(c,x,base,x+1,base-h*.16,'#b3e594',1.7);
  }
}

function scenery(c,w,h,base,unit,start,time,plotStart) {
  const span=plotStart-start, at=i=>base-i*unit;
  for (let i=0;i<5;i++) {
    c.fillStyle=layers[i][2];
    c.fillRect(0,i===4?0:at(i+1),w,i===4?at(4)+1:i===0?unit+h-base:unit+1);
  }
  if (plotStart===start) return;
  for (let j=0;j<span*.16;j++) {
    const x=start+span*(.5+.49*Math.sin(4.1*j)), y=5+(at(2)-12)*((j*.381966)%1);
    disc(c,x,y,j%9===0?1.5:.7,'#e8f3f0bd');
  }
  const scale=Math.min(unit/63,span/170);
  stamp(c,start+span*.45,at(4.56),scale*1.15,satellite,-.18);
  aurora(c,start+span*.03,start+span*.77,at(3),unit,time);
  stamp(c,start+span*.64,at(3.60),scale*.85,station,.09);
  stamp(c,start+span*.48,at(2.52),scale,meteor,-.32);
  if (span>360) stamp(c,start+span*.76,at(2.36),scale*.52,meteor,-.32);
  stamp(c,start+span*.48,at(1.49)+.04*unit*Math.sin(time),scale,balloon,.08*Math.sin(time*.75));
  // High, thin clouds just below the tropopause.
  if (span>280) for (let i=0;i<4;i++) {
    const x=start+span*[.1,.14,.66,.71][i];
    line(c,x,at(.93-i*.05),x+span*.13,at(.93-i*.05),'#ffffed9c',3);
  }
  peaks(c,plotStart,base,unit,start,time);
}

function text(c,str,x,y,size,color,maxWidth=300) {
  c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle=color;
  c.font='600 '+size+'px "Noto Sans CJK SC","PingFang SC","Lucca Han",sans-serif';
  c.fillText(str,x,y,maxWidth);
}
function labels(c,track,base,unit,index,t) {
  for (let i=0;i<5;i++) {
    const y=base-unit*(i+.5), active=i===index;
    const ink=active || i<2?'#173543':'#fff9eb';
    const center=(track-20)/2, height=Math.min(unit-4,51);
    if (active) {
      c.beginPath(); c.roundRect(7,y-height/2,2*center-14,height,9);
      c.fillStyle='#fff0c5'; c.fill();
      c.lineWidth=1.4; c.strokeStyle='#c48039'; c.stroke();
    }
    const size=clamp(Math.min(unit*.3,track/8),14,19);
    text(c,t(layers[i][0],layers[i][1]),center,y-height*.20,size,ink,2*center-24);
    text(c,(i===4?'600+':bounds[i]+'–'+bounds[i+1])+' km',center,y+height*.21,
      clamp(size*.76,11,14),ink);
  }
}

function thermalPlot(c,left,right,base,unit,p,t) {
  // Horizontal displacement shows warmer vs cooler, compressing the very
  // high temperatures aloft to keep the cooler layers legible.
  const x=temp=>left+12+(right-left-24)*(.44+Math.asinh(temp/18)/8.4);
  const y=level=>base-level*unit;
  c.fillStyle='#fff6e6';
  c.beginPath(); c.roundRect(left,y(5)-24,right-left,unit*5+48,10); c.fill();
  const cold='#215f83', hot='#a53b26';
  for (let i=0;i<=5;i++) line(c,left+2,y(i),right-2,y(i),'#dbccb5');
  line(c,x(0),y(0),x(0),y(5),'#95816c');
  text(c,t('冷','Cold'),left+23,y(5)-14,12,cold);
  text(c,t('热','Hot'),right-23,y(5)-14,12,hot);
  text(c,'0 °C',x(0),y(0)+14,11,'#5b4933');
  let last=x(skySample(0).celsius);
  for (let k=1;k<=300;k++) {
    const temp=skySample(k/60).celsius, next=x(temp);
    line(c,last,y((k-1)/60),next,y(k/60),temp<0?cold:hot,2.7);
    last=next;
  }
  const temp=skySample(p).celsius;
  line(c,left+1,y(p),right-1,y(p),'#805735',1.4);
  disc(c,x(temp),y(p),7,'#52351b');
  disc(c,x(temp),y(p),5,'#ffce61');
}

export const exhibit={
  id:'air',flat:true,title:['大气分层','Atmosphere'],
  hint:['点流星，看看它在哪层。','Tap the meteor. Which layer?'],
  guide:[
    '依次点云朵、流星和空间站，看看火箭飞多高。切到测温，看看气温一路都在下降吗？平流层里的臭氧吸收紫外线，使上部变暖。热层里的粒子运动很快，却稀少到很难把热量传给物体。每层画得一样高，实际厚度差别很大。分界会变，外逸层还延伸到图外。温度是美国标准大气（1976）的近似值，曲线横向只表示冷暖，高温段做了压缩。',
    'Tap a cloud, a meteor and the space station in turn. Watch the rocket climb. Switch to temperature. Does it always get colder as you climb? Ozone absorbs ultraviolet light, warming the upper stratosphere. In the thermosphere, particles move fast but are too sparse to transfer much heat. Each layer gets equal space here. Their real thicknesses differ, boundaries shift and the exosphere continues beyond the picture. Temperatures approximate the 1976 U.S. Standard Atmosphere. Right means warmer, with high temperatures compressed.',
  ],
  readings:'<span><b id="air-height"></b></span><span class="warm"><b id="air-result"></b></span>',
  controls:`<button class="green" id="air-play"></button>
    <label><span data-en="Altitude">高度</span><input id="air-altitude" type="range" min="0" max="1000"></label>
    <button id="air-thermo"></button>`,
  build({$,showText,t,sound,announce}) {
    const slider=$('#air-altitude'), launch=$('#air-play'), thermo=$('#air-thermo');
    let p,playing,plot,time,unit,base,track,margin,lastLayer;
    function set(next) {
      p=clamp(next,0,5);
      slider.value=Math.round(p*200);
      if (p===5) playing=false;
    }
    slider.oninput=()=>{ playing=false; set(+slider.value/200); };
    launch.onclick=()=>{
      if (p>=5) set(0);
      playing=!playing;
      sound();
    };
    thermo.onclick=()=>{
      plot=!plot;
      sound('clink');
    };
    return {
      reset() {
        time=0; playing=plot=false; lastLayer=-1; set(5/12);
      },
      grab(x,y) {
        playing=false;
        const offset=Math.abs(x-track-margin)<28 && Math.abs(y-(base-p*unit))<26 ? y-(base-p*unit) : 0;
        const move=(x,y)=>set((base-y+offset)/unit);
        return {move,tap:move,end(cancelled){if (!cancelled) sound();}};
      },
      moving() { return playing; },
      draw(c,w,h,dt,reduced) {
        if (!reduced) time+=dt;
        if (playing) set(p+dt*.35);
        const {km,index,celsius}=skySample(p);
        const layer=layers[index];
        const label=t(layer[0],layer[1]), height=+(km.toFixed(km<85?1:0))+' km';
        const fact=index===3 && km>300?t('空间站在这层绕地球','Space stations orbit here'):t(layer[3],layer[4]);
        const result=plot?Math.round(celsius)+' °C':fact;
        showText('#air-height',height); showText('#air-result',result);
        showText('#air-play',playing?t('暂停','Pause'):p===5?t('再飞','Again'):t('升空','Fly'));
        showText('#air-thermo',plot?t('看天空','Sky'):t('测温','Temp'));
        const value=label+' · '+height+' · '+result;
        if (slider.getAttribute('aria-valuetext')!==value) slider.setAttribute('aria-valuetext',value);
        if (thermo.ariaPressed!==String(plot)) thermo.ariaPressed=String(plot);
        if (index!==lastLayer) {
          if (lastLayer!==-1) announce(value);
          lastLayer=index;
        }
        margin=Math.min(24,w*.019);
        c.translate(margin,0);
        const width=w-margin*2;
        base=h-28; unit=(h-56)/5;
        track=clamp(width*.24,t(115,146),215);
        const start=track+22, plotStart=plot ? (width>650?width*.60:start) : width;
        c.beginPath(); c.roundRect(0,0,width,h,13); c.clip();
        scenery(c,width,h,base,unit,start,time,plotStart);
        labels(c,track,base,unit,index,t);
        line(c,track,base,track,base-5*unit,'#344956',4);
        line(c,track,base,track,base-5*unit,'#efd298',2);
        for (let k=0;k<=5;k++) line(c,track-9,base-unit*k,track+9,base-unit*k,'#ffe4a8',3);
        const y=base-p*unit;
        if (plot) thermalPlot(c,plotStart,width-7,base,unit,p,t);
        stamp(c,track,y,1,probe);
      },
    };
  },
};
