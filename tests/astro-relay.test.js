import test from 'node:test';
import assert from 'node:assert/strict';
import { relayLink, relayView } from '../www/astrophysics/labs/relay.js';

test('The Moon blocks a relay at L2 itself, but an off-axis relay can see the ground', () => {
  assert.equal(relayLink(0).clearance,-1737.4);
  assert.equal(relayLink(0).delay,null);
  assert.equal(relayLink(0).reach,65000-1737.4);
  assert.equal(relayLink(2000).delay,null);
  assert.ok(relayLink(2100).clearance>0);
  assert.equal(relayLink(2100).reach,relayLink(2100).second);
  const { first, second, delay } = relayLink(13000);
  assert.ok(first>64000 && first<65000);
  assert.ok(second>443000 && second<444000);
  assert.ok(Math.abs(delay-1.695)<.002);
  assert.ok(delay>relayLink(2100).delay);
});

test('Dragging is reversible and the drawn radio path clears the limb exactly when the link works', () => {
  for (const [w,h] of [[285,300],[362,354],[750,440],[765,472]]) {
    const { mx,gx,sx,y,r,height,offset } = relayView(w,h);
    assert.equal(offset(-20),13000);
    assert.equal(offset(h+20),0);
    for (let km=0;km<=13000;km+=50) {
      assert.ok(Math.abs(offset(height(km))-km)<1e-8);
      const rise = y-height(km);
      const distance = rise*(mx-gx)/Math.hypot(rise,sx-gx);
      assert.equal(distance>r,relayLink(km).delay!==null);
    }
  }
});
