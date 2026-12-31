'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {oakStage,seed}=require('../www/biology/labs/seed.js');

test('The root of this white oak emerges before its shoot, leaves and crown',()=>{
  const phases=new Set();
  let last=oakStage(0,'moist');
  for(let n=0;n<=100;n++) {
    const age=oakStage(n,'moist');
    phases.add(age.phase);
    for(const field of ['root','shoot','leaves','wood','crown']) {
      assert.ok(age[field]>=last[field] && age[field]<=1);
    }
    if(age.shoot) assert.ok(age.root>0);
    if(age.leaves) assert.ok(age.shoot>0);
    if(age.crown) assert.ok(age.wood>0);
    last=age;
  }
  assert.deepEqual([...phases],[0,1,2,3,4,5]);
  assert.equal(oakStage(25,'moist').shoot,0);
  assert.ok(oakStage(25,'moist').root>0);
  assert.equal(last.crown,1);
  assert.deepEqual(oakStage(125,'moist'),last);
  assert.deepEqual(oakStage(-5,'moist'),oakStage(0,'moist'));
});

test('Each soil trial starts with a new acorn and requires moisture and oxygen',()=>{
  for (const sample of ['flood','dry']) {
    assert.deepEqual(oakStage(100,sample),oakStage(0,'moist'));
  }
  const s={},buttons=[];
  let scrub,status;
  const noop=()=>{};
  const range={
    getAttribute(key) {return this[key];},
    setAttribute(key,val) {this[key]=val;},
  };
  seed({s,caption:noop,note:noop,sound:noop,t:(zh,en)=>en,status:line=>status=line,
    button(text,click) {
      const b={click,textContent:text};
      buttons.push(b);
      return b;
    },
    slider(label,min,max,step,value,change) {scrub=change;return range;},
  });
  const [bed,play]=buttons;
  scrub(100);
  assert.match(status,/Acorns/);
  play.click();
  assert.equal(s.at,0);
  assert.ok(s.playing);
  bed.click();
  assert.match(status,/oxygen/);
  assert.ok(range.disabled && !s.playing);
  bed.click();
  assert.match(status,/water/);
  assert.equal(play.textContent,'Water');
  play.click();
  assert.ok(s.playing && !range.disabled);
  scrub(24);
  assert.equal(s.playing,false);
  assert.match(status,/root/);
  scrub(45);
  assert.match(status,/shoot/);
});
