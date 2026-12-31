'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const { scope, pixelsPerMicron, specimenAt, defocus }=require('../www/biology/labs/scope.js');
const { species }=require('../www/biology/biology-core.js');

test('microscope dimensions use one scale for a ciliate, a filament cell and a diatom',()=>{
  const parts=[specimenAt(0,0),specimenAt(-108,-53),specimenAt(63,55)];
  assert.deepEqual(parts.map(x=>[x.name[1],x.length,x.width]),[
    ['Paramecium',200,64],['Spirogyra',100,44],['Navicula',70,13],
  ]);
  assert.equal(parts[0].length,species.find(s=>s.id==='protist').microns);
  for (const [w,h] of [[356,312],[1150,308]]) {
    const scale=pixelsPerMicron(w,h,1);
    assert.equal(pixelsPerMicron(w,h,2),scale*2);
    assert.ok(parts[0].length*scale<w);
  }
  for (const part of parts) {
    for (const other of parts) assert.equal(defocus(part.focus,other.focus)===0,part===other);
    const {x,y,a,length}=part;
    assert.strictEqual(specimenAt(x+.46*length*Math.cos(a),y+.46*length*Math.sin(a),0),part);
  }
  assert.equal(specimenAt(0,70),undefined);
});

test('moving focus brings each depth into view, and language changes preserve discoveries',()=>{
  const s={};
  function mount(lang) {
    const ui={};
    scope({s,t:(...pair)=>pair[lang],caption:name=>ui.name=name,status:text=>ui.message=text,
      note(){},sound(){},button(text,act){ return ui[text?'next':'zoom']={act}; },
      slider(label,min,max,step,value,act){ ui.focus=act; return {setAttribute(){}}; },
    });
    return ui;
  }
  let ui=mount(0);
  assert.equal(ui.name,'草履虫');
  ui.zoom.act();
  assert.equal(s.zoom,2);
  ui.next.act();
  assert.equal(ui.name,'水绵');
  assert.match(ui.message,/向右/);
  assert.deepEqual(s.found,[true,false,false]);
  ui.focus(80);
  assert.match(ui.message,/一格/);
  ui.zoom.act();
  assert.match(ui.message,/叶绿体/);
  ui.zoom.act();
  ui=mount(1);
  assert.equal(ui.name,'Spirogyra');
  assert.equal(s.zoom,2);
  assert.deepEqual(s.found,[true,true,false]);
  ui.next.act();
  assert.equal(ui.name,'Navicula');
  assert.match(ui.message,/left/);
  ui.focus(20);
  assert.match(ui.message,/silica/);
  assert.deepEqual(s.found,[true,true,true]);
  ui.next.act();
  assert.equal(ui.name,'Paramecium');
  ui.focus(50);
  assert.match(ui.message,/Pulsing/);
  ui.zoom.act();
  assert.match(ui.message,/Cilia/);
});
