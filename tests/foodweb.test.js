'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {connect,routes,foodweb}=require('../www/biology/labs/foodweb.js');

test('Grass feeds two grazers, both prey of the fox. Arrows follow the energy',()=>{
  const found=[];
  for (const [food,eater] of [[1,3],[0,2],[2,3],[0,1]]) {
    assert.equal(connect(found,eater,food),'reverse');
    assert.equal(connect(found,food,eater),'new');
    assert.equal(connect(found,food,eater),'repeat');
  }
  assert.equal(connect(found,0,3),'other');
  assert.equal(connect(found,2,1),'other');
  assert.deepEqual(found,[2,1,3,0]);
  assert.deepEqual(routes([2]),['off','off','unfed','off']);
  assert.deepEqual(routes(found),['fed','fed','fed','fed']);
  assert.deepEqual(routes(found,0),['off','off','unfed','unfed']);
  assert.deepEqual(routes(found,1),['off','fed','off','fed']);
  assert.deepEqual(routes(found,2),['fed','off','fed','off']);
  assert.deepEqual(routes(found,3),['fed','fed','off','off']);
});

test('The keyboard path completes the same web and lets a child remove and restore each species',()=>{
  const buttons=[],s={};
  let message;
  const noop=()=>{};
  foodweb({s,t:(zh,en)=>en,caption:noop,note:noop,sound:noop,status:m=>message=m,
    button(label,click) {
      const b={click,setAttribute(name,value){this[name]=value;}};
      buttons.push(b);
      return b;
    }});
  for (const i of [0,2,1,3,2,3]) buttons[i].click();
  assert.match(message,/Two chains/);
  for (const [i,b] of buttons.entries()) {
    b.click();
    assert.equal(s.missing,i);
    assert.match(b['aria-label'],/Restore/);
    b.click();
    assert.equal(s.missing,-1);
    assert.match(b['aria-label'],/Remove/);
  }
});
