'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const www = path.resolve(__dirname, '../www')
const models = path.join(www, 'subjects/assets/models')
const physics = import('../www/subjects/data/physics.js')

test('Science Halls follows River of Time on the homepage', () => {
  const page = fs.readFileSync(path.join(www, 'index.html'), 'utf8')
  assert.match(page, /href="\/history\/index.html"[^]*?<\/a>\s*<a class="card live" href="\/subjects\/index.html">/)
})

test('18 interactive physics exhibits have bilingual copy, safe lab labels and controls', async () => {
  const { PHYSICS } = await physics
  const { ROOMS } = await import('../www/subjects/data/halls.js')
  assert.equal(PHYSICS.length, 18)
  assert.equal(new Set(PHYSICS.map(x => x.id)).size, 18)
  assert.deepEqual(ROOMS.map(room => PHYSICS.filter(x => x.room === room.id).length), [4, 4, 3, 3, 2, 2])
  for (const exhibit of PHYSICS) {
    const { id, name, question, tryPrompt, answer, parentNote, homeLab, controls } = exhibit
    assert.equal(typeof homeLab.adultNeeded, 'boolean', id)
    assert.ok(Array.isArray(controls) && controls.length, id)
    assert.equal(new Set(controls.map(c => c.key)).size, controls.length)
    const copy = [name, question, tryPrompt, answer, parentNote, homeLab.title, homeLab.steps]
    for (const c of controls) {
      assert.ok(c.key.trim() && ['range', 'toggle', 'button', 'select'].includes(c.type), id)
      if (c.type === 'range') assert.ok(c.min < c.max && c.min <= c.value && c.value <= c.max, id)
      if (c.type === 'toggle') assert.equal(typeof c.value, 'boolean')
      if (c.type === 'select') {
        assert.ok(Object.hasOwn(c.options, c.value))
        copy.push(...Object.values(c.options))
      }
      copy.push(c.label)
    }
    for (const field of copy) {
      assert.match(field.zh, /\p{Script=Han}/u, id)
      assert.match(field.en, /[a-z]/i, id)
      assert.doesNotMatch(field.en, /\p{Script=Han}/u, id)
    }
  }
})

test('every physics GLB is a compact binary glTF 2 model', async () => {
  const { PHYSICS } = await physics
  for (const { id } of PHYSICS) {
    const file = fs.readFileSync(path.join(models, id + '.glb'))
    assert.ok(file.length < 600000, id)
    assert.equal(file.toString('ascii', 0, 4), 'glTF')
    assert.equal(file.readUInt32LE(4), 2)
    assert.equal(file.readUInt32LE(8), file.length)
    assert.equal(file.toString('ascii', 16, 20), 'JSON')
    const end = 20 + file.readUInt32LE(12)
    const model = JSON.parse(file.toString('utf8', 20, end))
    assert.ok(model.meshes.length && model.scenes[model.scene].nodes.length, id)
    assert.ok(model.extensionsUsed.includes('EXT_meshopt_compression'), id)
    assert.equal(file.readUInt32LE(end) + end + 8, file.length)
  }
})

test('physics links lead to existing history entries', async () => {
  const { PHYSICS } = await physics
  const { CARD_MAP } = await import('../www/history/data/index.js')
  const linked = PHYSICS.filter(x => x.historyLink)
  assert.equal(linked.length, 8)
  for (const { historyLink } of linked) assert.ok(Object.hasOwn(CARD_MAP, historyLink.id), historyLink.id)
})
