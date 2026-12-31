import test from 'node:test';
import assert from 'node:assert/strict';
import { encounter, journeys, sight, aimAt, pointing, advanceSignal } from '../www/astrophysics/labs/voyager.js';

test('Voyager 2 launched first but 1 flew past Jupiter and Saturn first', () => {
  const profile = probe => journeys[probe].stops.map((_,i) => encounter(probe,i));
  const one = profile(1), two = profile(2);
  assert.equal(journeys[1].launch,'1977-09-05');
  assert.equal(journeys[2].launch,'1977-08-20');
  assert.deepEqual(one.map(s=>s.body),['jupiter','saturn','dot','space']);
  assert.deepEqual(two.map(s=>s.body),['jupiter','saturn','uranus','neptune','space']);
  assert.deepEqual(one.map(s=>s.date),['1979-03-05','1980-11-12','1990-02-14','2012-08-25']);
  assert.deepEqual(two.map(s=>s.date),['1979-07-09','1981-08-26','1986-01-24','1989-08-25','2018-11-05']);
  for (const profile of [one,two]) {
    for (const {discovery} of profile) {
      assert.match(discovery[0],/\p{Script=Han}/u);
      assert.match(discovery[1],/[a-z]/i);
    }
  }
});

test('one-way radio times match the JPL Horizons geocentric LT column within a second', () => {
  // LT is measured in days. Two views of Jupiter have very different Earth ranges.
  const delays = {
    1:[.02621800,.05887823,.23374880,.70134450],
    2:[.03598565,.06011369,.11448514,.17085570,.68920861],
  };
  for (const [probe,path] of Object.entries(delays)) {
    path.forEach((lightDays,index)=>{
      assert.ok(Math.abs(encounter(probe,index).delay-86400*lightDays)<1);
    });
  }
});

test('each Earth target is visible, reachable and locks by touch, with room to miss', () => {
  for (const [width,height] of [[280,300],[362,354],[760,470],[640,400],[766,440]]) {
    for (let stop=0;stop<journeys[2].stops.length;stop++) {
      const v = sight(width,height,stop);
      const { x,y,earthX,earthY,radius,rail,target } = v;
      assert.ok(earthX>radius+10 && earthX+radius<x-52*v.size);
      assert.ok(earthY>44+radius+10 && earthY+radius+10<rail);
      assert.equal(aimAt(v,earthX,earthY),target);
      assert.notEqual(pointing(stop,0),target);
      for (const dy of [-radius*.8,radius*.8]) {
        assert.equal(pointing(stop,aimAt(v,earthX,earthY+dy)),target);
      }
      assert.equal(aimAt(v,x,0),30);
      assert.equal(aimAt(v,x,rail),-30);
    }
  }
});

test('only aligned signals unlock discoveries, pausing stops the clock and farther visits take longer', () => {
  const s = {probe:2,stop:0,progress:0,playing:true,received:{},angle:0};
  advanceSignal(s,10);
  assert.deepEqual(s.received,{});
  assert.ok(!s.playing);
  const send = index => {
    s.angle=sight(362,354,index).target;
    s.stop=index;
    s.progress=0;
    s.playing=true;
    advanceSignal(s,1);
    return s.progress;
  };
  const nearby = send(0);
  assert.ok(nearby>0 && nearby<1);
  s.playing=false;
  advanceSignal(s,10);
  assert.equal(s.progress,nearby);
  s.playing=true;
  advanceSignal(s,10);
  assert.ok(s.received['1979-07-09']);
  assert.ok(send(4)<nearby);
  advanceSignal(s,10);
  assert.deepEqual(Object.keys(s.received),['1979-07-09','2018-11-05']);
});
