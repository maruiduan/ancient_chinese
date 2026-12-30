import * as T from '../shared/three/three.module.js';
import { tau } from './chemistry-core.js';
export { T };
export const vec=(...p)=>new T.Vector3(...p);
export const brass={color:0xe2a650,metalness:.74,roughness:.25};
export const gold={color:0xffce74,metalness:.68,roughness:.23};
export const bronze={color:0x935220,metalness:.67,roughness:.34};
export const steel={color:0xf2eddf,metalness:.78,roughness:.21};
export const enamel={color:0xfff5db,roughness:.23};
export const jade={color:0x12554a,roughness:.3};
export const glass={color:0xbce6eb,roughness:.11,opacity:.17,transparent:true,depthWrite:false};

export function texture(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
const grain=texture(768,192,(c,w,h)=>{
  c.fillStyle='#ffedd7'; c.fillRect(0,0,w,h);
  for (let y=-10;y<h+10;y+=.5) {
    c.strokeStyle='rgba(85,31,6,'+(.04+.13*Math.random())+')';
    c.lineWidth=.6+Math.random();
    c.beginPath();
    for (let x=0;x<=w;x+=3) {
      const t=x/w*tau;
      c.lineTo(x,y+3*Math.sin(t+y*.08)+2*Math.cos(t*3+y*.15)+.7*Math.sin(12*t+y*.8));
    }
    c.stroke();
  }
});
export const walnut={color:0xb2693d,map:grain,roughness:.42};
export const oak={...walnut,color:0xebaa66};
const soft=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#fff'); g.addColorStop(.46,'#ffffffaa'); g.addColorStop(.8,'#ffffff30'); g.addColorStop(1,'#fff0');
  c.fillStyle=g;c.fillRect(0,0,128,128);
});

function add(parent,o,p) {
  parent.add(o);
  o.position.set(...p);
  return o;
}
export function group(parent,p=[0,0,0]) {
  return add(parent,new T.Group(),p);
}
export function dispose(group) {
  group.traverse(o=>{
    if (!o.isSprite) o.geometry?.dispose();
    const map=o.material?.map;
    if (map && map!==grain && map!==soft) map.dispose();
    o.material?.dispose();
  });
  group.removeFromParent();
}
export function flat(color,opacity=1) {
  return new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,toneMapped:false});
}
export function mesh(parent,geometry,finish,p=[0,0,0]) {
  const material=finish.isMaterial?finish:new T.MeshStandardMaterial({
    roughness:.34,envMapIntensity:.74,...(typeof finish==='object'?finish:{color:finish}),
  });
  const m=add(parent,new T.Mesh(geometry,material),p);
  m.userData.wood=material.map===grain;
  return m;
}
export function ball(g,mat,p,r,ry=r,rz=r) {
  const n=Math.max(r,ry,rz)<.19?16:r<.6?32:56;
  const m=mesh(g,new T.SphereGeometry(1,n,n*.75),mat,p);
  m.scale.set(r,ry,rz);
  return m;
}
export function drum(g,mat,p,r,h,base=r) {
  return mesh(g,new T.CylinderGeometry(r,base,h,r>.4?80:24),mat,p);
}
export function rod(g,mat,a,b,r) {
  const axis=vec(...b).sub(vec(...a));
  const o=drum(g,mat,vec(...a).lerp(vec(...b),.5).toArray(),r,axis.length());
  o.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize());
  o.userData.rod=true;
  return o;
}
export function ring(g,mat,p,r,t,upright=false) {
  const o=mesh(g,new T.TorusGeometry(r,t,10,r>.7?96:48),mat,p);
  if (!upright) o.rotation.x=Math.PI/2;
  return o;
}
export function lathe(g,mat,profile,p) {
  const m=mesh(g,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),64),mat,p);
  m.userData.profile=profile;
  return m;
}
export function tube(g,mat,points,r) {
  const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
  return mesh(g,new T.TubeGeometry(curve,32,r,8),mat);
}
// Bevelled rails and frames. Use local coordinates for grain along the rail.
export function block(g,mat,p,w,h,d,r=.06) {
  r=Math.min(w/2,h/2,d/2,r);
  const b=r*.52, x=w/2-b, y=h/2-b, a=r-b;
  const s=new T.Shape();
  s.moveTo(-x+a,-y); s.lineTo(x-a,-y); s.quadraticCurveTo(x,-y,x,-y+a);
  s.lineTo(x,y-a); s.quadraticCurveTo(x,y,x-a,y); s.lineTo(-x+a,y);
  s.quadraticCurveTo(-x,y,-x,y-a); s.lineTo(-x,-y+a); s.quadraticCurveTo(-x,-y,-x+a,-y);
  const geo=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:5});
  geo.translate(0,0,-d/2+b);
  const {position,uv}=geo.attributes;
  for (let i=0;i<uv.count;i++) uv.setXY(i,position.getX(i)/w+.5,position.getY(i)/h+position.getZ(i)/d*.42+.5);
  const m=mesh(g,geo,mat,p);
  m.userData.box={w,h,d,r};
  return m;
}
export function sprite(g,map,p,w,h,color=0xffffff,opacity=1) {
  const m=add(g,new T.Sprite(new T.SpriteMaterial({map,color,opacity,toneMapped:false,depthWrite:false})),p);
  m.scale.set(w,h,1);
  m.userData.soft=map===soft;
  return m;
}
export const glow=(g,p,w,h,color=0x401e0a,opacity=.48)=>sprite(g,soft,p,w,h,color,opacity);
export function lettering(g,text,p,size,color='#fffaf1') {
  const ratio=text.length>1?1.75:1;
  const map=texture(Math.round(128*ratio),128,(c,w,h)=>{
    c.font='bold 104px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=color;
    c.shadowColor=color==='#fffaf1'?'#3c1c1666':'#ffffffaf';
    c.shadowBlur=2; c.shadowOffsetY=2;
    c.fillText(text,w/2,h*.54,w);
  });
  return sprite(g,map,p,size*ratio,size);
}

export function stand(g,r) {
  const base=group(g);
  // The contact shadows lie flat on the bench, below the entire base.
  for (const [x,size,color,opacity] of [[.14,3.5,0x602507,.6],[0,2.8,0x431f0f,.95]]) {
    const mat=flat(color,opacity);
    mat.map=soft;
    const shade=mesh(base,new T.PlaneGeometry(1,1),mat,[r*x,-.48,0]);
    shade.rotation.x=-Math.PI/2;
    shade.scale.set(r*size,r*size,1);
    shade.userData.soft=true;
  }
  drum(base,bronze,[0,-.41,0],r*.94,.12);
  drum(base,walnut,[0,-.255,0],r,.285,r*.994);
  ring(base,brass,[0,-.376,0],r*.985,.044);
  drum(base,brass,[0,-.09,0],r,.113);
  ring(base,gold,[0,-.047,0],r*.99,.043);
  drum(base,enamel,[0,-.018,0],r*.945,.055);
  ring(base,brass,[0,.015,0],r*.898,.014);
  ring(base,brass,[0,.017,0],r*.74,.015);
  const scale=texture(768,768,(c,w)=>{
    c.translate(w/2,w/2);
    c.strokeStyle='#865323';
    for (let i=0;i<96;i++) {
      c.rotate(tau/96);
      c.lineWidth=i%4===0?4:2;
      c.beginPath();c.moveTo(0,327);c.lineTo(0,i%4===0?289:308);c.stroke();
    }
  });
  const marks=mesh(base,new T.PlaneGeometry(2*r,2*r),new T.MeshBasicMaterial({map:scale,transparent:true,depthWrite:false,toneMapped:false}),[0,.024,0]);
  marks.rotation.x=-Math.PI/2;
  for (let i=-2;i<=2;i++) {
    const a=i*.57;
    ball(base,gold,[r*Math.sin(a),-.25,r*Math.cos(a)],i?.047:.078);
  }
  return base;
}

// The same physical face is used on the pH meter and pressure gauge.
export function gauge(g,p,r,kind) {
  const ph=kind==='pH', dial=group(g,p);
  const start=-Math.PI*.74, span=Math.PI*1.48;
  dial.scale.setScalar(r);
  const face=texture(512,512,c=>{
    c.translate(256,256);
    const wash=c.createRadialGradient(-50,-60,40,0,0,256);
    wash.addColorStop(0,'#fffef4');wash.addColorStop(.92,'#feefd3');wash.addColorStop(1,'#a5774e');
    c.fillStyle=wash;c.beginPath();c.arc(0,0,255,0,tau);c.fill();
    c.fillStyle='#473225';c.textAlign='center';c.textBaseline='middle';
    const n=ph?13:8;
    for (let i=0;i<=n*5;i++) {
      const a=start+span*i/(n*5);
      c.save(); c.rotate(a);
      c.fillRect(-2,-205,i%5?3:6,i%5?14:34);
      if (!ph && i%10===0 || ph && i%5===0) {
        c.translate(0,-138); c.rotate(-a);
        c.font='bold 36px Arial';c.fillText(ph?i/5+1:i/10,0,0);
      }
      if (i<n*5) {
        c.beginPath();c.arc(0,0,220,-Math.PI/2,-Math.PI/2+span/(n*5)+.002);
        c.strokeStyle=ph?'hsl('+(335-240*i/(n*5))+' 57% 47%)':i<30?'#317665':'#bd3e20';
        c.lineWidth=14;c.stroke();
      }
      c.restore();
    }
    c.font='bold 51px Georgia';c.fillText(kind,0,92);
  });
  drum(dial,brass,[0,0,-.11],1,.34).rotation.x=Math.PI/2;
  ring(dial,gold,[0,0,.06],.944,.064,true);
  ring(dial,bronze,[0,0,.09],.862,.035,true);
  const front=new T.MeshBasicMaterial({map:face,alphaTest:.5,toneMapped:false});
  mesh(dial,new T.PlaneGeometry(1.7,1.7),front,[0,0,.095]);
  const needle=group(dial,[0,0,.14]);
  drum(needle,0xb42511,[0,.24,0],.008,.91,.05);
  ball(dial,brass,[0,0,.2],.108,.108,.08);
  ball(dial,0x452816,[0,0,.267],.045);
  return fraction=>{needle.rotation.z=-start-span*fraction};
}

// A wooden rack with brass sockets and a wide front edge for the nameplates.
export function rack(root,count) {
  const tray=group(root), width=1.32*count+.32;
  for (const x of [-.28,.28]) glow(tray,[x*width,-.68,-.05],width*.81,1.03,0x532006,.69);
  block(tray,walnut,[0,-.155,0],width,.61,1.44,.15);
  block(tray,brass,[0,-.354,0],width+.01,.046,1.45);
  block(tray,oak,[0,.125,0],width+.04,.17,1.49,.07);
  for (const side of [-1,1]) {
    const x=(width/2-.15)*side;
    block(tray,brass,[x,-.132,.709],.19,.54,.053,.035);
    for (const y of [0,-.256]) ball(tray,gold,[x,y,.742],.045);
  }
  const slots=Array.from({length:count},(_,i)=>{
    const socket=group(tray,[(i-(count-1)/2)*1.32,.21,0]);
    drum(socket,bronze,[0,.01,0],.53,.072);
    drum(socket,0x472616,[0,.045,0],.47,.018);
    ring(socket,gold,[0,.06,0],.49,.04);
    return socket;
  });
  return {tray,width,slots};
}
