'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {mealAt,nearestMeal,digestion}=require('../www/body/stations/digestion.js');

test('The digestive route is continuous through the bends and across organs',()=>{
  assert.deepEqual(mealAt(-1),mealAt(0));
  assert.deepEqual(mealAt(7),mealAt(6));
  const organs=new Set();
  let last=mealAt(0).point;
  for (let i=0;i<=6000;i++) {
    const {organ,part,point}=mealAt(i/1000);
    assert.ok(part>=0 && part<=1);
    assert.ok(Math.hypot(point[0]-last[0],point[1]-last[1])<=1.01);
    organs.add(organ);
    last=point;
  }
  assert.deepEqual([...organs],[0,1,2,3,4,5]);
  // Looking at the body from in front, the ascending colon is on our left.
  const positions=[4,4.2,4.45,4.8,5].map(p=>mealAt(p).point);
  const [cecum,rightBend,leftBend,descending,rectum]=positions;
  assert.ok(cecum[1]>rightBend[1] && rightBend[0]<leftBend[0]);
  assert.ok(leftBend[1]<descending[1] && descending[0]>rectum[0]);
});

test('Dragging the marker back onto any point recovers that position on the winding tract',()=>{
  for (let i=0;i<=600;i++) {
    const point=mealAt(i/100).point;
    const {progress,distance}=nearestMeal(...point);
    assert.equal(distance,0);
    assert.ok(Math.abs(progress-i/100)<.015);
    assert.deepEqual(mealAt(progress).point,point);
  }
});

test('Stepping and scrubbing agree in both languages and stop playback',()=>{
  for (const lang of [0,1]) {
    const s={},buttons=[],range={};
    let seek;
    digestion({
      s,t:(...pair)=>pair[lang],caption(){},status(){},note(){},
      button(label,action) { const b={action}; buttons.push(b); return b; },
      slider(label,min,max,step,value,change) {
        seek=change;
        range.setAttribute=(_,text)=>range.text=text;
        return range;
      },
    });
    const names=[];
    for (let i=0;i<6;i++) {
      names.push(range.text);
      buttons[0].action();
      assert.equal(s.playing,true);
      buttons[1].action();
      assert.equal(s.playing,false);
      assert.equal(mealAt(s.progress).organ,(i+1)%6);
    }
    assert.deepEqual(names,lang?['Mouth','Esophagus','Stomach','Small intestine','Large intestine','Rectum']:
      ['口腔','食管','胃','小肠','大肠','直肠']);
    buttons[0].action();
    seek(340);
    assert.equal(s.playing,false);
    assert.equal(range.text,names[3]);
    seek(600);
    assert.equal(range.text,names[5]);
    buttons[0].action();
    assert.equal(s.progress,0);
    assert.equal(range.text,names[0]);
  }
});
