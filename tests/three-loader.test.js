'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('shared loader imports without an import map and exposes the stage API', async () => {
  const loader = await import('../www/shared/three-loader.js');
  for (const name of ['loadGLBAsset', 'loadGLB', 'prefetchGLB', 'releaseObject', 'setMaxAnisotropy']) {
    assert.equal(typeof loader[name], 'function', name);
  }
  const stage = fs.readFileSync(path.join(__dirname, '../www/history/scenes/stage.js'), 'utf8');
  assert.match(stage, /import\s*\{[^}]*\}\s*from\s*['"]\.\.\/\.\.\/shared\/three-loader\.js['"]/);
});

test('concurrent raw and normalized loads share one request and own their resources', async (t) => {
  const { loadGLB, loadGLBAsset, releaseObject, setMaxAnisotropy } = await import('../www/shared/three-loader.js');
  const THREE = await import('../www/shared/three/three.module.js');
  const { GLTFLoader } = await import('../www/shared/three/addons/loaders/GLTFLoader.js');
  const scene = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), new THREE.MeshBasicMaterial({ map: new THREE.Texture() }));
  mesh.position.set(3, 4, 5);
  scene.add(mesh);
  const request = t.mock.method(GLTFLoader.prototype, 'loadAsync', async (url, progress) => {
    assert.equal(url, 'https://example.org/history/model.glb');
    progress({ loaded: 100, total: 100 });
    return { scene, animations: [new THREE.AnimationClip('move', 1, [])] };
  });
  setMaxAnisotropy(4);
  t.after(() => setMaxAnisotropy(1));
  const report = t.mock.fn();
  const [root, raw] = await Promise.all([
    loadGLB('./model.glb', report, { baseUrl: 'https://example.org/history/' }),
    loadGLBAsset('https://example.org/history/model.glb', report, { normalize: false }),
  ]);
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(report.mock.calls.map(call => call.arguments), [
    [0.92, { loaded: 100, total: 100 }], [0.9, { cached: true }],
  ]);
  const bounds = new THREE.Box3().setFromObject(root);
  assert.deepEqual(bounds.min.toArray(), [-0.25, 0, -0.25]);
  assert.deepEqual(bounds.max.toArray(), [0.25, 1, 0.25]);
  assert.equal(raw.animations[0].name, 'move');
  const other = raw.root.children[0];
  assert.deepEqual(other.position.toArray(), [3, 4, 5]);
  const copy = root.getObjectByProperty('isMesh', true);
  assert.notEqual(copy.geometry, other.geometry);
  assert.notEqual(copy.material, other.material);
  assert.notEqual(copy.material.map, other.material.map);
  assert.equal(copy.material.map.anisotropy, 4);
  assert.equal(mesh.material.map.anisotropy, 1);
  const dispose = t.mock.method(copy.material.map, 'dispose');
  releaseObject(root);
  assert.equal(dispose.mock.callCount(), 1);
  releaseObject(raw.root);
});
