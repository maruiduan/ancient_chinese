import { vec } from './model.js';
import { tau } from './chemistry-core.js';

// Orthographic projection of the live scene. Keep the original meshes for
// picking. Draw turned profiles, highlights and decals instead of triangles.
export function paint(c,root,w,h) {
  c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,0,0);
  c.clearRect(0,0,w,h);
  c.imageSmoothingQuality='high';
  c.lineJoin=c.lineCap='round';
  const jobs=[];
  function path(points) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
  }
  function line(points,color,r) {
    path(points);c.strokeStyle=color;c.lineWidth=r;c.stroke();
  }
  root.updateMatrixWorld();
  root.traverseVisible(m=>{
    if (!m.isSprite && !m.isMesh) return;
    const {matrixWorld:matrix,material:mat,userData:data}=m;
    if (!mat.visible || !mat.opacity) return;
    const e=matrix.elements;
    const project=(x,y,z)=>[w/2+e[0]*x+e[4]*y+e[8]*z+e[12],h/2-e[1]*x-e[5]*y-e[9]*z-e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];
    const [x,y,z]=project(0,0,0), scale=vec().setFromMatrixScale(matrix);
    if (scale.x<.01 || scale.y<.01) return;
    const add=(d,draw)=>jobs.push({d:d+(data.layer||0)*scale.x,alpha:mat.opacity,draw});
    const tone=k=>mat.color.clone().multiplyScalar(k).getStyle();
    const light=k=>mat.color.clone().lerp({r:1,g:1,b:1},k).getStyle();
    const color=tone(1),metal=mat.metalness>.5;
    function wash(a,b,u,v) {
      const g=c.createLinearGradient(a,b,u,v);
      const stops=metal?[.38,1,1.9,.81,.46,.85,1.38,.68,.32]:[.56,1.14,1,.86,.58];
      stops.forEach((k,i)=>g.addColorStop(i/(stops.length-1),tone(k)));
      return g;
    }
    function fill(points,style) {
      path(points);c.closePath();c.fillStyle=style;c.fill();
      if (data.wood) {
        const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
        c.save();c.clip();c.globalAlpha*=.65;c.globalCompositeOperation='multiply';
        c.drawImage(mat.map.image,Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
        c.restore();
      }
    }
    if (m.isSprite || data.soft) {
      add(z,()=>{
        c.save(); c.translate(x,y); c.scale(scale.x,m.isSprite?scale.y:Math.abs(e[5]));
        if (data.soft) {
          const glow=c.createRadialGradient(0,0,0,0,0,.5);
          const tint='#'+mat.color.getHexString();
          glow.addColorStop(0,tint);glow.addColorStop(.5,tint+'99');glow.addColorStop(1,tint+'00');
          c.fillStyle=glow;c.fillRect(-.5,-.5,1,1);
        } else c.drawImage(mat.map.image,-.5,-.5,1,1);
        c.restore();
      });
      return;
    }
    const {type,parameters:p}=m.geometry;
    if (type==='SphereGeometry') {
      const rx=Math.hypot(e[0],e[4],e[8]),ry=Math.hypot(e[1],e[5],e[9]);
      add(z,()=>{
        c.save();c.translate(x,y);c.scale(rx,ry);
        const g=c.createRadialGradient(-.37,-.52,.05,0,-.03,1.06);
        g.addColorStop(0,light(.53));g.addColorStop(.24,tone(1.38));g.addColorStop(.5,color);
        g.addColorStop(.86,tone(.42));g.addColorStop(1,light(.12));
        c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,tau);c.fill();
        if (rx>6) {
          c.fillStyle='#fff9db93';
          c.beginPath();c.ellipse(-.4,-.55,.18,.095,-.65,0,tau);c.fill();
          c.strokeStyle='#fff8dd77';c.lineWidth=.029;c.beginPath();c.arc(0,0,.915,4.85,5.81);c.stroke();
        }
        c.restore();
      });
    } else if (type==='PlaneGeometry') {
      const a=project(-p.width/2,p.height/2,0),b=project(p.width/2,p.height/2,0),d=project(-p.width/2,-p.height/2,0);
      add(z,()=>{
        c.save();c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
        c.drawImage(mat.map.image,0,0,1,1);c.restore();
      });
    } else if (data.box) {
      const {w,h,d,r}=data.box;
      const a=w/2,b=h/2,f=d/2;
      const top=[project(-a,b,-f),project(a,b,-f),project(a,b,f),project(-a,b,f)];
      const front=[top[3],top[2],project(a,-b,f),project(-a,-b,f)];
      if (Math.abs(e[8])>.001) {
        const side=[top[0],top[3],front[3],project(-a,-b,-f)];
        add(z,()=>{
          fill(side,tone(.65));fill(top,light(.65));
          fill(front,wash(x,y-h*scale.y/2,x,y+h*scale.y/2));
          line([top[3],top[2]],light(.7),1.2);
        });
        return;
      }
      add(z,()=>{
        c.save();c.beginPath();
        c.roundRect(x-a*scale.x,top[0][1],w*scale.x,front[2][1]-top[0][1],r*scale.x);
        c.clip();fill(top,tone(1.32));
        fill(front,wash(front[0][0],front[0][1],front[0][0],front[3][1]));
        line([top[2],top[3]],light(.3),1);
        c.restore();
      });
    } else if (data.rod || type==='TubeGeometry' || type==='TorusGeometry') {
      const pts=data.rod?[project(0,-p.height/2,0),project(0,p.height/2,0)]:
        p.path?p.path.getPoints(28).map(pt=>project(...pt.toArray())):
        Array.from({length:65},(_,i)=>project(p.radius*Math.cos(tau*i/64),p.radius*Math.sin(tau*i/64),0));
      const width=Math.max(.7,(p.tube||p.radius||p.radiusTop)*scale.x*2);
      add(data.rod?z:pts[Math.floor(pts.length/2)][2],()=>{
        line(pts,tone(.48),width);
        line(pts,color,width*.76);
        if (width>2) line(pts.map(([a,b])=>[a,b-.18*width]),light(.59),width*.24);
      });
    } else if (data.profile || type==='CylinderGeometry') {
      let profile=data.profile || [[p.radiusBottom,-p.height/2],[p.radiusTop,p.height/2]];
      // Stop at the lip of a hollow bowl. Follow the camera-facing
      // tangents of each circular section as the carousel turns.
      const lip=profile.findIndex(([,y],i)=>i && y<profile[i-1][1]);
      if (lip>0) profile=profile.slice(0,lip);
      const offset=Math.atan2(e[8],e[0]);
      const point=([r,t],a)=>project(r*Math.cos(a+offset),t,r*Math.sin(a+offset));
      const row=rt=>Array.from({length:48},(_,i)=>point(rt,i*tau/48));
      const bottom=row(profile[0]),top=row(profile.at(-1));
      const a=profile.map(rt=>point(rt,Math.PI)),b=profile.map(rt=>point(rt,0));
      const points=[...a,...top.slice(24),...b.reverse(),...bottom.slice(0,25)];
      const r=Math.max(...profile.map(p=>p[0]))*scale.x;
      add(z,()=>{
        let grad=wash(x-r,y,x+r,y);
        if (data.flame) {
          grad=c.createLinearGradient(x-r,y,x+r,y);
          grad.addColorStop(0,color);grad.addColorStop(.5,light(.4));grad.addColorStop(1,color);
          c.shadowColor=color;c.shadowBlur=10;
        } else if (data.rubber) {
          grad=c.createRadialGradient(x-.43*r,y-1.9*r,0,x,y-1.5*r,r*1.23);
          grad.addColorStop(0,light(.78));grad.addColorStop(.2,light(.17));
          grad.addColorStop(.55,color);grad.addColorStop(1,tone(.52));
        }
        fill(points,grad);
        c.shadowBlur=0;
        if (!data.flame && profile.at(-1)[0]>0) fill(top,tone(1.2));
      });
    }
  });
  jobs.sort((a,b)=>a.d-b.d);
  for (const job of jobs) {
    c.globalAlpha=job.alpha;
    job.draw();
  }
  c.globalAlpha=1;
}
