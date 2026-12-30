// All quantities in this little town are illustrative game units.
export const budget = 10
export const services = ['roads', 'hospital', 'fire', 'park']
export const events = ['fire', 'flu', 'rush']
export const initialLevels = { roads: 2, hospital: 2, fire: 2, park: 2 }
const integer = (value, max) => Math.max(0, Math.min(max, Math.round(value) || 0))

export function remaining(levels) {
  return budget - services.reduce((total, service) => total + levels[service], 0)
}

export function allocate(levels, service, value) {
  if (!services.includes(service)) throw new RangeError('Unknown service')
  const limit = Math.min(5, remaining(levels) + levels[service])
  return { ...levels, [service]: integer(value, limit) }
}

// A missing road can't be replaced with a second fire engine. Show exactly
// which service still needs coins so a child can try another allocation.
const needs = { fire: { fire: 1, roads: 1 }, flu: { hospital: 3 }, rush: { roads: 3, park: 3 } }
export function emergency(levels, event) {
  const goals = Object.entries(needs[event])
  const missing = goals.filter(([key, target]) => levels[key] < target).map(([key]) => key)
  const score = Math.round(100 * Math.min(...goals.map(([key, target]) => Math.min(1, levels[key] / target))))
  return { score, missing, resolved: !missing.length }
}

export function moods(levels, event) {
  const missing = event ? emergency(levels, event).missing : []
  // Neighbours care about different places. The ninth uses all four.
  return Array.from({ length: 9 }, (_, i) => {
    const key = services[i % 4]
    const level = i === 8 ? Math.min(...Object.values(levels)) : levels[key]
    if (!level || missing.includes(key) || (i === 8 && missing.length)) return 'worried'
    return level >= (i < 4 ? 2 : 3) ? 'happy' : 'unsure'
  })
}

// Every group gets a turn as the largest group. Use distinct counts to
// make "most votes" unambiguous, even when no option has over half.
const distributions = [[5, 4, 3], [2, 6, 4], [3, 2, 7], [7, 3, 2], [4, 5, 3], [2, 4, 6]]
export function shuffle(round = 0) {
  return [...distributions[round % distributions.length]]
}

export function decide(counts, mode, leader = 0) {
  const people = counts.flatMap((count, group) => Array(count).fill(group))
  const reps = counts.map((_, i) => people.indexOf(i))
  const winner = counts.indexOf(Math.max(...counts))
  const plans = {
    single: [people[leader], 100, 15],
    vote: [winner, 72, 82],
    reps: ['council', 52, 74],
    consensus: ['together', 26, 100],
  }
  const [plan, speed, fairness] = plans[mode]
  const happy = people.map((group, i) => {
    if (plan === 'together') return true
    // The council splits the space. The last child in each group hoped
    // for a full-size facility instead.
    if (plan === 'council') return people.lastIndexOf(group) !== i
    return group === plan
  })
  const happiness = Math.round(100 * happy.filter(Boolean).length / people.length)
  return { people, reps, plan, speed, fairness, happiness, happy }
}

export const balanced = { maker: true, executor: true, referee: true, fair: true }
export const scenarios = {
  balanced,
  chaos: { ...balanced, maker: false },
  biased: { ...balanced, fair: false },
  unchecked: { ...balanced, referee: false },
}

export function balance({ maker, executor, referee, fair }) {
  const jam = !maker
  const protest = maker && !fair
  const flicker = maker && !executor
  const runaway = maker && !referee
  const status = jam ? 'chaos' : protest ? 'biased' : flicker ? 'stalled' : runaway ? 'unchecked' : 'balanced'
  // Signed angle in radians. Disabling two roles must never appear to balance them.
  const tilt = { chaos: -.33, biased: .28, stalled: -.17, unchecked: .2, balanced: 0 }[status]
  return { jam, protest, flicker, runaway, status, tilt }
}

// North/south and east/west take turns. Each pair approaches on red,
// waits behind the crossing, then clears the intersection before the change.
export function traffic(rules, time) {
  const { jam, protest, runaway, flicker } = balance(rules)
  const clock = time * (flicker ? .18 : 1)
  return [0, 1, 2, 3].map(i => {
    const phase = (clock + (i % 2) * 3) % 6
    const rebel = i === 3 && runaway
    const blocked = protest && i !== 0 && !rebel
    const green = !jam && (protest ? i === 0 : phase < 3)
    const light = jam || (flicker && Math.sin(time * 8) < 0) ? 'off' : green ? 'green' : 'red'
    const progress = phase < 3 ? .28 + .72 * phase / 3 : Math.min(.28, (phase - 3) * .17)
    const travel = jam ? .414 : blocked ? .28 : rebel ? (time * .53) % 1 :
      protest ? (clock * .24) % 1 : progress
    return { travel, light, blocked, rebel }
  })
}

export function trade(mode, friction) {
  const barriers = integer(friction, 2)
  const capacity = { wall: 0, boats: 3, bridge: 4 }[mode]
  const deliveries = Math.max(0, capacity - barriers)
  // Each delivery pairs one surplus item on each shore with a missing item.
  // One fruit + one timber can support a new market stall or house.
  const fruit = { fruit: 8 - deliveries, wood: deliveries }
  const wood = { fruit: deliveries, wood: 8 - deliveries }
  const prosperity = 2 + Math.min(fruit.fruit, fruit.wood) + Math.min(wood.fruit, wood.wood)
  return { barriers, deliveries, fruit, wood, prosperity, speed: deliveries * .28 }
}
