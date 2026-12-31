import test from 'node:test';
import assert from 'node:assert/strict';
import { missions } from '../www/astrophysics/missions.js';

test('Every new station has its own bilingual title, parent explanation and loadable factory', async () => {
  const keys = ['falcon','starship','docking','apollo','thrust','webb','relay','rovers','voyager','nightsky','comet'];
  assert.deepEqual(Object.keys(missions),keys);
  for (const id of keys) {
    const module=await missions[id].load();
    assert.equal(typeof module[id],'function');
    assert.equal(module[id].name,id);
    assert.equal(module.explanation.length,2);
    for (const [zh,en] of [module.title,...module.explanation]) {
      assert.match(zh,/\p{Script=Han}/u);
      assert.ok(en.trim());
      assert.doesNotMatch(en,/\p{Script=Han}/u);
    }
  }
});
