import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogue } from '../www/astrophysics/labs/nightsky-stars.js';
import { locate, sidereal, skies, skyView } from '../www/astrophysics/labs/nightsky.js';

test('the sky uses a real magnitude-limited sample with unique HR numbers',()=>{
  assert.ok(catalogue.length>3500);
  const ids=new Set();
  for(const [hr,ra,dec,mag,bv] of catalogue) {
    assert.ok(!ids.has(hr) && hr>0 && hr<=9110);
    ids.add(hr);
    assert.ok(ra>=0 && ra<360 && dec>=-59 && dec<=90 && mag>=-1.46 && mag<=5.8);
    assert.ok(bv===null || Number.isFinite(bv));
  }
  assert.equal(catalogue.reduce((a,b)=>a[3]<b[3]?a:b)[0],2491); // Sirius
  assert.deepEqual(skies.map(s=>new Set(s.strokes.flat()).size),[7,7,3,5]);
});

test('one hour of local clock time turns the sky just over 15°, even at midnight',()=>{
  const s=minute=>sidereal(1,minute);
  assert.ok(Math.abs(s(1470)-s(1410)-15.04107)<.00001);
  assert.ok(Math.abs(s(1230)-63.97)<.01);
  const sirius=locate(2491,s(1230));
  assert.ok(Math.abs(sirius.altitude-30)<.1 && Math.abs(sirius.bearing-138)<.5);
  assert.ok(locate(2491,s(1650)).bearing>180);
});

test('all seasonal patterns rise above the skyline, while Polaris stays near true north',()=>{
  for (const [i,sky] of skies.entries()) {
    const lst=sidereal(sky.month,i?1260:1230);
    for (const id of [...sky.strokes.flat(),...sky.labels]) {
      const star=locate(id,lst);
      assert.ok(star.altitude>20 && star.altitude<67);
    }
    for (let m=1230;m<=1650;m+=30) {
      const pole=locate(424,sidereal(sky.month,m));
      assert.ok(Math.abs(pole.altitude-31.2)<.7);
      assert.ok(Math.min(pole.bearing,360-pole.bearing)<.8);
    }
  }
});

test('projection puts east to the right of north and hides stars below the horizon',()=>{
  const north=skyView(0,0,33,200,360,400);
  assert.ok(north({x:0,y:1,z:0.01}).x>180);
  assert.ok(north({x:0,y:-1,z:0.01}).x<180);
  assert.equal(north({x:-1,y:0,z:0}).visible,false);
});

test('the pattern stars and guide endpoints fit the phone chart on each preset',()=>{
  const rad=Math.PI/180;
  for(const [i,sky] of skies.entries()) {
    const view=skyView(sidereal(sky.month,i?1260:1230),sky.bearing,sky.elevation,.91*354,362,354);
    for(const hr of new Set([...sky.strokes.flat(),...sky.labels])) {
      const [,ra,dec]=catalogue.find(row=>row[0]===hr);
      const point=view({
        x:Math.cos(dec*rad)*Math.cos(ra*rad),
        y:Math.cos(dec*rad)*Math.sin(ra*rad),
        z:Math.sin(dec*rad),
      });
      assert.ok(point.visible && point.x>10 && point.x<352 && point.y>43 && point.y<275,`HR ${hr}`);
    }
  }
});
