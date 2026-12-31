'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {safety}=require('../www/chemistry/stations/safety.js');

// The room's audio helper also supports browsers with no AudioContext.
globalThis.window={};
test.after(()=>{delete globalThis.window});

function mount(state={},width=370,height=536) {
  const controls=[];
  let message;
  const scene=safety({
    state, controls, t:zh=>zh, reading:(...line)=>{message=line}, request(){},
    button(parent,name,click) {
      const item={click,dataset:{},setAttribute(key,value){this[key]=String(value)}};
      parent.push(item);
      return item;
    },
  });
  scene.layout(width,height);
  const action=key=>controls.find(item=>item.dataset.safety===key);
  const tap=key=>{
    const control=action(key);
    assert.ok(!control.hidden,key+' is available');
    control.click();
  };
  return {scene,action,tap,read:()=>message};
}

test('A hair tie, food outside and splash goggles are all required. Sunglasses leave gaps.',()=>{
  const {tap,action,read,scene}=mount();
  tap('shades');
  assert.match(read()[2],/墨镜.*空隙/);
  tap('tie');tap('apple');tap('enter');
  assert.equal(read()[1],'2 / 3');
  assert.equal(action('report').hidden,true);
  assert.equal(action('goggles')['aria-pressed'],'false');
  tap('goggles');
  assert.equal(read()[1],'3 / 3');
  assert.equal(scene.update(.01,0,true),false);
  tap('apple');tap('enter');
  assert.match(read()[2],/书包/);
  assert.equal(action('report').hidden,true);
  scene.reset();
  assert.equal(read()[1],'0 / 3');
});

test('Dragging works on both trays. Cancellations and dropping onto the wrong target do not equip items.',()=>{
  for (const [w,h,glasses,face,fruit,bag] of [
    [370,536,[99,470],[119,228],[272,470],[276,293]],
    [1203,498,[718,414],[433,170],[950,414],[850,268]],
  ]) {
    const {scene,read}=mount({},w,h);
    const point=([x,y])=>({x,y});
    const drag=(from,to,cancel=false)=>{
      const key=scene.pick(point(from));
      scene.drag(key,point(to));
      scene.end(key,point(to),true,cancel);
    };
    assert.equal(scene.pick(point(glasses)),'goggles');
    assert.equal(scene.pick(point(fruit)),'apple');
    drag(glasses,face,true);
    drag(fruit,face);
    assert.equal(read()[1],'0 / 3');
    drag(glasses,face);
    drag(fruit,bag);
    assert.equal(read()[1],'2 / 3');
    assert.equal(scene.update(.01,0,false),true);
    for (let i=0;i<6;i++) scene.update(.075,0,false);
    assert.equal(scene.update(.01,0,false),false);
  }
});

test('A spill stays off limits. Reporting to the teacher finishes the drill and replay clears it.',()=>{
  const state={};
  const {tap}=mount(state);
  for (const key of ['apple','goggles','tie','enter']) tap(key);
  const {action,scene,read}=mount(state);
  assert.equal(read()[1],'液体洒了');
  assert.equal(action('goggles').hidden,true);
  const bench={x:184,y:441};
  scene.end(scene.pick(bench),bench,false,false);
  assert.match(read()[2],/别碰/);
  assert.equal(action('report').hidden,false);
  const teacher={x:277,y:244};
  scene.end(scene.pick(teacher),teacher,false,false);
  assert.equal(read()[1],'老师知道了');
  assert.equal(scene.pick(bench),null);
  assert.equal(action('again').hidden,false);
  action('again').click();
  assert.equal(read()[1],'0 / 3');
});
