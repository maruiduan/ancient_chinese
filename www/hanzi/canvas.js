// A lightweight painter for the same scene graph and orthographic camera.
// Keep the full meshes for picking, and project only silhouettes and decals.
import { T, v, tau } from './model.js';

export function paint(c,root,camera) {
  const {width:w,height:h}=c.canvas;
  const unit=w*camera.zoom/(camera.right-camera.left);
  const view=new T.Matrix4();
  const jobs=[];
  c.clearRect(0,0,w,h);
  const shadow=c.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'#5826004a');
  shadow.addColorStop(1,'#58260000');
  c.save();
  c.translate(w/2,h/2+(camera.position.y>12 ? .85 : 1.75)*unit);
  c.scale(unit*3.75,unit*.58);
  c.fillStyle=shadow;
  c.fillRect(-1,-1,2,2);
  c.restore();

  root.traverseVisible(o=>{
    const s=o.userData.shape;
    if (!s || !o.material.visible) return;
    view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
    function point(x,y,z) {
      const p=v(x,y,z).applyMatrix4(view);
      return [w/2+p.x*unit,h/2-p.y*unit,p.z];
    }
    const origin=point(0,0,0), color=o.material.color;
    const shade=amount=>color.clone().multiplyScalar(amount).getStyle();
    const depth=(points)=>points.reduce((sum,p)=>sum+p[2],0)/points.length;
    const draw=(z,fn)=>jobs.push({z:z+(o.userData.layer||0),fn});
    function path(points) {
      c.beginPath();
      for (const [x,y] of points) c.lineTo(x,y);
    }
    function polygon(points,light=1,z=depth(points)) {
      const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
      const gradient=c.createLinearGradient(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys));
      gradient.addColorStop(0,shade(light*.8));
      gradient.addColorStop(.3,shade(light*1.28));
      gradient.addColorStop(1,shade(light*.55));
      draw(z,()=>{
        path(points);
        c.closePath();
        c.fillStyle=gradient;
        c.fill();
        c.strokeStyle=shade(.49);
        c.lineWidth=.008*unit;
        c.stroke();
      });
    }
    if (s.type==='box') {
      const x=s.w/2,y=s.h/2,z=s.d/2;
      for (const k of [-1,1]) {
        const faces=[
          [[[-x,-y,k*z],[x,-y,k*z],[x,y,k*z],[-x,y,k*z]],.91],
          [[[k*x,-y,-z],[k*x,-y,z],[k*x,y,z],[k*x,y,-z]],.66],
          [[[-x,k*y,-z],[x,k*y,-z],[x,k*y,z],[-x,k*y,z]],1.14],
        ];
        for (const [coords,light] of faces) {
          const ps=coords.map(p=>point(...p));
          if (depth(ps)>origin[2]) polygon(ps,light);
        }
      }
    } else if (s.type==='face') {
      const a=point(-s.w/2,s.h/2,0), b=point(s.w/2,s.h/2,0), d=point(-s.w/2,-s.h/2,0);
      const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-a[0],l=d[1]-a[1];
      if (x*l-y*u<=0) return;
      draw(origin[2]+.02,()=>{
        c.save();
        c.transform(x,y,u,l,a[0],a[1]);
        c.drawImage(o.material.map.image,0,0,1,1);
        c.restore();
      });
    } else if (s.type==='shell') {
      polygon(s.outline.map(([x,y])=>point(x,y,.2)));
    } else if (s.type==='path') {
      const length=o.geometry.drawRange.count;
      const count=Number.isFinite(length)?Math.ceil(s.points.length*length/o.geometry.index.count):s.points.length;
      if (count<2) return;
      const ps=s.points.slice(0,count).map(p=>point(p.x,p.y,p.z));
      const line=Math.hypot(...view.elements.slice(0,3))*unit*s.r*2;
      draw(depth(ps),()=>{
        c.lineJoin=c.lineCap='round';
        path(ps);
        c.lineWidth=line;
        c.strokeStyle=shade(.65);
        c.stroke();
        c.lineWidth=line*.68;
        c.strokeStyle=shade(1.15);
        c.stroke();
      });
    } else if (s.type==='lathe') {
      // Stop at the lip on hollow objects. The interior folds back down,
      // and including it in the outline would punch a hole through the neck.
      const lip=s.profile.findIndex(([,y],i)=>i>0 && y<s.profile[i-1][1]);
      const profile=lip<0?s.profile:s.profile.slice(0,lip);
      const rows=profile.map(([r,y])=>Array.from({length:32},(_,i)=>point(r*Math.cos(i*tau/32),y,r*Math.sin(i*tau/32))));
      const top=rows.at(-1);
      // The two outer tangents give a single continuous turned profile.
      const left=[],right=[];
      for (const row of rows) {
        const tangent=row.map(p=>p[0]*view.elements[5]+p[1]*view.elements[4]);
        left.push(row[tangent.indexOf(Math.min(...tangent))]);
        right.push(row[tangent.indexOf(Math.max(...tangent))]);
      }
      polygon(rows[0],.85);
      polygon(left.concat(right.reverse()),1,(depth(rows[0])+depth(top))/2);
      polygon(top,lip<0?1.15:.28);
    } else if (s.type==='ball') {
      const m=view.elements;
      const rx=unit*Math.hypot(m[0],m[4],m[8]), ry=unit*Math.hypot(m[1],m[5],m[9]);
      const [x,y,z]=origin;
      draw(z,()=>{
        c.save();
        c.translate(x,y);
        c.scale(rx,ry);
        const g=c.createRadialGradient(-.32,-.36,0,0,0,1);
        g.addColorStop(0,shade(1.65));g.addColorStop(.45,shade(1));g.addColorStop(1,shade(.48));
        c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,tau);c.fill();
        c.restore();
      });
    }
  });
  for (const job of jobs.sort((a,b)=>a.z-b.z)) job.fn();
}
