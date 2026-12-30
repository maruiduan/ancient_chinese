// Short, interruptible sounds for dragging. Spelling isolated letters to a
// speech engine gives letter names, so synthesize their sounds locally instead.
const resonances = {
  a: [720, 1730, 2600], e: [585, 1890, 2540], i: [415, 2110, 2770],
  o: [760, 1110, 2480], u: [640, 1250, 2500], ee: [305, 2450, 3100],
  oo: [340, 920, 2350], book: [455, 1100, 2450], or: [495, 855, 1750],
  er: [485, 1380, 1660], ay: [510, 2000, 2800], oh: [495, 930, 2500],
  l: [380, 1190, 2700], m: [250, 1070, 2050], n: [260, 1730, 2630],
  ng: [270, 1830, 2300], r: [390, 1300, 1650], w: [305, 780, 2150],
  y: [290, 2400, 3100], soft: [470, 1500, 2450],
};
const glides = {
  ai: ['ay', 'ee'], ay: ['ay', 'ee'], longA: ['ay', 'ee'], longI: ['o', 'ee'],
  oa: ['oh', 'oo'], ow: ['oh', 'oo'], longO: ['oh', 'oo'], longU: ['y', 'oo'],
  ar: ['o', 'r'], or: ['or', 'r'], w: ['w', 'soft'], y: ['y', 'soft'],
};
const hiss = { b: 750, d: 3000, f: 4100, g: 1900, h: 1300, j: 2400, k: 2300,
  p: 1100, s: 6100, t: 5100, v: 3250, z: 5500, sh: 2800, ch: 3100, th: 4600, dh: 3900 };
const aliases = { c: 'k', ck: 'k', q: 'k', wh: 'w', x: 's', ea: 'ee', ir: 'er' };

export function soundKey(entry, index) {
  const part = entry.parts[index];
  if (entry.magic) {
    if (index === 3) return '';
    if (index === 1) return 'long' + part.toUpperCase();
  }
  if (entry.word === 'this' && part === 'th') return 'dh';
  if (entry.word.endsWith('ook') && part === 'oo') return 'book';
  return aliases[part] || part;
}

let context, run = 0;
const buffers = new Map(), playing = new Set();

export function unlock() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio && !context) context = new Audio();
    if (context?.state === 'suspended') context.resume().catch(() => {});
  } catch { /* Some private web views disable audio output entirely. */ }
}

// Pulse train and filtered air, with a short burst for stops. Interpolate
// between two sets of formants for diphthongs.
function synthesize(key) {
  const stop = /^[bdgkpt]$/.test(key);
  const voice = !hiss[key] || /^[bdgjvz]$|^dh$/.test(key);
  const [first, last] = glides[key] || [key, key];
  const a = resonances[first] || resonances.soft;
  const b = resonances[last] || resonances.soft;
  const rate = 22050, duration = stop ? .155 : .31;
  const buffer = context.createBuffer(1, Math.round(duration * rate), rate);
  const samples = buffer.getChannelData(0);
  const z1 = [0, 0, 0], z2 = [0, 0, 0];
  let phase = 0, peak = .001;
  for (let i = 0; i < samples.length; i++) {
    const seconds = i / rate, t = seconds / duration;
    phase = (phase + (186 - t * 21 + 6 * Math.sin(t * Math.PI)) / rate) % 1;
    const buzz = voice ? Math.sin(phase * 10) * Math.exp(-phase * 7) : 0;
    const noise = (Math.random() - .5) * (stop ? Math.exp(-seconds * 60) : .3);
    const progress = Math.min(1, Math.max(0, (t - .2) * 1.6));
    let value = 0;
    for (let j = 0; j < 3; j++) {
      const air = hiss[key] && j === 2;
      const frequency = air ? hiss[key] : a[j] + progress * (b[j] - a[j]);
      const r = air ? .8 : .986;
      const input = air ? noise : buzz;
      const out = input + 2 * r * Math.cos(2 * Math.PI * frequency / rate) * z1[j] - r * r * z2[j];
      z2[j] = z1[j];
      z1[j] = out;
      value += out * (air ? 15 : 1);
    }
    samples[i] = value * Math.min(1, seconds * (stop ? 650 : 42), (1 - t) * 3);
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  for (let i = 0; i < samples.length; i++) samples[i] *= .42 / peak;
  return buffer;
}

function play(node, at) {
  playing.add(node);
  node.onended = () => playing.delete(node);
  node.start(at);
}

export function chime(delay = 0) {
  unlock();
  if (!context) return;
  const start = context.currentTime + delay;
  const tone = context.createOscillator(), volume = context.createGain();
  tone.frequency.value = 740;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(.045, start + .012);
  volume.gain.exponentialRampToValueAtTime(.0001, start + .29);
  tone.connect(volume).connect(context.destination);
  play(tone, start);
  tone.stop(start + .31);
}

function emit(key, delay = 0, speed = 1) {
  if (!key || !context) return;
  if (!buffers.has(key)) buffers.set(key, synthesize(key));
  const sound = context.createBufferSource();
  sound.buffer = buffers.get(key);
  sound.playbackRate.value = speed;
  sound.connect(context.destination);
  play(sound, context.currentTime + delay);
}

export function stopAudio() {
  run++;
  window.speechSynthesis?.cancel();
  for (const node of playing) {
    try { node.stop(); } catch { /* The source may have already ended. */ }
  }
  playing.clear();
}

function playSound(entry, index, delay, speed) {
  const key = soundKey(entry, index);
  if (entry.parts[index] === 'x' || entry.parts[index] === 'q') {
    emit('k', delay, speed);
    emit(entry.parts[index] === 'x' ? 's' : 'w', delay + .085, speed);
  } else emit(key, delay, speed);
}

export function phoneme(entry, index) {
  stopAudio();
  unlock();
  playSound(entry, index, 0, 1);
}

export function speak(entry, slow = false) {
  stopAudio();
  unlock();
  const id = run;
  function fallback() {
    if (id !== run) return;
    if (!entry.parts) return chime();
    entry.parts.forEach((_, i) => playSound(entry, i, i * (slow ? .48 : .26), slow ? .88 : 1));
  }
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return fallback();
  const voice = new SpeechSynthesisUtterance(entry.word === 'read' ? 'reed' : entry.word);
  voice.lang = 'en-US';
  voice.rate = slow ? .53 : .86;
  voice.onerror = fallback;
  try { window.speechSynthesis.speak(voice); } catch { fallback(); }
}
