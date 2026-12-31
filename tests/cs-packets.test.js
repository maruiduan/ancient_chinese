import test from 'node:test';
import assert from 'node:assert/strict';
import { network, sendBatch, advance, switchRoute, inbox } from '../www/cs/stations/packets.js';

test('later packets overtake earlier ones, while reassembly follows sequence numbers', () => {
  const n = network();
  sendBatch(n);
  assert.deepEqual(n.flights.map(p => p.id), [1]);
  advance(n, 4.4);
  assert.deepEqual(n.order, [2]);
  assert.equal(inbox(n, '飞向火星'), '·向··');
  advance(n, 4);
  assert.deepEqual(n.order, [2, 1, 4, 3]);
  assert.equal(inbox(n, '飞向火星'), '飞向火星');
  sendBatch(n);
  assert.equal(inbox(n, 'MARS'), '····');
});

test('routing around either closed link keeps all four packets in order', () => {
  for (const closed of [0, 1]) {
    const n = network();
    switchRoute(n, closed);
    sendBatch(n);
    advance(n, 2.6);
    assert.deepEqual(n.flights.map(p => p.route), Array(3).fill(1 - closed));
    advance(n, 10);
    assert.deepEqual(n.order, [1, 2, 3, 4]);
  }
});

test('failures drop only packets in flight on the affected path, retry fills only gaps', () => {
  const n = network();
  sendBatch(n);
  advance(n, 2.9);
  switchRoute(n, 0);
  assert.deepEqual(n.flights.map(p => p.id), [2]);
  assert.deepEqual(n.queue, [4]);
  assert.equal(inbox(n, 'MARS'), '×·×·');
  advance(n, 4);
  assert.equal(inbox(n, 'MARS'), '×A×S');
  sendBatch(n);
  assert.deepEqual(n.flights.map(p => p.id), [1]);
  assert.deepEqual(n.queue, [3]);
  advance(n, 5);
  assert.deepEqual(n.order, [2, 4, 1, 3]);
  assert.equal(inbox(n, 'MARS'), 'MARS');
});

test('disconnecting both links never sends data or discards already received pieces', () => {
  for (let i = 0; i <= 80; i++) {
    const n = network();
    sendBatch(n);
    advance(n, i/10);
    const before = [...n.order];
    switchRoute(n, 1);
    switchRoute(n, 0);
    sendBatch(n);
    advance(n, 20);
    assert.deepEqual(n.order, before);
    assert.deepEqual(n.queue, []);
    assert.deepEqual(n.flights, []);
    switchRoute(n, 0);
    sendBatch(n);
    advance(n, 20);
    assert.equal(inbox(n, 'STAR'), 'STAR');
    assert.equal(n.order.length, 4);
  }
});

test('frame size cannot change arrival order, and pressing send again cannot duplicate a packet', () => {
  for (const dt of [.016, .1, .7, 1.2, 4.8, 10]) {
    const n = network();
    sendBatch(n);
    for (let at = 0; at < 9; at += dt) {
      if (n.flights.length || n.queue.length) sendBatch(n);
      advance(n, dt);
      assert.deepEqual([...n.order, ...n.queue, ...n.flights.map(p => p.id)].sort(), [1, 2, 3, 4]);
    }
    assert.deepEqual(n.order, [2, 1, 4, 3]);
  }
});
