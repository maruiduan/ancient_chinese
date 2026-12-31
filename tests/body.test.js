'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { activities, heartCycle, circulation, bloodPosition, automaticPull, breath,
  rail, optics, lever, reflex, reflexTime } = require('../www/body/body-core.js');

const close = (a,b,tol=1e-8) => assert.ok(Math.abs(a-b)<tol, a+' ≠ '+b);

test('activity detents and the two sides of the heart agree throughout every beat', () => {
  assert.deepEqual(activities.map(({id,bpm})=>[id,bpm]),
    [['sleep',60],['walk',85],['run',135],['sprint',175]]);
  for (let i=0;i<2000;i++) {
    const h=heartCycle(i/1000);
    close(h.tricuspid,h.mitral);
    close(h.aortic,h.pulmonary);
    close(h.tricuspid*h.pulmonary,0);
    assert.ok(h.squeeze>=0 && h.squeeze<=1);
    close(h.squeeze,heartCycle(1+i/1000).squeeze);
  }
  assert.equal(heartCycle(.2).aortic,1);
  assert.equal(heartCycle(.67).tricuspid,1);
  assert.equal(heartCycle(.4).tricuspid+heartCycle(.4).aortic,0);
});

test('the two routes connect in series and beads only cross open flaps', () => {
  assert.deepEqual(circulation.map(Object.values),[
    ['body','right','tricuspid','pulmonary','lungs'],
    ['lungs','left','mitral','aortic','body'],
  ]);
  for (const {inlet,outlet} of circulation) {
    let last=0;
    for (let i=0;i<16000;i++) {
      const age=i/1000, {leg,t}=bloodPosition(age,7,16);
      assert.ok(leg+t>=last && leg+t-last<.01);
      if (leg===1) assert.ok(heartCycle(age)[inlet]>.9);
      if (leg===3) assert.ok(heartCycle(age)[outlet]>.3);
      for (const pair of [-1,1]) {
        const pos=bloodPosition(age,7,16,pair);
        if (pos.leg===1 && Math.abs(pos.t-.5)<.1) assert.equal(heartCycle(age)[inlet],1);
        if (pos.leg===3 && Math.abs(pos.t-.64)<.05) assert.equal(heartCycle(age)[outlet],1);
      }
      last=leg+t;
    }
    close(last,5,.001);
    assert.deepEqual(bloodPosition(16,7,16),bloodPosition(0,7,16));
  }
});

test('pull, hold, release and automatic breathing give consistent pressure and airflow', () => {
  const down=breath(1,0,.1);
  assert.ok(down.pressure<0 && down.fill>0 && down.fill<1);
  assert.equal(down.gas,'O₂');
  const held=breath(1,down.fill,10);
  close(held.pressure,0);
  close(held.fill,1);
  assert.equal(held.gas,null);
  const up=breath(0,held.fill,.1);
  assert.ok(up.fill<held.fill && up.pressure>0);
  assert.equal(up.gas,'CO₂');
  close(breath(0,up.fill,.1).fill,breath(-1,1,.2).fill);
  close(automaticPull(0),0);
  close(automaticPull(2.5),1);
  close(automaticPull(5),0);
});

test('accommodation brings the near object into focus and too much moves focus forward', () => {
  const far=optics(0,0), near=optics(1,1);
  assert.equal(far.distance,rail.far);
  assert.equal(near.distance,rail.near);
  assert.ok(near.power>far.power);
  close(far.error,0);
  close(near.blur,0);
  assert.equal(optics(1,0).status,'behind');
  assert.equal(optics(0,1).status,'front');
  for (let i=0;i<=100;i++) {
    const errors=Array.from({length:101},(_,j)=>optics(i/100,j/100).error);
    assert.ok(errors.every((e,j)=>!j || e<errors[j-1]));
    assert.ok(errors.some(e=>Math.abs(e)<.01));
  }
});

test('minus glasses correct the long eye at distance and plus glasses assist near vision', () => {
  const naked=optics(0,0,true);
  assert.equal(naked.status,'front');
  assert.ok(naked.retina>optics(0,0).retina);
  close(optics(0,0,true,'concave').error,0);
  assert.ok(optics(0,0,true,'convex').error<naked.error);
  close(optics(1,0,false,'convex').error,0);
  assert.ok(optics(1,0,false,'concave').error>optics(1,0).error);
});

test('ray slopes change at all three optical surfaces and predict the retinal blur', () => {
  for (const glass of ['none','concave','convex']) for (const long of [true,false]) {
    for (let i=0;i<=10;i++) for (let j=0;j<=10;j++) {
      const eye=optics(i/10,j/10,long,glass), {path}=eye;
      const slope=k=>(path[k+1][1]-path[k][1])/(path[k+1][0]-path[k][0]);
      close(slope(0)-slope(1),path[1][1]*eye.lensPower);
      close(slope(1)-slope(2),path[2][1]*.215);
      close(slope(2)-slope(3),eye.power);
      close(Math.abs(1+eye.retina*slope(3)),eye.blur);
      assert.ok(Number.isFinite(eye.focus) && eye.focus>0);
    }
  }
});

test('the radius and ulna pivot together as antagonistic muscles trade length', () => {
  let last=lever(0);
  for (let i=1;i<=100;i++) {
    const arm=lever(i/100);
    assert.ok(arm.flexorLength<last.flexorLength && arm.extensorLength>last.extensorLength);
    assert.ok(arm.flexorRadius>last.flexorRadius && arm.extensorRadius<last.extensorRadius);
    assert.ok(arm.hand[1]>last.hand[1]);
    close(Math.hypot(...arm.hand),3.36);
    close(Math.hypot(...arm.biceps),Math.hypot(...last.biceps));
    last=arm;
  }
  assert.deepEqual(lever(-1),lever(0));
  assert.deepEqual(lever(2),lever(1));
});

test('the hammer strikes before the sensory signal, synapse, motor signal and kick', () => {
  const sequence=new Set();
  for (let i=-1;i<=3000;i++) {
    const r=reflex(i/1000);
    sequence.add(r.phase);
    if (r.kick>0 || r.twitch>0) assert.equal(r.motor,1);
    if (r.motor>0) assert.equal(r.sensory,1);
    if (r.sensory>0) assert.ok(i/1000>reflexTime.impact);
  }
  assert.deepEqual([...sequence],['ready','swing','sensory','synapse','motor','kick','done']);
  close(reflex(reflexTime.impact).hammer,1);
  close(reflex(.85).spark,1);
  assert.ok(reflex(1.62).kick>.99);
  assert.equal(reflex(3).ms,22);
  close(reflex(3).kick,0);
});

test('anatomy files are self-contained mobile GLBs with credits in each folded note', () => {
  const fs=require('node:fs'), path=require('node:path');
  const base=path.join(__dirname,'../www/body');
  const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
  const notes=html.split('<details id="notes">')[1].split('</details>')[0];
  for (const id of ['heart','lungs','eye']) {
    const glb=fs.readFileSync(path.join(base,'assets/models',id+'.glb'));
    assert.ok(glb.length<5*1024*1024);
    assert.equal(glb.toString('ascii',0,4),'glTF');
    assert.equal(glb.readUInt32LE(4),2);
    assert.equal(glb.readUInt32LE(8),glb.length);
    const gltf=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
    assert.ok(gltf.meshes.length>0);
    for (const file of gltf.buffers.concat(gltf.images||[])) assert.equal(file.uri,undefined);
    const {author,title,license,source}=gltf.asset.extras;
    assert.match(license,/^CC-BY-4\.0\b/);
    const credit=notes.split('id="'+id+'-notes"')[1].split('</section>')[0];
    for (const field of [title,author.split(' (')[0],source,'https://creativecommons.org/licenses/by/4.0/']) {
      assert.ok(credit.includes(field),id+' needs attribution for '+field);
    }
  }
});
