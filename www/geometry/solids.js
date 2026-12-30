import { TAU, center, distance, mix, clamp, roundSolid, segments, solidFaces } from './geometry-core.js';

// One rigid local coordinate system per face. Changing a fold only updates
// the transformations of the panels and their attached hinge hardware.
function frame(T,points) {
  const vector = p => new T.Vector3(...p);
  const origin = vector(center(points)), corner = vector(points[0]);
  const u = vector(points[1]).sub(corner).normalize();
  const n = vector(points.at(-1)).sub(corner).cross(u).normalize();
  return new T.Matrix4().makeBasis(u,n,u.clone().cross(n)).setPosition(origin);
}

function panel(b,parent,face,color,hinges) {
  const { T, group, slab, rod, brass, bronze, wood } = b;
  const item = group(parent), inverse = frame(T,face).invert();
  const points = face.map(p => {
    const { x,z } = new T.Vector3(...p).applyMatrix4(inverse);
    return [x,z];
  });
  slab(item,wood('#e1a464'),points,.105,-.0525,.024,.02);
  const paint = wood(color);
  for (const sign of [-1,1]) {
    slab(item,paint,points,.033,sign*.051-.0165,.014,.047);
    if (points.length<6) b.outline(item,b.finish('#ffe2a7'),b.inset(points,.128),.068*sign,.009);
  }
  for (const index of hinges) {
    const [x,z] = points[index], [u,v] = points[(index+1)%points.length];
    const joint = group(item,(x+u)/2,0,(z+v)/2);
    joint.rotation.y = -Math.atan2(v-z,u-x);
    const w = Math.min(.75,distance(points[index],points[(index+1)%points.length])*.37);
    for (let i=0; i<3; i++) {
      const a = w*(i/3-.5);
      rod(joint,i===1 ? bronze : brass,[a,0,0],[a+w/3-.009,0,0],.084);
    }
    for (const sign of [-1,1]) {
      const side = Math.sign((v-z)*x-(u-x)*z);
      const leaf = b.box(joint,brass,.12,.145,.18,sign*w*.31,0,side*.095);
      b.cylinder(leaf,bronze,0,0,0,.027,.16);
    }
  }
  return item;
}

// Ribbon strips share their vertices around the circumference. Bend the two
// skins, brass binding, seam and end walls in place without allocating meshes
// per rib or per animation frame.
function shell(b,parent,cone) {
  const { T } = b;
  const strips = [];
  function strip(mat) {
    const geometry = new T.BufferGeometry(), indices = [];
    const attr = new T.BufferAttribute(new Float32Array(6*(segments+1)),3);
    geometry.setAttribute('position',attr);
    for (let j=0; j<segments; j++) {
      const i = 2*j;
      indices.push(i,i+1,i+2,i+1,i+3,i+2);
    }
    geometry.setIndex(indices);
    const ribbon = b.mesh(parent,geometry,mat);
    ribbon.frustumCulled = false;
    strips.push(geometry);
    return (i,a,c) => {
      attr.setXYZ(2*i,a.x,a.y,a.z);
      attr.setXYZ(2*i+1,c.x,c.y,c.z);
    };
  }
  const green = b.finish('#348d81','lacquer');
  const outside = strip(green), inside = strip(b.finish('#d4884e'));
  const bottom = strip(b.brass), top = strip(b.brass);
  const trim = strip(b.finish('#ffdb8f')), upper = strip(b.finish('#ffdb8f'));
  const seam = [-1,1].map(() => b.cylinder(parent,b.brass,0,0,0,.031,1));
  const v = p => new T.Vector3(...p);
  return faces => {
    for (let i=0; i<=segments; i++) {
      const face = faces[Math.min(i,segments-1)], index = i===segments ? 1 : 0;
      const a = v(face[index]), c = v(face[cone?2:3-index]);
      const across = v(faces[Math.min(i,segments-1)][1]).sub(v(faces[Math.max(0,i-1)][0]));
      const normal = across.cross(c.clone().sub(a)).normalize().multiplyScalar(.036);
      const outer = a.clone().add(normal), inner = a.clone().sub(normal);
      const end = c.clone().add(normal), back = c.clone().sub(normal);
      outside(i,end,outer);
      inside(i,inner,back);
      bottom(i,outer,inner);
      top(i,back,end);
      const along = f => outer.clone().lerp(end,f).addScaledVector(normal,.05);
      trim(i,along(.064),along(.05));
      upper(i,along(.95),along(.936));
      if (i===0 || i===segments) {
        const edge = seam[i===0?0:1];
        edge.position.copy(a).lerp(c,.5);
        edge.scale.y = a.distanceTo(c);
        edge.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),c.sub(a).normalize());
      }
    }
    for (const geo of strips) {
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };
}

function glassPlane(b,parent,section) {
  const { T, finish, rod } = b;
  const glass = b.group(parent);
  const point = p => new T.Vector3(...p);
  const { plane,points } = section;
  const normal = point(section.normal);
  const planeMat = finish('#50bbc3','glass',.37);
  const pane = b.box(glass,planeMat,distance(plane[0],plane[1]),.024,distance(plane[0],plane[3]),...section.origin);
  const u = point(plane[1]).sub(point(plane[0])).normalize();
  pane.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u,normal,u.clone().cross(normal)));
  plane.forEach((p,i) => rod(glass,b.brass,p,plane.at(i-1),.019));
  const handle = center([plane[0],plane[3]]);
  const knob = b.cylinder(glass,b.brass,...handle,.114,.14);
  knob.quaternion.copy(pane.quaternion);
  knob.name = 'section-handle';
  if (points.length>=3) {
    const geometry = new T.BufferGeometry().setFromPoints(points.map(point));
    const indices = [];
    for (let i=2; i<points.length; i++) indices.push(0,i-1,i);
    geometry.setIndex(indices);
    const fill = finish('#ffb74d','glow',.48);
    fill.side = T.DoubleSide;
    b.mesh(glass,geometry,fill).renderOrder = 4;
    // Follow the same hull as the fill and inset. Even a nearly vertical
    // section with dozens of rim samples can have a long straight cap chord.
    const edges = points.map((p,i) => [points.at(i-1),p]);
    for (const [color,r,opacity,order] of [['#c94c12',.05,.68,5],['#fff19b',.021,.99,6]]) {
      b.rods(glass,finish(color,'glow',opacity),edges,r).renderOrder = order;
    }
  }
  return glass;
}

export function model(b,s) {
  const { T, root, group, brass, wood } = b;
  const colors = ['#e9a142','#408c80','#c86340','#457caa','#e8ae51','#519781'];
  const stand = group(root), body = group(root), cut = group(root);
  b.ground.position.y = -.32;
  b.shade(stand,.15,-.316,.1,5.4,5.4);
  b.cylinder(stand,wood('#7c4528'),0,-.195,0,2.14,.22,2.1,96);
  b.ring(stand,brass,0,-.12,0,2.129,.025,96);
  b.cylinder(stand,wood('#d4a36d'),0,-.045,0,2.09,.11,2.16,96);
  b.cylinder(stand,'#e5d4ad',0,.014,0,1.91,.02,1.935,96);
  b.ring(stand,brass,0,.022,0,1.901,.018,96);
  b.marks(stand,b.bronze,Array.from({length:48},(_,i) => {
    const a = i*TAU/48;
    return [.017,.012,i%4 ? .044 : .108,2.006*Math.sin(a),.021,2.006*Math.cos(a),a];
  }));
  let key, lastFold, panels, bend, skip, points, glass, previous;
  function build() {
    b.clear(body);
    const faces = solidFaces(s.kind,0,s.net);
    skip = roundSolid(s.kind) ? segments : 0;
    bend = skip ? shell(b,body,s.kind==='cone') : null;
    panels = faces.slice(skip).map((face,i) => {
      const hinges = [];
      if (!skip) face.forEach((p,k) => {
        const q = face[(k+1)%face.length];
        if (faces.slice(0,i).some(f => [p,q].every(v=>f.some(u=>distance(u,v)<1e-6)))) hinges.push(k);
      });
      const obj = panel(b,body,face,colors[(i+(skip?2:0))%colors.length],hinges);
      obj.name = 'panel-'+i;
      if (skip) {
        const cap = group(body);
        b.rod(cap,brass,[-.21,0,0],[.21,0,0],.063);
        cap.position.set(0,(s.kind==='cone'?1:1.2)*(i===0?-1:1),1);
      }
      return obj;
    });
  }
  return section => {
    const fold = section ? 1 : s.fold;
    const next = s.kind+s.net;
    if (key!==next) {
      key = next;
      build();
      lastFold = null;
    }
    if (lastFold!==fold) {
      const faces = solidFaces(s.kind,fold,s.net);
      panels.forEach((panel,i) => frame(T,faces[i+skip]).decompose(panel.position,panel.quaternion,panel.scale));
      bend?.(faces);
      lastFold = fold;
      body.rotation.x = skip ? -(1-fold)*(s.kind==='cone'?Math.atan(2):Math.PI/2) : 0;
      points = faces.flat().map(p=>new T.Vector3(...p).applyQuaternion(body.quaternion));
      const box = new T.Box3().setFromPoints(points), mid = box.getCenter(new T.Vector3());
      body.position.set(-mid.x,.11-box.min.y,-mid.z);
      cut.position.copy(body.position);
      for (const p of points) p.add(body.position);
      const radius = Math.max(...points.map(p=>Math.hypot(p.x,p.z)));
      stand.scale.x = stand.scale.z = Math.max(1,(radius+.21)/1.91);
    }
    if (previous!==section) {
      previous = section;
      b.clear(cut);
      glass = section && glassPlane(b,cut,section);
    }
    const elevation = mix(1.19,.51,fold);
    const pitch = clamp(elevation+s.pitch,.09,1.55);
    const yaw = mix(-.089,.61,fold)+s.yaw;
    // Fit the actual hinged model and keep the framing stable during a cut.
    const target = new T.Box3().setFromPoints(points).getCenter(new T.Vector3());
    const radius = Math.max(...points.map(p=>p.distanceTo(target)));
    let size = 2.21*radius+.75;
    if (section) {
      const halfWidth = distance(section.plane[0],section.plane[1])/2;
      const halfDepth = distance(section.plane[0],section.plane[3])/2;
      const span = Math.hypot(halfWidth,halfDepth,.9*Math.hypot(...section.heightVector));
      size = Math.max(5.3,2*(span+target.distanceTo(cut.position)+.06));
    }
    if (!section) target.y -= .29*fold;
    const base = 2.16*stand.scale.x;
    const bottom = (target.y+.32)*Math.cos(elevation)+base*Math.sin(elevation);
    b.view(Math.max(size,2.1*base),Math.max(size*(section ? 1 : .95),2.09*bottom),
      pitch,yaw,target.toArray());
    return glass;
  };
}
