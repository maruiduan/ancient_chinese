import { T, tau, clamp, lerp, smoothstep, random, texture, group, mesh, paint, rock, fire, brass,
  bronze, enamel, ball, box, rod, drum, disc, ring, path, carve, band, bake, particles, pine, boat, ripples, hitBox } from '../craft.js';

function pressureGauge(root) {
  const assembly=group(root,[-3.92,.9,2.12]);
  const g=group(assembly);
  const face=texture(256,256,c=>{
    c.translate(128,128);
    c.fillStyle='#fff3d1';
    c.fillRect(-128,-128,256,256);
    for (const [from,to,color] of [[0,.58,'#388977'],[.59,.79,'#e3a33c'],[.8,1,'#c24224']]) {
      c.beginPath();
      c.strokeStyle=color;
      c.lineWidth=13;
      c.arc(0,0,102,Math.PI*(.8+1.4*from),Math.PI*(.8+1.4*to));
      c.stroke();
    }
    for (let i=0;i<=30;i++) {
      c.save();
      c.rotate(Math.PI*(-.7+i*1.4/30));
      c.lineWidth=i%5?2.5:5;
      c.strokeStyle='#382c22';
      c.beginPath();
      c.moveTo(0,-92);
      c.lineTo(0,i%5?-81:-68);
      c.stroke();
      c.restore();
    }
    c.font='bold 26px Georgia';
    c.textAlign='center';
    c.fillStyle='#6b4626';
    c.fillText('0',-59,66);
    c.fillText('100',55,66);
  });
  for (const x of [-.29,.29]) drum(g,brass,[x,-.72,0],.089,.39);
  box(g,bronze,[0,-.85,0],1.25,.16,.41,.06);
  box(g,brass,[0,-.8,0],1.15,.08,.39,.03);
  disc(g,bronze,[0,0,-.1],.79,.37);
  disc(g,brass,[0,0,.075],.775,.18);
  ring(g,brass,[0,0,.165],.692,.079);
  ring(g,bronze,[0,0,.172],.617,.024);
  mesh(g,new T.CircleGeometry(.61,56),paint(0xffffff,{map:face}),[0,0,.174]);
  disc(g,bronze,[0,0,.22],.098,.09);
  disc(g,brass,[0,0,.277],.066,.039);
  bake(g);
  const needle=group(assembly,[0,0,.205]);
  carve(needle,0xb52312,[[-.052,-.16],[.052,-.16],[.01,.488],[-.01,.488]],0,.025,.006);
  return needle;
}

// Rings of uneven radius give the cone radial ridges and a real hollow vent.
function cone(parent) {
  const mountain=group(parent);
  const count=48, rand=random(540);
  const radii=Array.from({length:count},()=>rand()-.5);
  const levels=[[0,1],[.15,.76],[.36,.59],[.65,.39],[.93,.24],[1,.208],[.92,.152],[.74,.13]];
  const coords=[],colors=[],uv=[],indices=[];
  const tints=[0x59733d,0x896446,0x785045,0x5b3930,0x753c32,0x993523,0x501b11,0x5b1d0a];
  for (const [k,[h,r]] of levels.entries()) {
    for (let i=0;i<count;i++) {
      const a=i/count*tau, ridge=radii[i];
      const radius=r*(1+(.19+rand()*.08)*ridge);
      coords.push(Math.sin(a)*2.08*radius,h+(rand()-.5)*.046+ridge*.03,Math.cos(a)*1.5*radius);
      colors.push(...new T.Color(tints[k]).multiplyScalar(.84+rand()*.27+ridge*.35).toArray());
      uv.push(i/count*6,h*3);
      if (k) {
        const b=(k-1)*count, u=b+i, v=b+(i+1)%count;
        indices.push(u,v,u+count,v,v+count,u+count);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const stone=rock(0xffffff);
  stone.vertexColors=true;
  stone.flatShading=true;
  mesh(mountain,geo,stone);
  const vent=ball(mountain,fire(0xff5915),[0,.919,0],.351,.067,.276);
  ball(vent,fire(0xffb225),[0,.52,0],.77,.6,.73);
  const lava=group(mountain);
  // Fit the rivulets to the same vertices as the slopes.
  function rivulet(i,stop,width) {
    const route=[];
    for (let level=6;level>=stop;--level) {
      const a=(i+(level<4 ? Math.round(Math.sin(level+i)*1.3) : 0)+count)%count;
      const j=(level*count+a)*3;
      route.push([coords[j]*1.025,coords[j+1]+.014,coords[j+2]*1.025]);
    }
    const m=path(lava,fire(0xe73709),route,width);
    const core=path(lava,fire(0xff9920),route,width*.49);
    core.position.y=.016;
    return [m,core];
  }
  for (const i of [4,9,19,31,39,44]) rivulet(i,3+(i%2),.043);
  const flows=[...rivulet(5,0,.071),...rivulet(41,1,.068),...rivulet(10,1,.047)];
  // The front section follows the slope from the chamber to the vent.
  const route=[[0,-.08,1.6],[0,.07,1.57],[-.08,.2,1.2],[.015,.43,.88],[-.04,.59,.74],[.03,.82,.55],[0,1,.3],[0,.96,0]];
  path(mountain,0x522018,route,.134);
  const column=path(mountain,fire(0xf13a0c),route,.099);
  column.position.z=.082;
  column.position.y=.037;
  const core=path(mountain,fire(0xffb825),route.map(([x,y,z])=>[x,y+.051,z+.159]),.043);
  return {mountain,vent,flows,column,core};
}

function arrow(parent,x,y,direction) {
  const g=group(parent,[x,y,1.922]);
  const outline=[[-.47,-.06],[.101,-.06],[.101,-.162],[.45,0],[.101,.162],[.101,.06],[-.47,.06]];
  carve(g,0x613521,outline,.01,.032,.022);
  carve(g,enamel,outline,.046,.04,.01);
  g.scale.x=direction;
  return g;
}

export function volcano({root,$,showText,sound}) {
  let push, target, pressure, erupt, clock, fold=0, edge=-1.22, split=0, base, summit, zoom, aim;
  const molten=fire(0xf44d10,.38), gold=fire(0xffad25);
  const mantle=group(root);
  const drift=x=>.1*Math.sin(2.2*x)+.066*Math.sin(3.2*x+.7);
  const layers=[0,x=>.2+drift(x)*.7,x=>.27+drift(x)*.7,x=>.64+drift(x),x=>.73+drift(x),
    x=>1.15+drift(x),x=>1.24+drift(x),x=>1.59+.12*Math.sin(x*1.2)];
  [0x753d33,0xbd784d,0x92422d,0xc48153,0x9c5039,0xce8e5c,0x894734].forEach((color,i)=>
    band(mantle,rock(color),-5,5,layers[i],layers[i+1],1.78,3.56));
  const rand=random(17);
  for (let i=0;i<66;i++) {
    const x=rand()*9.7-4.85;
    ball(mantle,i%3?0xe0a576:0x743d34,[x,.1+rand()*1.15,1.783],rand()*.051+.02,.024,.014,true);
  }
  bake(mantle);

  const seafloor=x=>1.977-.045*Math.sin(x*1.85)-Math.pow(Math.max(0,x-edge+.68),1.52)*.337;
  const slabBottom=(x,u)=>seafloor(x)-.65*(1-.85*smoothstep(u,.92,1));
  const slab=[];
  const oceanBands=[0,.14,.66,.83,1];
  [0x283436,0x435c6a,0x87a2a0,0x35545e].forEach((color,i)=>{
    const line=f=>(x,u)=>lerp(slabBottom(x,u),seafloor(x),f);
    slab.push(band(root,rock(color),-5,1,line(oceanBands[i]),line(oceanBands[i+1]),1.865,3.63));
  });
  const water=band(root,paint(0x3e6f80,{roughness:.27}),-5,-1,1.79,2.43,1.81,3.61);
  const surface=band(root,paint(0x719fab,{roughness:.22}),-5,-1,2.43,2.525,1.82,3.62);
  const foam=ripples(root,-5,-1.98,2.533,38);
  const sail=boat(root,-3.27,2.55,-.29);
  const birds=group(root);
  for (const [x,y,z,s] of [[-4.41,3.69,-.8,.24],[-4,3.96,-.65,.17],[-3.57,3.83,-.88,.115]]) {
    path(birds,0x665445,[[x-s,y,z],[x-s*.37,y+.018,z],[x,y-.07,z],[x+s*.5,y+.04,z],[x+s,y+.035,z]],.022);
  }
  bake(birds);

  const land=[];
  const ground=x=>2.72+.058*Math.sin(x*2.85)+.042*Math.sin(x*5.22)
    +fold*(.23+.17*Math.cos(4*x)*Math.exp(-x*x*.12))-.49*(1-smoothstep(x,edge+split,edge+split+.88));
  const join=(x,u)=>lerp(1.31+.08*Math.cos(x*1.63),ground(x),u)+(.072+fold*.113)*Math.sin(x*4.12+u*4)*Math.sin(Math.PI*u);
  const boundaries=[0,.095,.27,.37,.57,.63,.84,.925,1];
  [0x684d39,0x9b7052,0xceac7c,0x99684f,0xe6d0aa,0xbf9463,0x664b3b,0x778749].forEach((color,i)=>{
    land.push(band(root,rock(color),-1,5,x=>join(x,boundaries[i]),x=>join(x,boundaries[i+1]),1.827,3.627));
  });
  const left=arrow(root,-2.44,1.62,1), right=arrow(root,3.65,2.16,-1);
  const ocean=[...slab,water,surface,hitBox(left,[0,0,0],1.55,1.25,.22)];
  const continent=[...land,hitBox(right,[0,0,0],1.55,1.25,.22)];
  const ridge=group(root);
  carve(ridge,0x69382c,[[-.53,0],[-.55,.96],[-.15,1.52],[0,1.38],[.21,1.59],[.55,1],[.53,0]],1.85,3.6);
  path(ridge,molten,[[0,0,1.87],[-.09,.8,1.87],[.058,1.42,1.87]],.11);
  path(ridge,gold,[[0,0,1.95],[-.09,.8,1.95],[.058,1.42,1.95]],.042);

  const woods=group(root);
  for (const [x,z,h,tint] of [[-.66,-1.12,.84,1],[-.06,-1.46,1.12,0],[.58,-1.43,.8,2],
    [2.74,-1.25,1.21,2],[3.45,-.89,1.54,0],[4.23,-1.04,1.05,1],[4.59,-.34,1.23,0],
    [3.02,.36,.88,1],[3.52,.69,1.09,0],[4.41,1.17,.8,2],[-.6,.89,.61,0]]) {
    pine(woods,x,2.61,z,h,tint);
  }
  for (let i=0;i<50;i++) {
    const x=rand()<.25?-.79+rand()*.65:2.96+rand()*1.91;
    const s=.08+rand()*.16;
    ball(woods,[0x647939,0x97aa53,0x536841,0x9c825e][i%4],[x,2.74,rand()*3.18-1.56],s,s*.85,s,true);
  }
  bake(woods);

  const {mountain,vent,flows,column,core}=cone(root);
  const chamber=group(root);
  const pocket=group(chamber,[0,1.126,1.89]);
  const shape=[[-.85,0],[-.73,.24],[-.37,.32],[-.07,.45],[.18,.34],[.56,.31],[.81,.16],[.87,-.04],[.66,-.32],[.12,-.37],[-.24,-.46],[-.69,-.25]];
  carve(pocket,0x672519,shape,0,.09,.077);
  carve(pocket,molten,shape,.065,.069,.024);
  ball(pocket,gold,[0,-.017,.08],.69,.29,.052);
  for (let i=0;i<13;i++) {
    ball(pocket,i%2?0xffdf65:0xff7516,[rand()*1.08-.54,rand()*.3-.15,.145],rand()*.049+.02);
  }
  bake(pocket);
  const feed=drum(root,molten,[0,0,1.92],.066,1);
  const source=new T.Vector2(), inlet=new T.Vector2();
  const pipe=group(chamber,[0,1.16,1.94]);
  const route=[[0,0,0],[-.014,.33,0],[.085,.59,0],[-.034,.82,0],[0,1,0]];
  path(pipe,0x5d2f23,route,.134);
  const lava=path(pipe,molten,route.map(([x,y])=>[x,y,.056]),.088);
  const yellow=path(pipe,gold,route.map(([x,y])=>[x,y,.129]),.04);
  for (const s of [-1,1]) {
    path(pipe,molten,[[0,.59,0],[.25*s,.62,0],[.4*s,.76,0],[.65*s,.78,0]],.035);
  }
  const needle=pressureGauge(root);
  const bubbles=particles(root,12,0xffdd67);
  const embers=particles(root,96,gold);
  const bombs=particles(root,50,fire(0xef3610));
  const ash=particles(root,45,0x684439);
  const steam=particles(root,10,paint(0xe3d6bf,{transparent:true,opacity:.59,depthWrite:false}),new T.SphereGeometry(1,12,9));
  const peak=new T.Vector3(), steamRise=1.32, steamDrift=.49;
  const seeds=Array.from({length:96},()=>[rand(),rand(),rand(),rand()]);
  const slider=$('#plates');

  function reshape() {
    fold=Math.max(push,0);
    split=Math.max(0,-push)*2.75;
    edge=-1.22+fold*.24-split*.64;
    const end=lerp(lerp(.07,1.06,fold),edge,split);
    for (const part of slab) part.reshape(-5,end);
    for (const part of land) part.reshape(edge+split,5);
    surface.reshape(-5,edge+split+.66);
    water.reshape(-5,edge+split+.66);
    left.position.x=-2.52+fold*.48-split*.31;
    left.position.y=seafloor(left.position.x)-.32;
    right.position.x=3.91-.69*push;
    right.position.y=join(right.position.x,.58);
    left.scale.x=split>.4 ? -1 : 1;
    right.scale.x=-left.scale.x;
    ridge.visible=split>.02;
    ridge.scale.set(Math.max(.01,split),.74+.29*split,1);
    ridge.position.set(edge+split*.5,1.14,0);
    woods.position.set(-.12*push,.24*fold,0);
    base=2.655+.17*fold;
    const restHeight=1.84, h=restHeight+push*.76;
    mountain.position.set(1.18-.17*push,base,.235);
    mountain.scale.y=h;
    summit=base+h;
    // Frame the tip of the steam at the end of its flight, including the
    // extra lift during an eruption. Separation keeps the resting view.
    const boost=smoothstep(fold,.77,.98);
    aim=.84*fold+.91*boost;
    peak.set(mountain.position.x+steamDrift,base+Math.max(restHeight,h)+steamRise*(1+.5*boost),.15);
    chamber.position.x=mountain.position.x;
    pipe.scale.y=base-1.11;
    // Leave room for the mantle wedge between the advancing slab and pocket.
    // Both the feeder and its bubbles start just above the slab's upper face.
    pocket.position.x=.46*fold;
    source.set(end,seafloor(end)+.13);
    inlet.set(chamber.position.x+pocket.position.x-.19,1.2);
    feed.visible=split===0;
    feed.position.set((source.x+inlet.x)/2,(source.y+inlet.y)/2,1.92);
    feed.scale.y=source.distanceTo(inlet);
    feed.rotation.z=-Math.atan2(inlet.x-source.x,inlet.y-source.y);
    slider.value=Math.round(push*100);
    showText('#height',Math.round(1200+push*1800)+' m');
  }
  function slide(value) {
    target=clamp(value,-.35,1);
    if (target<=.98) erupt=0;
  }
  function collide() {
    sound();
    if (push>.98) {
      pressure=45;
      erupt=0;
      push=.84;
      reshape();
    }
    slide(1);
  }
  $('#collide').onclick=collide;
  $('#pull').onclick=()=>{sound();slide(-.35);};
  function place(value) {
    slide(value);
    push=target;
    reshape();
  }
  slider.oninput=()=>place(+slider.value/100);
  slider.onchange=()=>sound();
  function progress(mesh,amount) {
    const n=mesh.geometry.index.count;
    mesh.geometry.setDrawRange(0,Math.floor(n*amount/3)*3);
  }
  function spray(pool,n,time,size,yBoost) {
    let count=0;
    if (erupt>0) for (let i=0;i<n;i++) {
      const [a,b,c,d]=seeds[i];
      const flight=.61+b*.64;
      const age=(time-a*.48)%flight;
      if (age<=0 || time-age>2.85) continue;
      const u=age/flight, radius=u*(.45+b*1.53);
      const y=summit+u*(1-u)*4*(.48+d*yBoost)-u*u*.6;
      pool.put(count++,mountain.position.x+radius*Math.sin(c*tau),y,.235+radius*Math.cos(c*tau),
        size*(.4+d),size*(.69+b),size,.4+u*4);
    }
    pool.draw(count);
  }
  return {
    targets:[...ocean,...continent],
    peak,
    reach:4.66,
    get span() { return 7.15+zoom; },
    reset() {
      push=target=erupt=clock=zoom=0;
      pressure=18;
      reshape();
    },
    grab(part) {
      const initial=push;
      const direction=ocean.includes(part)?1:-1;
      sound();
      return {move:dx=>place(initial+dx*direction/3),tap:collide};
    },
    moving:reduced=>!reduced || push!==target || erupt>0 || Math.abs(pressure-clamp(18+push*82,0,100))>.2,
    update(dt,reduced) {
      if (!reduced || erupt>0) clock+=dt;
      if (target!==push) {
        push=Math.abs(target-push)<=dt*.84 ? target : push+Math.sign(target-push)*dt*.84;
        reshape();
      }
      const goal=clamp(18+push*82,0,100);
      if (!erupt) {
        pressure+=clamp(goal-pressure,-dt*68,dt*54);
        if (pressure>=99 && push>.98 && target>.98) {erupt=.001; sound('eruption');}
      } else {
        erupt+=dt;
        pressure=clamp(100-(erupt-.1)*24,17,100);
        if (erupt>=4.2) {
          erupt=0;
          slide(.52);
        }
      }
      // A slider jump can lift the entire plume in one frame. Reserve its
      // headroom immediately and ease back in only as the mountain subsides.
      zoom=zoom-aim<.003 || reduced ? aim : lerp(zoom,aim,1-Math.exp(-dt*5));
      needle.rotation.z=(.5-pressure/100)*1.4*Math.PI;
      showText('#pressure',Math.round(pressure)+'%');
      const level=erupt?1:pressure/100;
      pocket.scale.setScalar(.83+level*.25);
      for (const part of [lava,yellow]) progress(part,clamp(.48+level,0,1));
      for (const part of [column,core]) progress(part,smoothstep(level,.32,.99));
      vent.scale.y=.06+level*.055;
      for (const flow of flows) progress(flow,erupt?smoothstep(erupt,0,1.18):0);
      for (let i=0;i<12;i++) {
        const u=(clock*.49+i/12)%1;
        const drift=.032*Math.sin(i*5)*Math.sin(Math.PI*u);
        bubbles.put(i,lerp(source.x,inlet.x,u)+drift,lerp(source.y,inlet.y,u),2.021,.035+level*.027);
      }
      bubbles.draw(feed.visible ? 12:0);
      const plume=erupt?1.5:1;
      for (let i=0;i<10;i++) {
        const u=(clock*.46+i/10)%1, s=(.085+.21*u)*Math.sin(Math.PI*u)*plume;
        steam.put(i,mountain.position.x+Math.sin(clock*2+i)*.095+u*u*steamDrift,summit+u*steamRise*plume,.15+seeds[i][3]*.18,s,s*1.12,s);
      }
      steam.draw();
      spray(embers,96,erupt,.045,1.17);
      spray(bombs,50,erupt*.97,.083,1.25);
      spray(ash,45,erupt*.94,.056,1.65);
      sail.rotation.z=Math.sin(clock*2)*.056;
      sail.position.y=2.55+.037*Math.sin(clock*2);
      foam.position.x=.069*Math.sin(clock*1.37);
    },
  };
}
