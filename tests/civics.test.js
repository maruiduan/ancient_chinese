'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {
  allocate, balance, balanced, budget, decide, emergency, events, initialLevels, moods, remaining,
  scenarios, services, shuffle, trade, traffic,
} = require('../www/civics/civics-core.js')
const read = name => fs.readFileSync(path.join(__dirname, '../www/civics', name), 'utf8')
const empty = { roads: 0, hospital: 0, fire: 0, park: 0 }

test('A service can return coins, but cannot spend the same coin twice', () => {
  assert.equal(budget, 10)
  assert.equal(remaining(initialLevels), 2)
  const half = allocate(Object.freeze({...empty}), 'hospital', 9)
  const full = allocate(half, 'fire', 5)
  assert.equal(half.hospital, 5)
  assert.equal(half.fire, 0)
  assert.deepEqual(allocate(full, 'roads', 1), full)
  const reduced = allocate(full, 'hospital', -1)
  assert.equal(remaining(reduced), 5)
  assert.equal(remaining(allocate(reduced, 'park', 5)), 0)
  assert.throws(() => allocate(empty, 'airport', 1), RangeError)
})

test('All reachable budgets respect both limits and give nine valid mood indicators', () => {
  let count = 0
  for (let i = 0; i<6**4; i++) {
    const values = services.map((_, j) => Math.floor(i/6**j)%6)
    const levels = Object.fromEntries(services.map((k, j) => [k, values[j]]))
    const spare = remaining(levels)
    if (spare<0) continue
    count++
    for (const key of services) for (const input of [-5, 0, 1, 2.3, 5, 9, Infinity, NaN]) {
      const next = allocate(levels, key, input)
      assert.ok(Number.isInteger(next[key]) && next[key] >= 0 && next[key] <= 5)
      assert.ok(remaining(next) >= 0 && remaining(next) <= budget)
      assert.equal(remaining(next)+next[key], spare+levels[key])
    }
    for (const event of [null, ...events]) {
      const feelings = moods(levels, event)
      assert.equal(feelings.length, 9)
      assert.ok(feelings.every(f => ['happy', 'unsure', 'worried'].includes(f)))
    }
  }
  assert.equal(count, 721)
  assert.ok(moods(empty).every(m => m === 'worried'))
  assert.ok(moods(initialLevels).includes('happy'))
})

test('A fire needs a crew and an open road, even with a five-coin firehouse', () => {
  assert.deepEqual(emergency({...empty, fire: 5}, 'fire'), {score: 0, missing: ['roads'], resolved: false})
  assert.deepEqual(emergency({...empty, roads: 5}, 'fire').missing, ['fire'])
  assert.deepEqual(emergency({...empty, roads: 1, fire: 1}, 'fire'), {score: 100, missing: [], resolved: true})
})

test('Flu and holiday rush expose different shortages, including partial improvements', () => {
  assert.deepEqual(events, ['fire', 'flu', 'rush'])
  assert.equal(emergency(initialLevels, 'flu').score, 67)
  assert.equal(emergency({...empty, hospital: 3}, 'flu').resolved, true)
  assert.deepEqual(emergency(initialLevels, 'rush').missing, ['roads', 'park'])
  assert.deepEqual(emergency({...empty, roads: 4, park: 1}, 'rush'), {score: 33, missing: ['park'], resolved: false})
  assert.equal(emergency({...empty, roads: 3, park: 3}, 'rush').resolved, true)
  assert.ok(moods(initialLevels, 'flu').includes('worried'))
})

test('Shuffling is repeatable and preserves twelve voters and three distinct choices', () => {
  assert.deepEqual(shuffle(), [5, 4, 3])
  const winners = new Set()
  for (let round = 0; round<30; round++) {
    const counts = shuffle(round)
    assert.deepEqual(counts, shuffle(round))
    assert.notDeepEqual(counts, shuffle(round+1))
    assert.equal(counts.reduce((a, b) => a+b), 12)
    assert.equal(new Set(counts).size, 3)
    assert.ok(Math.min(...counts)>0)
    const vote = decide(counts, 'vote')
    assert.equal(counts[vote.plan], Math.max(...counts))
    winners.add(vote.plan)
  }
  assert.equal(winners.size, 3)
})

test('One citizen can pick a smaller favourite. A vote counts everybody once', () => {
  const counts = shuffle()
  const one = decide(counts, 'single', 11)
  assert.equal(one.plan, 2)
  assert.equal(one.happiness, 25)
  const vote = decide(counts, 'vote')
  assert.equal(vote.plan, 0)
  assert.equal(vote.happiness, 42)
  assert.equal(vote.happy.filter(Boolean).length, 5)
  assert.equal(vote.people.length, 12)
  assert.ok(one.speed>vote.speed && one.fairness<vote.fairness)
  for (let i = 0; i<12; i++) assert.equal(decide(counts, 'single', i).plan, vote.people[i])
})

test('Three delegates speak for all groups. The combined park gives everyone a place', () => {
  for (let round = 0; round<6; round++) {
    const counts = shuffle(round)
    const council = decide(counts, 'reps'), all = decide(counts, 'consensus')
    assert.deepEqual(council.reps.map(i => council.people[i]), [0, 1, 2])
    assert.equal(council.plan, 'council')
    assert.equal(council.happiness, 75)
    assert.equal(all.plan, 'together')
    assert.equal(all.happiness, 100)
    assert.ok(all.happy.every(Boolean))
    assert.ok(all.fairness>council.fairness && council.speed>all.speed)
  }
})

test('Only a fair rule with all three roles balances the scale', () => {
  assert.equal(balance(balanced).tilt, 0)
  for (let i = 0; i<16; i++) {
    const rules = Object.fromEntries(Object.keys(balanced).map((key, j) => [key, Boolean(i & 1<<j)]))
    const status = balance(rules)
    assert.equal(status.tilt === 0, i === 15)
    assert.equal(status.status === 'balanced', i === 15)
    assert.ok(Math.abs(status.tilt) <= .35)
    assert.equal(status.jam, !rules.maker)
  }
  for (const [name, rules] of Object.entries(scenarios)) assert.equal(balance(rules).status, name)
  assert.ok(balance(scenarios.chaos).tilt*balance(scenarios.biased).tilt<0)
})

test('Lanes alternate on green, approach on red and wait before the crossing', () => {
  for (let i = 0; i<600; i++) {
    const t = i/100
    const cars = traffic(balanced, t)
    assert.equal(cars.filter(car => car.light === 'green').length, 2)
    assert.equal(cars[0].light, cars[2].light)
    assert.notEqual(cars[0].light, cars[1].light)
    for (const car of cars) {
      assert.ok(car.travel >= 0 && car.travel <= 1)
      if (car.light === 'red') assert.ok(car.travel <= .28)
    }
  }
  assert.deepEqual(traffic(balanced, 2), traffic(balanced, 8))
})

test('A jam, red-only road, stalled signal and unchecked purple car each behave differently', () => {
  const jam = traffic(scenarios.chaos, 1)
  assert.ok(jam.every(c => c.light === 'off'))
  assert.deepEqual(jam, traffic(scenarios.chaos, 5))
  const flags = traffic(scenarios.biased, 3)
  assert.deepEqual(flags.map(c => c.blocked), [false, true, true, true])
  assert.equal(flags[0].light, 'green')
  const stalled = {...balanced, executor: false}
  assert.equal(balance(stalled).status, 'stalled')
  assert.equal(traffic(stalled, .5)[0].light, 'off')
  assert.ok(traffic(stalled, 1)[0].travel<traffic(balanced, 1)[0].travel)
  const purple = traffic(scenarios.unchecked, 1)[3]
  assert.ok(purple.rebel && purple.light === 'red' && purple.travel>.5)
  assert.equal(traffic(balanced, 1)[3].rebel, false)
  assert.ok(traffic(balanced, 1)[3].travel<.3)
})

test('Exchange conserves both goods. The pie grows with useful deliveries', () => {
  assert.deepEqual(trade('wall', 0).fruit, {fruit: 8, wood: 0})
  assert.deepEqual(trade('wall', 0).wood, {fruit: 0, wood: 8})
  assert.deepEqual(['wall', 'boats', 'bridge'].map(m => trade(m, 0).prosperity), [2, 8, 10])
  for (const mode of ['wall', 'boats', 'bridge']) {
    for (const friction of [0, 1, 2]) {
      const result = trade(mode, friction)
      for (const key of ['fruit', 'wood']) assert.equal(result.wood[key]+result.fruit[key], 8)
      for (const shore of [result.fruit, result.wood]) assert.equal(Math.min(shore.fruit, shore.wood), result.deliveries)
      assert.equal(result.fruit.wood, result.wood.fruit)
      assert.equal(result.prosperity, 2+2*result.deliveries)
      if (mode === 'wall') assert.equal(result.speed, 0)
      else if (friction) {
        assert.ok(result.speed<trade(mode, friction-1).speed)
        assert.ok(result.prosperity<trade(mode, friction-1).prosperity)
      }
    }
    assert.deepEqual(trade(mode, -1), trade(mode, 0))
    assert.deepEqual(trade(mode, 100), trade(mode, 2))
  }
})

test('Civics loads only local scripts and CSS under the strict paper policy', () => {
  const html = read('index.html')
  assert.ok(html.includes('content="default-src \'self\'; base-uri \'none\'; object-src \'none\'; script-src \'self\'; style-src \'self\'; img-src \'self\' data:"'))
  assert.deepEqual(html.match(/<script[^>]*>[\s\S]*?<\/script>/g),['<script type="module" src="./app.js"></script>'])
  assert.doesNotMatch(html,/<style\b|\s(?:style|on\w+)=|unsafe-inline/i)
  assert.match(html,/class="print museum"/)
  assert.match(html,/href="\/shared\/print.css\?v=[a-f0-9]{12}"/)
  assert.match(html,/href="https:\/\/www.lucca.top\/civics\/index.html"/)
  assert.match(read('studio.js'),/from '\/shared\/three\/three.module.js'/)
  assert.match(read('studio.js'),/from '\/shared\/three\/addons\/controls\/OrbitControls.js\?v=[0-9a-f]{12}'/)
  assert.match(read('../shared/three/addons/controls/OrbitControls.js'),/from '\.\.\/\.\.\/three.module.js'/)
  assert.doesNotMatch(read('civics-core.js'),/\b(document|window|import|THREE)\b|Math\.random/)
  for (const file of fs.readdirSync(path.join(__dirname, '../www/civics'), {recursive: true}).filter(f => f.endsWith('.js'))) {
    assert.doesNotMatch(read(file),/\.innerHTML|\sstyle=["']|from\s*['"]https?:|\beval\(/)
  }
})

test('Four bilingual stations have matching panels and the parent guide starts closed', () => {
  const html = read('index.html')
  const ids = kind => Array.from(html.matchAll(new RegExp('data-'+kind+'="(\\w+)"', 'g')), m => m[1])
  assert.deepEqual(ids('station'), ['budget', 'decision', 'rules', 'trade'])
  assert.deepEqual(ids('panel'), ids('station'))
  assert.deepEqual(ids('service'), services)
  assert.deepEqual(ids('decision'), ['single', 'vote', 'reps', 'consensus'])
  assert.deepEqual(ids('rule'), Object.keys(balanced))
  assert.deepEqual(ids('route'), ['wall', 'boats', 'bridge'])
  assert.match(html,/<h1 data-en="Civics Sandbox">社会与政治沙盘<\/h1>/)
  assert.deepEqual(ids('lang'), ['zh', 'en'])
  assert.equal(html.match(/<nav[\s\S]*?<\/nav>/)[0].match(/data-en="/g).length,4)
  const guide = html.match(/<details class="parent-guide">([\s\S]+)<\/details>\s*<\/main>/)[1]
  assert.match(guide,/<summary data-en="[^"]+">爸爸共读资料 · 什么是政治？<\/summary>/)
  assert.equal(guide.match(/<h3 data-en=/g).length,4)
  assert.equal(guide.match(/<p data-en=/g).length,8)
})
