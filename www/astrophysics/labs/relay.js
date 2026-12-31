import { C, DEG, EARTH_RADIUS, TAU, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { button, controls, hint, range, readings, result, row } from '../ui.js';
import { arrow, coral, disc, earth, gold, ink, label, line, mint, paint, path,
  planet, random, steel, white } from '../draw.js';

// CNSA, dates in Beijing time. Landing fix and exchange of photos
// https://www.cnsa.gov.cn/n6758823/n6758838/c6807583/content.html
// https://www.cnsa.gov.cn/n6758823/n6758838/c10457380/content.html
// Queqiao launch, 4.2 m antenna, L2 distance, period and Z amplitude
// https://www.cnsa.gov.cn/english/n6465652/n6465653/c6801923/content.html
// Zhang (2021), https://doi.org/10.34133/2021/3471608
// Mean lunar radius and Earth–Moon separation
// https://science.nasa.gov/wp-content/uploads/2023/09/Earths-Moon.pdf
export const title = ['嫦娥四号传照片', 'Chang’e 4 calls home'];
export const explanation = [
  ['月球背面也有白天。但从那里朝地球发无线电，月球会挡住信号。2019 年 1 月 3 日，嫦娥四号在月背的冯·卡门坑着陆。1 月 11 日，着陆器和玉兔二号互拍，鹊桥把照片传回地球。',
    'The far side gets sunlight, but the Moon blocks direct radio contact with Earth. Chang’e 4 landed in Von Kármán crater on 3 January 2019. On 11 January the lander and Yutu 2 photographed each other. Queqiao relayed the images to Earth.'],
  ['地月 L₂ 点在月球后方约 6.5 万千米。鹊桥沿环绕它的立体晕轨道飞行，能同时看见月背和地球。拖动时固定沿轴距离，只试不同的侧向偏移。图像与轨迹为示意，大小和距离不按比例。单程时间只计算无线电波以光速传播的时间。',
    'Queqiao flies a halo orbit around Earth–Moon L₂, about 65,000 km beyond the Moon. It can see both the far side and Earth. Dragging tests sideways offsets at a fixed distance along the axis. The image and paths are illustrations, not to scale. One-way time includes only radio travel at light speed.'],
];

const radius = 1737.4, ground = 384400 - EARTH_RADIUS, l2 = 65000;
const latitude = 45.4446 * DEG, maxOffset = 13000, period = 14;
// Section through the two centres and a ground station at the sublunar point.
// South is up. Approximate the lander's 177.5991° E longitude as 180°.
const tangent = (distance, span, r) => span*r / Math.sqrt(distance**2 - r**2);
const threshold = tangent(ground,ground+l2,radius);

export function relayLink(offset) {
  const first = Math.hypot(l2 - radius*Math.cos(latitude),offset - radius*Math.sin(latitude));
  const second = Math.hypot(ground+l2,offset);
  const miss = offset*ground/second;
  const clearance = miss-radius;
  // An obstructed transmission stops at the near intersection on the
  // satellite side. The ground never receives a pulse in that case.
  const reach = clearance>0 ? second :
    (l2*(ground+l2)+offset**2)/second - Math.sqrt(radius**2-miss**2);
  return { first, second, reach, clearance, delay: clearance>0 ? (first+second)/C : null };
}

// Compress space on either side of the tangent independently, so the screen
// ray just grazes the enlarged Moon at the same physical offset on every screen.
export function relayView(w,h) {
  const mx = .515*w, gx = .285*w, sx = .835*w, y = .68*h;
  const r = Math.min(w*.092,h*.12), re = Math.min(w*.124,h*.178);
  const lift = tangent(mx-gx,sx-gx,r), travel = h*.47;
  const height = km => y - (km < threshold ? km/threshold*lift :
    lift + (km-threshold)/(maxOffset-threshold)*(travel-lift));
  const offset = py => y-py < lift ? threshold*clamp((y-py)/lift,0,1) :
    threshold + (maxOffset-threshold)*clamp((y-py-lift)/(travel-lift),0,1);
  return { mx,gx,sx,y,r,re,height,offset };
}

function ellipse(c,x,y,w,h,fill,edge) {
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,TAU);
  paint(c,fill,edge);
}

function wing(c) {
  c.fillStyle = '#224171';
  c.fillRect(16,-8,35,16);
  for (let i = 0; i <= 10; i++) {
    const x = 16+i*3.5;
    line(c,x,-8,x,8,i%5 ? '#5276a3' : white,i%5 ? .6 : 1.1);
  }
  for (const y of [-8,-4,0,4,8]) line(c,16,y,51,y,y%8 ? '#6e8fb8' : white,.6);
}

// The mesh reflector opens towards the Moon. The much smaller Earth link
// uses separate antennas. Rotation around the symbol leaves its centre fixed.
function satellite(c,x,y,scale,bearing) {
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.rotate(bearing-Math.PI/2);
  line(c,-19,0,19,0,white,3);
  wing(c);
  c.scale(-1,1);
  wing(c);
  path(c,[[-11,-8],[5,-13],[12,-8],[12,8],[-11,8]],white,.8,'#a16c34');
  path(c,[[-11,-8],[5,-8],[5,8],[-11,8]],white,.8,'#e8ae55');
  for (let j = 0; j < 4; j++) line(c,-8+j*3,-7,-11+j*3,7,'#ffe0a6a0',1.1);
  line(c,0,2,0,12,white,4);
  c.beginPath();
  c.moveTo(-22,22);
  c.quadraticCurveTo(0,-5,22,22);
  paint(c,'#b68644',gold,1.2);
  ellipse(c,0,22,22,7,'#5d4d3e',gold);
  for (let i = 0; i < 16; i++) {
    const a = i*TAU/16;
    line(c,0,15,22*Math.cos(a),22+7*Math.sin(a),'#eed492a8',.7);
  }
  path(c,[[-17,23],[0,34],[17,23]],white,1);
  line(c,0,15,0,34,white,.9);
  disc(c,0,34,2.4,white);
  c.restore();
}

function lander(c,x,y,scale) {
  c.save();
  c.translate(x,y);
  c.rotate(Math.PI/2-latitude);
  c.scale(scale,scale);
  for (const sign of [-1,1]) {
    line(c,sign*3,-12,sign*12,-1,white,1.7);
    line(c,sign*8,-1,sign*15,-1,gold,2.5);
    line(c,sign*6,-13,sign*17,-16,steel,3);
    line(c,sign*7,-14,sign*17,-17,'#285684',2);
  }
  path(c,[[-8,-5],[-8,-14],[3,-14],[8,-11],[8,-5]],'#e9d0a4',1,'#c98d3a');
  line(c,-3,-14,-3,-22,white,1.4);
  ellipse(c,-3,-22,5,2,white);
  c.restore();
}

// An original viewfinder drawing of Yutu 2, revealed line by line at receipt.
function picture(c,w,h,received) {
  const scale = Math.min(.38*w/160,.35*h/118), x = w*.04, y = h*.05;
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.fillStyle = '#080d15';
  c.fillRect(0,0,160,100);
  path(c,[[0,46],[16,39],[31,42],[69,36],[93,42],[133,38],[160,42],[160,100],[0,100]],null,0,'#aaa093');
  const rand = random(17);
  for (let i=0;i<180;i++) {
    const u = rand()*160, v = rand()*55+44;
    line(c,u,v,Math.min(160,u+rand()*3),v,i%2 ? '#64554b77' : '#ffffeb77',.9);
  }
  for (let i=0;i<17;i++) {
    const u = 108+i*3;
    for (const v of [66,79]) line(c,u,v-i*.4,u+2,v+2-i*.4,'#574f46',1.1);
  }
  path(c,[[22,64],[60,70],[99,63],[121,66],[108,79],[62,79]],null,0,'#383332');
  path(c,[[57,49],[103,49],[111,43],[111,56],[103,63],[57,63]],white,.7,'#855421');
  for (const x of [60,80,100]) {
    ellipse(c,x+2,70,8,8,'#383431','#171b27');
    ellipse(c,x,71,7,8,'#a19e99','#171b27');
    for (let i=0;i<12;i++) {
      const a = TAU*i/12;
      line(c,x+4*Math.cos(a),71+5*Math.sin(a),x+7*Math.cos(a),71+8*Math.sin(a),ink,.6);
    }
    disc(c,x,71,4,'#55514d');
    line(c,x,71,80,60,white,2);
    disc(c,x,71,1.5,steel);
  }
  path(c,[[57,49],[103,49],[103,63],[57,63]],white,.7,'#cf8932');
  path(c,[[57,49],[103,49],[111,43],[66,43]],white,.7,'#ffe3aa');
  for (const x of [63,75,87,99]) line(c,x,50,x,62,gold,2);
  c.fillStyle = '#b42920';
  c.fillRect(77,52,9,6);
  disc(c,79,54,.9,gold);
  for (const x of [36,121]) {
    line(c,80,46,x,47,steel,2.3);
    c.save();
    c.translate(x,47);
    c.scale(.78,.62);
    c.translate(-33,0);
    wing(c);
    c.restore();
  }
  line(c,71,45,71,20,white,4);
  line(c,63,20,79,20,white,8);
  for (const x of [64,77]) disc(c,x,20,2.6,ink);
  line(c,94,44,94,32,white,2);
  ellipse(c,94,31,10,5,'#f2ebcf','#e3c484');
  if (received<1) {
    c.fillStyle = '#0813274d';
    c.fillRect(0,received*100,160,100-received*100);
    if (received>0) line(c,0,100*received,160,100*received,mint,2);
  }
  for (const u of [0,160]) for (const v of [0,100]) {
    path(c,[[u ? 149 : 11,v],[u,v],[u,v ? 89 : 11]],received===1 ? mint : white,1.8);
  }
  c.restore();
  label(c,received===1 ? t('地球已收到 ✓','Received ✓') : t('玉兔二号','Yutu 2'),x+80*scale,y+100*scale+14,
    received===1 ? mint : steel,w>500 ? 15 : 13);
}

const cross = (c,x,y) => {
  disc(c,x,y,9,ink);
  for (const d of [-5,5]) line(c,x-5,y-d,x+5,y+d,coral,2.8);
};

function signal(c,a,b,fraction) {
  const x = a[0]+fraction*(b[0]-a[0]), y = a[1]+fraction*(b[1]-a[1]);
  disc(c,x,y,6.5,gold,ink,1.6);
  disc(c,x,y,2.5,white);
}

function transmit(c,w,h,view,s,link) {
  const { mx,gx,sx,y,r,re,height } = view, sy = height(s.km);
  const site = [mx+r*Math.cos(latitude),y-r*Math.sin(latitude)];
  const station = [gx,y], sat = [sx,sy];
  const size = Math.min(w*.00268,h*.0026), font = w>500 ? 16 : 13;
  const connected = link.delay !== null && !s.direct;
  const color = connected ? mint : coral;
  picture(c,w,h,connected ? clamp((s.time-link.delay)/.8,0,1) : 0);
  // Drag rail, not an orbital path.
  c.setLineDash([3,6]);
  line(c,sx,y,sx,height(maxOffset),steel,1.6);
  c.setLineDash([]);
  if (s.km<2000) arrow(c,sx,height(maxOffset)+24,sx,height(maxOffset),gold,2);
  label(c,t('鹊桥','Queqiao'),sx,.055*h,gold,font);
  line(c,gx,y,sx,y,'#aabacc45');
  c.setLineDash([5,5]);
  line(c,gx,y,...(s.direct ? site : sat),color,2);
  c.setLineDash([]);
  if (!s.direct) line(c,...site,...sat,mint,2);
  earth(c,gx-re,y,re);
  planet(c,mx,y,r,'moon');
  lander(c,...site,r/52);
  disc(c,...station,4,white,ink,1);
  disc(c,...site,3.5,gold,ink,1);
  c.globalAlpha = s.direct ? .45 : 1;
  satellite(c,...sat,size,Math.atan2(site[1]-sy,site[0]-sx));
  c.globalAlpha = 1;
  const baseline = .922*h;
  label(c,t('地球','Earth'),gx-re,baseline,white,font);
  label(c,t('月背 · 嫦娥四号','Far side · Chang’e 4'),mx,baseline,white,font);
  if (!connected) cross(c,mx,y);
  if (s.direct) return;
  let target = station;
  if (!connected) {
    // Where the return ray first reaches the lunar surface, measured from Earth.
    const a = Math.atan2(y-sy,sx-gx), d = mx-gx;
    const hit = d*Math.cos(a)+Math.sqrt(Math.max(0,r*r-(d*Math.sin(a))**2));
    target = [gx+hit*Math.cos(a),y-hit*Math.sin(a)];
  }
  const hop = link.first/C;
  const duration = link.reach/C;
  for (let i=0;i<=4;i++) {
    const elapsed = s.time-.2*i;
    if (elapsed<=0 || elapsed>=hop+duration) continue;
    if (elapsed<hop) signal(c,site,sat,elapsed/hop);
    else signal(c,sat,target,(elapsed-hop)/duration);
  }
}

// Viewed along the Earth–Moon line, show the halo as a schematic ellipse.
// The satellite looks close to the lunar limb but is behind the Moon in depth.
function front(c,w,h,day) {
  const x = .5*w, y = .5*h, rx = Math.min(.34*w,.49*h), ry = Math.min(rx*.8,.284*h);
  const a = TAU*day/period;
  c.setLineDash([5,6]);
  ellipse(c,x,y,rx,ry,null,steel);
  c.setLineDash([]);
  const r = ry*.5;
  planet(c,x,y,r,'moon');
  const sx = x+rx*Math.cos(a), sy = y+ry*Math.sin(a);
  const scale = Math.min(w*.00232,h*.00232);
  satellite(c,sx,sy,scale,Math.atan2(y-sy,x-sx));
  label(c,t('从地球看','View from Earth'),x,.054*h,white,15);
  label(c,t('鹊桥绕 L₂ 一圈约 14 天','Queqiao circles L₂ in ~14 days'),x,.945*h,gold,15);
  return { x,y,rx,ry };
}

export function relay(s) {
  s.km ??= 0;
  s.time ??= 0;
  s.day ??= 0;
  let view, link;
  const read = readings(t('鹊桥发射','Relay launch'),t('月背着陆','Landing'),
    t('天线直径','Dish diameter'),t('单程信号','One-way signal'));
  const offset = range('relay-offset',t('偏离中线','Offset'),0,maxOffset,100,s.km,
    v => v.toLocaleString('en')+' km',move);
  const day = range('relay-day',t('绕飞时间','Time'),0,period,.1,s.day,
    v => v.toFixed(1)+t(' 天',' d'),setDay);
  const direct = button('direct',t('直接传','Send direct'),() => {
    s.direct = true;
    s.sending = false;
    s.time = 0;
    sync();
  },'light');
  const send = button('send',t('鹊桥传照片','Send via relay'),() => {
    s.direct = false;
    s.sending = true;
    s.time = 0;
    sync();
  },'play','primary');
  const orbit = button('halo','',() => {
    s.orbit = !s.orbit;
    s.playing = s.orbit;
    if (s.day===period) s.day = 0;
    sync();
  });
  const play = button('play','',() => {
    if (s.day===period) s.day = 0;
    s.playing = !s.playing;
    sync();
  },null,'primary');
  const photo = row('',direct,send);
  controls(offset,day,photo,play,orbit);
  function move(km) {
    s.km = km;
    s.time = 0;
    s.direct = s.sending = false;
    sync();
  }
  function setDay(value) {
    s.day = value;
    s.playing = false;
    sync();
  }
  function sync() {
    link = relayLink(s.km);
    read('2018.05.21','2019.01.03','4.2 m',s.orbit || s.direct || !link.delay ? '—' : link.delay.toFixed(2)+' s');
    offset.set(s.km);
    day.set(s.day);
    day.hidden = play.hidden = !s.orbit;
    offset.hidden = photo.hidden = !!s.orbit;
    orbit.show(s.orbit ? t('回去传照片','Back to photos') : t('从地球看鹊桥','View from Earth'),s.orbit ? 'back' : 'ellipse');
    play.show(s.playing ? t('暂停','Pause') : t('播放','Play'),s.playing ? 'pause' : 'play');
    hint(s.orbit ? t('沿虚线拖鹊桥','Drag around the path') : t('上下拖动鹊桥','Drag Queqiao up or down'));
    if (s.orbit) result(t('月球挡不住了','Clear of the Moon'));
    else if (s.direct) result(t('直传被月球挡住','Direct path blocked'));
    else if (s.sending) result(t('照片传送中','Sending…'));
    else if (!link.delay) result(t('月球挡住了，往上挪','Blocked · move up'));
    else if (s.time) result(t('照片到家了','Photo received'));
    else result(t('连通了，发照片吧','Ready to send'));
  }
  sync();
  return {
    discovered: () => link.delay && !s.orbit && !s.direct && !s.sending && s.time>0,
    draw(c,w,h) {
      if (s.orbit) view = front(c,w,h,s.day);
      else {
        view = relayView(w,h);
        transmit(c,w,h,view,s,link);
      }
    },
    drag(x,y) {
      if (s.orbit && view?.rx) {
        const a = Math.atan2((y-view.y)/view.ry,(x-view.x)/view.rx);
        setDay(Math.round(((a+TAU)%TAU)/TAU*period*10)/10);
      } else if (!s.orbit && view?.offset) move(100*Math.round(view.offset(y)/100));
    },
    tick(dt) {
      if (s.orbit) {
        if (!s.playing) return false;
        s.day = Math.min(period,s.day+dt*2);
        day.set(s.day);
        if (s.day===period) setDay(period);
        return s.playing;
      }
      if (!s.sending) return false;
      s.time += dt;
      if (s.time>=(link.first+link.reach)/C+.8) {
        s.sending = false;
        sync();
      }
      return s.sending;
    },
  };
}
