// Browsing labs and muting before the first note need no AudioContext.
let context, master, noise;
const volume = .23;
let muted = false;
const voices = new Set();
let timer, animation;

// A touchscreen's first pointerdown can create a suspended context.
// Browsers grant activation at the end of that touch, unlike a mouse press.
function resumeAudio() {
  if (context && context.state !== 'running') context.resume().catch(() => {});
}
window.addEventListener('pointerup', resumeAudio);

export function setMuted(value) {
  muted = value;
  if (!master) return;
  const time = context.currentTime;
  const gain = master.gain;
  const current = gain.value;
  gain.cancelScheduledValues(time);
  gain.setValueAtTime(current, time);
  gain.linearRampToValueAtTime(muted ? 0 : volume, time + .009);
}

export function startAudio() {
  if (!context) {
    context = new AudioContext({ latencyHint: 'interactive' });
    master = context.createGain();
    master.gain.value = muted ? 0 : volume;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -15;
    limiter.knee.value = 8;
    limiter.ratio.value = 10;
    limiter.attack.value = .003;
    limiter.release.value = .16;
    master.connect(limiter).connect(context.destination);

    noise = context.createBuffer(1, Math.ceil(.12 * context.sampleRate), context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  resumeAudio();
  return context.currentTime;
}

export const now = () => context?.currentTime ?? 0;
export const audioRunning = () => context?.state === 'running';

function voice(source, time, level, attack, decay, filter) {
  const envelope = context.createGain();
  const gain = envelope.gain;
  gain.value = 0;
  gain.setValueAtTime(0, time);
  gain.linearRampToValueAtTime(level, time + attack);
  if (decay) gain.exponentialRampToValueAtTime(.0001, time + decay);

  if (filter) source.connect(filter).connect(envelope);
  else source.connect(envelope);
  envelope.connect(master);
  const playing = { source, gain, start: time };
  voices.add(playing);
  source.addEventListener('ended', () => {
    source.disconnect();
    filter?.disconnect();
    envelope.disconnect();
    voices.delete(playing);
  }, { once: true });
  source.start(time);
  if (decay) source.stop(time + decay + .005);
}

function sine(hz, time, level, attack, decay, endHz) {
  const source = context.createOscillator();
  source.frequency.setValueAtTime(hz, time);
  if (endHz) source.frequency.exponentialRampToValueAtTime(endHz, time + decay * .32);
  voice(source, time, level, attack, decay);
}

export function mallet(hz, time, beats = 1) {
  sine(hz, time, .82, .005, .9 * Math.sqrt(beats));
  sine(4 * hz, time, .17, .002, .23);
  sine(9.2 * hz, time, .049, .001, .073);
}

export function percussion(track, time, strength = 1) {
  const drum = track === 'drum';
  const source = context.createBufferSource();
  source.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = drum ? 660 : 2600;
  filter.Q.value = .9;
  voice(source, time, strength * (drum ? .48 : .36), .001, drum ? .1 : .055, filter);
  if (drum) {
    sine(176, time, strength, .002, .38, 83);
    sine(420, time, strength * .28, .001, .078, 212);
  } else {
    sine(972, time, strength * .5, .0015, .14, 864);
    sine(1632, time, strength * .13, .001, .075);
  }
}

export function sustain(hz, time, preview = false) {
  // Even two coincident peaks should stay near one mallet strike.
  sine(hz, time, .18, .025, preview ? 1.3 : undefined);
}

// Keep a short buffer of exact audio deadlines. Rendering can skip frames
// without stretching the rhythm or lighting a beat before it sounds.
export function sequence(step, draw, finish) {
  let deadline = startAudio() + .025;
  let index = 0, done = false, current;
  const queue = [];
  function schedule() {
    const clock = now();
    if (deadline < clock) deadline = clock; // Avoid a burst after a main-thread stall.
    while (!done && deadline < clock + .085) {
      const duration = step(index, deadline);
      if (!duration) {
        done = true;
        clearInterval(timer);
        return;
      }
      queue.push({ index, time: deadline, duration });
      deadline += duration;
      index++;
    }
  }
  function render() {
    const clock = now();
    while (queue.length && queue[0].time <= clock) current = queue.shift();
    if (done && clock >= deadline) return finish();
    if (current) draw(current.index, Math.min(1, (clock - current.time) / current.duration));
    animation = requestAnimationFrame(render);
  }
  timer = setInterval(schedule, 25);
  schedule();
  render();
}

export function silence() {
  clearInterval(timer);
  cancelAnimationFrame(animation);
  const time = now();
  for (const { source, gain, start } of voices) {
    if (start >= time) {
      source.stop(time);
      continue;
    }
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(time);
    else {
      const level = gain.value;
      gain.cancelScheduledValues(time);
      gain.setValueAtTime(level, time);
    }
    gain.linearRampToValueAtTime(0, time + .009);
    source.stop(time + .01);
  }
  voices.clear();
}
