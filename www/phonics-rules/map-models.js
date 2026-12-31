import * as T from '../shared/three/three.module.js';
import { landmark, sails } from './landmarks.js';

// A single orthographic camera looks down the z axis at the town. All the little
// wooden parts of a given shape share geometry, material and a draw call.
export const slope = .8;
export const foreshortening = Math.sin(Math.atan(slope));
const tau = 2 * Math.PI;
const sand = 0xffdc97, chalk = 0xfff8dc, wood = 0xbc7041, dark = 0x704233;
const scarlet = 0xf64326, gold = 0xffbd1e;
const accents = [0xd44323, 0x0569a8, 0x038471, 0x7953ad, 0xc04430,
  0xad3522, 0x037883, 0x27559f, 0xcf4437, 0x9c5024];

export function random(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

function transform(x, y, z, rx = 0, ry = 0, rz = 0) {
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
}

function workshop(parent) {
  const batches = new Map();
  function tools(base) {
    function piece(key, geometry, color, matrix) {
      let batch = batches.get(key);
      if (!batch) batches.set(key, batch = { geometry: geometry(), pieces: [] });
      batch.pieces.push([new T.Color(color), matrix.premultiply(base)]);
    }
    function box(color, x, y, z, w, h, d, ...r) {
      piece('box', () => new T.BoxGeometry(), color, transform(x, y, z, ...r).scale(new T.Vector3(w,h,d)));
    }
    function sphere(color, x, y, z, w, h = w, d = w, ...r) {
      piece('sphere', () => new T.DodecahedronGeometry(1), color, transform(x, y, z, ...r).scale(new T.Vector3(w,h,d)));
    }
    function cylinder(color, x, y, z, a, b, h, sides = 12, ...r) {
      const s = Math.max(a,b), top = Math.round(100*a/s)/100, bottom = Math.round(100*b/s)/100;
      piece([top,bottom,sides].join(), () => new T.CylinderGeometry(top,bottom,1,sides),
        color, transform(x, y, z, ...r).scale(new T.Vector3(s,h,s)));
    }
    function beam(color, x, y, z, x2, y2, z2, w, d = w) {
      const v = new T.Vector3(x2-x, y2-y, z2-z);
      const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), v.clone().normalize());
      const middle = new T.Vector3((x+x2)/2, (y+y2)/2, (z+z2)/2);
      piece('box', () => new T.BoxGeometry(), color, new T.Matrix4().compose(middle, rotation, new T.Vector3(w,v.length(),d)));
    }
    function at(x, y, z, angle = 0, scale = 1) {
      return tools(base.clone().multiply(transform(x, y, z, 0, angle).scale(new T.Vector3(scale,scale,scale))));
    }
    return { at, box, sphere, cylinder, beam };
  }

  function finish() {
    const paint = new T.MeshLambertMaterial({ flatShading: true });
    for (const {geometry, pieces} of batches.values()) {
      const mesh = new T.InstancedMesh(geometry, paint, pieces.length);
      mesh.castShadow = mesh.receiveShadow = true;
      pieces.forEach(([color,matrix], i) => {
        mesh.setColorAt(i,color);
        mesh.setMatrixAt(i,matrix);
      });
      parent.add(mesh);
    }
  }
  return { ...tools(new T.Matrix4()), finish };
}

// Build the beaches, cliff faces, turf and plateau as rings that follow one
// irregular coastline. Their flat faces catch the sun at different angles.
function terrain() {
  const points = [], colors = [];
  function face(a,b,c,paint) {
    points.push(...a, ...b, ...c);
    for (let j=0; j<3; j++) paint.toArray(colors,colors.length);
  }
  function shape(x, z, seed, size, grass) {
    const rand = random(seed * 997 + 271);
    const n = 27;
    const shore = Array.from({length:n}, (_,i) => {
      const a = i / n * tau;
      const r = size*(1+.045*Math.cos(3*a+seed)+.027*Math.sin(4*a-.6*seed)+.045*rand());
      return [Math.cos(a)*r, Math.sin(a)*r*.89];
    });
    const paint = col => new T.Color(col).multiplyScalar(.91+.12*rand());
    let previous;
    for (const [radius, height, col] of [
      [2.36,-.08,sand],[2.32,.09,0xffedc0],[2.11,.25,sand],
      [2.01,.49,0xd5894b],[2.05,.56,0x65953a],[1.94,.64,grass],
    ]) {
      const ring = shore.map(([u,v]) => [x+radius*u, height*size, z+radius*v]);
      if (previous) for (let i=0; i<n; i++) {
        const j = (i+1)%n, color = paint(col);
        face(previous[i], ring[i], previous[j], color);
        face(previous[j], ring[i], ring[j], color);
      }
      previous = ring;
    }
    const lush = new T.Color(grass);
    for (let i=0; i<n; i++) face(previous[i],[x,.64*size,z],previous[(i+1)%n],lush);
  }
  function finish(parent) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points,3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true, flatShading:true}));
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  return { shape, finish };
}

function grove({cylinder,sphere}, type, crown) {
  cylinder(dark, 0,.35,0, .065,.09,.7,6);
  if (type === 0) {
    cylinder(0x156049, 0,.61,0, 0,.37,.78,7);
    cylinder(0x1b8661, 0,.85,0, 0,.305,.72,7);
    cylinder(crown, 0,1.09,0, 0,.245,.69,7);
  } else {
    sphere(crown, 0,.83,0, .35,type === 1 ? .48 : .76,.35);
    if (type === 1) {
      sphere(crown, -.21,.7,.06, .21,.25,.23);
      sphere(crown, .19,.8,.1, .24,.22,.23);
    }
  }
}

function garden(g, i) {
  const rand = random(51231+i*23493);
  const leaves = [0x40a647,0x6abc3b,0x24976b,0xf5961e,0xdb6146,0x389b66,
    0x248963,0x77b61e,0xe89723,0x1ea15b];
  for (let j=0; j<6; j++) {
    const a = [-.46,.04,.43,2.67,3.24,3.66][j];
    const size = .56+rand()*.44+(j === 2 || j === 3 ? .33 : 0);
    const local = g.at(Math.cos(a)*1.57,0,-Math.sin(a)*1.6,0,size);
    grove(local, (i+(j<3 ? 0 : 1))%3, j%3 === 2 ? 0x65b53f : leaves[i]);
  }
  for (let j=0; j<12; j++) {
    const a = (.055 + .28*rand())*Math.PI + (j%2 ? 0 : Math.PI*.6);
    const x = 1.66*Math.cos(a), z = 1.64*Math.sin(a);
    const r = rand()*.14+.14;
    if (Math.abs(x-(i%2 ? .89 : -.89))<.92) continue;
    g.sphere(j%2 ? 0x55a72f : 0x90cd3e, x,.09,z,r,.89*r,r);
    if (j%2) g.sphere(j%3 ? gold : chalk, x,.11+.68*r,z+.62*r,.066);
  }
  for (let j=0; j<3; j++) {
    const a = rand()*tau, radius = 2.42+.18*rand();
    const x = Math.cos(a)*radius, z = Math.sin(a)*radius*.9;
    g.sphere(0x849b92,x,-.565,z,.22,.16,.18);
    g.sphere(0xa3baa2,x+.24,-.595,z+.09,.125,.13,.1);
  }
}

function pier({box,cylinder}) {
  box(wood,0,.24,0, .59,.12,1.56);
  for(let j=0; j<8; j++) box(j%3 ? 0xe79e55 : 0xf9b765, 0,.32,j*.2-.70, .69,.058,.186);
  for(const x of [-.32,.32]) for (const z of [-.55,0,.57]) {
    cylinder(dark,x,.24,z, .061,.062,.5,7);
    cylinder(sand,x,.505,z, .062,.064,.057,7);
  }
}

// The type is printed on an actual tilted block. A face texture keeps paired
// English letters and the tone marks on the pinyin route sharp at all sizes.
function alphabetBlock(parent,group,x,z,i,glyph) {
  const color = accents[i], angle = x > 0 ? -.29 : .29, w = glyph.length > 2 ? 1.5 : glyph.length > 1 ? 1.28 : 1.02;
  const frame = transform(x,1.13,z,-.24,angle);
  group.box(0xe1a25e,x,1.13,z,w,1.01,.45,-.24,angle);
  const label = document.createElement('canvas');
  label.width = 256*w;
  label.height = 256;
  const pen = label.getContext('2d');
  pen.fillStyle = '#fff8df';
  pen.fillRect(0,0,label.width,256);
  pen.fillStyle = '#' + color.toString(16).padStart(6,'0');
  pen.beginPath();
  pen.roundRect(12,12,label.width-24,232,22);
  pen.fill();
  pen.fillStyle = '#fffcee';
  pen.textAlign = 'center';
  pen.font = `700 ${glyph.length === 1 ? 215 : 181}px "Lucca Pinyin", Arial, sans-serif`;
  const bounds = pen.measureText(glyph);
  pen.fillText(glyph,label.width/2,128+(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2,label.width-57);
  const map = new T.CanvasTexture(label);
  map.colorSpace = T.SRGBColorSpace;
  const tile = new T.Mesh(new T.PlaneGeometry(w,1.01),new T.MeshBasicMaterial({map}));
  tile.position.z = .228;
  tile.applyMatrix4(frame);
  parent.add(tile);
  // A small enamel star pins to each block when the whole district is done.
  const star = new T.Shape();
  for (let j=0; j<10; j++) {
    const a = j*Math.PI/5, r = j%2 ? .168 : .31;
    star[j === 0 ? 'moveTo' : 'lineTo'](r*Math.sin(a),r*Math.cos(a));
  }
  star.closePath();
  const medal = new T.Mesh(new T.ExtrudeGeometry(star, {
    depth:.05,bevelSegments:1,bevelSize:.031,bevelThickness:.036,
  }),new T.MeshLambertMaterial({color:gold,emissive:0x9b4b00}));
  medal.position.set(w*.44,.44,.3);
  medal.applyMatrix4(frame);
  parent.add(medal);
  return medal;
}

function boat({box, cylinder, beam}, hue) {
  cylinder(dark, 0,.089,0,.34,.2,.18,8);
  box(hue,0,.115,0,1.17,.18,.48);
  box(chalk,0,.211,0,1.23,.07,.505);
  box(wood,0,.255,0,1.1,.046,.417);
  box(dark,.025,.84,0,.04,1.26,.04);
  // Boards overlap like the slats on a little wooden toy's sail.
  for (let j=0; j<11; j++) {
    const width = .54-.045*j;
    box(j===3 || j===4 ? hue : chalk,.085+width*.5,.409+.09*j,0,width,.097,.058);
    if(j<9) box(chalk,-.05-width*.37,.406+.09*j,0,width*.78,.094,.052);
  }
  beam(hue,.025,1.41,0,.28,1.41,.045,.118,.04);
}

function balloon({cylinder,sphere,beam}) {
  const red = 0xe4401e;
  for (let j=0; j<12; j++) {
    const a = j*tau/12;
    sphere(j%2 ? red : 0xfff6d9,.39*Math.cos(a),1.2,.39*Math.sin(a),.24,.69,.24);
  }
  cylinder(red,0,.62,0,.375,.15,.37,12);
  cylinder(gold,0,.458,0,.17,.155,.09,12);
  for (const x of [-1,1]) for (const z of [-1,1]) beam(dark,x*.124,.19,z*.124,x*.104,.45,z*.104,.022);
  cylinder(wood,0,.109,0,.17,.14,.205,7);
  cylinder(dark,0,.19,0,.18,.18,.036,7);
}

function journey(root, width,height,sites) {
  const flyers = [];
  // Place boats and balloon in open water, staying clear of the shore labels.
  const space = (x,y) => Math.min(...sites.map(s => Math.hypot(x-s.x,(y-s.y+.73)*.99)));
  const places = [];
  const tall = height>width;
  const candidates = tall ? [[.484,.102],[.9,.59],[.087,.57]]
    : sites.length === 8 ? [[.088,.49],[.91,.478],[.489,.52]]
      : [[.073,.785],[.68,.22],[.965,.814]];
  for (const [index, [u,v]] of candidates.entries()) {
    let best = -Infinity, x,y;
    for (let i=-4; i<=4; i++) for(let j=-4; j<=4; j++) {
      const a = u*width+.27*i, b = v*height+.27*j;
      if(a<1 || a>width-1 || b<(index===0 ? 1.89 : 1.3) || b>height-1) continue;
      const score = space(a,b)-.12*Math.hypot(i,j);
      if (score>best && !places.some(([p,q]) => Math.hypot(a-p,b-q)<3)) {
        best = score; x = a; y = b;
      }
    }
    if(x === undefined || space(x,y)<3.23) continue;
    places.push([x,y,index]);
  }
  places.forEach(([x,y,index]) => {
    const floating = new T.Group();
    root.add(floating);
    floating.position.set(x-width/2,0,(y-height/2+.54)/foreshortening);
    const local = workshop(floating);
    if(index===0) balloon(local.at(0,0,0,.2,1.22));
    else boat(local.at(0,0,0,index===1 ? .53 : -.56,1.15), index===1 ? scarlet : 0x1582b3);
    local.finish();
    flyers.push(t => {
      floating.position.y = index===0 ? .12+Math.sin(t*1.15)*.14 : .03+Math.sin(t*2.1+index)*.04;
      floating.rotation.z = .055*Math.sin(t*1.82+index);
    });
  });
  return t => flyers.forEach(fn => fn(t));
}

export function models(width,height,sites) {
  const root = new T.Group(), toys = workshop(root), land = terrain();
  const medals = [], rotor = new T.Group();
  const grass = [0x94cc4a,0xa3cf49,0xa9ca49,0x9aca48,0xaccf5a,0x91c64b,0x8fc54a,0x95cd45,0x99c848,0xa5ca42];
  sites.forEach(({x,y,glyph}, i) => {
    const u = x-width/2, v = (y-height/2)/foreshortening;
    land.shape(u,v,i,1,grass[i]);
    const base = toys.at(u,.64,v), facing = i%2 ? 1 : -1;
    garden(base,i);
    const angle = [-.32,.31,.32,-.27,-.26,.3,.3,-.32,.18,-.25][i];
    landmark(i,base.at(-facing*.13,0,-.21,angle));
    if(i===1) {
      rotor.rotation.order = 'YXZ';
      rotor.position.set(0,1.54,.75);
      rotor.applyMatrix4(transform(u-facing*.13,.64,v-.21,0,angle));
      root.add(rotor);
      const vanes = workshop(rotor);
      sails(vanes);
      vanes.finish();
      rotor.children.forEach(piece => { piece.castShadow = false; });
    }
    medals.push(alphabetBlock(root,toys,u+facing*.89,v+1.21,i,glyph));
    if (i===0 || i===3 || i===5 || (i===7 && width-x>3.3)) {
      const a = i===7 ? 1.03 : -facing*.98;
      pier(toys.at(u+2.55*Math.sin(a),0,v+2.55*Math.cos(a),a,.91));
    }
  });

  // Fragments of more islands beyond the frame give the chart a foreground.
  const rand = random(483);
  for(const [u,v] of [[-.04,.1],[1.04,.28],[-.03,.95],[1,.99],[.62,1.14],[.35,-.105]]) {
    const x = width*u, y = height*v;
    if(sites.some(s => Math.hypot(x-s.x,(y-s.y)*1.12)<4.6)) continue;
    const xx = x-width/2, zz = (y-height/2)/foreshortening;
    land.shape(xx,zz,8,.92,grass[0]);
    for(let j=0; j<8; j++) {
      const angle = j*tau/8;
      grove(toys.at(xx+1.13*Math.cos(angle),.59,zz+1.1*Math.sin(angle),0,1.58*rand()+.65),j%3,0x56a431);
    }
  }
  land.finish(root);
  toys.finish();
  const sail = journey(root,width,height,sites);
  function animate(time) {
    rotor.rotation.z = -.41*time;
    sail(time);
  }
  function mark(progress) {
    medals.forEach((medal,i) => { medal.visible = progress[i] >= 1; });
  }
  return {root,animate,mark};
}
