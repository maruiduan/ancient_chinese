'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {routes,signalAt}=require('../www/body/stations/brain.js');

test('Three sensory pathways share a thalamic relay, motor signals travel out to muscle',()=>{
  const stops=route=>route.steps.map(([,zh])=>zh);
  assert.deepEqual(stops(routes.sight),['视网膜','视神经','丘脑','枕叶']);
  assert.deepEqual(stops(routes.hearing),['耳蜗','听神经','脑干','丘脑','颞叶']);
  assert.deepEqual(stops(routes.touch),['皮肤','感觉神经','脊髓','脑干','丘脑','顶叶']);
  assert.deepEqual(stops(routes.move),['额叶','脑干','脊髓','运动神经','肌肉']);
  const locations=new Map();
  for (const route of Object.values(routes)) {
    for (const [point,zh,en] of route.steps) {
      assert.equal(point.length,3);
      assert.ok(point.every(Number.isFinite));
      assert.match(en,/^[a-z ]+$/i);
      if (locations.has(zh)) assert.deepEqual(point,locations.get(zh));
      locations.set(zh,point);
    }
  }
});

test('Scrubbing and playback share the same ordered steps and exact endpoints',()=>{
  for (const route of Object.values(routes)) {
    const last=route.steps.length-1;
    const signal=position=>signalAt(route,position);
    assert.deepEqual(signal(-1),{u:0,step:0,done:false});
    assert.deepEqual(signal(last+1),{u:1,step:last,done:true});
    for (let i=0;i<=last;i++) {
      assert.deepEqual(signal(i),{u:i/last,step:i,done:i===last});
      if (i<last) {
        for(let j=0;j<100;j++) {
          const {u,step,done}=signal(i+j/100);
          assert.equal(step,i+Number(j>=50));
          assert.ok(signal(i+(j+1)/100).u>u);
          assert.equal(done,false);
        }
      }
    }
  }
});

test('Local brain asset keeps its attribution and tintable cortex',()=>{
  const body=join(__dirname,'../www/body');
  const file=readFileSync(join(body,'assets/models/brain.glb'));
  const station=readFileSync(join(body,'stations/brain.js'),'utf8');
  assert.ok(file.length<5*1024*1024);
  assert.equal(file.toString('ascii',0,4),'glTF');
  assert.equal(file.readUInt32LE(4),2);
  assert.equal(file.readUInt32LE(8),file.length);
  const scene=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  const {author,title,license,source}=scene.asset.extras;
  assert.match(license,/^CC-BY-4\.0\b/);
  for (const field of [author.split(' (')[0],title,source,'https://creativecommons.org/licenses/by/4.0/'])
    assert.ok(station.includes(field));
  assert.ok([...scene.buffers,...scene.images].every(item=>!item.uri));
  assert.ok(scene.materials.some(m=>m.name==='BRAIN_LOW_1001'));
});
