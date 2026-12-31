import test from 'node:test';
import assert from 'node:assert/strict';
import { driveCourse, soil, vehicles } from '../www/astrophysics/labs/rovers.js';

function near(a,b,tolerance=1e-6) {
  assert.ok(Math.abs(a-b)<tolerance, `${a} differs from ${b}`);
}

test('one full wheel turn on level ground covers one circumference on each rover',()=>{
  for (const [name,metres] of [['perseverance',Math.PI*.525],['zhurong',Math.PI*.3]]) {
    const drive=driveCourse(name,false);
    const frame=drive(metres);
    near(frame.pivot[0],metres);
    near(frame.pitch,0);
    near(frame.joint,0);
    for (const wheel of frame.wheels) near(wheel.turn,2*Math.PI);
  }
});

test('each axle touches the course without penetrating it and both links retain their length',()=>{
  for (const [name,{axle,radius,lift,bogie}] of Object.entries(vehicles)) {
    const drive=driveCourse(name,true);
    for (let i=0;i<=400;i++) {
      const {pivot:[x,y],wheels,pitch}=drive(i/50);
      const [front,mid,rear]=wheels;
      near(front.x-x,axle*Math.cos(pitch)+lift*Math.sin(pitch));
      near(front.y-y,axle*Math.sin(pitch)-lift*Math.cos(pitch));
      near(Math.hypot(mid.x-rear.x,mid.y-rear.y),axle);
      for (const wheel of [mid,rear]) {
        const pinX=x-axle/2*Math.cos(pitch)+(lift-bogie)*Math.sin(pitch);
        const pinY=y-axle/2*Math.sin(pitch)-(lift-bogie)*Math.cos(pitch);
        near(Math.hypot(wheel.x-pinX,wheel.y-pinY),Math.hypot(axle/2,bogie),.00001);
      }
      for (const wheel of wheels) {
        let gap=Infinity;
        for (let j=-32;j<=32;j++) {
          const a=j*Math.PI/64;
          const ground=soil(wheel.x+radius*Math.sin(a));
          gap=Math.min(gap,wheel.y-radius*Math.cos(a)-ground);
        }
        near(gap,0,.0002);
      }
    }
  }
});

test('the rocker rises at a crest, the bogie follows, and uneven ground adds wheel turns',()=>{
  for (const [name,{axle}] of Object.entries(vehicles)) {
    const rough=driveCourse(name,true);
    const crest=rough(1.9-axle);
    assert.ok(crest.pitch>.12);
    assert.ok(rough(1.9).joint>.12);
    assert.ok(rough(8).wheels[0].turn>driveCourse(name,false)(8).wheels[0].turn);
    assert.deepEqual(rough(1.9-axle),crest);
  }
});
