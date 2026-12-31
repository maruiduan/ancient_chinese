'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {alumFaces,alumGrowth}=require('../www/chemistry/stations/crystal-core.js');

test('A single seed gains what the solution loses, volume scales as radius cubed',()=>{
  let last=0;
  for (let i=0;i<=100;i++) {
    const {solid,dissolved,radius}=alumGrowth(i/100);
    assert.ok(Math.abs(solid+dissolved-55)<1e-10);
    assert.ok(Math.abs(radius**3-solid/27)<1e-10);
    assert.ok(radius>last && dissolved>0);
    last=radius;
  }
  assert.equal(alumGrowth(-1).solid,1);
  assert.equal(alumGrowth(2).radius,1);
});

test('Alum habit has eight outward-facing equilateral faces, twelve shared edges and six vertices',()=>{
  const vertices=new Set(),edges=new Map();
  const delta=(p,q)=>p.map((v,i)=>v-q[i]);
  assert.equal(alumFaces.length,8);
  for (const face of alumFaces) {
    const [a,b,c]=face;
    const [i,j,k]=delta(b,a),[x,y,z]=delta(c,a);
    const normal=[j*z-k*y,k*x-i*z,i*y-j*x];
    assert.ok(normal.every(v=>Math.abs(v)===1));
    for (const [n,p] of face.entries()) {
      assert.equal(normal.reduce((s,v,i)=>s+v*p[i],0),1);
      const q=face[(n+1)%3];
      assert.equal(Math.hypot(...delta(p,q)),Math.SQRT2);
      vertices.add(p.join());
      const key=[p.join(),q.join()].sort().join('|');
      edges.set(key,(edges.get(key)||0)+1);
    }
  }
  assert.equal(vertices.size,6);
  assert.equal(edges.size,12);
  assert.ok([...edges.values()].every(n=>n===2));
});
