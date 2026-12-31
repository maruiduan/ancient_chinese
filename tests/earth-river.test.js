import test from 'node:test';
import assert from 'node:assert/strict';
import { riverCourse } from '../www/earth/stations/river.js';

const views=[[1190,344],[740,380],[370,368],[300,265],[300,432]];

test('A deeper meander lengthens the journey across the same 100 m floodplain',()=>{
  for (const [w,h] of views) {
    const lengths=[0,.55,1].map(level=>riverCourse(w,h,level).metres);
    assert.ok(lengths[0]>100 && lengths[1]>lengths[0] && lengths[2]>lengths[1]);
    // Independently trace the centreline at high resolution from edge to edge.
    const {limit,point,metres}=riverCourse(w,h,.55);
    let distance=0;
    for (let i=0, p=point(-limit);i<20000;i++) {
      const q=point(-limit+2*limit*(i+1)/20000);
      if (p.x>=0 && q.x<=w) distance+=Math.hypot(q.x-p.x,q.y-p.y);
      p=q;
    }
    assert.ok(Math.abs(distance/w*100-metres)<.6);
  }
});

test('The outside erodes, the opposite bar gains land, and the banks remain separate',()=>{
  for (const [w,h] of views) {
    const start=riverCourse(w,h,0), end=riverCourse(w,h,1);
    for (const side of [-1,1]) {
      assert.ok(end.point(0,side).y<start.point(0,side).y);
      assert.ok(end.point(Math.PI,side).y>start.point(Math.PI,side).y);
      for (const {point,angles,r} of [start,end]) {
        let previous=-Infinity;
        for (const a of angles) {
          const {x,y}=point(a,side), other=point(a,-side);
          assert.ok(x>previous && y>0 && y<h);
          assert.ok(Math.abs(Math.hypot(x-other.x,y-other.y)-2*r)<1e-9);
          previous=x;
        }
      }
    }
  }
});
