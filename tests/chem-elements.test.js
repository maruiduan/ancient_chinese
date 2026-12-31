'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {table,peers,neighbors}=require('../www/chemistry/stations/elements-core.js');
const {elements}=require('../www/chemistry/stations/elements.js');

test('118 elements occupy unique cells, with lanthanoids and actinoids in their actual periods',()=>{
  assert.equal(table.length,118);
  for (const key of ['symbol','zh','en']) {
    assert.equal(new Set(table.map(a=>a[key])).size,118);
  }
  assert.equal(new Set(table.map(a=>[a.row,a.column].join('/'))).size,118);
  assert.deepEqual([1,2,3,4,5,6,7].map(p=>table.filter(a=>a.period===p).length),[2,8,8,18,18,32,32]);
  assert.deepEqual([1,2,8,17,26,57,71,72,79,89,103,104,118].map(z=>table[z-1].symbol),
    ['H','He','O','Cl','Fe','La','Lu','Hf','Au','Ac','Lr','Rf','Og']);
  assert.deepEqual(peers(table[7]).map(a=>a.symbol),['O','S','Se','Te','Po','Lv']);
  assert.deepEqual(peers(table[1]).map(a=>a.symbol),['He','Ne','Ar','Kr','Xe','Rn','Og']);
  assert.equal(peers(table[56]).length,15);
  assert.ok(peers(table[88]).every(a=>a.period===7 && a.group===null));
});

test('neutral atoms conserve total electrons, including nontrivial ground states',()=>{
  for (const a of table) {
    assert.equal(a.shells.reduce((x,y)=>x+y),a.z,a.symbol);
    assert.ok(a.shells.every((n,i)=>n>0 && n<=2*(i+1)**2));
    assert.equal(Array.from(a.zh).length,1);
    const zoom=neighbors(a.z);
    assert.ok(zoom.length===5 && zoom.includes(a));
    assert.equal(zoom.at(-1).z-zoom[0].z,4);
  }
  const expected={
    O:[2,6],Na:[2,8,1],Cr:[2,8,13,1],Cu:[2,8,18,1],Pd:[2,8,18,18],
    Gd:[2,8,18,25,9,2],Au:[2,8,18,32,18,1],Lr:[2,8,18,32,32,8,3],Og:[2,8,18,32,32,18,8],
  };
  for (const [symbol,shells] of Object.entries(expected))
    assert.deepEqual(table.find(a=>a.symbol===symbol).shells,shells);
});

test('the stage supports direct selection, dragging, same-group steps and matching a clue',ctx=>{
  if (!globalThis.window) {
    globalThis.window={}; // Browser with no AudioContext.
    ctx.after(()=>{delete globalThis.window});
  }
  const buttons=[],state={};
  let caption;
  const station=elements({state,controls:buttons,t:(zh)=>zh,reading:(...args)=>{caption=args},request(){},
    button:(parent,text,click)=>{
      const b={textContent:text,click,dataset:{},setAttribute(){}};
      parent.push(b);return b;
    }});
  const click=action=>buttons.find(b=>b.dataset.element===action).click();
  for (const [w,h] of [[370,536],[1203,498]]) {
    station.reset();
    station.layout(w,h);
    assert.equal(caption[1],'8 · O');
    click('group');
    assert.equal(caption[1],'16 · S');
    click('find');
    assert.match(caption[2],/C$/);
    const p=w<500?{x:104,y:165}:{x:180,y:270};
    assert.equal(station.pick(p),'atom');
    station.start('atom',p);
    station.drag('atom',p,w<500?-150:-240);
    station.end('atom',p,true,false);
    assert.equal(caption[1],'6 · C');
    assert.match(caption[2],/找到了/);
    const hydrogen=w<500?{x:17,y:272}:{x:388,y:102};
    assert.equal(station.pick(hydrogen),'cell');
    station.start('cell',hydrogen);
    station.end('cell',hydrogen,false,false);
    assert.equal(caption[1],'1 · H');
    click('prev');
    assert.equal(caption[1],'118 · Og');
    click('next');
    assert.equal(caption[1],'1 · H');
  }
});
