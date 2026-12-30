// Onsets can span two letters. Every face makes a real word with its rime.
export const families = [
  ['at', 'c b h m r s'],
  ['ake', 'c b l m r sn'],
  ['ight', 'l n r f s kn'],
  ['op', 'm t h p sh st'],
  ['ug', 'b m r h j p'],
  ['eep', 'sh j b sl sw d'],
].map(([rime, onsets]) => ({ rime, onsets: onsets.split(' '), label: '-' + rime }));

export const pairs = 'cap kit cub hop tap mat pin tub'.split(' ').map(short => ({
  short, long: short + 'e', label: short,
}));

function split(list, pattern) {
  return list.split(' ').map(word => {
    const [left, middle, right] = word.split(pattern);
    return { label: word, middle, tiles: [left, ...middle, right].filter(Boolean), vowel: left ? 1 : 0 };
  });
}

export const teams = split('rain train boat goat tree bee leaf seal moon spoon', /(ai|oa|ee|ea|oo)/);
export const magnets = split('car star fork corn fern bird surf curl', /(ar|or|er|ir|ur)/);
export const machines = { 'magic-e': pairs, tumbler: families, 'vowel-teams': teams, 'bossy-r': magnets };

export function select(machine = 'magic-e', index = 0) {
  return { machine, index, active: false, turn: 0 };
}

// Keep turns unwrapped so crossing the seam always takes a single step.
export function actuate(state, steps = 1) {
  if (state.machine === 'tumbler') return { ...state, turn: state.turn + steps, active: true };
  return { ...state, active: !state.active };
}

export function model(state) {
  const { machine, index, active, turn } = state;
  const item = machines[machine][index];
  if (machine === 'tumbler') {
    const { rime, onsets } = item;
    const facet = (turn % onsets.length + onsets.length) % onsets.length;
    return { ...state, ...item, facet, tiles: [onsets[facet], rime], word: onsets[facet] + rime };
  }
  if (machine === 'magic-e') {
    return { ...state, ...item, word: active ? item.long : item.short, tiles: [...item.long], vowel: 1 };
  }
  return { ...state, ...item, word: item.label, twins: item.middle === 'oo' };
}

// A little hysteresis keeps a wobbling fingertip from breaking a connection.
// Drum speed is measured in facets per second. Coast at most one extra facet.
export function releaseSteps(state, position, speed = 0) {
  if (state.machine === 'tumbler') {
    const coast = Math.max(-1, Math.min(1, speed * .095));
    return Math.round(position + coast) - state.turn;
  }
  return Number(state.active ? position < .6 : position > .4);
}
