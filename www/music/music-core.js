// Just intonation. Degrees 1–8 run from middle C to the next C.
// Negative degrees are the two lower bars fitted for the folk songs.
export const DO = 440 * 2 ** (-9 / 12);
export const scales = {
  major: [1, 2, 3, 4, 5, 6, 7, 8],
  pentatonic: [1, 2, 3, 5, 6, 8],
};

export const notes = {
  '-5': { name: 'Sol₋', zh: '低嗦', pentatonic: '低徵', pentatonicEn: 'Low Zhi', ratio: [3, 4] },
  '-6': { name: 'La₋', zh: '低拉', pentatonic: '低羽', pentatonicEn: 'Low Yu', ratio: [5, 6] },
  1: { name: 'Do', zh: '哆', pentatonic: '宫', pentatonicEn: 'Gong', ratio: [1, 1] },
  2: { name: 'Re', zh: '来', pentatonic: '商', pentatonicEn: 'Shang', ratio: [9, 8] },
  3: { name: 'Mi', zh: '咪', pentatonic: '角', pentatonicEn: 'Jue', ratio: [5, 4] },
  4: { name: 'Fa', zh: '发', ratio: [4, 3] },
  5: { name: 'Sol', zh: '嗦', pentatonic: '徵', pentatonicEn: 'Zhi', ratio: [3, 2] },
  6: { name: 'La', zh: '拉', pentatonic: '羽', pentatonicEn: 'Yu', ratio: [5, 3] },
  7: { name: 'Si', zh: '西', ratio: [15, 8] },
  8: { name: 'Do′', zh: '高哆', pentatonic: '高宫', pentatonicEn: 'High Gong', ratio: [2, 1] },
};

export function frequency(degree) {
  const [n, d] = notes[degree].ratio;
  return DO * n / d;
}

// Uniform beams of the same material and thickness have f proportional to 1/L².
export function barLength(degree) {
  return Math.sqrt(DO / frequency(degree));
}

// A number is a quarter note. Tuples are [degree, beats, rest after note].
function score(...events) {
  return events.map(event => {
    const [note, beats = 1, rest = 0] = Array.isArray(event) ? event : [event];
    return { note, beats, rest };
  });
}

// Public-domain vocal lines, transposed to C. J.-B. Weckerlin, Chansons et
// rondes enfantines (Garnier, 1870), pp. 2–3 and 85. One voice of the canon.
const star = [1, 1, 5, 5, 6, 6, [5, 2], 4, 4, 3, 3, 2, 2, [1, 2]];
const sky = [5, 5, 4, 4, 3, 3, [2, 2]];
const bells = [[5, .5], [6, .5], [5, .5], [4, .5], 3, 1];
const ending = [1, -5, [1, 1, 1]];

// "Moo-Lee-Wha", John Barrow, Travels in China (London, 1804), p. 316.
// The historical tune has two low notes and differs from modern arrangements.
const jasmine = [3, [3, .5], [5, .5], [6, .5], [8, .5], [8, .5], [6, .5],
  5, [5, .5], [6, .5], [5, 1, 1]];
export const songs = {
  star: {
    scale: 'major', keys: scales.major, bpm: 108,
    steps: score(...star, ...sky, ...sky, ...star),
  },
  tigers: {
    scale: 'major', keys: [-5, 1, 2, 3, 4, 5, 6], bpm: 100,
    steps: score(1, 2, 3, 1, 1, 2, 3, 1, 3, 4, [5, 2], 3, 4, [5, 2],
      ...bells, ...bells, ...ending, ...ending),
  },
  jasmine: {
    scale: 'pentatonic', keys: [-5, -6, ...scales.pentatonic], bpm: 88,
    steps: score(...jasmine, ...jasmine,
      5, 5, 5, [3, .5], [5, .5], 6, 6, [5, 2],
      3, [2, .5], [3, .5], 5, [3, .5], [2, .5], 1, [1, .5], [2, .5], [1, 2],
      [3, .5], [2, .5], [1, .5], [3, .5], [2, 1.5], [3, .5],
      5, [6, .5], [8, .5], [5, 2],
      2, [3, .5], [5, .5], [2, .5], [3, .5], [1, .5], [-6, .5],
      [-5, 2], -6, 1, [2, 1.5], [3, .5], [1, .5], [2, .5], [1, .5], [-6, .5],
      [-5, 2, 2]),
  },
};

export const divisions = [4, 6, 8, 12];
export const grooves = {
  march: { slices: 8, bpm: 112, drum: [0, 4], block: [2, 6] },
  waltz: { slices: 6, bpm: 94, drum: [0], block: [2, 4] },
  eight: { slices: 8, bpm: 96, drum: [0, 3, 6], block: [0, 1, 2, 3, 4, 5, 6, 7] },
  cross: { slices: 12, bpm: 90, drum: [0, 4, 8], block: [0, 3, 6, 9] },
};

export function stepTime(slices, bpm) {
  const beatsPerTurn = slices === 6 ? 3 : 4;
  return 60 / bpm * beatsPerTurn / slices;
}

export function fraction(active, slices) {
  return active.length + '/' + slices;
}

// Zero is at 12 o'clock. Fractional indices locate the sweep hand and edges.
export function point(index, slices, radius) {
  const angle = 2 * Math.PI * index / slices;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

export function polygon(active, slices, radius) {
  if (active.length < 2) return [];
  return [...active].sort((a, b) => a - b).map(i => point(i, slices, radius));
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

// B:A = n:d in lowest terms. The first simultaneous return to phase
// zero takes d cycles of A and n cycles of B.
export function harmony(a, b) {
  const [p, q] = notes[a].ratio;
  const [r, s] = b ? notes[b].ratio : [0, 1];
  const divisor = gcd(q * r, p * s);
  const n = q * r / divisor, d = p * s / divisor;
  const hzA = frequency(a), hzB = b ? frequency(b) : 0;
  const beatHz = b ? Math.abs(hzB - hzA) : 0;
  return { hzA, hzB, n, d, period: d / hzA, beatHz };
}

export function sample(pair, seconds) {
  const x = 2 * Math.PI * seconds;
  const a = Math.sin(pair.hzA * x), b = Math.sin(pair.hzB * x);
  return [a, b, a + b];
}
