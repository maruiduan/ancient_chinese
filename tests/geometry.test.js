'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  add, area, gridBases, center, crossSection, cubeNets, distance, dot, foldPoint, matchingPose, measure,
  movable, moveCorner, sectors, placePiece, polar, puzzles, rearrange, regularPolygon, rightAngle, rolling, scale,
  segments, silhouettes, solidFaces, splitPolygon, sub, tangramPieces, TAU, tiling,
} = require('../www/geometry/geometry-core.js');

const near = (a,b,tolerance=1e-7) => assert.ok(Math.abs(a-b)<tolerance, a + ' ≠ ' + b);
const lengths = p => p.map((v,i) => distance(v,p[(i+1)%p.length]));
const sum = values => values.reduce((a,b) => a+b,0);

// Separating axis test for convex pieces. Touching an edge or a vertex is OK.
function disjoint(a,b) {
  return [a,b].some(poly => poly.some((p,i) => {
    const [dx,dy] = sub(poly[(i+1)%poly.length],p);
    const project = v => dot(v,[-dy,dx]);
    return Math.max(...a.map(project)) <= Math.min(...b.map(project))+1e-7 ||
      Math.max(...b.map(project)) <= Math.min(...a.map(project))+1e-7;
  }));
}

test('Paper ruler, tick groups, right-angle tolerance and valid drag boundaries', () => {
  const triangle = [[0,0],[3,0],[3,4]];
  const m = measure(triangle);
  assert.deepEqual(m.sides,[3,4,5]);
  assert.deepEqual(m.ticks,[0,0,0]);
  near(sum(m.angles),180);
  assert.deepEqual(m.right,[false,true,false]);
  assert.deepEqual([89.49,89.5,90,90.49,90.5,92].map(rightAngle),[false,true,true,true,false,false]);
  const almost = measure([[4,-2],[3,3],[-3,2]]);
  assert.equal(Math.round(almost.angles[1]),92);
  assert.deepEqual(almost.right,[false,false,false]);
  assert.equal(m.axes.length,0);
  assert.equal(movable(triangle,1),true);
  assert.equal(movable([[0,0],[1,0],[3,0]],.5),false);
  assert.equal(movable([[0,0],[2,2],[2,0],[0,2]],1),false);
  const rectangle = measure([[-2,-1],[2,-1],[2,1],[-2,1]]);
  assert.deepEqual(rectangle.ticks,[1,2,1,2]);
  assert.equal(rectangle.axes.length,2);
  assert.equal(measure([[0,0],[4,0],[5,2],[1,2]]).axes.length,0);
});

test('All regular polygons match their reflected halves on every mirror line', () => {
  for (let n=3; n<=12; n++) {
    const points = regularPolygon(n).map(p => add(p,[9,-2]));
    const { axes, angles, ticks } = measure(points);
    assert.equal(axes.length,n);
    assert.ok(ticks.every(t => t===1));
    angles.forEach(a => near(a,180-360/n));
    for (const axis of axes) {
      const [left,right] = splitPolygon(points,axis);
      near(area(left),area(right));
      near(area(left)*2,area(points));
      near(area(left.map(p => foldPoint(p,axis,.5))),0);
      for (const p of left) assert.ok(right.some(q => distance(foldPoint(p,axis,1),q)<1e-7));
    }
  }
});

test('Every regular corner can move independently, even on the 12-gon', () => {
  for (let n=3; n<=12; n++) {
    const points = regularPolygon(n,2.65);
    for (const [index,p] of points.entries()) {
      const outward = moveCorner(points,index,scale(p,1.2),true);
      assert.ok(distance(outward[index],p)>.3,n+' sides, corner '+index);
      assert.ok(movable(outward,.93));
      const keys = [[.25,0],[-.25,0],[0,.25],[0,-.25]];
      for (const delta of keys) {
        const moved = moveCorner(points,index,add(p,delta),true);
        near(distance(moved[index],p),.25);
      }
      // A fast inward drag must stop before a reflex angle or a crossing.
      const inward = moveCorner(points,index,scale(p,-1),true);
      assert.ok(distance(inward[index],p)>.25);
      assert.ok(movable(inward,.93));
      points.forEach((q,k) => { if (index!==k) assert.equal(inward[k],q); });
      const { angles, right } = measure(inward);
      near(sum(angles),180*(n-2));
      assert.ok(angles.every(a=>Math.round(a)>0 && Math.round(a)<180));
      assert.deepEqual(right,angles.map(a=>Math.round(a)===90));
    }
  }
});

test('Dragging through the opposite side stops before any displayed corner becomes flat', () => {
  for (const n of [3,4]) {
    const start = regularPolygon(n,2.65);
    const points = moveCorner(start,0,[0,3],true);
    assert.ok(points[0][1] > -.1);
    const rounded = measure(points).angles.map(Math.round);
    assert.ok(rounded.every(a=>a>0 && a<180),String(rounded));
  }
});

test('Cut proofs preserve each piece through the turn and fit exactly at the end', () => {
  for (const kind of ['parallelogram','triangle','trapezoid']) {
    for (const b of [4,7,9]) for (const h of [2,5,6]) {
      const start = rearrange(kind,b,h,3,0);
      const expected = kind==='parallelogram' ? b*h : (b+(kind==='triangle'?0:3))*h/2;
      for (const t of [0,.01,.25,.5,.75,.99,1]) {
        const frame = rearrange(kind,b,h,3,t);
        near(frame.area,expected);
        near(area(frame.fixed)+area(frame.moving),expected*frame.copies);
        lengths(frame.moving).forEach((v,i) => near(v,lengths(start.moving)[i]));
        if (t===1) {
          assert.ok(disjoint(frame.fixed,frame.moving));
          for (const [,y] of [...frame.fixed,...frame.moving]) near(Math.min(Math.abs(y),Math.abs(y-h)),0);
          const xs = [...frame.fixed,...frame.moving].map(p=>p[0]);
          const width = Math.max(...xs)-Math.min(...xs);
          near(width,kind==='trapezoid'?b+3:b);
          near(width*h,expected*frame.copies);
        }
      }
    }
  }
});

test('The grid shows base and height only when they give the true area', () => {
  for (const [shape,expected] of [
    [[[0,-2],[3,2],[-3,2]], [6]],
    [[[-1,-2],[3,-2],[1,2],[-3,2]], [4,4]],
    [[[-2,-2],[2,-2],[3,2],[-3,2]], [6,4]],
  ]) {
    const { widths, height } = gridBases(shape);
    assert.deepEqual(widths,expected);
    near(sum(widths)*height/2,area(shape));
  }
  assert.equal(gridBases([[1,0],[3,1],[0,2]]),null);
  assert.equal(gridBases(regularPolygon(5)),null);
  assert.equal(gridBases([[0,.5],[2,2],[-3,2]]),null);
});

test('Every cut has a nonzero pointer path and preserves area under direct dragging', () => {
  for (const kind of ['parallelogram','triangle','trapezoid']) {
    for (let b=4; b<=9; b++) for (let h=2; h<=6; h++) {
      for (let top=1; top<=(kind==='trapezoid' ? Math.min(5,b-1) : 1); top++) {
        const start = rearrange(kind,b,h,top,0), end = rearrange(kind,b,h,top,1);
        const from = center(start.moving), path = sub(center(end.moving),from);
        assert.ok(dot(path,path)>0);
        for (let i=0; i<=100; i++) {
          const frame = rearrange(kind,b,h,top,i/100);
          near(area(frame.fixed)+area(frame.moving),start.area*start.copies);
          near(dot(sub(center(frame.moving),from),path)/dot(path,path),i/100);
        }
      }
    }
  }
});

test('Four distinct nets hinge at connected edges and close without duplicate faces', () => {
  assert.equal(Object.keys(cubeNets).length,4);
  for (const [net,cells] of Object.entries(cubeNets)) {
    for (const t of [0,.15,.5,.8,1]) {
      const faces = solidFaces('cube',t,net);
      assert.equal(faces.length,6);
      for (const [i,face] of faces.entries()) {
        for (const d of lengths(face)) near(d,2);
        for (let j=0; j<i; j++) {
          if (distance(cells[i],cells[j])!==1) continue;
          const shared = face.filter(p => faces[j].some(q => distance(p,q)<1e-7));
          assert.equal(shared.length,2);
        }
      }
      if (t===0) assert.ok(faces.flat().every(p => p[1]===-1));
      if (t===1) {
        const centers = faces.map(f => center(f).map(x => Math.round(x)).join(','));
        assert.equal(new Set(centers).size,6);
        for (const point of faces.flat()) point.forEach(x => near(Math.abs(x),1));
      }
    }
  }
});

test('Triangular prism keeps five rigid faces and closes at six vertices', () => {
  const flat = solidFaces('prism',0);
  assert.deepEqual(flat.map(f=>f.length),[4,4,3,4,3]);
  for (const p of flat.flat()) near(p[1],flat[0][0][1]);
  for (const t of [.1,.5,.8,1]) {
    const faces = solidFaces('prism',t);
    for (const [i,face] of faces.entries()) {
      lengths(face).forEach((v,j)=>near(v,lengths(flat[i])[j]));
      if (i) assert.equal(face.filter(p=>faces[0].some(q=>distance(p,q)<1e-7)).length,2);
    }
    if (t===1) {
      const vertices = [];
      for (const p of faces.flat()) if (!vertices.some(q=>distance(p,q)<1e-7)) vertices.push(p);
      assert.equal(vertices.length,6);
      assert.equal(crossSection('prism').name,'rectangle');
      assert.equal(crossSection('prism',0,90).name,'triangle');
    }
  }
});

test('Cuboid and pyramid flaps keep their size, and curved nets unroll to the correct arcs', () => {
  for (const kind of ['cuboid','pyramid','tetrahedron']) {
    const flat = solidFaces(kind,0);
    assert.ok(flat.flat().every(p => Math.abs(p[1]-flat[0][0][1]) < 1e-7));
    for (const t of [.2,.5,1]) solidFaces(kind,t).forEach((face,i) =>
      lengths(face).forEach((d,j) => near(d,lengths(flat[i])[j])));
  }
  for (const kind of ['cone','cylinder']) for (const t of [0,.4,1]) {
    const faces = solidFaces(kind,t);
    assert.equal(faces.length,segments + (kind==='cone'?1:2));
    const rim = faces.slice(0,segments);
    near(sum(rim.map(p=>distance(p[0],p[1]))),Math.PI*2,.001);
    rim.forEach(face => near(distance(face[0],face.at(-1)),kind==='cone'?Math.sqrt(5):2.4));
    if (t===1) near(distance(rim[0][0],rim.at(-1)[1]),0);
  }
});

test('Plane sections are coplanar and measured in the true plane of the cut', () => {
  for (const [kind,h,angle,diagonal,name] of [
    ['cube',0,0,false,'square'], ['cube',0,35,false,'rectangle'],
    ['cube',0,55,true,'regularHexagon'], ['cube',.8,55,true,'triangle'],
    ['cuboid',0,0,false,'rectangle'], ['pyramid',0,0,false,'square'],
    ['pyramid',0,30,false,'trapezoid'], ['pyramid',0,90,false,'triangle'],
    ['tetrahedron',0,0,false,'triangle'], ['cylinder',0,0,false,'circle'],
    ['cylinder',0,35,false,'ellipse'], ['cylinder',0,90,false,'rectangle'],
    ['cone',0,0,false,'circle'], ['cone',0,25,false,'ellipse'], ['cone',0,90,false,'triangle'],
    ['cone',.9,70,false,'empty'],
  ]) {
    const section = crossSection(kind,h,angle,diagonal);
    assert.equal(section.name,name,kind + ' at ' + angle);
    const { origin, normal, points, polygon } = section;
    for (const [i,p] of points.entries()) {
      near(dot(sub(p,origin),normal),0);
      near(distance(p,points[0]),distance(polygon[i],polygon[0]));
    }
    if (name==='regularHexagon') near(area(polygon),3*Math.sqrt(3));
    if (name==='circle') near(area(polygon),Math.PI*(kind==='cone'?.25:1),.002);
  }
});

test('Small tilted cuts near the pyramid tip are not parallelograms', () => {
  for (const [h,tilt] of [[.89,27],[.73,43]]) {
    assert.notEqual(crossSection('pyramid',h,tilt).name,'parallelogram',tilt + '° at height ' + h);
  }
});

test('The glass frame surrounds every section and translates rigidly as height changes', () => {
  for (const kind of ['cube','cuboid','tetrahedron','pyramid','prism','cone','cylinder']) {
    for (const diagonal of ['cube','cuboid'].includes(kind) ? [true,false] : [false]) {
      for (const tilt of [0,15,25,40,55,70,89,90]) {
        const start = crossSection(kind,0,tilt,diagonal);
        const [a,b,,d] = start.plane, w = distance(a,b), h = distance(a,d);
        for (const height of [-.9,-.5,0,.5,.9]) {
          const section = crossSection(kind,height,tilt,diagonal);
          section.plane.forEach((point,i) => near(distance(sub(point,section.origin),start.plane[i]),0));
          for (const [x,y] of section.polygon) {
            assert.ok(Math.abs(x)+.1<=w/2 && Math.abs(y)+.1<=h/2,kind+' at '+tilt+'°');
          }
        }
      }
    }
  }
});

test('Near-vertical cylinder cuts stay curved even between adjacent mesh ribs', () => {
  for (const h of [-.9,-.43,-.23,-.03,0,.03,.18,.28,.43,.9]) {
    const section = crossSection('cylinder',h,89);
    assert.equal(section.name,'curve','89° at height ' + h);
    if (Math.abs(h) === .43) assert.equal(section.polygon.length,4);
    assert.equal(crossSection('cylinder',h,90).name,'rectangle');
  }
  const tangent = 1.2 * Math.cos(Math.PI/6) - Math.sin(Math.PI/6);
  for (const sign of [-1,1]) {
    assert.equal(crossSection('cylinder',sign*tangent,30).name,'ellipse');
    assert.equal(crossSection('cylinder',sign*(tangent+.001),30).name,'curve');
  }
});

test('Grazing a cone produces a clipped curve, only a cut through the tip makes a triangle', () => {
  for (const [h,tilt] of [[.46,64],[.81,80]]) {
    const section = crossSection('cone',h,tilt);
    assert.equal(section.polygon.length,3);
    assert.ok(area(section.polygon) < .001);
    assert.equal(section.name,'curve');
    assert.equal(crossSection('cone',h+.01,tilt).name,'empty');
    assert.equal(crossSection('cone',Math.cos(tilt*Math.PI/180),tilt).name,'triangle');
  }
  assert.equal(crossSection('cone',.5,60).name,'empty'); // Tip only
  assert.equal(crossSection('cone',.1,90).name,'curve');
  assert.equal(crossSection('cone',0,90).name,'triangle');
});

test('A failed Three import paints a fresh paper model whose face colors survive orbiting', async t => {
  const { studio } = require('../www/geometry/studio.js');
  const { drawSolid } = require('../www/geometry/paper.js');
  const { registerHooks } = require('node:module');
  let attempted = false;
  const fills = [];
  const hooks = registerHooks({
    resolve(spec, context, next) {
      if (!spec.endsWith('/three.module.js')) return next(spec,context);
      attempted = true;
      throw new Error('Three unavailable');
    },
  });
  globalThis.location = { search:'' };
  t.after(() => { hooks.deregister(); delete globalThis.location; });
  const c = {
    beginPath() {}, lineTo() {}, closePath() {}, stroke() {}, setLineDash() {},
    fill() { fills.push(this.fillStyle); },
  };
  const original = { dataset:{} };
  const state = { kind:'cube', fold:.75, yaw:0, pitch:0 };
  const stage = {
    signal:new AbortController().signal, canvas:original, build() {},
    paper(c,w,h) { drawSolid(c,w,h,state,null); },
    replaceCanvas() { return this.canvas = { dataset:{} }; },
    drawNow() { this.paint(c,360,360); },
  };
  const paper = { ...stage, build:undefined, drawNow() {} };
  await studio(paper);
  assert.equal(attempted,false,'a planar lab must never import Three');
  assert.equal(paper.canvas.dataset.renderer,'2d');
  await studio(stage);
  assert.ok(attempted);
  assert.notEqual(stage.canvas,original);
  assert.equal(stage.gl,false);
  assert.equal(stage.canvas.dataset.renderer,'2d');
  assert.equal(fills.length,6);
  // A half turn swaps the nearest and farthest squares of the flat cross.
  state.fold = 0;
  fills.length = 0;
  stage.drawNow();
  const front = fills.at(-1), back = fills[0];
  assert.notEqual(front,back);
  fills.length = 0;
  state.yaw = Math.PI;
  stage.drawNow();
  assert.equal(fills[0],front);
  assert.equal(fills.at(-1),back);
});

test('Which regular tiles fill one complete turn?', () => {
  for (const [n,count,angle] of [[3,6,60],[4,4,90],[6,3,120]])
    assert.deepEqual(tiling(n),{ count,angle,sum:360,gap:0 });
  assert.deepEqual(tiling(5),{ count:3,angle:108,sum:324,gap:36 });
});

test('Every silhouette uses the same seven tans, with no interior overlaps', () => {
  assert.deepEqual(tangramPieces.map(area),[2,2,1,.5,.5,1,1]);
  assert.deepEqual(Object.keys(puzzles),['cat','rocket','sailboat','house']);
  for (const name of ['square','cat','boat','house','swan']) assert.ok(silhouettes[name]);
  for (const silhouette of new Set([...Object.values(puzzles), ...Object.values(silhouettes)])) {
    assert.equal(silhouette.length,7);
    near(sum(silhouette.map(area)),8);
    for (const [i,target] of silhouette.entries()) {
      const pose = matchingPose(tangramPieces[i],target);
      assert.ok(pose);
      const placed = placePiece(tangramPieces[i],center(target),pose.turns,pose.flipped);
      near(area(placed),area(target));
      for (let j=0; j<i; j++) assert.ok(disjoint(target,silhouette[j]));
    }
  }
});

test('Wheel rolls without slipping for every diameter', () => {
  for (const d of [1,1.5,2]) for (const t of [0,.25,.75,1]) {
    const { radius,angle,length,circumference } = rolling(d,t);
    near(angle*radius,length);
    near(length,t*circumference);
    near(circumference/d,Math.PI);
  }
});

test('The circle keeps its area, adjacent slices touch, and the limiting sides approach πr and r', () => {
  const r = 2.5;
  let width = 0, height = 0;
  for (let n=4; n<=32; n+=2) {
    for (const t of [0,.5,1]) {
      const frame = sectors(n,r,t);
      near(sum(frame.wedges.map(w=>w.area)),Math.PI*r*r);
      assert.equal(frame.wedges.length,n);
      if (t===0) {
        assert.ok(frame.wedges.every(w=>distance(w.tip,[0,0])===0));
        const angles = frame.wedges.map(w=>(w.angle+TAU)%TAU).sort((a,b)=>a-b);
        angles.push(angles[0]+TAU);
        for (let i=0; i<n; i++) near(angles[i+1]-angles[i],TAU/n);
      }
      if (t===1) {
        assert.ok(frame.width>width && frame.width<Math.PI*r);
        assert.ok(frame.height>height && frame.height<r);
        ({ width,height }=frame);
        frame.wedges.slice(1).forEach((w,i) => {
          const prev = frame.wedges[i];
          const ends = [-1,1].map(sign=>add(prev.tip,polar(r,prev.angle+sign*prev.half)));
          near(Math.min(...ends.map(p=>distance(w.tip,p))),0);
        });
      }
    }
  }
  near(width,Math.PI*r,.02);
  near(height,r,.02);
});

test('Paper sectors stay visible throughout the opening and meet the straight rows at the join', () => {
  for (const n of [4,8,12,16,24]) {
    for (let percent=0; percent<=100; percent++) {
      const t = percent/100, { wedges } = sectors(n,1,t);
      assert.equal(wedges.length,n);
      const polys = wedges.map(({tip,angle,half}) => {
        near(half,Math.PI/n);
        if (!percent) near(distance(tip,[0,0]),0);
        return [tip,...Array.from({length:9},(_,i)=>add(tip,polar(1,angle+half*(i/4-1))))];
      });
      for (const [i,p] of polys.entries()) {
        for (let j=0; j<i; j++) assert.ok(disjoint(p,polys[j]),n+' sectors at '+percent+'%, '+i+' over '+j);
      }
    }
    const straight = sectors(n,1,.7).wedges;
    for (const [i,w] of sectors(n,1,.7-1e-9).wedges.entries()) {
      near(distance(w.tip,straight[i].tip),0);
      near(w.angle,straight[i].angle);
    }
  }
});
