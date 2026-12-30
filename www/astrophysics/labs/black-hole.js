import { lightRay, schwarzschild, clockRate, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { controls, tools, readings, range, row, hint, element, svgElement, choices, player, result } from '../ui.js';
import { disc, label, path, line, arrow, gold, white, mint, coral, ink } from '../draw.js';

function analog(title) {
  const node = element('div','clock');
  const svg = svgElement('svg',{ viewBox:'0 0 80 80', 'aria-hidden':true });
  svg.append(svgElement('circle',{ cx:40,cy:40,r:38,fill:'#fffdf8',stroke:'#bdb39e' }));
  for (let i=0;i<60;i++) svg.append(svgElement('path',{
    d: i%5 ? 'M40 6v1' : 'M40 5v5', stroke:i%5 ? '#cfc6b4' : '#4b4942', transform:'rotate('+ i*6 +' 40 40)',
  }));
  const minute = svgElement('path',{ d:'M40 41V19', 'stroke-width':3 });
  const second = svgElement('path',{ d:'M40 46V10', stroke:'#9b3325', 'stroke-width':2 });
  svg.append(minute,second,svgElement('circle',{ cx:40, cy:40, r:2, fill:'#9b3325' }));
  const digital = element('b'), rate = element('span');
  node.append(title,svg,digital,rate);
  node.update = (seconds,speed) => {
    minute.setAttribute('transform','rotate('+seconds*.1+' 40 40)');
    second.setAttribute('transform','rotate('+seconds*6+' 40 40)');
    const tenths = Math.floor(seconds*10);
    const pad = n => String(Math.floor(n)).padStart(2,'0');
    const stamp = pad(tenths/600)+':'+pad(tenths/10%60)+'.'+tenths%10;
    if (digital.textContent !== stamp) digital.textContent = stamp;
    const ratio = speed.toFixed(3)+'×';
    if (rate.textContent !== ratio) rate.textContent = ratio;
  };
  return node;
}

function trace(b) {
  const ray = lightRay(Math.abs(b));
  // Accumulate geometric length only for the moving markers. The path itself
  // comes entirely from integrating the null geodesic.
  let length = 0;
  const points = [], distances = [];
  for (const [x,y] of ray.path) {
    if (Math.hypot(x,y) > 45) continue;
    const p = [x,Math.sign(b)*y];
    if (points.length) length += Math.hypot(x-points.at(-1)[0],p[1]-points.at(-1)[1]);
    points.push(p);
    distances.push(length);
  }
  return { ...ray, points, distances, length };
}

export function lens(s, laser) {
  s.mass ??= 10;
  s.b ??= 2.6;
  s.r ??= 3;
  s.near ??= 0;
  s.far ??= 0;
  s.playing ??= !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rays, view, moveProbe, grabOffset;
  const read = readings(t('视界 rₛ','Horizon rₛ'),t('光子球','Photon sphere'),t('临界 b','Critical b'),t('钟速','Ship rate'));
  const mass = range('hole-mass',t('质量','Mass'),5,50,1,s.mass,x => x+' M☉',v => { s.mass=v; update(); });
  const aim = range('impact',t('瞄准','Aim'),.5,6,.001,s.b,x => x.toFixed(3)+' rₛ',setImpact);
  const presets = choices([[2,t('捕获','Capture'),'capture'],[2.6,t('绕行','Loop'),'loop'],[4,t('偏折','Bend'),'bend']],s.b,setImpact,'triple presets');
  const ship = analog(t('飞船','Ship')), far = analog(t('远方','Far away'));
  const distance = range('probe',t('悬停半径','Hover radius'),1.05,10,.01,s.r,x => x.toFixed(2)+' rₛ',v => { s.r = v; update(); });
  const play = player(s, null, true);
  controls(row('clocks',ship,play,far));
  if (laser) {
    controls(aim,presets);
    tools(distance,mass);
  } else controls(distance,mass);
  hint(laser ? t('拖光束或飞船','Drag ray or ship') : t('拖飞船','Drag ship'));

  function setImpact(v) {
    s.b = v;
    aim.set(v);
    presets.select(v);
    rays = [trace(v)];
    const ray = rays[0];
    const angle = ray.deflection?.toFixed(1)+'°';
    result(ray.outcome === 'captured' ? t('已捕获','Captured') :
      ray.outcome === 'loop' ? t('绕行','Loop')+' · '+angle : t('偏折 ','Bent ')+angle);
  }
  if (laser) setImpact(s.b);
  else rays = [.85,2.17,2.8,3.9,5.2,6.4].flatMap(b => [trace(b),trace(-b)]);

  function update() {
    const rs = schwarzschild(s.mass);
    if (!laser) result('r = '+(rs*s.r).toFixed(1)+' km');
    read(rs.toFixed(1)+' km',(1.5*rs).toFixed(1)+' km','2.598 rₛ',clockRate(s.r).toFixed(3)+'×');
  }
  update();

  function draw(c,w,h) {
    // Centre the scene below the labels so the top chevron fits at maximum aim.
    const top = 34, x = w*.45, y = (h+top)/2, unit = Math.min((h-62)/13.8,w/19.5);
    const a = .41, dx = Math.cos(a), dy = Math.sin(a);
    view = { x,y,unit,dx,dy };
    const screen = ([u,v]) => [x+u*unit,y-v*unit];
    label(c,'rₛ = '+schwarzschild(s.mass).toFixed(1)+' km',15,21,gold,14,'left');
    label(c,t('光子球','Photon sphere')+' · 1.5 rₛ',w-15,21,mint,13,'right');
    c.save();
    c.beginPath();
    c.rect(0,top,w,h-top);
    c.clip();
    for (const d of [3,5,7,9]) disc(c,x,y,d*unit,null,'#a7b9d01c');
    disc(c,x,y,1.5*unit,'#442e2a');
    c.setLineDash([3,4]);
    disc(c,x,y,unit*1.5,null,mint,1.5);
    c.setLineDash([]);
    if (laser) {
      c.setLineDash([4,5]);
      line(c,0,y-unit*s.b,w,y-unit*s.b,'#fff5da55');
      line(c,0,y,x,y,'#fff5da55');
      c.setLineDash([]);
    }
    for (const ray of rays) {
      const color = ray.outcome === 'captured' ? coral : gold;
      path(c,ray.points.map(screen),color+(laser?'ff':'b8'),laser?2.7:1.3);
      // These moving marks show direction, not coordinate speed.
      const offset = (s.far * 4) % 9;
      let i=1;
      for (let d=offset;d<ray.length;d+=9) {
        while (ray.distances[i] < d) i++;
        const p = ray.points[i-1], q = ray.points[i];
        const f = (d-ray.distances[i-1])/(ray.distances[i]-ray.distances[i-1]);
        disc(c,...screen([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]),laser?3:1.85,white);
      }
    }
    disc(c,x,y,unit,'#010205',gold,1.4);
    if (laser) {
      const v = y-unit*s.b;
      disc(c,25,v,17,ink,mint,1.6);
      arrow(c,18,v,33,v,gold,2.4);
      for (const k of [-1,1]) path(c,[[20,v+22*k],[25,v+27*k],[30,v+22*k]],mint,2);
    }
    const ex = x+unit*dx, ey = y+unit*dy;
    c.setLineDash([3,5]);
    line(c,ex,ey,x+10*unit*dx,y+10*unit*dy,mint,1.5);
    c.setLineDash([]);
    for (let i=2;i<=10;i++) disc(c,x+i*unit*dx,y+i*unit*dy,1.5,mint);
    const marker = Math.max(unit*s.r,unit+23);
    const sx = x+marker*dx, sy = y+marker*dy;
    view.shipX = sx;
    view.shipY = sy;
    if (marker > unit*s.r) {
      disc(c,x+unit*s.r*dx,y+unit*s.r*dy,2.5,mint);
      line(c,x+unit*s.r*dx,y+unit*s.r*dy,sx,sy,mint,1.5);
    }
    disc(c,sx,sy,20,ink,mint,2);
    path(c,[[sx-11,sy+8],[sx,sy-13],[sx+11,sy+8],[sx,sy+4]],null,0,white);
    disc(c,sx,sy,3,'#236a73');
    line(c,sx,sy+8,sx,sy+13,coral,2);
    c.restore();
  }
  return { draw, drag(px,py,start) {
    if (!view || (!start && moveProbe === undefined)) return;
    const { x,y,unit,dx,dy } = view;
    const radius = ((px-x)*dx+(py-y)*dy)/unit;
    if (start) {
      const onShip = Math.hypot(view.shipX-px,view.shipY-py)<22;
      moveProbe = onShip || !laser || (px>=x-12 && py>=y-8);
      grabOffset = onShip ? radius-s.r : 0;
    }
    if (moveProbe) {
      s.r = clamp(Math.round(100*(radius-grabOffset))/100,1.05,10);
      distance.set(s.r);
      update();
    } else setImpact(clamp(Math.round((y-py)/unit*1000)/1000,.5,6));
  }, tick(dt) {
    if (s.playing) {
      s.far += dt;
      s.near += dt*clockRate(s.r);
    }
    far.update(s.far,1);
    ship.update(s.near,clockRate(s.r));
    return s.playing;
  }};
}
