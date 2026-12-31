'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {aquifer,initialRain,cloudX,wellX}=require('../www/earth/stations/aquifer.js');

test('Recharge lags rain and raises the water table first under the cloud',()=>{
  const wet=aquifer(), dry=aquifer();
  const before=wet.level(cloudX);
  wet.advance(.4,1,false,0);
  dry.advance(.4,0,false,0);
  assert.ok(wet.soaking>initialRain && wet.soaking<1);
  assert.ok(dry.soaking>0 && dry.soaking<initialRain);
  assert.ok(wet.level(cloudX)>before && dry.level(cloudX)<before);
  assert.ok(wet.level(cloudX)-dry.level(cloudX)>wet.level()-dry.level());
  wet.advance(25,1,false,0);
  dry.advance(25,0,false,0);
  assert.ok(wet.level()>dry.level());
});

test('A working well draws a local depression, stops at its intake and recovers',()=>{
  const model=aquifer(), intake=.9;
  const before=model.level();
  assert.equal(model.advance(1,initialRain,true,intake),true);
  const low=model.level();
  assert.ok(low<before && low<model.level(wellX-1) && low<model.level(wellX+1));
  let pumping=true;
  for (let i=0;i<600 && pumping;i++) pumping=model.advance(.01,initialRain,pumping,intake);
  assert.equal(pumping,false);
  assert.equal(model.level(),intake);
  model.advance(3,initialRain,false,intake);
  assert.ok(model.level()>low);
  assert.equal(model.advance(.12,initialRain,true,2.5),false,'shallow pipe in air');
});

test('Long frames preserve a stable drawdown and the intake limit',()=>{
  const slow=aquifer(), fast=aquifer();
  for (let i=0;i<9;i++) slow.advance(.32,.7,true,.6);
  for (let i=0;i<288;i++) fast.advance(.01,.7,true,.6);
  for (let x=-5;x<=5;x+=.1) assert.ok(Math.abs(slow.level(x)-fast.level(x))<1e-9);
  for (let i=0;i<100;i++) {
    slow.advance(.32,0,true,.6);
    assert.ok(slow.level()>=.6);
  }
});
