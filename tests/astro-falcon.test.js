import test from 'node:test';
import assert from 'node:assert/strict';
import { recovery, recoveryPose } from '../www/astrophysics/labs/falcon.js';

test('Falcon 9 shuts down, separates, then lights the second stage on the January 2020 Starlink clock',()=>{
  const cutoff = recovery(95), separate = recovery(140), ignite = recovery(260);
  assert.deepEqual([cutoff.seconds,separate.seconds,ignite.seconds],[153,156,163]);
  assert.equal(recovery(94).engines,9);
  assert.equal(cutoff.engines,0);
  assert.equal(separate.gap,0);
  assert.ok(recovery(141).gap>0);
  assert.ok(!recovery(259).secondBurn && ignite.secondBurn && ignite.gap>3.64);
});

test('Entry burn ends before final approach, and legs open before contact',()=>{
  assert.equal(recovery(580).engines,3);
  assert.equal(recovery(635).seconds,401);
  assert.equal(recovery(635).engines,0);
  assert.equal(recovery(844).engines,1);
  assert.equal(recovery(844).legs,0);
  assert.equal(recovery(960).legs,1);
  const contact = recovery(1000,-1);
  assert.equal(contact.seconds,504);
  assert.ok(contact.landed && contact.legs===1 && contact.engines===0 && contact.offsetM===0);
});

test('The schedule and approach are continuous and reversible when scrubbing across transitions',()=>{
  let previous = recovery(0,2);
  for (let progress=1; progress<=1000; progress++) {
    const frame = recovery(progress,2);
    for (const key of ['seconds','gap','fins','legs','landing']) {
      assert.ok(frame[key]>=previous[key]);
      assert.ok(frame[key]-previous[key] < (key==='seconds' ? 1.5 : 1));
    }
    assert.ok(frame.seconds>previous.seconds);
    assert.ok(frame.offsetM<=previous.offsetM && frame.offsetM>=0);
    previous = frame;
  }
  assert.ok(!recovery(100).landed && recovery(100).legs===0);
});

test('The camera keeps the booster in frame and the upper bell nested through cutoff',()=>{
  for (const [w,h] of [[362,355],[754,472]]) {
    for (let p=0; p<=1000; p++) {
      const f = recovery(p);
      const { x,y,u,v,scale,tilt,pitch } = recoveryPose(f,w,h);
      const axis = scale*Math.cos(pitch), tip = 47.2*axis;
      const topX = x+tip*Math.sin(tilt), topY = y+tip*Math.cos(tilt);
      assert.ok(Math.abs(x)<5*w/h && Math.abs(y)<5);
      assert.ok(Math.abs(topX)<5*w/h && Math.abs(topY)<5);
      if (p<=140) assert.ok(Math.hypot(topX-u,topY-v)<1e-8);
      if (p<=260) {
        const nose = (70-47.2)*axis;
        assert.ok(Math.abs(u+nose*Math.sin(tilt))<5*w/h && Math.abs(v+nose*Math.cos(tilt))<5);
      }
    }
  }
});
