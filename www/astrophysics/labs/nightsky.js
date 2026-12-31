import { DEG, clamp, wrap } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, readings, choices, range, row, player, button, hint, result } from '../ui.js';
import { disc, label, line, arrow, path, sparkle, white, gold, mint } from '../draw.js';
import { catalogue } from './nightsky-stars.js';

export const title = ['四季找星星','Seasonal skies'];
export const explanation = [
  ['地球自西向东转，我们就看见星星向西转。点「星轨」看过去一小时的路线。北极星很靠近地轴指向的天北极，所以几乎不动。地球还绕太阳转，同一时刻，换个季节就能看到不同的星空。',
    'Earth turns east, so the sky seems to turn west. Trails show the previous hour. Polaris hardly moves because it sits near the north celestial pole, where Earth’s axis points. As we orbit the Sun, we see different stars at the same hour in different seasons.'],
  ['从北斗勺口的天璇向天枢，再走约五倍的间隔，找北极星。北斗是大熊座的一部分，夏季大三角则跨了三个星座。星图取上海附近（北纬 31.2°，东经 121.5°）2026 年的北京时间。按耶鲁亮星表绘制，亮点大小表示视亮度，省略日月、行星、光污染和大气折射。',
    'From Merak through Dubhe, go about five more gaps to find Polaris. The Dipper belongs to Ursa Major. The Summer Triangle spans three constellations. Chart for 2026 near Shanghai (31.2° N, 121.5° E), UTC+8. Larger dots show brighter stars from the Yale Bright Star Catalogue. Sun, Moon, planets, light pollution and refraction are omitted.'],
];

// Seasonal patterns, the two pointers and the direction from Orion’s belt:
// https://hk.space.museum/tc/web/spm/resources/teachers-corner/starry-sky-of-the-four-seasons.html
// https://nightsky.jpl.nasa.gov/media/documents/resources/2024January.pdf
// https://science.nasa.gov/solar-system/skywatching/what-are-asterisms/
// IDs are Harvard Revised numbers. Lines are visual guides, not IAU boundaries.
export const skies = [
  { month:1, bearing:145, elevation:43, name:['猎户座','Orion'], clue:['腰带 → 天狼星','Belt → Sirius'],
    strokes:[[2061,1790,1852,1903,1948,2061],[1852,1713,2004,1948]], guide:[1948,2491], labels:[2491,2061,1713] },
  { month:3, bearing:22, elevation:40, name:['北斗七星','Big Dipper'], clue:['勺口 → 北极星','Bowl → Polaris'],
    strokes:[[4660,4301,4295,4554,4660,4905,5054,5191]], guide:[4301,424], labels:[424,4301,5191] },
  { month:7, bearing:76, elevation:48, name:['夏季大三角','Summer Triangle'], clue:['三角中织女星最亮','Vega tops the trio'],
    strokes:[[7001,7557,7924,7001]], labels:[7001,7557,7924] },
  { month:10, bearing:18, elevation:43, name:['仙后座','Cassiopeia'], clue:['五颗星像字母 W','Five stars make a W'],
    strokes:[[21,168,264,403,542]], labels:[424] },
];
const names = {
  21:['王良一','Caph'],168:['王良四','Schedar'],264:['策','γ Cas'],403:['δ Cas','Ruchbah'],542:['ε Cas','Segin'],
  424:['北极星','Polaris'],1457:['毕宿五','Aldebaran'],1708:['五车二','Capella'],1713:['参宿七','Rigel'],
  1790:['参宿五','Bellatrix'],1852:['参宿三','Mintaka'],1903:['参宿二','Alnilam'],1948:['参宿一','Alnitak'],
  2004:['参宿六','Saiph'],2061:['参宿四','Betelgeuse'],2491:['天狼星','Sirius'],2943:['南河三','Procyon'],
  2990:['北河三','Pollux'],3982:['轩辕十四','Regulus'],4295:['天璇','Merak'],4301:['天枢','Dubhe'],
  4554:['天玑','Phecda'],4660:['天权','Megrez'],4905:['玉衡','Alioth'],5054:['开阳','Mizar'],
  5056:['角宿一','Spica'],5191:['摇光','Alkaid'],5340:['大角星','Arcturus'],6134:['心宿二','Antares'],
  7001:['织女星','Vega'],7557:['牛郎星','Altair'],7924:['天津四','Deneb'],8728:['北落师门','Fomalhaut'],
};
const starName = id => names[id] ? t(...names[id]) : 'HR '+id;
const { cos, sin, asin, atan2 } = Math;
const lat = 31.2*DEG;
const start = 20*60+30, end = 27*60+30;

// US Naval Observatory, approximate GMST and local horizontal coordinates.
// https://aa.usno.navy.mil/faq/GAST  https://aa.usno.navy.mil/faq/alt_az
// Use UTC for UT1 and omit nutation and proper motion at chart resolution.
export function sidereal(month, minutes) {
  const days = (Date.UTC(2026,month-1,15,-8)-Date.UTC(2000,0,1,12))/86400000+minutes/1440;
  return wrap(280.46061837+360.98564736629*days+121.5,360);
}

const stars = catalogue.map(([id,ra,dec,mag,bv]) => ({
  id, mag, x:cos(dec*DEG)*cos(ra*DEG), y:cos(dec*DEG)*sin(ra*DEG), z:sin(dec*DEG),
  color: bv > 1.5 ? '#ffb08a' : bv > .8 ? '#ffddab' : bv != null && bv < .2 ? '#bfdaff' : white,
}));
const byId = new Map(stars.map(s=>[s.id,s]));
const signposts = stars.filter(s=>names[s.id]);
const constellation = new Set(skies.flatMap(s=>s.strokes.flat()));

// Rotate into local east, north and up once per frame. Stereographic projection
// keeps the small shapes recognisable as they cross the sides of the window.
export function skyView(lst, bearing, elevation, scale, w, h) {
  const [a,b] = [cos(lst*DEG),sin(lst*DEG)];
  const [u,v] = [cos(bearing*DEG),sin(bearing*DEG)];
  const [p,q] = [cos(elevation*DEG),sin(elevation*DEG)];
  const [m,n] = [cos(lat),sin(lat)];
  return star => {
    const meridian = a*star.x + b*star.y;
    const east = a*star.y - b*star.x, north = m*star.z-n*meridian, up = n*star.z+m*meridian;
    const forward = east*v+north*u, depth = p*forward+q*up;
    const f = 2*scale/Math.max(.01,1+depth);
    return {
      x:w/2+f*(east*u-north*v), y:h*.44-f*(p*up-q*forward),
      up, east, north, visible:up>0 && depth>-.35,
    };
  };
}

const altitude = pos => asin(clamp(pos.up,-1,1))/DEG;
const bearing = pos => wrap(atan2(pos.east,pos.north)/DEG,360);
export function locate(hr,lst) {
  const pos = skyView(lst,0,0,1,1,1)(byId.get(hr));
  return {altitude:altitude(pos),bearing:bearing(pos)};
}

// A paper-cut skyline framing the chart, with a small observatory dome.
function horizon(c,w,h,az,offset) {
  const y = h-31+offset;
  if (offset>h*.2) return;
  for (let i=0;i<3;i++) {
    const ridge = [[0,h]];
    for (let x=0;x<w+3;x+=3) {
      const a=az*DEG+(x-w/2)/(h*.74)+i*1.7;
      ridge.push([x,y-h*(.075-i*.028+.018*sin(7*a)+.011*sin(14*a)+.003*cos(a*67))]);
    }
    ridge.push([w,h]);
    path(c,ridge,null,0,['#263a51','#172b40','#0b1829'][i]);
  }
  c.save();
  c.translate(w*.83,y-h*.012);
  c.scale(h/425,h/425);
  c.fillStyle='#102034';
  c.fillRect(-18,-17,36,18);
  c.beginPath();
  c.arc(0,-17,18,Math.PI,Math.PI*2);
  c.fill();
  c.strokeStyle='#7f96a9';
  c.lineWidth=1.2;
  c.stroke();
  path(c,[[-7,-34],[-17,-26],[-13,-18],[-4,-32]],null,0,'#060f1d');
  line(c,-10,-25,-26,-36,'#7f96a9',7);
  line(c,-10,-25,-26,-36,'#0c1729',5);
  line(c,-25,-38,-29,-32,'#6f899e',2);
  line(c,-19,-17,19,-17,'#718ba0',2);
  for (const x of [-12,-7,7,12]) line(c,x,-12,x,-9,gold,2);
  c.restore();
}

function compass(c,w,h,az,scale) {
  const y=h-31;
  c.fillStyle='#0b1829';
  c.fillRect(0,y,w,31);
  const labels = t(['北','东北','东','东南','南','西南','西','西北'],['N','NE','E','SE','S','SW','W','NW']);
  const step = scale*DEG;
  for(let i=0;i<360;i+=5) {
    const x = w/2+step*(wrap(i-az+180,360)-180);
    if(x<3 || x>w-3) continue;
    line(c,x,y,x,y+(i%15?3:6),i%45? '#6c8096' : white,1);
    if (i%45===0 && x>18 && x<w-18) label(c,labels[i/45],x,y+18,white,13);
  }
  path(c,[[w/2-5,y-6],[w/2+5,y-6],[w/2,y+1]],null,0,gold);
}

// Keep moving captions clear of each other, the header, bright stars and horizon.
function captions(c,w,h,points,hits) {
  const size = w<450?13:15;
  c.font = '500 '+size+'px system-ui, sans-serif';
  const boxes = points.map(({x,y})=>[x,y,6,6]);
  return (text,point,color,side=1,id) => {
    if (!point?.visible || point.x<6 || point.x>w-6 || point.y<6 || point.y>h-46) return;
    const tw = c.measureText(text).width/2+3;
    for(const [dx,dy] of [[side,0],[-side,0],[0,1],[0,-1],[1,-1],[-1,1]]) {
      const x = point.x+dx*(tw+12), y = point.y+dy*21;
      if(x-tw<6 || x+tw>w-6 || y<46 || y>h*.78) continue;
      if(boxes.some(([u,v,a,b])=>Math.abs(u-x)<a+tw && Math.abs(v-y)<b+11)) continue;
      boxes.push([x,y,tw,11]);
      if (id) hits.push({x,y,id,tw});
      c.fillStyle='#0b192de6';
      c.fillRect(x-tw,y-10,tw*2,20);
      label(c,text,x,y,color,size);
      return;
    }
  };
}

const clock = minutes => [Math.floor(minutes/60)%24,minutes%60].map(x=>String(x).padStart(2,'0')).join(':');

export function nightsky(s) {
  s.season ??= 0;
  s.minute ??= start;
  s.az ??= skies[s.season].bearing;
  s.el ??= skies[s.season].elevation;
  s.lines ??= true;
  let drag, hits, scale, lst;
  const read = readings(t('恒星','Star'),t('高度角','Altitude'),t('方位角','Azimuth'),t('视星等','Magnitude'));
  function stop() { s.playing = false; play.sync(); }
  function setTime(m) { s.minute=m; timer.set(Math.round(m)); }
  const play = player(s,()=>{ if (s.minute>=end) setTime(start); });
  const timer = range('night-time',t('北京时间','UTC+8'),start,end,1,Math.round(s.minute),clock,m=>{ stop(); setTime(m); });
  const presets = choices(skies.map(({name},i)=>[i,t(['猎户座','北斗','夏三角','仙后座'][i],
    ['Orion','Dipper','Triangle','Cas'][i]),null,t(...name)]),s.season,i=>{
    stop();
    s.season=i;
    s.az=skies[i].bearing;
    s.el=skies[i].elevation;
    s.focus=null;
    s.zoom=0;
    s.lines=true;
    setTime(i?1260:start);
    sync();
  },'four');
  const lines = button('sky-lines',t('连线','Lines'),()=>{ s.lines=!s.lines; sync(); });
  const trails = button('sky-trails',t('星轨','Trails'),()=>{ s.trails=!s.trails; sync(); });
  const zoom = button('sky-zoom','',()=>{
    s.zoom=s.zoom?0:(s.focus?1.6:1.22);
    if (s.zoom) {
      s.wide=[s.az,s.el];
      if (s.focus) {
        const pos = locate(s.focus,lst);
        if (pos.altitude>0) { s.az=pos.bearing; s.el=pos.altitude; }
      } else s.el=Math.min(90,s.el+2);
    } else [s.az,s.el]=s.wide;
    sync();
  },'target');
  function sync() {
    lines.setAttribute('aria-pressed',s.lines);
    trails.setAttribute('aria-pressed',!!s.trails);
    zoom.show(s.zoom?t('拉远','Zoom out'):t('拉近','Zoom in'),'target');
  }
  sync();
  controls(presets,row('with-action',timer,play),row('triple',lines,trails,zoom));
  hint(t('拖动转向 · 点星星','Drag to turn · Tap stars'));

  function draw(c,w,h) {
    const sky=skies[s.season], minute=Math.round(s.minute);
    lst=sidereal(sky.month,s.minute);
    scale=h*(s.zoom || .91);
    const view=st=>skyView(st,s.az,s.el,scale,w,h);
    const project=view(lst);
    // Replace the generic decorative stars supplied by the lab canvas.
    c.fillStyle='#0b192d';
    c.fillRect(0,0,w,h);
    const points=new Map(signposts.map(star=>[star.id,project(star)]));
    if (s.focus && !points.has(s.focus)) points.set(s.focus,project(byId.get(s.focus)));
    const offset=Math.max(0,s.el-sky.elevation)*DEG*scale;
    const skyBottom=h-31-(s.zoom?0:Math.max(0,h*.095-offset));
    hits=[];
    if (s.trails) {
      const past=Array.from({length:13},(_,i)=>view(sidereal(sky.month,s.minute-i*5)));
      for (const star of stars) {
        if(star.mag>4) continue;
        c.beginPath();
        let started=false;
        for(const chart of past) {
          const {x,y,visible}=chart(star);
          if (!visible) { started=false; continue; }
          if (started) c.lineTo(x,y);
          else c.moveTo(x,y);
          started=true;
        }
        c.lineWidth=star.mag<2?1.4:.85;
        c.strokeStyle=star.color+(star.mag<2?'8f':'44');
        c.stroke();
      }
    }
    if (s.lines) for (const field of skies) {
      const primary = field===sky;
      for(const stroke of field.strokes) {
        let prev;
        for (const id of stroke) {
          const p=points.get(id);
          if (prev?.visible && p.visible) line(c,prev.x,prev.y,p.x,p.y,primary?mint:'#81aec2',primary?1.7:1.15);
          prev=p;
        }
      }
      if (primary && field.guide) {
        const [a,b]=field.guide.map(id=>points.get(id));
        if (a.visible && b.visible) {
          const f=12/Math.hypot(a.x-b.x,a.y-b.y);
          c.setLineDash([5,5]);
          arrow(c,a.x,a.y,b.x+f*(a.x-b.x),b.y+f*(a.y-b.y),gold,1.5);
          c.setLineDash([]);
        }
      }
    }
    for(const star of stars) {
      const {id,mag,color}=star, pos=points.get(id) || project(star);
      const {x,y}=pos;
      if (!pos.visible || x<0 || x>w || y<0 || y>h-31) continue;
      const major=constellation.has(id) || id===424;
      const size=(.55+Math.max(0,5.8-mag)**2*.095)*(w<450?.91:1.13);
      c.globalAlpha=major?1:clamp(1.9-mag*.25,.35,1);
      if (mag<1.5) sparkle(c,x,y,size*2.25,color);
      disc(c,x,y,major?Math.max(2.3,size):size,color,major?'#0b192d':null,.9);
      if (mag<1.5) disc(c,x,y,size*.48,white);
      if(y<skyBottom) hits.push({x,y,id});
    }
    c.globalAlpha=1;
    if (!s.zoom) horizon(c,w,h,s.az,offset);
    compass(c,w,h,s.az,scale);
    const caption=captions(c,w,h,[...points.values()].filter(p=>p.visible),hits);
    const id=s.focus || sky.labels[0], pos=points.get(id);
    const inView=pos.visible && pos.x>=0 && pos.x<=w && pos.y>=0 && pos.y<skyBottom;
    if (s.focus && inView) {
      disc(c,pos.x,pos.y,11,null,gold,1.7);
      caption(starName(id),pos,gold);
    }
    if (s.lines) {
      for (const field of skies) {
        const anchor=field===skies[1]?4660:field.strokes[0][1];
        if (field===skies[2] || !field.strokes[0].every(hr=>points.get(hr).visible)) continue;
        caption(t(...field.name),points.get(anchor),mint);
      }
      for (const hr of sky.labels) if(hr!==s.focus)
        caption(starName(hr),points.get(hr),gold,[2061,4301,7924].includes(hr)?-1:1,hr);
    }
    const date=t(sky.month+' 月 '+(minute>=1440?16:15)+' 日',
      ['Jan','Mar','Jul','Oct'][s.season]+' '+(minute>=1440?16:15));
    const stamp=t('上海','Shanghai')+'  ·  '+date;
    c.font='500 14px system-ui, sans-serif';
    c.fillStyle='#0b192d';
    c.fillRect(10,9,c.measureText(stamp).width+8,24);
    c.fillRect(w-66,9,56,24);
    label(c,stamp,14,21,white,14,'left');
    label(c,clock(minute),w-14,21,gold,16,'right');
    const alt=Math.round(altitude(pos))+'°', az=Math.round(bearing(pos))%360+'°';
    read(starName(id),alt,az,byId.get(id).mag.toFixed(2));
    const facing=t('朝向 ','Facing ')+Math.round(s.az)%360+'°';
    result(s.focus ? starName(id)+' · '+alt : inView ? t(...sky.clue) : facing);
  }
  return { draw,
    discovered: () => s.focus && names[s.focus],
    drag(x,y,startDrag) {
      if (startDrag) {
        stop();
        drag={x,y,az:s.az,el:s.el};
        return;
      }
      s.az=wrap(drag.az+(drag.x-x)/(scale*DEG*Math.max(.55,cos(drag.el*DEG))),360);
      s.el=clamp(drag.el+(y-drag.y)/(scale*DEG),s.zoom?18:30,90);
    },
    tap(x,y) {
      let closest=Infinity;
      s.focus=null;
      for(const hit of hits) {
        if (hit.tw && Math.abs(hit.x-x)<=hit.tw && Math.abs(hit.y-y)<12) { s.focus=hit.id; break; }
        const d=Math.hypot(hit.x-x,hit.y-y);
        const score=names[hit.id]?d*.22:d;
        if (d<(names[hit.id]?21:9) && score<closest) { closest=score; s.focus=hit.id; }
      }
    },
    tick(dt) {
      if (!s.playing) return false;
      setTime(Math.min(end,s.minute+dt*28));
      if (s.minute>=end) stop();
      return s.playing;
    },
  };
}
