'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const {atoms,recipes,crystal,sockets,addAtom,formula,freeModel,ice,phase,pressure,ceiling,
  chamberRadius,waterBond,hydrogenRadius,makeParticles,stepParticles,solutions,reacts,salts,spectrumX}=require('../www/chemistry/chemistry-core.js');

function near(actual,want,tolerance=.00001) {
  assert.ok(Math.abs(actual-want)<tolerance,actual+' differs from '+want);
}

test('Both renderers load the current OrbitControls even with the old bare import in cache',()=>{
  const read=file=>readFileSync(join(__dirname,'../www/chemistry',file),'utf8');
  const controls='../shared/three/addons/controls/OrbitControls.js';
  const source=read(controls);
  const version=createHash('sha256').update(source).digest('hex').slice(0,12);
  assert.ok(read('studio.js').includes(controls+'?v='+version));
  assert.ok(source.includes("from '../../three.module.js'"));
});

test('Bond angles come from the geometry, including every pair in the tetrahedron',()=>{
  assert.deepEqual(Object.keys(atoms),['H','O','C','N','Na','Cl']);
  assert.equal(new Set(Object.values(atoms).map(a=>a.color)).size,6);
  for (const [key,angle,order] of [['H2O',104.5,1],['CO2',180,2],['CH4',109.5,1]]) {
    const {sites,symbols}=recipes[key];
    assert.equal(sites.length,symbols.length);
    assert.equal(recipes[key].angle,angle);
    assert.equal(recipes[key].order,order);
    const rays=sites.slice(1).map(site=>site.map((x,i)=>x-sites[0][i]));
    rays.forEach((a,i)=>{
      for (const b of rays.slice(i+1)) {
        near(Math.hypot(...a),Math.hypot(...b));
        const dot=a.reduce((sum,x,j)=>sum+x*b[j],0);
        near(Math.acos(dot/Math.hypot(...a)/Math.hypot(...b))*180/Math.PI,angle,.04);
      }
    });
  }
});

test('Equal numbers of Na+ and Cl− alternate in all three directions',()=>{
  const ions=crystal();
  assert.equal(ions.length,64);
  assert.equal(new Set(ions.map(i=>i.site.join(','))).size,64);
  assert.equal(ions.reduce((sum,i)=>sum+i.charge,0),0);
  assert.equal(recipes.NaCl.order,0);
  for (const {site,symbol,charge} of ions) {
    assert.equal(charge,symbol==='Na'?1:-1);
    const adjacent=ions.filter(other=>Math.hypot(...other.site.map((v,i)=>v-site[i]))===1);
    assert.equal(adjacent.length,3+site.filter(x=>Math.abs(x)===.5).length);
    assert.ok(adjacent.every(other=>other.charge===-charge));
  }
});

test('Recipes accept repeated atoms in any order and reject full or incorrect sockets',()=>{
  for (const [target,recipe] of Object.entries(recipes)) {
    const empty={target,pieces:[]};
    const reverse=[...recipe.symbols].reverse();
    const initial=addAtom(empty,reverse[0]);
    assert.deepEqual(addAtom(initial,'N'),initial);
    assert.deepEqual(addAtom(initial,'constructor'),initial);
    const done=reverse.reduce(addAtom,empty);
    assert.deepEqual(sockets(recipe,done.pieces),recipe.symbols.map(()=>true));
    assert.equal(sockets(recipe,[...reverse,reverse[0]]),null);
    assert.deepEqual(addAtom(done,'N'),{target:null,pieces:['N']});
    assert.equal(reverse.reduce(addAtom,{target:null,pieces:[]}).target,target);
    assert.deepEqual(empty.pieces,[]);
  }
  assert.equal(formula(['H','O','H']),'H₂O');
  assert.equal(formula(['Na','Cl']),'NaCl');
  assert.equal(freeModel(['N','N']).order,3);
});

test('Ice holds 28 molecules on two sheets of hexagons with small vibrations',()=>{
  assert.deepEqual([-20,-.01,0,25,100,100.01,120].map(phase),['ice','ice','liquid','liquid','liquid','gas','gas']);
  assert.equal(ice.sites.length,28);
  assert.equal(ice.edges.length,32);
  for (const [a,b] of ice.edges) {
    const p=ice.sites[a],q=ice.sites[b];
    near(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),.575);
  }
  const particles=makeParticles();
  stepParticles(particles,120,0,0,.1);
  stepParticles(particles,-20,1,1,.01);
  particles.forEach((p,i)=>{
    const q=ice.sites[i],d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
    assert.ok(d>0 && d<.04);
  });
});

test('Heating and piston travel increase pressure, steam hits the walls and stays inside',()=>{
  assert.ok(pressure(-20,0)<pressure(25,0) && pressure(25,0)<pressure(120,0));
  near(pressure(120,1)/pressure(120,0),ceiling(0)/ceiling(1));
  function run(temp,compression) {
    const particles=makeParticles();
    const reach=waterBond+hydrogenRadius;
    let hits=0,maxHeight=0;
    for (let frame=0;frame<500;frame++) {
      hits+=stepParticles(particles,temp,compression,frame/60,1/60);
      for (const p of particles) {
        assert.ok(Math.hypot(p.x,p.z)+reach<=chamberRadius);
        assert.ok(p.y-reach>=0 && p.y+reach<=ceiling(compression));
        maxHeight=Math.max(p.y,maxHeight);
        near(Math.hypot(p.vx,p.vy,p.vz),1);
      }
    }
    return {hits,maxHeight};
  }
  const water=run(25,0),steam=run(120,0),compressed=run(120,1);
  assert.ok(water.maxHeight<1.6 && steam.maxHeight>3.5);
  assert.ok(steam.hits>water.hits*2 && compressed.hits>steam.hits);
});

test('Each cabbage test has a distinct color, vinegar and soda react in either order',()=>{
  assert.deepEqual(Object.values(solutions).map(s=>s.ph),[2.2,3,7,8.5,10.5]);
  assert.equal(new Set(Object.values(solutions).map(s=>s.color)).size,5);
  for (const a in solutions) for (const b in solutions)
    assert.equal(reacts(a,b),[a,b].sort().join('-')==='soda-vinegar');
});

test('Each emission feature maps onto the 380–780 nm spectrometer',()=>{
  assert.deepEqual(Object.keys(salts),['Na','Cu','Sr','K','Ca']);
  near(spectrumX(380),0);near(spectrumX(580),.5);near(spectrumX(780),1);
  for (const salt of Object.values(salts)) for (const nm of salt.lines) near(spectrumX(nm)*400+380,nm);
  // Selected NIST strong lines in angstroms, independent of the display labels.
  for (const [key,values] of Object.entries({
    Na:[5889.950,5895.924],Cu:[5105.54,5153.24,5218.20],
    Sr:[6504.00,6550.26,6617.26,6791.05],K:[4044.14,4047.21,7664.8991,7698.9645],
  })) {
    assert.equal(salts[key].lines.length,values.length);
    values.forEach((line,i)=>near(salts[key].lines[i],line/10,.0051));
  }
  assert.deepEqual(salts.Ca.lines,[622]);
  assert.ok(salts.Ca.band);
});
