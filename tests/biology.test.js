'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { species, organelles, cellParts, sequence, matches, loci, traits, inherit, defense, advance }
  = require('../www/biology/biology-core.js');

function bilingual(items, keys) {
  for (const item of items) for (const key of keys) {
    const [zh, en] = item[key];
    assert.match(zh, /[一-鿿]/);
    assert.match(en, /[a-z]/i);
    assert.doesNotMatch(en, /[一-鿿]/);
  }
}

test('Life pedestal distinguishes sample sizes, nutrition, nuclei and cells', () => {
  bilingual(species, ['group', 'name', 'voice']);
  assert.deepEqual(species.map(s => [s.id, s.food, s.nucleus, s.cells]), [
    ['animal', false, true, true],
    ['plant', true, true, true],
    ['fungi', false, true, true],
    ['bacteria', false, false, true],
    ['protist', false, true, true],
    ['virus', false, false, false],
  ]);
  const bySize = [...species].sort((a,b) => a.microns-b.microns);
  assert.deepEqual(bySize.map(s => s.id), ['virus', 'bacteria', 'protist', 'fungi', 'animal', 'plant']);
  assert.ok(bySize.every(s => s.microns >= .1 && s.microns <= 1e7));
  assert.match(bySize[0].voice[1], /living cell/);
});

test('Animal and green plant cells share core organelles including mitochondria', () => {
  bilingual(organelles, ['name', 'role', 'voice']);
  const shared = ['nucleus', 'mitochondria', 'ribosome', 'membrane'];
  assert.deepEqual(cellParts('animal').map(o => o.id), shared);
  assert.deepEqual(cellParts('plant').map(o => o.id), [...shared, 'chloroplast', 'vacuole']);
  assert.match(cellParts('plant').at(-1).name[0], /细胞壁/);
});

test('Each of the four puzzle bases has exactly one complementary DNA partner', () => {
  assert.deepEqual([...sequence].sort(), ['A','C','G','T']);
  for (const left of sequence) for (const right of sequence) {
    assert.equal(matches(left, right), ['AT','TA','CG','GC'].includes(left+right));
  }
  for (const bad of ['U', 'a', '', 'constructor', undefined]) assert.equal(matches(bad, undefined), false);
});

test('Each gamete contains one allele of each locus from the correct parent', () => {
  const parents = loci.coat.flatMap(coat => loci.ears.map(ears => ({ coat, ears })));
  assert.equal(parents.length, 9);
  for (const a of parents) for (const b of parents) {
    for (let n=0; n<16; n++) {
      const bits = [0,1,2,3].map(i => (n>>i)&1);
      let i=0;
      const { child, gametes } = inherit(a, b, () => bits[i++] ? .5 : .499);
      assert.deepEqual(gametes, [a.coat[bits[0]]+a.ears[bits[1]], b.coat[bits[2]]+b.ears[bits[3]]]);
      assert.deepEqual(child, {
        coat:[a.coat[bits[0]],b.coat[bits[2]]].sort().join(''),
        ears:[a.ears[bits[1]],b.ears[bits[3]]].sort().join(''),
      });
      assert.deepEqual(traits(child), { ginger:child.coat!=='bb', pointed:child.ears!=='ee' });
    }
  }
});

test('Two double heterozygotes produce the independent 9:3:3:1 phenotype ratio', () => {
  const parent={coat:'Bb',ears:'Ee'}, counts=[0,0,0,0];
  for(let n=0; n<16; n++) {
    let bit=0;
    const { ginger, pointed }=traits(inherit(parent,parent,()=>((n>>bit++)&1)*.75).child);
    counts[+!ginger*2 + +!pointed]++;
  }
  assert.deepEqual(counts,[9,3,3,1]);
});

test('Immune defense only advances in sequence and resets at any point', () => {
  bilingual(defense,['name','role','voice']);
  assert.deepEqual(defense.map(item=>item.id),['dock','invade','antibody','macrophage','clear']);
  let step=0;
  for (const item of defense) {
    for (const other of defense) if (other!==item) assert.equal(advance(step,other.id),step);
    assert.equal(advance(step,'reset'),0);
    assert.equal(advance(step,'unknown'),step);
    step=advance(step,item.id);
    assert.equal(step,Math.min(4,defense.indexOf(item)+1));
  }
  assert.equal(step,4);
});

test('Scientific specimens are local, self-contained mobile GLBs with linked credits', () => {
  const {readFileSync}=require('node:fs');
  const {join}=require('node:path');
  const root=join(__dirname,'../www/biology');
  const html=readFileSync(join(root,'index.html'),'utf8');
  const guide=html.slice(html.indexOf('<details id="guide">'),html.indexOf('</details>'));
  assert.ok(guide.includes('https://creativecommons.org/licenses/by/4.0/'));
  const sources={
    cell:['maryk','839832a82ead4d9ea3a748f48fd5de88'],
    dna:['S.Duce','e3f82ab0c50a490bbace8d5ccc4698b8'],
    virus:['Jeff','6d90f835a3bb45b0b46e44ceafd07524'],
  };
  for (const [name,[artist,id]] of Object.entries(sources)) {
    const bytes=readFileSync(join(root,'assets/models',name+'.glb'));
    assert.ok(bytes.length < 5*1024*1024);
    assert.equal(bytes.toString('ascii',0,4),'glTF');
    assert.equal(bytes.readUInt32LE(4),2);
    assert.equal(bytes.readUInt32LE(8),bytes.length);
    assert.equal(bytes.toString('ascii',16,20),'JSON');
    const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    assert.ok(json.meshes.length>0);
    assert.ok([...json.buffers,...(json.images||[])].every(part=>!part.uri));
    assert.ok(guide.includes(artist));
    assert.match(guide,new RegExp('href="https://sketchfab\\.com/3d-models/[^"]+-'+id+'"'));
    if (name==='cell') {
      const materials=json.materials.map(m=>m.name);
      for (const part of ['Nucleus','Mitochondria','Ribosomes','CellMembrane'])
        assert.ok(materials.includes(part),'Missing organelle selection '+part);
    }
  }
});
