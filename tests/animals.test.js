'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {animals,swimmers,composition,nearest}=require('../www/biology/labs/animals.js');

test('Swimming is shared across groups, the diagnostic clues differ',()=>{
  assert.deepEqual(swimmers.map(a=>a.group),['mammal','bird','fish','reptile']);
  for (const [i,animal] of swimmers.entries()) {
    const {clues,group,choices}=animal;
    assert.equal(choices.filter(v=>v===group).length,1);
    assert.equal(new Set(choices).size,choices.length);
    assert.match(clues[animal.key][3][1],[/milk/,/feathers/i,/gills/i,/shell/][i]);
    for (const [zh,en] of [animal.name,animal.result,...clues.flatMap(c=>c.slice(2))]) {
      assert.match(zh,/[一-鿿]/);
      assert.match(en,/[a-z]/i);
      assert.doesNotMatch(en,/[一-鿿]/);
    }
  }
});

test('Close-up and three target zones stay distinct on a phone or a wide stage',()=>{
  for (const [w,h] of [[300,260],[370,355],[500,280],[630,350],[1190,355]]) {
    const {x,y,k,lx,ly,r}=composition(w,h);
    assert.ok(lx-r>8 && lx+r<w-8 && ly-r>2 && ly+r<h-2);
    for (const {clues} of swimmers) clues.forEach(([u,v],i)=>{
      const px=x+(u-280)*k,py=y+(v-125)*k;
      assert.ok(Math.hypot(px-lx,py-ly)>r+22);
      assert.ok(px>22 && px<w-22 && py>22 && py<h-22);
      for (const [dx,dy] of [[0,0],[-20,0],[20,0],[0,-20],[0,20]]) {
        assert.equal(nearest(clues,u+dx/k,v+dy/k),i);
      }
    });
  }
});

test('Wrong classification reveals evidence, correct classification unlocks the next swimmer',()=>{
  const s={},buttons=[];
  let feedback;
  const setup=()=>{
    buttons.length=0;
    animals({s,t:(zh,en)=>en,caption(){},note(){},sound(){},status(text){feedback=text;},
      button(text,click){const b={text,click,focus(){}};buttons.push(b);return b;}});
  };
  setup();
  const next=()=>buttons[4];
  for(const [i,animal] of swimmers.entries()) {
    assert.equal(s.index,i);
    assert.ok(next().hidden);
    const correct=animal.choices.indexOf(animal.group);
    buttons[(correct+1)%3].click();
    assert.equal(s.clue,animal.key);
    assert.ok(feedback.includes(animal.clues[animal.key][3][1]));
    assert.ok(next().hidden);
    buttons[correct].click();
    assert.ok(s.solved && !next().hidden);
    setup();
    assert.ok(!next().hidden);
    next().click();
  }
  assert.equal(s.index,0);
  assert.ok(!s.solved && next().hidden);
});
