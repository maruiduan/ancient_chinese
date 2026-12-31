// USGS, Finding Your Way with Map and Compass (scale bars, bearings, declination)
// https://pubs.usgs.gov/fs/2001/0035/report.pdf
// USGS, Topographic Map Symbols (contours and slope)
// https://pubs.usgs.gov/gip/TopographicMapSymbols/topomapsymbols.pdf
// The island is an exercise map. Local coordinates are metres east and north
// of camp. For this small map, grid, true and magnetic north coincide.
const tau=Math.PI*2;
const stops=[[300,400],[-400,0],[0,-300],[300,-300]];
const directions=[['北','N'],['东北','NE'],['东','E'],['东南','SE'],
  ['南','S'],['西南','SW'],['西','W'],['西北','NW']];
const ink='#3a3932', teal='#076057', red='#b43523', paper='#fff7e4';

export function survey(east,north) {
  const distance=Math.round(Math.hypot(east,north));
  const bearing=distance ? (Math.round(Math.atan2(east,north)*360/tau)+360)%360 : null;
  return {distance,bearing,height:Math.max(0,Math.round(terrain(east,north)))};
}

export function turn(x,y,quarters) {
  return [[x,y],[-y,x],[-x,-y],[y,-x]][(quarters%4+4)%4];
}

// Shared by the contour renderer and the height readout. Above sea level,
// light, irregular ridges lead up to a steep summit NE of the camp.
function terrain(x,y) {
  const a=x+28*Math.sin(y/55)+8*Math.cos((x+y)/19);
  const b=y+30*Math.cos(x/71)+12*Math.sin((x-y)/32);
  function hill(cx,cy,w,h) {
    const r=((a-cx)/w)**2+((b-cy)/h)**2;
    return r<1 ? (1-r)**2 : 0;
  }
  return -26+82*hill(70,15,729,751)+161*hill(310,430,371,445)
    +49*hill(-360,0,231,196)+83*hill(88,-393,493,378)
    +123*hill(-1154,320,615,692)+86*hill(1390,-334,748,888)
    +92*hill(-640,-956,530,640)+111*hill(722,1384,775,582)
    +39*hill(890,55,178,130)+39*hill(-780,-381,183,213);
}

// Stipple, hill shading and antialiased contours are printed only when the
// map changes. During a drag we can reuse this sheet without resampling it.
function sheet(w,h,view,lines) {
  const {cx,cy,scale,angle}=view;
  const map=document.createElement('canvas');
  map.width=Math.ceil(w*1.5);
  map.height=Math.ceil(h*1.5);
  const c=map.getContext('2d'), pixels=c.createImageData(map.width,map.height);
  // Sample every two CSS pixels, then interpolate. The smaller grid still
  // resolves the bends in the coast while keeping quarter turns responsive.
  const stride=map.width+4, heights=new Float32Array(stride*(map.height+4));
  const [dx,dy]=turn(1,0,-angle);
  for (let j=0;j<=map.height+2;j+=3) {
    const y=(cy-j*h/map.height)/scale;
    for (let i=0;i<=map.width+2;i+=3) {
      const x=(i*w/map.width-cx)/scale;
      const k=j*stride+i;
      heights[k]=terrain(dx*x-dy*y,dy*x+dx*y);
      if (!i) continue;
      const step=(heights[k]-heights[k-3])/3;
      heights[k-1]=heights[k]-step;
      heights[k-2]=heights[k-3]+step;
    }
    if (!j) continue;
    for (let k=j*stride;k<=j*stride+map.width;k++) {
      const step=(heights[k]-heights[k-3*stride])/3;
      heights[k-stride]=heights[k]-step;
      heights[k-2*stride]=heights[k-3*stride]+step;
    }
  }
  const water=[[173,220,214],[147,207,210],[129,192,201]];
  const sand=[245,220,168],coast=[63,121,130],contour=[131,83,46];
  const rock=[[225,225,182],[203,219,161],[172,202,151],[161,192,135],
    [204,199,141],[221,192,140],[227,184,130],[227,168,118],[239,200,158]];
  let seed=82;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for (let j=0;j<map.height;j++) for (let i=0;i<map.width;i++) {
    const k=j*stride+i,z=heights[k], shore=z<0;
    const rgb=shore ? water[Math.min(2,Math.floor(-z/10))]
      : z<5 ? sand : rock[Math.min(rock.length-1,Math.floor(z/20))];
    const east=heights[k+1]-z, south=heights[k+stride]-z;
    const slope=Math.sqrt(east*east+south*south);
    const dist=Math.abs(z-Math.round(z/20)*20)/Math.max(.01,slope);
    const line=shore || Math.abs(z)<10 ? coast : contour;
    const weight=Math.min(1,Math.max(0,1.35-dist))*(Math.abs(z)<10 ? .9 : lines && !shore ? .7 : 0);
    const shade=(rand()-.5)*15+Math.max(-24,Math.min(24,(east+south)*18));
    for (let l=0;l<3;l++) pixels.data[4*(j*map.width+i)+l]=rgb[l]+shade+(line[l]-rgb[l])*weight;
    pixels.data[4*(j*map.width+i)+3]=255;
  }
  c.putImageData(pixels,0,0);
  c.scale(map.width/w,map.height/h);
  for (let i=0;i<w*h/165;i++) {
    const x=rand()*w,y=rand()*h;
    const [a,b]=turn((x-cx)/scale,(cy-y)/scale,-angle);
    const z=terrain(a,b);
    if (z< -15 && i%3===0) {
      path(c,[[x,y],[x+4,y-1],[x+9,y+.3],[x+15,y-1]],null,'#ecf8ed80',1.1);
    } else if (z>13 && z<80 && Math.sin(a/105)+Math.sin(b/66)>.22) {
      const r=1.7+rand()*2;
      path(c,[[x-r,y],[x,y-2.6*r],[x+r,y]],i%2?'#47735b':'#699361','#385b43aa',.5);
      path(c,[[x,y-2*r],[x,y+r*.6]],null,'#344b39aa',.75);
    }
  }
  return map;
}

function path(c,points,fill,stroke,width=1) {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  if (fill) { c.closePath(); c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}
function disc(c,x,y,r,fill,stroke,width=1) {
  c.beginPath(); c.arc(x,y,r,0,tau);
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}
function label(c,text,x,y,size,color=ink) {
  c.font='bold '+size+'px "Noto Sans CJK SC","Lucca Han",sans-serif';
  c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color;
  c.fillText(text,x,y);
}

function landmark(c,x,y,size,index) {
  c.save(); c.translate(x,y); c.scale(size,size);
  const shape=(points,tint)=>path(c,points,tint,'#523f2a',1.4);
  c.beginPath(); c.ellipse(2,1,15,4,0,0,tau); c.fillStyle='#54472347'; c.fill();
  if (index===-1) {
    shape([[-19,0],[-8,-19],[9,-21],[20,-2],[5,1]],'#e7a342');
    shape([[-19,0],[-8,-19],[5,1]],'#ffcf77');
    shape([[-13,0],[-8,-13],[-2,0]],'#604b32');
    path(c,[[8,-20],[13,-5]],null,'#ffe0a9',1.5);
  } else if (index===0) {
    for (const s of [-1,1]) {
      path(c,[[s*9,0],[s*6,-20],[-s*9,0]],null,'#57442c',2);
    }
    shape([[-9,-14],[-9,-25],[9,-25],[9,-14]],paper);
    shape([[-12,-23],[0,-31],[12,-23]],red);
    for (const a of [-5,0,5]) path(c,[[a,-21],[a,-18]],null,ink,2.4);
    path(c,[[-12,-14],[12,-14]],null,ink,2.6);
  } else if (index===1) {
    shape([[-8,0],[-4,-24],[4,-24],[8,0]],paper);
    shape([[-6,-8],[-5,-15],[5,-15],[6,-8]],red);
    shape([[-5,-21],[-5,-29],[5,-29],[5,-21]],'#ffce68');
    shape([[-7,-29],[0,-34],[7,-29]],red);
    path(c,[[-7,-21],[7,-21]],null,ink,2);
  } else {
    shape([[-10,0],[-8,-15],[8,-15],[10,0]],paper);
    shape([[-12,-14],[0,-24],[12,-14]],red);
    shape([[-2,0],[-2,-7],[2,-7],[2,0]],'#886546');
    if (index===3) {
      c.translate(0,-16); c.rotate(-.5);
      for (let j=0;j<4;j++) {
        shape([[0,0],[0,-16],[5,-16],[3,-5]],paper);
        c.rotate(tau/4);
      }
      disc(c,0,0,2.5,red,ink);
    }
  }
  c.restore();
}

function compass(c,{ux,uy,r,angle},bearing,t) {
  c.save(); c.translate(ux,uy);
  disc(c,2,4,r,'#4938164f');
  disc(c,0,0,r,'#b18749','#5a4024',2);
  disc(c,0,-1,r*.946,'#f4d695','#f8d893',1.5);
  disc(c,0,0,r*.902,'#fff6db','#704624',1.6);
  disc(c,0,0,r*.85,null,'#907143',.9);
  for (let i=0;i<72;i++) {
    c.rotate(tau/72);
    path(c,[[0,-r*.84],[0,-r*(i%3 ? .80 : .745)]],null,'#544531',i%3 ? .75 : 1.3);
  }
  c.rotate(-angle*tau/4);
  for (let j=0;j<8;j+=2) {
    c.save(); c.translate(0,-r*.605); c.rotate(angle*tau/4);
    c.rotate(-j*tau/8);
    label(c,t(...directions[j]),0,0,Math.max(11,r*.17),j ? ink : red);
    c.restore();
    c.rotate(tau/4);
  }
  for (let i=0;i<8;i++) {
    path(c,[[0,-r*.45],[-r*.073,0],[0,0]],'#dac8a2','#9b8355',.8);
    path(c,[[0,-r*.45],[r*.073,0],[0,0]],'#f6e5c7','#9b8355',.8);
    c.rotate(tau/8);
  }
  for (const tint of [red,'#304c51']) {
    path(c,[[0,-r*.46],[-r*.095,0],[r*.095,0]],tint,ink,1);
    path(c,[[0,-r*.46],[0,0],[r*.095,0]],'#ffffff4d');
    c.rotate(tau/2);
  }
  disc(c,0,0,r*.09,'#dda74a',ink,1.2);
  disc(c,0,0,r*.041,'#6d4c29');
  if (bearing!==null) {
    c.rotate(bearing*tau/360);
    path(c,[[0,-r*1.075],[-r*.135,-r*.8],[r*.135,-r*.8]],teal,paper,1.6);
  }
  c.restore();
}

function layout(w,h,angle) {
  const side=Math.min(w,h),wide=w>1.93*h;
  const cy=h*.528;
  // Leave a flagpole's height of headroom at the northernmost point.
  const scale=Math.min(side*(wide ? .00075 : .000675),Math.max(1,cy-44)/500);
  const r=wide ? Math.max(1,(h-70)/2.15) : side*.14;
  const ux=wide ? w-.52*h : w-r-.047*side;
  const uy=wide ? (h-42)/2 : r+.05*side;
  const cx=wide ? (w-.9*h)/2 : w*.405;
  function point(e,n) {
    const [x,y]=turn(e,n,angle);
    return [cx+x*scale,cy-y*scale];
  }
  return {cx,cy,ux,uy,r,angle,scale,point,wide,side};
}

function drawMap(c,w,h,view,map,pin,bearing,t) {
  const {cx,cy,scale,point,wide,side}=view;
  c.save();
  c.beginPath(); c.roundRect(6,6,w-12,h-12,5); c.clip();
  c.drawImage(map,0,0,w,h);
  c.setLineDash([3,4]);
  disc(c,cx,cy,500*scale,null,'#534823a6',1.4);
  c.setLineDash([]);
  for (let i=0;i<stops.length;i++) landmark(c,...point(...stops[i]),Math.min(1,side/355),i);
  const [x,y]=point(...pin);
  path(c,[[cx,cy],[x,y]],null,paper,7);
  path(c,[[cx,cy],[x,y]],null,teal,4);
  landmark(c,cx,cy,Math.min(1.25,side/315),-1);
  const length=Math.hypot(x-cx,y-cy);
  for (let d=100*scale;d<length-6;d+=100*scale) {
    disc(c,cx+(x-cx)*d/length,cy+(y-cy)*d/length,3.8,paper,teal,1.9);
  }
  disc(c,cx,cy,4.5,teal,paper,2);
  // Fly the pennant inward to keep the map edges and compass clear.
  const s=x>cx ? -1 : 1;
  const flag=[[x,y],[x+9*s,y-29]];
  path(c,flag,null,paper,5); path(c,flag,null,ink,2);
  path(c,[[x+9*s,y-29],[x+28*s,y-24],[x+6*s,y-16]],red,paper,1.8);
  disc(c,x,y,7.5,red,paper,2.5);
  disc(c,x,y,2.6,paper);
  c.restore();
  c.lineWidth=2; c.strokeStyle='#927950'; c.strokeRect(6,6,w-12,h-12);
  c.strokeStyle='#fff4da'; c.lineWidth=3;c.strokeRect(8,8,w-16,h-16);
  c.lineWidth=1; c.strokeStyle='#927950'; c.strokeRect(10,10,w-20,h-20);
  compass(c,view,bearing,t);
  const unit=100*scale, barX=wide ? view.ux-2*unit : w-2*unit-32;
  const count=wide ? 4 : 2,barY=h-27;
  c.beginPath(); c.roundRect(barX-14,barY-24,count*unit+34,36,6); c.fillStyle=paper; c.fill();
  for (let i=0;i<count;i++) {
    c.fillStyle=i%2 ? paper : ink; c.fillRect(barX+unit*i,barY,unit,5);
    c.strokeRect(barX+unit*i,barY,unit,5);
  }
  label(c,'0',barX,barY-11,12);
  label(c,count*100+' m',barX+count*unit,barY-11,12);
}

export const exhibit={
  id:'maps',flat:true,title:['地图与方向','Maps'],
  hint:['拖动红旗，离营地多远？','Drag the flag. How far from camp?'],
  guide:[
    '试着把红旗拖到灯塔，再转动地图。方向和距离变了吗？红针指北，绿箭头指向红旗。拖动罗盘边缘，可以只改方向。方位角从北顺时针量起，正东是 90°。这是练习图，假设磁北和正北重合，现实中两者常有偏差。虚线圈半径 500 米，绿线上每隔 100 米有一个白点。量的是水平直线距离，实际山路可能更长。棕色等高线连着海拔相同的点，相邻两条相差 20 米，越密处坡越陡。',
    'Drag the flag to the lighthouse, then turn the map. Do distance and direction change? The red needle points north. Drag the green pointer around the rim to change only the bearing to the flag. Bearings run clockwise from north, so east is 90°. On this practice map magnetic north matches true north. In real life they often differ. The dotted circle has a radius of 500 m. White dots are 100 m apart on the straight, horizontal measure. The path over the hill may be longer. Each brown contour joins places of equal elevation. They step up by 20 m, so close lines mean a steep slope.',
  ],
  readings:`<span><b id="maps-bearing"></b></span>
    <span><span data-en="Direct">直线</span><b id="maps-distance"></b></span>
    <span class="warm"><span data-en="Elev.">海拔</span><b id="maps-height"></b></span>`,
  controls:`<button id="maps-turn" data-en="Turn map">转地图</button>
    <button id="maps-lines" data-en="Contours">等高线</button>
    <button id="maps-next" data-en="Next">换地标</button>`,
  build({$,showText,t,sound,announce}) {
    let pin,stop,angle,lines,view,map,key;
    function read() {
      const {distance,bearing,height}=survey(...pin);
      const dir=bearing===null ? t('营地','Camp') : t(...directions[Math.round(bearing/45)%8])+' '+bearing+'°';
      showText('#maps-bearing',dir);
      showText('#maps-distance',distance+' m');
      showText('#maps-height',height+' m');
      return {dir,distance,height,bearing};
    }
    function report() {
      const {dir,distance,height}=read();
      announce(t('从营地出发，','From camp, ')+dir+' · '+distance+' m · '+t('海拔 ','Elevation ')+height+' m');
      sound('clink');
    }
    function contours(on) {
      lines=on;
      $('#maps-lines').setAttribute('aria-pressed',on);
      $('#maps-lines').classList.toggle('green',on);
    }
    $('#maps-lines').onclick=()=>{contours(!lines);sound();};
    $('#maps-turn').onclick=()=>{angle=(angle+1)%4;sound();};
    $('#maps-next').onclick=()=>{
      stop=(stop+1)%stops.length;
      pin=stops[stop];
      report();
    };
    return {
      reset() {
        angle=stop=0;
        pin=stops[0];
        contours(true);
      },
      moving:()=>false,
      draw(c,w,h) {
        view=layout(w,h,angle);
        const signature=[w,h,angle,lines].join();
        if (signature!==key) {
          map=sheet(w,h,view,lines);
          key=signature;
        }
        drawMap(c,w,h,view,map,pin,read().bearing,t);
      },
      grab(x,y) {
        if (!view) return;
        const {ux,uy,cx,cy,r,scale,point}=view;
        const dial=Math.hypot(x-ux,y-uy)<=r*1.1;
        const length=Math.hypot(...pin)||300;
        const [fx,fy]=point(...pin);
        const grabbed=!dial && Math.hypot(x-fx,(y-fy+12)*.75)<21;
        function move(px,py) {
          // Keep the pole anchored where the finger first caught the flag.
          if (grabbed) { px+=fx-x; py+=fy-y; }
          const [a,b]=turn(px-(dial?ux:cx),(dial?uy:cy)-py,-angle);
          const size=Math.hypot(a,b);
          if (dial && size<6) return;
          const k=dial ? length/size : Math.min(1/scale,500/(size||1));
          pin=[a*k,b*k];
          if (!dial) {
            const near=stops.findIndex(([e,n])=>{
              const [u,v]=point(e,n);
              return Math.hypot(u-px,(v-py-10)*.68)<15;
            });
            if (near!==-1) { stop=near; pin=stops[near]; }
            if (size<8) pin=[0,0];
          }
        }
        return {move,tap:move,end(cancelled) { if (!cancelled) report(); }};
      },
    };
  },
};
