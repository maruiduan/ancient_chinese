'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, vec, dispose } = require('../www/body/model.js');
const { makeTooth } = require('../www/body/stations/teeth.js');

// Trace real rays through both model halves. Each tissue must be reachable
// directly, without using the keyboard tour to bypass a covered surface.
for (const kind of ['incisor','canine','molar']) {
  test(kind+' separates along matching faces and exposes four selectable tissues',()=>{
    const root=new T.Group();
    const {sides,travel,separate}=makeTooth(root,kind);
    const {groups}=sides[1];
    root.traverse(part=>{
      if (part.geometry) {
        assert.ok(part.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(part.geometry.attributes.normal.array.every(Number.isFinite));
      }
    });
    function pick(x,y) {
      const ray=new T.Raycaster(vec(x,y,4),vec(0,0,-1));
      const hit=ray.intersectObject(root)[0];
      if (!hit) return;
      for (let o=hit.object;o;o=o.parent) {
        for (const side of sides) for (const [id,g] of Object.entries(side.groups))
          if (g===o) return id;
      }
    }
    separate(-1);
    root.updateMatrixWorld();
    assert.equal(sides[0].half.position.length(),0);
    assert.equal(sides[1].half.position.length(),0);
    assert.equal(pick(0,1),'enamel');
    assert.equal(pick(kind==='molar'?-.8:0,-1),'cementum');
    // The lower second molar has two roots, unlike the anterior models.
    if (kind==='molar') assert.equal(pick(0,-1),undefined);
    separate(.5);
    assert.equal(sides[0].half.position.x,-travel/2);
    assert.equal(sides[1].half.position.x,travel/2);
    separate(2);
    root.updateMatrixWorld();
    assert.equal(sides[1].half.position.x,travel);
    assert.equal(pick(-travel,1),'enamel');
    assert.equal(pick(travel,1),'pulp');
    assert.equal(pick(travel+(kind==='molar'?1:.4),1),'dentin');
    assert.equal(pick(travel+(kind==='molar'?-.8:0),-1),'pulp');
    assert.ok(groups.dentin.visible && groups.pulp.visible);
    separate(0);
    assert.ok(!groups.dentin.visible && !groups.pulp.visible);
    dispose(root);
  });
}

test('the blade, single point and four chewing cusps have different contact profiles',()=>{
  for (const kind of ['incisor','canine','molar']) {
    const root=new T.Group();
    makeTooth(root,kind).separate(0);
    root.updateMatrixWorld();
    const height=(x,z)=>{
      const ray=new T.Raycaster(vec(x,5,z),vec(0,-1,0));
      return ray.intersectObject(root)[0].point.y;
    };
    const middle=height(0,.01);
    if (kind==='incisor') {
      assert.ok(Math.abs(middle-height(.7,.01))<.04);
    } else if (kind==='canine') {
      assert.ok(middle-height(.7,.01)>.4);
    } else {
      for (const x of [-.7,.7]) for (const z of [-.7,.7]) {
        const peak=height(x,z);
        assert.ok(peak>middle);
        assert.ok(peak>height(0,z));
        assert.ok(peak>height(x,.01));
      }
    }
    dispose(root);
  }
});
