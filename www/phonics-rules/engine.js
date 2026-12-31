// Only data is persistent. The host can save engine.state after each answer.
const DAY = 86_400_000;
const INTERVAL = [0, 1, 3, 7, 30];
const WINDOW = 20;
const QUICK_SIZE = 6;
const PAIRS = [
  ['short-e', 'short-i'], ['digraph-sh', 'digraph-ch'], ['team-ee', 'team-ai'],
  ['team-oo', 'team-ue'], ['soft-c', 'soft-g'], ['r-ar', 'r-or'], ['blend-s', 'digraph-sh'],
  ['py-flat', 'py-curl'], ['py-front', 'py-back'], ['py-iu', 'py-ui'], ['py-two-simple', 'py-two-dots']
];

export function limitFor() {
  return 5000;
}

const normalized = value => String(value ?? '').trim().normalize('NFC').toLowerCase();
const cpm = (correct, ms) => ms > 0 ? Math.round(60_000 * correct / ms) : 0;
// Match a sound or character to print. Other tasks start from print.
const reverse = item => item.kind === 'match';
const asList = value => Array.isArray(value) ? value : [value];

function advance(box, now) {
  box.stage = Math.min(4, (box.stage || 0) + 1);
  box.nextDue = now + INTERVAL[box.stage] * DAY;
}

function metrics(window) {
  const n = window.length;
  const correct = window.filter(trial => trial.correct).length;
  return {
    accuracy: n ? correct / n : 0,
    cpm: cpm(correct, window.reduce((sum, trial) => sum + trial.ms, 0)),
    fluent: n >= QUICK_SIZE && correct / n >= .95 && window.filter(trial => trial.fast).length / n >= .95
      && window.some(trial => trial.fast && trial.reverse) && window.some(trial => trial.fast && !trial.reverse)
  };
}

export function createEngine(rules, items, state = {}, now = Date.now, random = Math.random) {
  const byId = new Map(rules.map(rule => [rule.id, rule]));
  const allGroups = [...new Set(rules.map(rule => rule.group))];
  const bank = new Map(rules.map(rule => [rule.id, items.filter(item => item.ruleId === rule.id)]));
  const filter = groups => rules.filter(rule => asList(groups ?? allGroups).includes(rule.group));

  if (!state || typeof state !== 'object' || Array.isArray(state)) state = {};
  const cards = state.cards ??= {};
  const skills = state.skills ??= {};
  const placements = state.placements ??= {};
  const history = state.history ??= [];
  state.turn ??= 0;

  // Carry over each replaced card's mistakes, due date and prior direction.
  // Leave previously earned stages and recorded results intact.
  for (const id of Object.keys(cards)) {
    const replacement = id.replace(/-spell(?=-|$)/, '-match');
    if (replacement === id) continue;
    cards[replacement] ??= cards[id];
    delete cards[id];
  }
  for (const skill of Object.values(skills)) {
    for (const trial of skill.window ?? []) {
      if ('spell' in trial) {
        trial.reverse = trial.spell;
        delete trial.spell;
      }
    }
  }

  function status(id) {
    const skill = skills[id] || {};
    const placement = placements[byId.get(id).group];
    const stage = skill.stage || 0;
    const override = skill.override || null;
    const known = override === 'known' || (!override && !!placement?.known);
    const nextDue = override === 'known' ? 0 : (known ? placement.nextDue : skill.nextDue) || 0;
    const { accuracy, cpm } = metrics(skill.window || []);
    return {
      known, mastered: stage === 4, accuracy, cpm, attempts: skill.attempts || 0,
      override, due: !!nextDue && nextDue <= now(), nextDue, stage,
      placement: placement ? (placement.known ? 'known' : 'weak') : null
    };
  }

  function override(id, value) {
    if (!byId.has(id) || !['known', 'focus', null].includes(value)) return;
    (skills[id] ??= {}).override = value;
  }

  function needsPlacement(groups = allGroups) {
    return asList(groups).filter(group => filter(group).some(rule => skills[rule.id]?.override !== 'known')
      && (!placements[group] || now() - placements[group].at >= 30 * DAY));
  }

  function mistakes(groups = allGroups) {
    return items.filter(item => asList(groups).includes(item.group) && cards[item.id]?.miss)
      .sort((a, b) => cards[b.id].turn - cards[a.id].turn);
  }

  function trend(groups = allGroups) {
    return history.flatMap(run => {
      let correct = 0, total = 0, ms = 0;
      for (const group of asList(groups)) {
        const part = run.groups[group];
        if (!part) continue;
        correct += part.correct;
        total += part.total;
        ms += part.ms;
      }
      return total ? [{ at: run.at, correct, total, cpm: cpm(correct, ms) }] : [];
    });
  }

  // A sampled placement is a routing decision, never evidence of durable mastery.
  // A skipped district gets one rotating spot check per interval, not one per rule.
  function plan(groups = allGroups) {
    const list = [];
    const spots = new Map();
    const missed = new Set(mistakes(groups).map(item => item.ruleId));
    for (const { id, group } of filter(groups)) {
      const s = status(id);
      if (s.known) {
        if (s.due && (!spots.has(group) || spots.get(group).attempts > s.attempts))
          spots.set(group, { id, attempts: s.attempts, priority: 4 });
      } else if (s.due || !s.stage) {
        // Focus raises priority and weight while learning or due. Once a
        // skill is fluent, keep the route moving until the next check.
        const priority = (s.due ? 4 : 0) + (s.override === 'focus' ? 3 : 0)
          + (missed.has(id) ? 2 : 0) + (s.placement === 'weak' ? 1 : 0);
        list.push({ id, priority });
      }
    }
    return [...list, ...spots.values()].sort((a, b) => b.priority - a.priority).map(entry => entry.id);
  }

  function record(item, trial, independent, diagnostic, at) {
    const card = cards[item.id] ??= {};
    card.turn = ++state.turn;
    if (trial.assisted && independent && diagnostic && skills[item.ruleId]) {
      // A revealed diagnostic cannot certify the old result. Return the skill
      // to practice without scoring the reveal as an error.
      skills[item.ruleId].stage = 0;
      skills[item.ruleId].nextDue = 0;
    }
    if (trial.assisted) return;
    // Immediate corrections stop retries, but leave the mistake in the notebook
    // until a later independent retrieval succeeds without help.
    if (!trial.correct) card.miss = true;
    else if (independent && trial.fast) card.miss = false;
    if (!trial.fast) {
      card.stage = 0;
      card.nextDue = at;
    } else if (!card.stage || at >= card.nextDue) {
      advance(card, at);
    }
    if (!independent) return;

    const id = item.ruleId;
    const skill = skills[id] ??= {};
    skill.attempts = (skill.attempts || 0) + 1;
    const window = skill.window ??= [];
    window.push(trial);
    if (window.length > WINDOW) window.shift();
    // Errors during a delayed check restart the ladder. A corrected retry cannot
    // rescue that check or dilute its denominator with extra practice trials.
    if (!trial.fast) {
      skill.stage = 0;
      skill.nextDue = 0;
    } else if (!skill.stage && metrics(window).fluent
        && (window.some(t => t.transfer && t.fast) || !bank.get(id).some(i => i.transfer))) {
      advance(skill, at);
    } else if (skill.stage && at >= skill.nextDue) {
      advance(skill, at);
    }
    const placement = placements[item.group];
    if (!diagnostic && placement?.known && !skill.override) {
      if (!trial.fast) placement.known = false;
      else if (at >= placement.nextDue) advance(placement, at);
    }
  }

  // Sort once per draw. Randomness only breaks ties between equally useful items.
  // Reserved transfer words are unique and never shown in normal examples.
  function draw(pool, excluded = new Set()) {
    const at = now();
    const rank = card => !card ? 2 : card.miss || !card.stage ? 0 : at >= card.nextDue ? 1 : 3;
    return pool.filter(item => !excluded.has(item.id)).map(item => {
      const card = cards[item.id];
      return { item, rank: rank(card), turn: card?.turn || 0, tie: random() };
    }).sort((a, b) => a.rank - b.rank || a.turn - b.turn || a.tie - b.tie)[0]?.item;
  }

  function buildDeck(mode, scope, ruleId, dueOnly) {
    const groupIds = [...new Set(scope.map(r => r.group))];
    const deck = [], used = new Set(), shown = new Set();
    function add(pool, prefer = () => true) {
      // Avoid showing the target just before asking the child to recognize it.
      const preferred = pool.filter(prefer);
      const item = draw(preferred.filter(item => !shown.has(item.word)), used)
        || draw(preferred, used) || draw(pool, used);
      if (item) {
        deck.push(item);
        used.add(item.id);
        shown.add(item.word);
      }
    }
    const ready = id => status(id).stage >= 1 && !status(id).known;
    if (mode === 'mistakes') return mistakes(groupIds);
    if (mode === 'placement') {
      for (const group of groupIds) {
        const ids = scope.filter(r => r.group === group && skills[r.id]?.override !== 'known').map(r => r.id);
        const pool = ids.flatMap(id => bank.get(id)).filter(item => !item.transfer);
        const n = Math.min(4, Math.max(2, ids.length));
        for (let i = 0; i < n; i++) {
          const sampled = new Set(deck.map(item => item.ruleId));
          const direction = pool.filter(item => reverse(item) === !!(i % 2));
          add(direction, item => !sampled.has(item.ruleId));
        }
      }
    } else if (mode === 'quick') {
      const pool = bank.get(ruleId);
      const practice = pool.filter(item => !item.transfer);
      for (const kind of ['pick', 'match', 'sort', 'match', 'odd']) {
        add(practice, item => item.kind === kind);
      }
      const probes = pool.filter(item => item.transfer);
      if (probes.length) add(probes, item => !cards[item.id]);
      else add(pool);
      while (deck.length < Math.min(QUICK_SIZE, pool.length)) add(pool);
      if (ready(ruleId)) {
        const pairs = PAIRS.filter(pair => pair.includes(ruleId)).flat()
          .filter(id => id !== ruleId && byId.has(id) && ready(id));
        if (pairs.length) {
          add(pairs.flatMap(id => bank.get(id)).filter(item => !item.transfer));
          if (deck.length > QUICK_SIZE) deck.splice(3, 0, deck.pop());
        }
      }
    } else if (mode === 'bonus') {
      // Optional mixed practice. Leave unseen transfer probes for their usual checks.
      const pools = groupIds.map(group => scope.filter(rule => rule.group === group)
        .flatMap(rule => bank.get(rule.id)).filter(item => !item.transfer));
      for (let i = 0; pools.length && i < QUICK_SIZE; i++) {
        const match = Math.floor(i / pools.length) % 2 === 1;
        add(pools[i % pools.length], item => reverse(item) === match);
      }
    } else if (mode === 'transfer') {
      const pool = scope.flatMap(rule => bank.get(rule.id)).filter(item => item.transfer);
      const fresh = pool.filter(item => !cards[item.id]);
      for (let i = 0; i < QUICK_SIZE; i++) {
        add(i < fresh.length ? fresh : pool, item => item.transfer === (i % 2 ? 'pseudo' : 'real'));
      }
    } else if (mode === 'review') {
      const ids = plan(groupIds).filter(id => !dueOnly || status(id).due);
      for (const id of ids.filter(id => status(id).due).slice(0, 10)) {
        const last = skills[id]?.window?.at(-1);
        add(bank.get(id), item => reverse(item) !== last?.reverse);
      }
      // Work on one unlearned rule at a time. Interleave only rules with a
      // foundation. A parent focus flag adds a second retrieval opportunity.
      if (!dueOnly) {
        const target = ids.find(id => !status(id).stage && !status(id).known);
        if (target && deck.length < 10) {
          for (const item of buildDeck('quick', scope, target)) {
            if (deck.length < 10) add([item]);
          }
        }
        for (const id of ids.filter(id => status(id).override === 'focus')) {
          if (deck.length < 10 && (id === target || ready(id))) add(bank.get(id));
        }
      }
    } else if (mode === 'boss') {
      const ordered = scope.flatMap(rule => skills[rule.id]?.override === 'focus' ? [rule, rule] : [rule]);
      for (let i = 0; ordered.length && i < Math.max(8, ordered.length); i++) {
        const pool = bank.get(ordered[i % ordered.length].id);
        add(pool, item => i % 4 === 3 ? !!item.transfer : reverse(item) === (i % 2 === 1));
      }
      const pool = scope.flatMap(rule => bank.get(rule.id));
      while (deck.length < Math.min(8, pool.length)) add(pool);
    }
    return deck;
  }

  function session({ mode, ruleId, group, groups, dueOnly = false }) {
    let scope = filter(group ?? groups ?? (ruleId ? [byId.get(ruleId).group] : allGroups))
      .filter(rule => !ruleId || rule.id === ruleId);
    if (mode === 'boss' || mode === 'transfer' || mode === 'bonus') {
      const practice = scope.filter(rule => status(rule.id).override !== 'known');
      if (practice.length) scope = practice;
    }
    let deck = buildDeck(mode, scope, ruleId, dueOnly);
    const initial = deck.slice();
    const pending = new Map();
    const run = { groups: {} };
    let done = 0, correct = 0, fast = 0, ms = 0, previous, active;
    const diagnostic = mode === 'placement';

    function next() {
      if (pending.has(done)) {
        const item = pending.get(done);
        pending.delete(done);
        return { item, independent: false };
      }
      if (deck.length) return { item: deck.shift(), independent: true };
      if (!pending.size) return null;
      const first = Math.min(...pending.keys());
      const due = pending.get(first);
      const excluded = new Set([...pending.values()].map(item => item.id));
      const pool = mode === 'mistakes' ? initial : bank.get(due.ruleId).filter(item => !item.transfer);
      const spacer = draw(pool.filter(item => item !== previous), excluded) || draw(pool, excluded);
      if (spacer) return { item: spacer, independent: false };
      // A one-card mistakes-only deck has no other permissible spacer.
      pending.delete(first);
      return { item: due, independent: false };
    }

    function progress() {
      const last = Math.max(-1, ...pending.keys());
      const total = Math.max(done + Number(!!active) + deck.length + pending.size, last + 1);
      return { done, total, correct, fast, cpm: cpm(correct, ms) };
    }

    function answer(response, latency, { assisted = false } = {}) {
      if (!active) return null;
      const { item, independent } = active;
      const at = now();
      const limit = limitFor();
      const elapsed = Number.isFinite(latency) && latency >= 0 ? Math.max(1, latency) : limit + 1;
      const ok = normalized(response) === normalized(item.answer);
      const quick = ok && elapsed <= limit && !assisted;
      const trial = { correct: ok, fast: quick, ms: elapsed, reverse: reverse(item), transfer: !!item.transfer, assisted };
      record(item, trial, independent, diagnostic, at);
      done++;
      if (!assisted) {
        correct += Number(ok);
        fast += Number(quick);
        ms += elapsed;
        if (independent) {
          if (run.at === undefined) {
            run.at = at;
            history.push(run);
            if (history.length > 96) history.shift();
          }
          const part = run.groups[item.group] ??= { correct: 0, total: 0, ms: 0 };
          part.correct += Number(ok);
          part.total++;
          part.ms += elapsed;
        }
      }
      if (diagnostic && independent) {
        // Branch early on difficulty. Corrections cannot change the original result.
        if (!quick) deck = deck.filter(other => other.group !== item.group);
        if (!deck.some(other => other.group === item.group)) {
          const placement = placements[item.group] = { at, known: quick };
          if (quick) advance(placement, at);
        }
      }
      if (!quick && !assisted) {
        // Reserve absolute positions. Inserting a new retry cannot push an
        // earlier one outside the requested two to four intervening trials.
        const slots = [done + 2, done + 3, done + 4].filter(turn => !pending.has(turn));
        pending.set(slots[Math.floor(random() * slots.length)], item);
      }
      previous = item;
      active = next();
      return { correct: ok, fast: quick, expected: item.answer, limit, assisted };
    }

    active = next();
    return { current: () => active?.item ?? null, answer, progress };
  }

  return { state, status, override, mistakes, trend, plan, needsPlacement, session };
}
