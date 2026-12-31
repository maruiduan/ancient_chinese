import test from 'node:test';
import assert from 'node:assert/strict';
import { apolloFrame } from '../www/astrophysics/labs/apollo.js';

test('Apollo 11 follows NASA SP-4029 elapsed times from launch to the Sea of Tranquility',()=>{
  const milestones = [
    [0,0,0,0],[10,0,2,42],[17,0,3,12],[18,0,3,18],[24,0,9,9],
    [32,0,11,49],[35,2,44,16],[44,3,15,23],[72,3,24,4],[76,4,17,3],
    [83,75,49,50],[86,98,45,0],[87,100,12,0],[92,102,33,5],[100,102,45,40],
  ];
  for (const [p,h,m,s] of milestones) assert.equal(apolloFrame(p).elapsed,h*3600+m*60+s);
  for (let i=0;i<1000;i++) assert.ok(apolloFrame(i/10).elapsed<=apolloFrame((i+1)/10).elapsed);
});

test('Saturn V stages, interstage and escape tower release in order, followed by two S-IVB burns',()=>{
  assert.deepEqual([0,9,10,11,23,24,26,32,36,40].map(p=>apolloFrame(p).engines),[5,4,0,5,4,0,1,0,1,0]);
  const releases = ['first','ring','tower','second','panels','third'];
  for (const [i,p] of [11,17.5,19,25,47,78].entries()) {
    const frame = apolloFrame(p);
    assert.deepEqual(releases.filter(k=>frame[k]>0),releases.slice(0,i+1));
  }
});

test('Columbia clears the adapter, turns, docks nose first and takes Eagle out before its legs deploy',()=>{
  for (let p=44;p<=100;p+=.25) {
    const {turn,gap,panels,third,gear,landing} = apolloFrame(p);
    if (turn>0) assert.equal(panels,1);
    if (turn>0 && turn<1) assert.ok(gap>5.25);
    if (p>=72 && p<=87) assert.equal(gap,0);
    if (third>0) assert.equal(turn,1);
    if (gear>0) assert.equal(third,30);
    if (landing>0) assert.ok(gear===1 && gap>0);
  }
  assert.equal(apolloFrame(86).gear,1);
  assert.equal(apolloFrame(100).landing,1);
});
