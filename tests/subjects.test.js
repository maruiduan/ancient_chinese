'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const www = path.resolve(__dirname, '../www')
const models = path.join(www, 'subjects/assets/models')
const catalogue = import('../www/subjects/data/halls.js')
const exhibits = catalogue.then(({ HALLS }) => HALLS.flatMap(h => h.exhibits))

test('Science Halls follows River of Time on the homepage', () => {
  const page = fs.readFileSync(path.join(www, 'index.html'), 'utf8')
  assert.match(page, /href="\/history\/index.html"[^]*?<\/a>\s*<a class="card live" href="\/subjects\/index.html">/)
})

test('Nine interactive exhibits have bilingual copy, safe lab labels and controls', async () => {
  const { HALLS } = await catalogue
  const all = await exhibits
  assert.deepEqual(HALLS.map(h => h.id), ['physics', 'chemistry'])
  assert.equal(new Set(all.map(x => x.id)).size, 9)
  assert.deepEqual(all.map(e=>e.id), ['prism_rainbow','marble_coaster','newton_cradle','eye_lens_focus','lever_balance','circuit_board','chem_lab','density_rainbow','lemon_battery'])
  for (const hall of HALLS) {
    assert.equal(hall.available, true)
    assert.equal(hall.exhibits.length, hall.id === 'physics' ? 6 : 3)
    assert.deepEqual(hall.rooms.map(room => hall.exhibits.filter(x => x.room === room.id).length),
      hall.id === 'physics' ? [2,3,1] : [2,1])
  }
  for (const exhibit of all) {
    const { id, name, question, tryPrompt, answer, parentNote, homeLab, controls } = exhibit
    assert.equal(typeof homeLab.adultNeeded, 'boolean', id)
    assert.ok(Array.isArray(controls) && controls.length, id)
    assert.equal(new Set(controls.map(c => c.key)).size, controls.length)
    const copy = [name, question, tryPrompt, answer, parentNote, homeLab.title, homeLab.steps]
    if (HALLS[1].exhibits.includes(exhibit)) copy.push(exhibit.tagline)
    if (exhibit.historyLink?.zh || exhibit.historyLink?.en) copy.push(exhibit.historyLink)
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

test('every exhibit GLB is a compact binary glTF 2 model', async () => {
  for (const { id } of await exhibits) {
    const fileID = id==='newton_cradle'?'newtons_cradle':id
        const preview = fs.readFileSync(path.join(models, '../previews', fileID + '.webp'))
    assert.equal(preview.toString('ascii', 0, 4), 'RIFF', id)
    assert.equal(preview.readUInt32LE(4) + 8, preview.length, id)
    assert.equal(preview.toString('ascii', 8, 12), 'WEBP', id)
    assert.match(preview.toString('ascii', 12, 16), /^VP8[ LX]$/, id)
    const file = fs.readFileSync(path.join(models, fileID + '.glb'))
    assert.ok(file.length < 1500000, id)
    assert.equal(file.toString('ascii', 0, 4), 'glTF')
    assert.equal(file.readUInt32LE(4), 2)
    assert.equal(file.readUInt32LE(8), file.length)
    assert.equal(file.toString('ascii', 16, 20), 'JSON')
    const end = 20 + file.readUInt32LE(12)
    const model = JSON.parse(file.toString('utf8', 20, end))
    for (const asset of [...model.buffers, ...(model.images || [])]) {
      assert.ok(!asset.uri || asset.uri.startsWith('data:'), id)
    }
    assert.ok(model.meshes.length && model.scenes[model.scene].nodes.length, id)
    if(!['prism_rainbow','marble_coaster','lever_balance','circuit_board','chem_lab'].includes(id)) assert.ok(model.extensionsUsed.includes('EXT_meshopt_compression'), id)
    assert.equal(file.readUInt32LE(end) + end + 8, file.length)
  }
})

test('exhibit links lead to existing history entries', async () => {
  const { CARD_MAP } = await import('../www/history/data/index.js')
  const linked = (await exhibits).filter(x => x.historyLink)
  assert.equal(linked.length, 2)
  for (const { historyLink } of linked) assert.ok(Object.hasOwn(CARD_MAP, historyLink.id), historyLink.id)
})

test('Science Halls uses local modules and styles under a strict CSP', () => {
  const dir = path.join(www, 'subjects')
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  assert.match(page, /script-src 'self' 'sha256-wwWbWCnBG2hOgAdmqloXLlsUMvbjubi7EebO72NN99U=' 'wasm-unsafe-eval';/)
  assert.doesNotMatch(page, /<script(?![^>]+(?:src=|type="importmap"))|<style\b|\s(?:style|on\w+)=|unsafe-inline/i)
  for (const file of ['index.html', 'app.js', 'style.css', 'scenes/physics-scenes.js',
    'scenes/lever.js', 'scenes/circuit.js', 'scenes/labels.js', 'data/physics.js', 'scenes/chemistry-scenes.js', 'data/chemistry.js']) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8')
    assert.doesNotMatch(source, /https?:\/\/|<style\b|\sstyle=["']/i, file)
  }
})

const loadPhysics = id => loadScene(id, 'physics')
const loadChemistry = id => loadScene(id, 'chemistry')

async function loadScene(id, hall) {
  const { GLTFLoader } = await import('../www/shared/three/addons/loaders/GLTFLoader.js')
  const { MeshoptDecoder } = await import('../www/shared/three/addons/libs/meshopt_decoder.module.js')
  const create = hall === 'physics' ? (await import('../www/subjects/scenes/physics-scenes.js')).physicsScene
    : (await import('../www/subjects/scenes/chemistry-scenes.js')).chemistryScene
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  // Node has no browser image decoder. Keep the actual meshes and transforms.
  loader.register(() => ({ name:'EXT_texture_webp', loadTexture:() => Promise.resolve(null) }))
  const data = fs.readFileSync(path.join(models, (id==='newton_cradle'?'newtons_cradle':id) + '.glb'))
  const { scene } = await loader.parseAsync(Uint8Array.from(data).buffer, '')
  const { controls } = (await exhibits).find(e => e.id === id)
  const state = Object.fromEntries(controls.map(c => [c.key, c.value]))
  const changes = []
  const sim = create(id, scene, state, key => changes.push(key))
  let elapsed = 0
  function advance(frames, dt = 1/60) {
    for (let i = 0; i < frames; i++) {
      elapsed += dt
      sim.update(dt, elapsed, state)
    }
  }
  return { sim, state, changes, advance, action: sim.action, node: name => scene.getObjectByName(name) }
}

test('each object settles at its density boundary', async () => {
  const tower = await loadChemistry('density_rainbow')
  for (const [object,height] of [['grape',.69],['lego',.97],['bolt',.25],['cork',1.57]]) {
    tower.state.object = object
    tower.advance(140)
    assert.equal(tower.node('DropObject').position.y, height)
    if (object === 'bolt') {
      const { Box3 } = await import('../www/shared/three/three.module.js')
      const nut = tower.node('Nut')
      nut.updateWorldMatrix(true, true)
      const bottom = new Box3().setFromObject(nut, true).min.y
      assert.ok(Math.abs(bottom - .135) < .001, `Nut bottom ${bottom} should touch the inner floor`)
    }
  }
})

test('series cells brighten the LED', async () => {
  const battery = await loadChemistry('lemon_battery')
  let previous = 0
  for (let i = 1; i <= 4; i++) {
    battery.state.lemons = i
    battery.advance(60)
    const brightness = battery.node('LEDBulb').material.emissiveIntensity
    assert.ok(brightness > previous)
    assert.equal(battery.node('Lemon_4').visible,i === 4)
    previous = brightness
  }
})

test('the cradle transfers the selected number of balls to the opposite side', async () => {
  const {state,action,advance,node} = await loadPhysics('newton_cradle')
  const pivots = [1,2,3,4,5].map(i=>node('BallPivot_'+i))
  const raised = () => pivots.filter(p=>Math.abs(p.rotation.z)>.1)
  for (let count=1;count<=3;count++) {
    state.ballsCount=count
    action('release')
    advance(1)
    assert.deepEqual(raised(),pivots.slice(0,count))
    advance(40)
    assert.deepEqual(raised(),pivots.slice(-count))
  }
})

test('the eye focuses before or behind the retina until corrected', async () => {
  const {state,advance,node} = await loadPhysics('eye_lens_focus')
  const retina=node('Retina').position
  for (const [vision,side] of [['normal',0],['near',-1],['far',1]]) {
    for (const glasses of [false,true]) {
      Object.assign(state,{vision,glasses})
      advance(1)
      assert.equal(node('GlassesLens').visible,glasses)
      const shapes = ['Diverging','Plano','Converging']
      assert.deepEqual(shapes.filter(name=>node(name).visible),[shapes[side+1]])
      const focus=node('FocalDot').position
      assert.equal(Math.sign(focus.x-retina.x),glasses ? 0 : side)
      assert.equal(focus.y,retina.y)
    }
  }
})

test('updated models and menu thumbnails use matching cache revisions', async () => {
  const {exhibitAsset} = await import('../www/subjects/assets.js')
  for (const {id} of await exhibits) {
    const model = new URL(exhibitAsset(id))
    assert.ok(model.searchParams.get('v'))
    assert.equal(new URL(exhibitAsset(id,true)).search,model.search)
  }
  assert.equal(new URL(exhibitAsset('gyroscope')).search,'')
})

test('all reactions are bilingual, symmetric, safe to identify and conserve depicted atoms', async () => {
  const {substances,reactions,findReaction,quiet,cpk}=await import('../www/subjects/data/reactions.js')
  const ids=new Set(substances.map(s=>s.id))
  assert.equal(substances.length,18)
  assert.equal(ids.size,18)
  for (const s of substances) {
    assert.ok(s.name.zh && s.name.en && s.formula && s.color, s.id)
    assert.equal(typeof s.labOnly, 'boolean', s.id)
  }
  for (const id of ['cuso4','agno3','limewater','h2o2','iodine','magnesium']) {
    assert.equal(substances.find(s => s.id === id).labOnly, true, id)
  }
  assert.equal(reactions.length,24)
  assert.equal(new Set(reactions.map(r=>r.id)).size,24)
  const colours=['vinegar','lemon','soap','baking_soda','limewater','co2_breath']
    .map(id=>findReaction('cabbage',id))
  assert.deepEqual(colours.map(r=>r.subtitle.en),
    ['Ruby red','Rose pink','Emerald green','Teal blue','Leaf green','Violet'])
  const malachite=findReaction('baking_soda','cuso4')
  assert.equal(malachite.title.en,'Green copper snow & fizz')
  assert.deepEqual(malachite.molecules.products.atoms.filter(a=>a.element==='Cu').map(a=>a.label),
    ['Cu²⁺','Cu²⁺'])
  assert.equal(findReaction('copper_wire','vinegar').title.en,'Green copper coat')
  const rust=findReaction('iron_nail','salt_water')
  assert.equal(rust.chemEquation,'4Fe + 3O₂ + 2H₂O → 4FeOOH')
  assert.equal(rust.chemEquation,rust.molecules.species)
  assert.equal(new Set(colours.map(r=>r.vfx.color)).size,6)
  assert.ok(colours.every(r=>r.id==='cabbage_ph' && r.title.en==='Red-cabbage pH rainbow'))
  assert.equal(reactions.filter(r=>r.pair.includes('cabbage')).length,1)
  for(const key of ['iodine+lemon','baking_soda+cuso4','iron_nail+agno3','copper_wire+vinegar','magnesium+agno3']) {
    assert.ok(reactions.includes(findReaction(...key.split('+'))),key)
  }
  for (const r of new Set([...reactions,...colours])) {
    assert.equal(r.pair.length,2)
    assert.match(r.vfx.color,/^#[0-9a-f]{6}$/i)
    assert.ok(Object.keys(r.vfx).length>1)
    const [a, b] = r.pair
    assert.ok(ids.has(a) && ids.has(b) && a !== b, r.id)
    assert.equal(findReaction(a, b), r, r.id)
    assert.equal(findReaction(b, a), r, r.id)
    for (const f of [r.title, r.kidSummary, r.wordEquation, r.realLife, r.molecules.caption]) {
      assert.ok(f.zh.trim() && f.en.trim(), r.id)
    }
    assert.ok(r.chemEquation.trim(), r.id)
    const sides = Object.values(r.molecules).filter(v => v && Array.isArray(v.atoms))
    assert.equal(sides.length, 2, r.id)
    assert.deepEqual(sides[0].atoms.map(x => x.element), sides[1].atoms.map(x => x.element), r.id)
    for(const {atoms,bonds} of sides) {
      assert.ok(atoms.length>=6 && atoms.length<=24,r.pair.join('+'))
      assert.ok(atoms.some(atom=>atom.label))
      for(const {position} of atoms) {
        assert.ok([2,3].includes(position.length) && position.every(Number.isFinite))
      }
      for(const [i,j,order=1] of bonds) {
        assert.ok(i!==j && [i,j].every(k=>Number.isInteger(k) && atoms[k]))
        assert.ok([.5,1,2].includes(order))
      }
    }
    for (const atom of sides[0].atoms) assert.ok(atom.element in cpk, atom.element)
  }
  assert.equal(findReaction('vinegar', 'starch'), quiet)
  assert.ok(quiet.title.zh && quiet.title.en && quiet.kidSummary.zh && quiet.kidSummary.en)
})

test('clearing molecules restores the bench and growing crystals have invertible transforms', async t => {
  const { Matrix4 } = await import('../www/shared/three/three.module.js')
  const ctx={fillRect(){},clearRect(){},fillText(){},strokeText(){},createRadialGradient:()=>({addColorStop(){}})}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.localStorage={getItem:()=> '["cabbage+soap","cabbage+lemon"]',setItem(){}}
  t.after(()=>{delete globalThis.document; delete globalThis.localStorage})
  const {state,action,advance,node}=await loadChemistry('chem_lab')
  assert.deepEqual(state.discovered,['cabbage_ph'])
  const shaft=node('NailShaft'), original=shaft.material
  action('iron_nail')
  action('cuso4')
  advance(30,.1)
  assert.notEqual(shaft.material,original)
  for(const metal of ['copper_wire','iron_nail','magnesium']) {
    action('molecules')
    advance(1)
    action('clear')
    assert.equal(state.micro,false)
    assert.equal(shaft.material,original)
    action(metal)
    action('agno3')
    const matrix=new Matrix4()
    let branches=0
    for(let frame=0;frame<54;frame++) {
      advance(1,.1)
      node('BeakerGroup').traverseVisible(mesh=>{
        if(!mesh.isInstancedMesh) return
        if(mesh.geometry.type==='CylinderGeometry') branches=mesh.count
        for(let i=0;i<mesh.count;i++) {
          mesh.getMatrixAt(i,matrix)
          const det=matrix.determinant()
          assert.ok(Number.isFinite(det) && det>0,metal)
        }
      })
    }
    assert.equal(branches,112)
  }
})

test('lever stops at the mat, levels, and pivots about the displaced support', async () => {
  const {sim,advance,node,action}=await loadPhysics('lever_balance')
  const {Vector3,Box3,Ray}=await import('../www/shared/three/three.module.js')
  const beam=node('LeverBeam')
  advance(240)
  assert.ok(beam.rotation.z>0)
  beam.updateWorldMatrix(true,true)
  const bottom=new Box3().setFromObject(node('BeamPlank'),true).min.y
  assert.ok(bottom>=.015 && bottom<.02, `Bevel above mat at ${bottom}`)
  action('balance')
  advance(150)
  assert.equal(beam.rotation.z,0)
  assert.match(sim.hud.text,/4kg×2 = 8.*2kg×2.*1kg×4 = 8/)
  const [pivot,...weights]=sim.getGrabbables()
  function drag(item,x) {
    const camera={getWorldDirection:()=>new Vector3(0,0,-1)}
    item.onStart({hit:{point:new Vector3()},camera})
    item.onDrag({ray:new Ray(new Vector3(x,0,1),camera.getWorldDirection())})
  }
  drag(pivot,-3)
  advance(120)
  assert.equal(pivot.object.position.x,-1.68)
  assert.ok(beam.rotation.z<0)
  assert.ok(Math.abs(beam.localToWorld(new Vector3(-1.68,0,0)).x+1.68)<1e-6)
  for(const item of weights) {
    drag(item,-4)
    assert.equal(item.object.position.x,-2)
    assert.equal(new Set(weights.map(w=>w.object.position.x)).size,3)
  }
  action('reset')
  advance(1)
  assert.equal(pivot.object.position.x,0)
  assert.deepEqual(weights.map(w=>w.object.position.x),[-1.5,1.5,2])
})

test('circuit current splits at junctions and an open branch only breaks its own loop', async () => {
  const {currents}=await import('../www/subjects/scenes/circuit.js')
  const both=[true,true]
  assert.deepEqual(currents('series',true,both),[.25,.25,.25])
  assert.deepEqual(currents('parallel',true,both),[1,.5,.5])
  assert.deepEqual(currents('parallel',true,[true,false]),[.5,.5,0])
  assert.deepEqual(currents('series',true,[true,false]),[0,0,0])
  assert.deepEqual(currents('short',true,both),[5,0,0])
  for(const mode of ['short','series','parallel']) assert.deepEqual(currents(mode,false,both),[0,0,0])
})

test('switch, bulb removal, brightness and short warning follow the circuit', async () => {
  const {sim,advance,action,node}=await loadPhysics('circuit_board')
  const brightness=()=>[0,1].map(i=>node('BulbFilament_'+i).material.emissiveIntensity)
  const [a,,knife]=sim.getGrabbables()
  advance(1)
  assert.deepEqual(brightness(),[0,0])
  knife.onEnd({})
  advance(60)
  assert.ok(node('SwitchBlade').rotation.z<.001)
  const dim=brightness()[0]
  assert.ok(dim>0)
  a.onStart()
  a.onEnd({})
  advance(1)
  assert.deepEqual(brightness(),[0,0])
  action('parallel')
  advance(1)
  assert.deepEqual(brightness(),[0,dim*4])
  action('short')
  advance(1)
  assert.ok(sim.hud.danger)
  assert.deepEqual(brightness(),[0,0])
  action('power')
  advance(60)
  assert.ok(!sim.hud.danger && node('SwitchBlade').rotation.z>1)
  knife.onStart()
  knife.onDrag({dx:0,dy:45,height:400})
  advance(30)
  assert.ok(node('SwitchBlade').rotation.z<.01)
  knife.onEnd({cancelled:true})
  advance(30)
  assert.ok(!sim.hud.danger && node('SwitchBlade').rotation.z>1)
})
