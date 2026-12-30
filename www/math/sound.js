// One short-lived envelope per impact. The shared output also silences notes
// already ringing when the visitor turns the sound off.
const Audio = window.AudioContext || window.webkitAudioContext;
let context, output, noise, unlocking, muted = false;
const last = new Map();
const playing = new Set();

async function unlock() {
  if (muted || document.hidden || !Audio) return;
  let gesture;
  try {
    if (!context) {
      context = new Audio();
      output = context.createGain();
      output.gain.value = .6;
      output.connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      // A touch can grant activation only on pointerup. Keep at most one
      // fresh cue for that gesture, without scheduling on a frozen clock.
      const now = performance.now();
      if (!unlocking || now >= unlocking.until) unlocking = { until: now + 250 };
      gesture = unlocking;
      await context.resume();
      // A resume from before pagehide can finish after a new gesture.
      if (gesture === unlocking && performance.now() < gesture.until) gesture.play?.();
    }
  } catch { /* Sound is optional on locked-down devices. */ }
  finally {
    if (gesture === unlocking) unlocking = null;
  }
}

function suspend() {
  unlocking = null;
  if (!context || context.state === 'closed') return;
  // Stop delayed notes too, so they don't ring on the next gesture.
  for (const source of playing) {
    try { source.stop(); } catch { source.disconnect(); }
  }
  // pagehide can follow visibilitychange before any ended events arrive.
  playing.clear();
  last.clear();
  context.suspend().catch(() => {});
}

export function setupSound(toggle) {
  if (!Audio) { toggle.disabled = true; return; }
  window.addEventListener('pagehide', suspend);
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
  for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    window.addEventListener(event, unlock, { capture: true, passive: true });
  }
  toggle.addEventListener('click', () => {
    muted = !muted;
    toggle.setAttribute('aria-pressed', muted);
    if (!muted) unlock();
    if (output) output.gain.setTargetAtTime(muted ? 0 : .6, context.currentTime, .008);
    if (!muted) sound.wood();
  });
}

function cue(gap, play) {
  return function trigger(...args) {
    if (!output || muted || document.hidden) return;
    if (context.state !== 'running') {
      if (unlocking && performance.now() < unlocking.until) {
        unlocking.play = () => trigger(...args);
      }
      return;
    }
    unlocking = null;
    const now = context.currentTime;
    if (now - (last.get(play) ?? -1) < gap) return;
    last.set(play, now);
    play(...args);
  };
}

// Frequencies in Hz. A swept band of noise supplies the short grain of a
// strike or the air rushing past the frog, without fetching a sound file.
function voice(hz, end, length, volume, type = 'sine', delay = 0, attack = .003) {
  const start = context.currentTime + delay;
  const gain = context.createGain();
  let source, frequency, filter;
  if (type === 'noise') {
    source = context.createBufferSource();
    source.buffer = noise;
    filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    source.connect(filter).connect(gain);
    frequency = filter.frequency;
  } else {
    source = context.createOscillator();
    source.type = type;
    source.connect(gain);
    frequency = source.frequency;
  }
  frequency.setValueAtTime(hz, start);
  frequency.exponentialRampToValueAtTime(end, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, start + length);
  gain.connect(output);
  playing.add(source);
  source.addEventListener('ended', () => {
    playing.delete(source);
    source.disconnect();
    filter?.disconnect();
    gain.disconnect();
  }, { once: true });
  source.start(start);
  source.stop(start + length + .01);
}

const pentatonic = [523.25, 587.33, 659.26, 784, 880];
export const sound = {
  brass: cue(0, (weight = 1) => {
    const f = 1070 - weight * 92;
    voice(185, 59, .2, .36, 'triangle');
    voice(f, f, .31, .11);
    voice(f * 2.62, f * 2.61, .18, .048);
    voice(2400, 490, .064, .27, 'noise');
  }),
  tilt: cue(.115, () => {
    voice(870, 730, .095, .033, 'triangle');
    voice(1910, 1300, .085, .035, 'noise');
  }),
  level: cue(.35, () => {
    for (const [i, f] of [392, 493.88, 587.33, 784].entries()) {
      voice(f, f, .88, .115, 'sine', .09 + i * .048, .018);
    }
  }),
  wood: cue(.036, () => {
    const f = 400 + Math.random() * 60;
    voice(f, f * .66, .092, .28, 'triangle');
    voice(f * 2.35, f * 2, .061, .095);
    voice(3200, 760, .045, .38, 'noise');
  }),
  release: cue(0, () => {
    voice(530, 112, .16, .24, 'triangle');
    voice(3800, 1250, .065, .41, 'noise');
    voice(930, 1800, .095, .095, 'triangle', .057);
  }),
  // Bound polyphony when many balls hit a row in the same frame.
  peg: cue(.044, (row, column) => {
    const f = pentatonic[(8 - row + column) % 5];
    voice(f, f, .32, .083);
    voice(f * 2.75, f * 2.76, .095, .023);
  }),
  bin: cue(.055, () => {
    voice(250, 125, .145, .19, 'triangle');
    voice(950, 480, .07, .15, 'noise');
  }),
  slope: cue(.085, m => {
    const f = 196 * 2 ** (Math.round(Math.abs(m) * 8) / 12);
    voice(f, f, .27, .098, 'sine', 0, .028);
  }),
  slice: cue(.032, () => {
    voice(1480, 860, .058, .12, 'triangle');
    voice(5100, 1230, .085, .29, 'noise');
  }),
  hop: cue(.065, (rocket = false) => {
    if (rocket) voice(390, 4400, .48, .28, 'noise', 0, .12);
    voice(rocket ? 220 : 325, rocket ? 1080 : 790, rocket ? .4 : .19, .19, 'sine', 0, .025);
  }),
};
