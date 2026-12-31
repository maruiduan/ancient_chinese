// Geographic solar belts, distinct from climate classifications based on
// observations of temperature and precipitation. The landscapes are examples,
// not a prediction of the habitat at a given point on the globe.
// https://pwg.gsfc.nasa.gov/stargaze/Sweather2.htm
// https://weather.metoffice.gov.uk/climate/climate-explained/climate-zones
// https://pubs.usgs.gov/gip/deserts/atmosphere/
// NOAA solar geometry at hour angle 0 (noon) and 180 (midnight).
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
const tilt=23.44, rad=Math.PI/180;
const dates=[['equ',0],['jun',tilt],['dec',-tilt]];
const belts=[
  ['北寒带','N. polar'],['北温带','N. temperate'],['热带','Tropical'],
  ['南温带','S. temperate'],['南寒带','S. polar'],
];

export function sunlight(latitude,declination) {
  const phi=Math.abs(latitude);
  const zone=phi<=tilt ? 2 : 2-Math.sign(latitude)*(phi>=90-tilt ? 2 : 1);
  const noon=90-Math.abs(latitude-declination);
  const midnight=Math.abs(latitude+declination)-90;
  return {zone,noon,polarDay:midnight>0,polarNight:noon<0};
}

function text(c,value,x,y,size,color,align='center',maxWidth=1000) {
  c.font='600 '+size+'px "PingFang SC","Noto Sans CJK SC","Lucca Han",sans-serif';
  c.fillStyle=color;
  c.textAlign=align;
  c.textBaseline='middle';
  c.fillText(value,x,y,maxWidth);
}

function path(c,d,fill,stroke,width=1) {
  const shape=new Path2D(d);
  if (fill) { c.fillStyle=fill; c.fill(shape); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(shape); }
}

function disc(c,x,y,r,fill,stroke,width=1) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=fill;
  c.fill();
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}

function line(c,x,y,u,v,color,width=1) {
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(u,v);
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke();
}

// Simplified coastlines in longitude/latitude, centered on the Indian Ocean.
// The far edge of Eurasia and Australia follows the limb of this hemisphere.
const land=[
  [-17,15,-17,20,-11,27,-6,30,-5,36,9,37,11,34,12,33,21,32,24,31,29,31,32,31,
    34,26,39,18,43,12,51,12,49,6,42,0,39,-5,40,-11,40,-16,35,-21,36,-24,33,-26,
    29,-32,23,-34,18,-34,14,-29,12,-19,13,-15,12,-11,13,-6,9,-3,9,3,6,4,5,5,-4,5,-9,4,-14,9],
  [-9,37,-9,43,-2,43,0,46,-5,48,2,51,7,53,10,58,13,54,18,54,26,57,29,60,21,60,24,65,
    17,63,17,57,11,57,11,59,6,58,5,61,13,66,22,70,31,71,40,67,34,66,40,64,43,67,58,68,69,72,73,68,
    80,73,96,77,107,76,115,73,132,72,142,71,143,58,141,53,137,51,133,43,129,41,129,35,126,34,124,40,
    119,39,118,37,122,37,120,34,122,31,119,25,113,22,108,21,106,17,109,13,106,9,101,13,99,7,104,2,
    102,2,98,8,97,16,94,16,91,22,88,22,84,17,81,15,77,8,74,15,72,22,69,22,67,25,60,25,
    56,27,52,28,48,30,51,25,55,25,56,26,60,23,56,18,45,13,43,13,40,19,35,28,34,29,36,36,29,36,
    26,38,27,41,31,42,39,41,41,43,36,45,32,45,31,47,27,45,25,41,22,38,24,36,20,37,17,43,14,45,
    16,41,18,40,16,38,13,41,9,44,4,43,1,41,-1,38,-5,36],
  [43,-17,49,-12,50,-16,47,-24,44,-25,43,-22],
  [113,-23,115,-18,121,-17,124,-14,130,-11,136,-15,141,-16,143,-10,143,-38,134,-32,128,-31,122,-34,116,-34],
  [95,6,99,4,105,-3,105,-6,101,-3,96,1],
  [106,-6,115,-8,112,-9,106,-8],
  [109,1,117,7,118,1,117,-4,111,-3],
  [129,32,133,34,139,35,142,41,137,36,134,36,131,34],
  [80,10,82,7,81,6,80,7],
  [-5,50,1,51,0,53,-3,56,-3,58,-6,58,-5,54,-2,53],
  [-10,52,-8,55,-6,54,-6,52],
  [-37,-75,-15,-71,12,-70,27,-72,42,-67,55,-67,70,-70,90,-66,114,-67,134,-65,143,-66,143,-90,-37,-90],
];

function globe(c,g,latitude,zone,t) {
  const {cx,cy,r,size}=g;
  const dy=a=>-Math.sin(a*rad)*r;
  c.save();
  c.translate(cx,cy);
  disc(c,0,0,r+5,'#f9edc9','#83653b',1.4);
  disc(c,0,0,r,'#70a5b1','#285366',1.4);
  c.save();
  c.clip();
  for (const polygon of land) {
    c.beginPath();
    for (let i=0;i<polygon.length;i+=2) {
      const lat=polygon[i+1];
      c.lineTo(r*Math.sin((polygon[i]-53)*rad)*Math.cos(lat*rad),dy(lat));
    }
    c.closePath();
    c.fillStyle=polygon[1]<-65?'#f9f8f3':'#a3bd77';
    c.fill();
    c.lineWidth=.85;
    c.strokeStyle='#4e705d';
    c.stroke();
  }
  const polar=90-tilt;
  const bounds=[90,polar,tilt,-tilt,-polar,-90];
  for (let i=0;i<5;i++) {
    c.fillStyle=['#e1f5ff','#c3db88','#ffbb4c','#c3db88','#e1f5ff'][i];
    c.globalAlpha=i===zone ? .51 : .22;
    c.fillRect(-r,dy(bounds[i]),r*2,dy(bounds[i+1])-dy(bounds[i]));
  }
  c.globalAlpha=1;
  for (const lon of [20,40,60,80]) {
    c.beginPath();
    c.ellipse(0,0,r*Math.sin(lon*rad),r,0,0,Math.PI*2);
    c.strokeStyle='#335d5c48';
    c.stroke();
  }
  line(c,0,-r,0,r,'#335d5c48');
  for (const angle of [polar,tilt,0,-tilt,-polar]) {
    c.setLineDash(angle===0?[4,4]:[]);
    line(c,-r,dy(angle),r,dy(angle),'#faf6dd',1.35);
  }
  c.setLineDash([]);
  const mx=Math.cos(latitude*rad)*r, my=dy(latitude);
  line(c,-mx,my,mx,my,'#fdf6e5',4);
  line(c,-mx,my,mx,my,'#ad3829',2);
  c.restore();
  const left=-r-size*.98;
  for (const [i,lat] of [74,40,0,-40,-74].entries()) {
    const y=dy(lat), x=-r*Math.cos(lat*rad)-6;
    line(c,left+size*.32,y,x,y,i===zone?'#a13825':'#837451',1.2);
    text(c,t(...belts[i]),left,y,size,i===zone?'#962c19':'#324742','right',cx+left-7);
  }
  const knob=Math.max(12,size*.88);
  line(c,mx,my,r+knob,my,'#a43a28',1.8);
  disc(c,mx,my,knob,'#a43a28','#fffbef',2);
  for (const side of [-1,1]) {
    line(c,mx-4,my+side*2,mx,my+side*6,'#fffdf0',2);
    line(c,mx+4,my+side*2,mx,my+side*6,'#fffdf0',2);
  }
  const degrees=Math.abs(latitude)+'°';
  const latLabel=latitude===0?t('赤道','Equator'):latitude>0?t('北纬 '+degrees,degrees+' N'):t('南纬 '+degrees,degrees+' S');
  text(c,latLabel,r+knob+5,my,size,'#902e20','left');
  c.restore();
}

function spruce(c,x,y,s,frost) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  path(c,'M-3 1L-1 -38H1L3 1Z','#674728');
  for (let i=0;i<3;i++) {
    c.translate(0,-20);
    path(c,'M0 -56Q-9 -25 -27 1L-11 -3L-15 3L0 -1L18 4L13 -2L26 1Q9 -26 0 -56','#24524a');
    path(c,'M0 -56L-2 -29L-9 -15L-3 -18L-10 -7L-19 -2L-15 -8L-27 1Q-9 -25 0 -56',frost?'#eff8f7':'#64814c');
    if (frost) path(c,'M0 -56Q11 -20 26 1L13 -7L11 -4L7 -7L10 -12L4 -12L6 -19L1 -18Z','#aacee0');
    c.scale(.81,.93);
  }
  c.restore();
}

function broadleaf(c,x,y,s,frost) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  path(c,'M-9 2L-3 -37L-27 -64L-3 -44L-6 -76L2 -48L20 -69L4 -38L6 2Z','#664531');
  if (frost) {
    path(c,'M-4 -52L-33 -80M-21 -65L-38 -71M-22 -68L-20 -84M-5 -59L4 -89M12 -55L34 -75M18 -61L20 -81',null,'#694837',2.5);
    path(c,'M-21 -62L-7 -51M7 -57L18 -69M-36 -71L-23 -67',null,'#fffdf1',2);
  } else {
    for (const [dx,dy,r] of [[-25,-66,21],[14,-72,29],[29,-63,19],[-9,-84,25]]) {
      disc(c,dx,dy,r,'#466e46');
      disc(c,dx-r*.2,dy-r*.3,r*.86,'#759748');
      disc(c,dx-r*.3,dy-r*.6,r*.48,'#99ac45');
      for (let i=1;i<=4;i++) {
        const a=i*1.8;
        disc(c,dx-r*.3+r*.42*Math.cos(a),dy-r*.6+r*.42*Math.sin(a),r*.18,'#9eb64c');
      }
    }
  }
  c.restore();
}

function palm(c,x,y,s) {
  c.save();
  c.translate(x,y);
  c.scale(s,s);
  path(c,'M-6 0Q-4 -49 19 -99L24 -99Q7 -60 7 0Z','#826039');
  path(c,'M-4 -8H6M-3 -17H5M-1 -27H7M1 -36H8M4 -46H10M7 -58H12M10 -68H15',null,'#b68945',2);
  c.translate(21,-97);
  for (let i=0;i<7;i++) {
    c.save();
    c.rotate(i*.71-.35);
    path(c,'M0 0Q35 -24 55 18L38 6L37 10L29 3L30 9L19 3L18 7Z',i%2?'#266457':'#508846');
    c.restore();
  }
  disc(c,-4,5,5,'#805234');
  disc(c,5,3,4,'#71442a');
  c.restore();
}

function scene(c,box,latitude,declination,model,t) {
  const {x,y,w,h}=box;
  const phi=Math.abs(latitude);
  const polar=phi>=90-tilt, pine=phi>=55 && !polar;
  const tropics=phi<=16, desert=phi>16 && phi<=32;
  const frost=latitude*declination<0 && !tropics && !desert;
  const night=model.polarNight;
  c.save();
  c.translate(x,y);
  c.beginPath();
  c.roundRect(0,0,w,h,12);
  c.fillStyle=night?'#263f59':desert?'#f6dfae':frost||polar?'#c7deea':'#bfdfe5';
  c.fill();
  c.strokeStyle='#927d59';
  c.lineWidth=2;
  c.stroke();
  c.clip();
  c.save();
  c.translate(w/2,h/2);
  c.scale(h/300,h/300);
  c.translate(-300,-150);
  if (night) {
    for (let i=0;i<54;i++) disc(c,(i*93)%608,(i*i*7+13)%150,1+i%2*.6,'#ebf1e4');
  } else {
    for (const [u,v] of [[43,55],[523,80]]) {
      c.save();
      c.translate(u,v);
      path(c,'M-80 0Q-67 -13 -44 -12Q-21 -45 8 -20Q29 -35 46 -13Q74 -13 89 0Z','#f9faf2bf');
      path(c,'M-20 8H65L88 11H-56Z','#f9faf299');
      c.restore();
    }
  }
  const winter=frost||polar;
  if (desert) {
    path(c,'M-130 201Q-10 190 70 148Q142 199 276 188Q440 205 545 152Q605 197 730 192V300H-130Z','#e6b36f');
    path(c,'M-90 205Q58 181 70 148Q133 186 232 190Q151 193 111 236H-90Z','#c8894f');
    path(c,'M-130 216Q80 236 143 195Q315 233 533 179Q590 213 730 222V300H-130Z','#d6914a');
    path(c,'M-130 242Q203 209 327 231T730 230V300H-130Z','#f4cb81');
    path(c,'M5 246Q28 230 100 234Q134 235 179 243Q109 269 5 246','#6caaa4');
    path(c,'M32 246H89M83 252H122M121 243H154',null,'#d1eadd',2);
    for (let i=0;i<12;i++) {
      if (i>=3 && i<=8) continue;
      line(c,30+49*i,259+i*29%28,56+49*i,255+i*29%28,'#c08a4166',2);
    }
    palm(c,88,239,.73);
    palm(c,59,241,.55);
  } else {
    path(c,'M-130 197L35 89L51 102L72 87L157 165L195 161L240 190L310 204L398 171L420 181L519 98L555 127L603 91L730 181V300H-130Z',winter?'#77a1b3':'#73a197');
    path(c,'M35 89L51 102L72 87L114 126L83 116L85 130L64 113L45 129L44 115L11 128ZM470 139L519 98L555 127L523 118L502 141L507 122Z',winter?'#fffaf1':'#abd0b9');
    path(c,'M-130 156Q58 134 204 199Q326 218 459 187T730 166V285H-130Z',winter?'#a9c9d0':'#4b8371');
    path(c,'M-130 194Q146 234 295 199Q533 191 730 213V300H-130Z',winter?'#82b7cc':'#539da7');
    for (let i=0;i<26;i++) {
      const dx=47*i%581,dy=208+i*7%44;
      line(c,dx,dy,dx+10+i%12,dy,'#fdfbe19c',1.5);
    }
    path(c,'M-130 217Q92 207 220 253Q348 244 730 214V300H-130Z',winter?'#e6eff1':tropics?'#c7c775':'#adc06d');
    if (polar) {
      path(c,'M-25 232L28 181L60 178L89 165L129 172L164 228L89 220Z','#e7f4f9');
      path(c,'M89 165L129 172L164 228L94 217Z','#a2cbdc');
      path(c,'M489 225L502 205L556 195L608 218L567 233Z','#f6feff');
    } else if (tropics) {
      for (const [tx,ty,s] of [[31,228,1.28],[100,223,.8],[147,234,.58],[466,224,.68],[545,229,1.3]]) {
        broadleaf(c,tx,ty,s,false);
      }
      palm(c,66,239,1.25);
      palm(c,123,243,.74);
      palm(c,490,240,.9);
      palm(c,531,243,1.13);
    } else {
      const tree=pine?spruce:broadleaf;
      for (const [tx,ty,s] of [[25,231,.88],[125,237,.74],[580,228,1],[492,231,.75],[73,245,1.32],[539,240,1.14]]) {
        tree(c,tx,ty,s,frost);
      }
    }
    for (let i=0;i<28;i++) {
      const px=(i*139)%581,py=264+i*i*17%33;
      if (px>145 && px<455) continue;
      line(c,px,py,px+7,py-2,winter?'#9ec3cc':'#648040',2);
    }
  }
  if (night) {
    c.fillStyle='#122a4499';
    c.fillRect(-130,0,860,300);
  }
  // Face east: south lies on the right. The pointer traces a semicircle
  // about the base of the red-and-white stick, whose shadow is cot(elevation).
  c.translate(300,248);
  c.strokeStyle=night?'#a5c6cf':'#445651a8';
  c.lineWidth=1.6;
  c.setLineDash([4,5]);
  c.beginPath();
  c.arc(0,0,190,Math.PI,2*Math.PI);
  c.stroke();
  c.setLineDash([]);
  for (let n=-90;n<=90;n+=15) {
    const dx=Math.sin(n*rad),dy=-Math.cos(n*rad);
    line(c,dx*190,dy*190,dx*199,dy*199,c.strokeStyle,2);
  }
  if (!night) {
    const a=(latitude-declination)*rad;
    const sx=190*Math.sin(a),sy=-190*Math.cos(a);
    const shadow=Math.min(420,Math.max(-420,-60*Math.tan(a)));
    line(c,0,0,shadow,0,'#30382e80',8);
    line(c,0,0,sx,sy,'#fff7d1',4.5);
    line(c,0,0,sx,sy,'#c58528',2.1);
    for (let i=0;i<12;i++) {
      const u=Math.cos(i*Math.PI/6),v=Math.sin(i*Math.PI/6);
      line(c,sx+u*25,sy+v*25,sx+u*31,sy+v*31,'#b96b13',3);
    }
    disc(c,sx,sy,21,'#fbc13d','#b36317',2);
    disc(c,sx-5,sy-5,12,'#ffd771');
  }
  line(c,0,0,0,-60,'#654635',9);
  for (let i=0;i<5;i++) line(c,0,-i*12-3,0,-i*12-12,i%2?'#fff3cf':'#ae3928',6);
  path(c,'M-15 1H15L11 -5H-11Z','#745538');
  c.restore();
  const place=polar?t('冰原','Ice sheet'):pine?t('针叶林','Conifers'):tropics?t('雨林','Rainforest'):desert?t('沙漠','Desert'):t('阔叶林','Broadleaf forest');
  text(c,t('例 · ','E.g. ')+place,w/2,h*.928,h>210?17:13,night?'#fff6da':'#233834');
  c.restore();
}

export const exhibit={
  id:'climate',title:['气候带','Climate'],
  hint:['点地球换纬度，看影子。','Tap the globe. Watch the shadow.'],
  guide:[
    '选春分，在地球上点一下赤道，再点北极。正午太阳越低，同一束光照到的地面越大，杆影也越长。点天空也能改变纬度。试试北纬 75° 的六月和十二月，再到南纬 75° 比一比。三个按钮对应春分、六月至日和十二月至日，按太阳中心计算，忽略大气折射。五带按纬度和日照划分。气候要看许多年的气温、降水等，海洋、风和地形也会影响它。画面只是例子，同一纬度也可以既有森林又有沙漠。',
    'Choose March. Tap the equator, then the North Pole. A lower noon Sun spreads the same beam over more ground and makes a longer shadow. Tapping the sky also changes your latitude. Compare June and December at 75° N, then at 75° S. The buttons use the March equinox and the June and December solstices. We use the Sun’s center and ignore refraction. The five belts describe sunlight by latitude. Climate depends on years of temperature and precipitation, shaped by oceans, winds and terrain. The landscapes are examples. Forests and deserts can share a latitude.',
  ],
  readings:`<span><b id="climate-belt"></b></span><span class="warm"><svg><use href="#sun"/></svg><b id="climate-sun"></b></span>`,
  controls:`<label><span data-en="Latitude">纬度</span><input id="climate-lat" type="range" min="-90" max="90" value="45"></label>
    <div class="strength" role="group" aria-label="节气" data-label="Season">
      <button id="climate-equ" data-en="Mar">春分</button><button id="climate-jun" data-en="Jun">六月</button><button id="climate-dec" data-en="Dec">十二月</button>
    </div>`,
  flat:true,
  build({$,t,showText,sound,announce}) {
    const slider=$('#climate-lat');
    let declination,g,box;
    function report() {
      const latitude=Number(slider.value);
      const model=sunlight(latitude,declination);
      const sun=model.polarNight?t('极夜','Polar night'):
        (model.polarDay?t('极昼 ','Polar day '):t('正午 ','Noon '))+Number(model.noon.toFixed(1))+'°';
      const belt=t(...belts[model.zone]);
      showText('#climate-belt',belt);
      showText('#climate-sun',sun);
      const lat=Math.abs(latitude)+'°'+(latitude>0?' N':latitude<0?' S':'');
      slider.setAttribute('aria-valuetext',lat+' · '+belt);
      return {latitude,model,feedback:lat+' · '+belt+' · '+sun};
    }
    function season(next) {
      declination=next;
      for (const [id,value] of dates) $('#climate-'+id).setAttribute('aria-pressed',value===next);
    }
    for (const [id,value] of dates) $('#climate-'+id).onclick=()=>{
      season(value);
      sound('tap');
      announce(report().feedback);
    };
    slider.onchange=()=>announce(report().feedback);
    return {
      reset() {slider.value=45; season(0);},
      moving:()=>false,
      draw(c,w,h) {
        const {latitude,model}=report();
        const narrow=w<725;
        const size=narrow ? Math.min(14,w*.038) : Math.min(17,w*.014);
        const cy=h*(narrow ? .255 : .5);
        // Leave room for the handle at either pole and the wider English labels.
        const r=Math.min(cy-size-2,w*(narrow ? .236 : .13));
        g={cx:w*(narrow ? .53 : .24),cy,r,size};
        globe(c,g,latitude,model.zone,t);
        const height=Math.min(narrow ? h*.45 : h*.91,(narrow ? w-12 : w*.526)*.494);
        const width=Math.min(narrow ? w-12 : w*.526,height*2.67);
        box={x:w*(narrow ? .5 : .712)-width/2,y:h*(narrow ? .76 : .5)-height/2,w:width,h:height};
        scene(c,box,latitude,declination,model,t);
      },
      grab(x,y) {
        if (!g) return;
        const sky=x>=box.x && x<=box.x+box.w && y>=box.y && y<=box.y+box.h;
        function locate(px,py) {
          if (sky) {
            // Invert the sundial, keeping the selected date fixed. Clamp the
            // pointer to the horizon and the latitude range on this planet.
            const up=Math.max(0,box.y+box.h*248/300-py);
            const angle=Math.atan2(px-box.x-box.w/2,up)/rad;
            slider.value=Math.round(angle+declination);
            return;
          }
          const normalized=Math.min(1,Math.max(-1,(g.cy-py)/g.r));
          slider.value=Math.round(Math.asin(normalized)/rad);
        }
        locate(x,y);
        return {move:locate,end(cancelled) {
          if (!cancelled) {
            sound('tap');
            announce(report().feedback);
          }
        }};
      },
    };
  },
};
