'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, kit, radians } = require('../www/engineering/models.js');
const { gears, pitchRadius, gearProfile, train } = require('../www/engineering/station-gears.js');
const { engine, motion } = require('../www/engineering/station-engine.js');
const { catapult, trajectory } = require('../www/engineering/station-catapult.js');

const tau = Math.PI * 2;
const teeth = [8, 12, 16, 24];
const close = (a, b) => assert.ok(Math.abs(a-b) < 1e-9, a + ' differs from ' + b);

// Exercise real Three.js geometry and station event handlers without WebGL.
function workshop(t, station) {
  const context = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createRadialGradient: () => ({ addColorStop() {} }),
    putImageData() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {}, fillText() {}
  };
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const parts = kit();
  t.after(() => { parts.dispose(); delete globalThis.document; });
  function element(textContent) {
    const classList = new Set();
    classList.toggle = (key, on) => on ? classList.add(key) : classList.delete(key);
    return { textContent, classList, nextElementSibling: {}, previousElementSibling: {},
      setAttribute() {}, removeAttribute() {} };
  }
  const nodes = new Map();
  const $ = key => {
    if (!nodes.has(key)) nodes.set(key, element());
    return nodes.get(key);
  };
  for (const key of ['#driver', '#driven']) $(key).children = teeth.map(element);
  $('#strokes').children = ['intake', 'compression', 'power', 'exhaust'].map(element);
  $('#mass').children = [1, 2, 3, 4, 5].map(element);
  $('#targets').children = ['near', 'mid', 'far'].map(element);
  const build = station({ $, pressed() {}, transport() {}, badge(value) { $('#badge').textContent = value; } });
  const scene = { $, rebuild };
  function rebuild() {
    scene.root = new T.Group();
    scene.model = build({ root: scene.root, parts, compact: true, rebuild,
      on(node, type, handler) { node[type] = handler; } });
    scene.model.refresh();
    scene.model.update(0);
  }
  rebuild();
  return scene;
}

test('The idler reverses the output without changing its speed', () => {
  for (const driver of teeth) for (const driven of teeth) {
    const turn = 1.85 * tau;
    const direct = train(driver, driven, false, turn);
    const via = train(driver, driven, true, turn);
    close(direct.output - Math.PI / driven, -via.output);
    close(via.middle - Math.PI / 8, -turn * driver / 8);
    close(via.output * pitchRadius(driven), turn * pitchRadius(driver));
  }
});

test('All 16 pairs mesh without crossing throughout a tooth pitch', () => {
  // Only the parts of the two polygons that reach the shared pitch point can touch.
  function edges(n, angle, offset) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const points = gearProfile(n).shape.getPoints().map(({ x, y }) => ({
      x: x * c - y * s + offset, y: x * s + y * c
    }));
    const result = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      if ((Math.max(a.x,b.x) >= -.16) && (Math.min(a.x,b.x) <= .16)) result.push([a,b]);
    }
    return result;
  }
  function side([a,b], p) {
    return (p.y-a.y) * (b.x-a.x) - (b.y-a.y) * (p.x-a.x);
  }
  function straddles(line, [a,b]) { return side(line,a) * side(line,b) < 0; }
  for (const driver of teeth) for (const driven of teeth) {
    for (let k = 0; k <= 64; k++) {
      const turn = k * tau / (64 * driver);
      const left = edges(driver, turn, -pitchRadius(driver));
      const right = edges(driven, train(driver, driven, false, turn).output, pitchRadius(driven));
      assert.ok(left.length && right.length);
      assert.ok(!left.some(a => right.some(b => straddles(a,b) && straddles(b,a))),
        'interference at ' + [driver, driven, k]);
    }
  }
});

test('The compact crate and both straps clear the driven gear from stop to stop in all 32 trains', t => {
  const scene = workshop(t, gears);
  const { $ } = scene;
  for (const driver of $('#driver').children) {
    driver.click();
    for (const driven of $('#driven').children) {
      driven.click();
      for (const idler of [false, true]) {
        const { root, model } = scene;
        const hub = root.getObjectByName('Driver').getWorldPosition(new T.Vector3());
        const gear = root.getObjectByName('Driven');
        const crate = root.getObjectByName('Crate');
        const spool = root.getObjectByName('Spool');
        const high = root.getObjectByName('Pulley').position.y - 1.04;
        const point = a => ({ x: hub.x + Math.cos(a), y: hub.y + Math.sin(a) });
        const drag = model.grab(point(0));
        let angle = 0;
        const sign = idler ? 1 : -1;
        for (const direction of [-sign, sign, -sign]) {
          for (let i = 0; i < 160; i++) {
            const y = crate.position.y, turn = spool.rotation.z;
            angle += direction * .6;
            drag.move(point(angle));
            model.update(0);
            const gap = new T.Box3().setFromObject(crate).min.z - new T.Box3().setFromObject(gear).max.z;
            assert.ok(gap > 0, 'clearance at ' + [driver.textContent, driven.textContent, idler, y, gap]);
            close(crate.position.y - y, (spool.rotation.z - turn) * .21);
            if (y === crate.position.y) break;
          }
          close(crate.position.y, direction === sign ? high : .59);
          const turn = spool.rotation.z;
          angle += direction;
          drag.move(point(angle));
          model.update(0);
          close(spool.rotation.z, turn);
        }
        $('#idler').click();
      }
    }
  }
});

test('The wrist pin stays on the slider and each valve opens for just one stroke', () => {
  for (let degrees = -720; degrees <= 720; degrees++) {
    const p = motion(degrees * tau / 360);
    close(Math.hypot(p.x, p.y), .91);
    close(Math.hypot(p.x, p.piston - p.y), 2.7);
    if (p.stroke !== 0) close(p.intake, 0);
    if (p.stroke !== 3) close(p.exhaust, 0);
  }
  close(motion(0).piston, motion(tau).piston);
  close(motion(Math.PI / 2).intake, 1);
  close(motion(3.5 * Math.PI).exhaust, 1);
  assert.deepEqual([0,1,2,3,4].map(i => motion(i * Math.PI).stroke), [0,1,2,3,0]);
});

test('Only a forward 360° crossing sparks, and the final rendered frame is dark at rest', t => {
  const { $, root, model } = workshop(t, engine);
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const spark = root.getObjectByProperty('isPointLight', true);
  const flash = root.children.find(node => node.isSprite && node.material.color.getHex() === 0xffae22);
  const handle = root.getObjectByName('Flywheel handle');
  close(model.depth, handle.getWorldPosition(new T.Vector3()).z);
  const point = a => ({ x: Math.cos(a), y: 2.16 - Math.sin(a) });
  const drag = model.grab(point(1.5));
  for (const degrees of [180, 300, 355]) {
    drag.move(point(radians(degrees)));
    model.update(.016);
    close(spark.intensity, 0);
    close(flash.material.opacity, 0);
  }
  assert.ok($('#rpm').textContent > 0);
  now += 150;
  assert.equal(model.update(.15), false);
  close($('#rpm').textContent, 0);
  drag.move(point(radians(361)));
  drag.end();
  assert.ok(model.update(.1));
  close(spark.intensity, 8);
  assert.ok(model.update(.1));
  assert.ok(flash.material.opacity > 0 && flash.material.opacity < 1);
  assert.equal(model.update(.1), false);
  close(flash.material.opacity, 0);
  close(spark.intensity, 0);
  const reverse = model.grab(point(radians(361)));
  reverse.move(point(radians(355)));
  reverse.end();
  assert.equal(model.update(0), false);
  close(spark.intensity, 0);
});

test('A full pull can reach all three towers and gravity is independent of the weights', () => {
  for (const [mass, x] of [[1,-.35],[3,2.9],[5,6.15]]) {
    const shot = trajectory(45, mass);
    const y = shot.position((x - shot.start.x) / shot.vx).y;
    assert.ok(y > .8 && y < 1.9);
    for (const degrees of [25,45,65]) {
      const arc = trajectory(degrees, mass);
      const pos = arc.position;
      close(pos(.2).y - 2 * pos(.1).y + pos(0).y, -.0981);
      close(pos(.2).x - 2 * pos(.1).x + pos(0).x, 0);
      close(pos(arc.time).y, .204);
      assert.ok(trajectory(degrees, mass, .5).vx < arc.vx);
    }
  }
});

test('A one-weight 60° shot knocks down the near tower on its first rebound', t => {
  const scene = workshop(t, catapult);
  const { $, root, model } = scene;
  const flag = root.getObjectByName('Castle flag 1');
  const initialHeight = flag.position.y;
  const ball = root.getObjectByName('Projectile');
  const near = $('#targets').children[0].classList;
  // The tower must fall even without any help from random scattering.
  const scatter = t.mock.method(Math, 'random', () => .5);
  $('#mass').children[0].click();
  $('#angle').value = 60;
  $('#angle').input();
  $('#fire').click();
  let bounced = false;
  for (let frame = 0; frame < 100; frame++) {
    if (!model.update(.08)) break;
    if (ball.position.y <= .205 && !near.has('hit')) bounced = true;
    if (near.has('hit')) assert.ok(bounced, 'hit before touching the ground');
  }
  scatter.mock.restore();
  assert.ok(bounced && near.has('hit'));
  assert.ok(flag.position.y < initialHeight - .5, 'the tower must physically topple');
  assert.equal($('#fire').disabled, false);
  const range = $('#distance').textContent;
  assert.ok(Number(range) > 5);
  $('#angle').value = 45;
  $('#angle').input();
  const trail = () => scene.root.children.find(node => node.isInstancedMesh && node.material.transparent);
  const dots = trail().instanceMatrix.array.slice();
  assert.ok(trail().count > 30);
  scene.rebuild();
  assert.deepEqual(trail().instanceMatrix.array, dots);
  assert.equal($('#distance').textContent, range);
  assert.ok(near.has('hit'));
  assert.equal(scene.root.getObjectByName('Castle flag 1'), undefined);
  assert.ok(scene.root.getObjectByName('Castle flag 2'));
});

test('The final frame of a missed shot already has the ball back in its cup', t => {
  const { $, root, model } = workshop(t, catapult);
  $('#mass').children[0].click();
  $('#angle').value = 65;
  $('#angle').input();
  model.update(0);
  const ball = root.getObjectByName('Projectile');
  const cup = ball.position.clone();
  $('#fire').click();
  for (let frame = 0; frame < 100; frame++) {
    if (!model.update(.12)) {
      assert.equal($('#fire').disabled, false);
      assert.ok(Number($('#distance').textContent) > 4);
      assert.equal($('#targets').children.some(flag => flag.classList.has('hit')), false);
      close(ball.position.distanceTo(cup), 0);
      return;
    }
  }
  assert.fail('a miss should settle and stop rendering');
});
