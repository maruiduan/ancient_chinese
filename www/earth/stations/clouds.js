// Warm cumulus over level ground. Colorado State's rule of thumb for the
// lifting condensation level (LCL) uses the surface temperature/dew point
// spread. Below the LCL they fall by about 10 and 2 °C per km respectively.
// https://reef.atmos.colostate.edu/~rogers/at350/notes/Lecture_VerticalStability.pdf
// Approximate the variable saturated lapse rate by 6 °C/km. Condensation
// on small airborne particles releases heat. All settings stay above 0 °C.
// https://courses.ems.psu.edu/meteo3/book/export/html/2022
// https://www.weather.gov/media/zhu/ZHU_Training_Page/clouds/cloud_ams_presentation/Clouds.pdf
export function risingAir(height, dewPoint) {
  const base = 125*(25-dewPoint);
  const temperature = 25 - Math.min(height,base)*.010 - Math.max(0,height-base)*.006;
  return {base,temperature,cloud:height>=base};
}

const tau = 2*Math.PI;
const ink = '#244554', cream = '#fff8e5', brass = '#dca456', brown = '#704022';

function oval(c,x,y,rx,ry,fill,stroke,width=1) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,tau);
  c.fillStyle=fill;
  c.fill();
  if (stroke) {
    c.strokeStyle=stroke;
    c.lineWidth=width;
    c.stroke();
  }
}

function path(c,points,fill,stroke,width=1) {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  if (fill) {
    c.fillStyle=fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle=stroke;
    c.lineWidth=width;
    c.stroke();
  }
}

function pine(c,x,y,h) {
  path(c,[[x,y],[x,y-.52*h]],null,brown,h*.075);
  for (let i=0;i<3;i++) {
    const r=h*(.23-.042*i), b=y-h*(.1+.2*i);
    path(c,[[x-r,b],[x,b-.5*h],[x+r,b]],['#284f43','#437256','#608962'][i]);
    path(c,[[x,b-.5*h],[x+r,b],[x,b]],'#183e313d');
  }
}

// Stevenson screen on legs and a windsock at the shore.
function weatherPost(c,x,y,s) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  path(c,[[-38,1],[51,1],[72,5],[0,5]],'#5a59376e');
  path(c,[[20,0],[20,-76]],null,brown,2.5);
  oval(c,20,-75,3,3,brass,brown);
  path(c,[[28,-59],[20,-70],[28,-72]],null,brown,1);
  path(c,[[28,-73],[68,-65],[68,-59],[28,-58]],'#bc4d32',brown,1);
  path(c,[[36,-71],[44,-69.7],[44,-58.7],[36,-58.5]],cream);
  path(c,[[52,-68],[60,-66.2],[60,-59],[52,-59]],cream);
  oval(c,28,-65.5,2.7,7.5,'#772d20',cream);
  for (const a of [-30,-8,1]) path(c,[[a,-24],[a,0]],null,'#7d5b3e',3);
  path(c,[[-30,-18],[-8,-1],[-8,-18],[-30,-1]],null,'#966637',1.2);
  path(c,[[-33,-42],[3,-42],[3,-20],[-33,-20]],cream,brown);
  for (let i=0;i<5;i++) path(c,[[-31,-39+4*i],[-8,-39+4*i]],null,'#928e7d',1.2);
  path(c,[[-6,-41],[3,-41],[3,-20],[-6,-20]],'#b3ad9e',brown);
  path(c,[[-37,-42],[-30,-50],[-6,-50],[1,-42]],'#bb563f',brown,1.2);
  path(c,[[-10,-42],[-4,-50],[7,-42]],'#963e25',brown,1.2);
  c.restore();
}

function landscape(c,w,h,ground) {
  const small=w<640, scale=Math.min(1.3,h/340,w/600);
  c.fillStyle='#8fc8df';
  c.fillRect(0,0,w,h);
  // A low layer of haze behind successively nearer ridges.
  for (let i=0;i<3;i++) {
    const y=ground-h*(.34-.072*i);
    path(c,[[0,y],[w*.3,y+8],[w*.76,y-5],[w,y-1],[w,h],[0,h]],'#f7f3db38');
  }
  const sunX=w*(small ? .83 : .235), sunY=h*.146, radius=Math.min(h*(small ? .058 : .068),w*.05);
  for (let i=0;i<16;i++) {
    const ray=k=>[sunX+Math.cos(i*tau/16)*radius*k,sunY+Math.sin(i*tau/16)*radius*k];
    path(c,[ray(1.22),ray(i%2 ? 1.46:1.67)],null,'#ffefba',1.8);
  }
  oval(c,sunX,sunY,radius,radius,'#ffdc7b','#fff2c4',2.5);
  for (let i=0;i<3;i++) {
    const x=w*(small ? .29 : .64)+i*15, y=35+[0,15,6][i];
    c.beginPath();
    c.moveTo(x-7,y-2);
    c.quadraticCurveTo(x-3,y-4,x,y+1);
    c.quadraticCurveTo(x+2,y-4,x+7,y-4);
    c.strokeStyle=ink;
    c.lineWidth=1.6;
    c.stroke();
  }
  function ridge(heights,color) {
    const points=heights.map((v,i)=>[w*i/(heights.length-1),ground-h*v/100]);
    path(c,[...points,[w,h],[0,h]],color);
  }
  ridge([22,15,18,23,16,12,14,9,5,6,11,9,13,19,16,23,27],'#83aeb5');
  ridge([13,16,10,12,7,8,6,4,3,3,7,9,6,10,12,17],'#628f90');
  ridge([10,8,5,6,4,3,3,1,1,3,4,4,6,9,12],'#68896e');
  ridge([4,3,3,1,0,0,.5,2,1,3,6],'#a3af76');
  c.fillStyle='#6199a7';
  c.fillRect(0,ground,w,h-ground);
  for (let i=0;i<58;i++) {
    const x=w*(i*.618%1), y=ground+2+(h-ground)*(i*.374%1);
    path(c,[[x,y],[x+5+i%6*4,y]],null,i%3?'#e7f4e588':'#417981',1.2);
  }
  for (const right of [false,true]) {
    c.save();
    if (right) {
      c.translate(w,0);
      c.scale(-1,1);
    }
    const k=w*(right ? .34 : .26);
    path(c,[[0,ground-18],[k*.76,ground-6],[k,ground+9],[k*.61,ground+14],
      [k*1.31,h-3],[k*1.45,h],[0,h]],'#b19a62');
    path(c,[[0,ground-18],[k*.75,ground-7],[k*.97,ground+7],[k*.55,ground+12],
      [k*1.22,h],[0,h]],'#97a757');
    path(c,[[0,ground],[k*.25,ground+5],[k*.48,ground+23],[k*.87,h],[0,h]],'#698447');
    for (let i=0;i<7;i++) pine(c,k*(i*.052),ground+5+5*Math.sin(i),scale*(55+28*Math.cos(i*1.7)));
    for (let i=0;i<34;i++) {
      const x=k*(i*.017), y=h-4-(i*13%16);
      path(c,[[x-2,y-6],[x,y],[x+2,y-4]],null,i%4?'#465e35':'#ffe79f',1.3);
    }
    c.restore();
  }
  weatherPost(c,w*.807,ground+1,scale);
}

// The dragged parcel marks the top of a rising column. Keep the base flat
// while its bright lobes grow upward. Width and details are illustrative.
function cumulus(c,x,y,half,height) {
  c.save();
  c.translate(x,y);
  c.scale(half/100,height/100);
  const cloud = new Path2D('M-93 0 Q-104 -6 -96 -15 Q-93 -23 -82 -22 Q-79 -45 -57 -43 Q-62 -65 -40 -71 Q-34 -89 -14 -87 C-4 -111 39 -100 36 -69 Q59 -70 61 -52 Q82 -49 79 -26 Q106 -21 97 0Z');
  c.fillStyle='#fffef3';
  c.fill(cloud);
  c.clip(cloud);
  c.fillStyle='#e3eef1';
  c.fill(new Path2D('M-100 -6 Q-95 -18 -83 -14 Q-78 -32 -65 -32 Q-68 -39 -56 -37 Q-43 -49 -36 -43 Q-42 -57 -26 -66 C-43 -42 10 -25 22 -47 Q32 -62 20 -75 Q31 -74 35 -60 Q50 -65 54 -44 Q76 -46 78 -23 Q94 -24 103 -9 V2 H-100Z'));
  c.fillStyle='#c3dbe4';
  c.fill(new Path2D('M-102 -1 Q-90 -9 -80 -6 Q-75 -21 -61 -18 Q-58 -37 -38 -31 Q-20 -47 -10 -27 Q5 -29 10 -22 Q13 -36 25 -36 Q25 -54 48 -52 Q40 -49 40 -41 Q56 -41 59 -29 Q72 -31 76 -15 Q93 -20 100 -2 V0 H-102Z'));
  c.fillStyle='#9fbfcb';
  c.fill(new Path2D('M-98 1 Q-85 -7 -74 -5 Q-68 -15 -54 -9 Q-48 -16 -36 -14 Q-26 -24 -13 -11 Q1 -14 5 -9 Q19 -13 26 -7 Q33 -22 50 -21 Q59 -17 61 -13 Q69 -18 80 -6 Q93 -8 101 0Z'));
  c.restore();
}

function magnifier(c,x,y,r,cloud,amount,moisture) {
  c.save();
  c.translate(x,y);
  c.scale(r/100,r/100);
  // Walnut handle, brass ferrule and rim.
  c.save();
  c.rotate(.68);
  for (const [a,b,width,color] of [[82,158,23,brown],[90,157,16,'#a46737'],[92,119,23,brass],[115,115.5,24,brown]])
    path(c,[[0,a],[0,b]],null,color,width);
  path(c,[[-4,132],[-4,154]],null,'#da9964',3);
  c.restore();
  oval(c,0,0,99,99,brass,brown,3);
  oval(c,0,0,94,94,'#e8bf77','#ffe5a5',2);
  oval(c,0,0,89,89,cloud?'#e4f1ee':'#cee9ef',brown,3);
  // Warm-colored specks are nuclei; blue dots represent invisible vapor.
  // Keep some vapor between droplets. Dot density is qualitative.
  const count=34+Math.round(46*moisture);
  for (let i=1;i<=count;i++) {
    const a=i*2.4, d=Math.sqrt(i/count)*82;
    oval(c,Math.cos(a)*d,Math.sin(a)*d,2.1,2.1,'#3e768e');
  }
  for (const [u,v,k] of [[-48,-40,.64],[14,-44,.86],[54,3,.57],[-14,4,1],[-51,35,.62],[16,55,.81],[-66,-4,.48]]) {
    if (cloud) {
      const size=(10+17*amount)*k;
      oval(c,u,v,size,size,'#78c3da','#27667e',2);
      oval(c,u-size*.36,v-size*.38,size*.3,size*.22,'#f6ffff');
    }
    oval(c,u,v,3.3,3.3,'#9c5730');
  }
  c.restore();
}

function diagram(c,w,h,ground,top,height,air,moisture) {
  const compact=w<640, radius=compact?28:34, x=w*.45;
  const at=z=>ground-(ground-top)*z/2000;
  const y=at(height), base=at(air.base), scaleX=compact?78:w*.153;
  const depth=base-y, amount=Math.min(1,Math.sqrt(Math.max(0,height-air.base)/1100));
  const lensX=w*(compact ? .82 : .785), lensY=h*.414;
  const lensR=compact ? Math.min(h*.155,w*.119) : Math.min(h*.214,w*.09);

  if (air.cloud) cumulus(c,x,base,Math.min(w*.23,280,x-scaleX-5)*(.52+.48*amount),depth+radius);
  const ochre='#90441d';
  c.setLineDash([6,5]);
  path(c,[[scaleX,base],[w*.677,base]],null,ochre,2);
  c.setLineDash([]);
  path(c,[[scaleX,top],[scaleX,ground]],null,ink,1.7);
  for (let i=0;i<=20;i++) {
    const yy=at(i*100);
    path(c,[[scaleX-(i%5?5:11),yy],[scaleX,yy]],null,ink,i%5?1.1:1.9);
  }
  oval(c,scaleX,base,4,4,ochre,cream,1.4);
  path(c,[[scaleX,y],[x,y],[lensX,lensY]],null,ink,1.5);
  const labelWidth=compact?66:82;
  c.beginPath();
  c.roundRect(scaleX-labelWidth-3,y-14,labelWidth,28,7);
  c.fillStyle=ink;
  c.fill();
  c.textAlign='center';
  c.textBaseline='middle';
  c.font='600 '+(compact?14:16)+'px sans-serif';
  c.fillStyle=cream;
  c.fillText(height+' m',scaleX-labelWidth/2-3,y+1);
  magnifier(c,lensX,lensY,lensR,air.cloud,amount,moisture);
  oval(c,x,y,radius,radius,cream,ochre,2.5);
  c.fillStyle=brown;
  c.font='bold '+(compact?15:18)+'px sans-serif';
  c.fillText(Math.round(air.temperature)+' °C',x,y+1);
  for (const k of [-1,1]) {
    const yy=y+k*(radius-9);
    path(c,[[x-6,yy-k*4],[x,yy],[x+6,yy-k*4]],null,ochre,2.5);
  }
}

export const exhibit = {
  id:'clouds',
  title:['云的形成','Clouds'],
  hint:['往下拖圆圈，云会消失吗？','Drag down. Where does the cloud go?'],
  guide:[
    '空气下沉变暖，小水滴又蒸发成了看不见的水汽。把圆圈拖回高处，看看放大镜。空气上升时，气压减小，空气膨胀变冷。到了虚线处，水汽（蓝点）开始在微粒（棕点）上凝成小水滴。许多小水滴聚在空中，就成了云。增加地面的水汽，云底会变高还是变低？这里模拟从 25 °C 的地面升起的气流，每升高 1 千米约降温 10 °C。成云后凝结放热，降温较慢，按每千米 6 °C 估算。忽略降雨和周围空气的混入。',
    'Sinking air warms and droplets evaporate back into invisible vapor. Lift the circle again and watch the lens. As pressure falls, rising air expands and cools. At the dashed line, vapor (blue dots) starts condensing on tiny particles (brown specks). Together the droplets make a visible cloud. Add more vapor at ground level. Does the cloud base rise or fall? We model an updraft starting at 25 °C. Each kilometer of ascent cools the air by about 10 °C before condensation. Condensation releases heat, slowing the cooling, estimated here at 6 °C per kilometer. We omit rain and mixing with nearby air.',
  ],
  readings:`<span class="warm"><span data-en="Cloud base">成云高度</span><b id="clouds-base"></b></span>
    <span><svg aria-hidden="true"><use id="clouds-symbol" href="#drop"/></svg><b id="clouds-state"></b></span>`,
  controls:`<label><span data-en="Height">高度</span><input id="clouds-height" type="range" min="0" max="2000" step="25" value="1500"></label>
    <label><span data-en="Moisture">水汽量</span><input id="clouds-dew" type="range" min="10" max="23" value="19"></label>
    <button id="clouds-play" class="green"></button>`,
  flat:true,
  build({$,showText,t,sound,announce}) {
    const lift=$('#clouds-height'), dew=$('#clouds-dew'), play=$('#clouds-play'), symbol=$('#clouds-symbol');
    let ground,top,playing,direction,position;
    function report() {
      const {cloud,temperature,base}=risingAir(+lift.value,+dew.value);
      announce(lift.value+' m, '+Math.round(temperature)+' °C, '+t('成云高度 ','Cloud base ')+base+' m, '+
        (cloud?t('小水滴','Droplets'):t('水汽','Vapor')));
      sound(cloud?'water':'tap');
    }
    lift.oninput=()=>{playing=false;};
    lift.onchange=dew.onchange=report;
    play.onclick=()=>{
      position=+lift.value;
      playing=!playing;
      sound();
    };
    return {
      reset() {
        lift.value=1500;
        dew.value=19;
        playing=false;
        direction=-1;
      },
      moving:()=>playing,
      grab(x,y) {
        playing=false;
        const start=+lift.value;
        const gain=2000/(ground-top);
        return {
          move(px,py) { lift.value=start+(y-py)*gain; },
          tap(px,py) { lift.value=(ground-py)*gain; },
          end(cancelled) { if (!cancelled) report(); },
        };
      },
      draw(c,w,h,dt) {
        if (playing) {
          position+=direction*420*dt;
          if (position>=2000 || position<=0) direction*=-1;
          position=Math.max(0,Math.min(2000,position));
          lift.value=position;
        }
        const height=+lift.value, air=risingAir(height,+dew.value);
        top=w<640?40:48;
        ground=h-top;
        c.beginPath();
        c.roundRect(6,1,w-12,h-2,12);
        c.clip();
        landscape(c,w,h,ground);
        diagram(c,w,h,ground,top,height,air,(dew.value-dew.min)/(dew.max-dew.min));

        lift.setAttribute('aria-valuetext',height+' m');
        dew.setAttribute('aria-valuetext',t('地面露点 ','Surface dew point ')+dew.value+' °C');
        const icon=air.cloud?'#drop':'#wind';
        if (symbol.getAttribute('href')!==icon) symbol.setAttribute('href',icon);
        showText('#clouds-base',air.base+' m');
        showText('#clouds-state',air.cloud?t('小水滴','Droplets'):t('水汽','Vapor'));
        showText('#clouds-play',playing?t('暂停','Pause'):t('升降','Play'));
      },
    };
  },
};
