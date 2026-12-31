'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {leaf,leafFlows}=require('../www/biology/labs/leaf.js');

test('All three inputs are needed for sustained photosynthesis, but water can move without CO₂',()=>{
  for (const light of [false,true]) for (const water of [false,true]) {
    for (const co2 of [false,true]) {
      const flow=leafFlows({light,water,co2});
      assert.equal(flow.producing,[light,water,co2].every(Boolean));
      assert.equal(flow.transpiring,water && light);
    }
  }
});

test('A water trace runs from roots to air and stops when the soil dries out',()=>{
  const buttons=[],s={};
  let feedback;
  const noop=()=>{};
  leaf({s,t:(zh,en)=>en,caption:noop,note:noop,status:line=>feedback=line,
    button(label,click) {
      const b={click,label,setAttribute(key,value) {this[key]=value;}};
      buttons.push(b);
      return b;
    }});
  const [light,water,carbon,trace]=buttons;
  carbon.click();
  assert.equal(carbon['aria-pressed'],false);
  assert.match(feedback,/CO₂/);
  for (const phase of [/roots/i,/stem/,/veins/,/vapor/]) {
    trace.click();
    assert.match(feedback,phase);
  }
  water.click();
  assert.equal(trace.disabled,true);
  assert.match(feedback,/dry/);
  water.click();
  trace.click();
  assert.match(feedback,/roots/i);
  light.click();
  assert.match(feedback,/respiration/i);
  light.click();
  carbon.click();
  assert.match(feedback,/sugars.*oxygen/);
});
