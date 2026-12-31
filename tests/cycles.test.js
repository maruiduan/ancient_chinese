import test from 'node:test';
import assert from 'node:assert/strict';
import { cycles, stageAt } from '../www/biology/labs/cycles.js';

test('Monarch and common frog life cycles show the right order and return to a new generation',()=>{
  for (const [kind,names] of Object.entries({
    butterfly:['Egg','Larva','Pupa','Adult'],
    frog:['Spawn','Tadpole','Hind legs','Froglet','Adult'],
  })) {
    let stop=0;
    for (const name of names) {
      const stage=stageAt(kind,stop);
      assert.equal(stage.name[1],name);
      assert.equal(stage.last,names.length-1);
      assert.match(stage.name[0],/[一-鿿]/);
      assert.match(stage.fact[0],/[一-鿿]/);
      assert.doesNotMatch(stage.fact[1],/[一-鿿]/);
      stop=stage.next;
    }
    assert.equal(stop,0);
    for (let i=-100;i<600;i++) {
      const {index}=stageAt(kind,i/100);
      assert.equal(index,Math.round(Math.max(0,Math.min(names.length-1,i/100))));
    }
  }
});

test('A keyboard user can visit all stops, pause the time-lapse and switch animals',()=>{
  const s={},buttons=[];
  let text;
  cycles({
    s, t:(_,en)=>en, status:fact=>{ text=fact; }, caption(){}, note(){},
    button(label,click) {
      const button={textContent:label,click,setAttribute(key,value) { this[key]=value; }};
      buttons.push(button);
      return button;
    },
  });
  const [butterfly,frog,next,play]=buttons;
  assert.equal(butterfly['aria-pressed'],true);
  play.click();
  assert.equal(play.textContent,'Pause');
  assert.match(text,/egg/);
  play.click();
  assert.equal(play.textContent,'Play');
  next.click();
  assert.match(text,/milkweed/);
  next.click();
  assert.match(text,/pupa/);
  frog.click();
  assert.equal(butterfly['aria-pressed'],false);
  assert.equal(frog['aria-pressed'],true);
  assert.match(text,/Gills/);
  next.click();
  assert.match(text,/Hind legs/);
  next.click();
  assert.match(text,/tail shrinks/);
  next.click();
  assert.match(text,/breed/);
  next.click();
  assert.match(text,/Jelly/);
});
