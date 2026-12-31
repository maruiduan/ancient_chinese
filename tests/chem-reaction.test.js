'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {rearrange,products}=require('../www/chemistry/stations/reaction-core.js');

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const lengths={HH:.7414,OO:1.2075,OH:.9578};

test('Mixing preserves both types of diatomic molecules and their bonds',()=>{
  for (const swirl of [-1,-.5,0,.5,1]) {
    const {atoms,bonds}=rearrange(3,2,0,swirl);
    const visible=bonds.filter(b=>b.opacity);
    assert.equal(visible.length,5);
    for (const {a,b,order} of visible) {
      const u=atoms[a],v=atoms[b];
      assert.equal(u.symbol,v.symbol);
      assert.equal(order,u.symbol==='O'?2:1);
      near(Math.hypot(u.x-v.x,u.y-v.y),lengths[u.symbol+v.symbol]);
    }
  }
});

test('Scrubbing preserves each atom and leaves excess molecules intact',()=>{
  for (const [h2,o2,water,hLeft,oLeft] of [
    [2,1,2,0,0],[2,2,2,0,1],[3,1,2,1,0],[3,2,2,1,1],[4,1,2,2,0],[4,2,4,0,0],
  ]) {
    const result=products(h2,o2);
    assert.deepEqual(result,{sets:water/2,water,h2:hLeft,o2:oLeft});
    const start=rearrange(h2,o2,0,1);
    const symbols=start.atoms.map(a=>a.symbol);
    assert.equal(symbols.filter(s=>s==='H').length,2*h2);
    assert.equal(symbols.filter(s=>s==='O').length,2*o2);
    for (let i=0;i<=20;i++) {
      const {atoms,bonds}=rearrange(h2,o2,i/20,1);
      assert.deepEqual(atoms.map(a=>a.symbol),symbols);
      atoms.forEach((a,j)=>{
        if (a.group===result.sets) assert.deepEqual(a,start.atoms[j]);
      });
      assert.equal(bonds.filter(b=>atoms[b.a].group===result.sets && b.opacity===1).length,hLeft+oLeft);
    }
  }
});

test('Each water ends with two single O–H bonds at 104.5°',()=>{
  const {atoms,bonds}=rearrange(4,2,1,-1);
  const visible=bonds.filter(b=>b.opacity>.999);
  assert.equal(visible.length,8);
  assert.equal(new Set(visible.map(b=>b.b)).size,8);
  for (const [i,o] of atoms.entries()) {
    if (o.symbol!=='O') continue;
    const rays=visible.filter(b=>b.a===i).map(({b,order})=>{
      assert.equal(order,1);
      assert.equal(atoms[b].symbol,'H');
      const x=atoms[b].x-o.x,y=atoms[b].y-o.y;
      near(Math.hypot(x,y),lengths.OH);
      return [x,y];
    });
    assert.equal(rays.length,2);
    const [[x1,y1],[x2,y2]]=rays;
    near(Math.acos((x1*x2+y1*y2)/lengths.OH**2)*180/Math.PI,104.5);
  }
});
