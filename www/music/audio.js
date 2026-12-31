// Browsing labs and muting before the first note need no AudioContext.
let context, master, noise, stringWave;
const volume = .23;
let muted = false;
const voices = new Set();
let timer, animation, transport, unlocking, pendingStrike;
const visualTime = () => performance.now() / 1000;
const audioTime = () => context.currentTime;
const running = () => !muted && context?.state === 'running';
const unlockGrace = .35;

// A touchscreen's first pointerdown can create a suspended context.
// Browsers grant activation at the end of that touch, unlike a mouse press.
function resumeAudio(event) {
  if (muted || !context || running()) return;
  // Releasing the same held touch is still a fresh activation, even on a
  // slow device. An unrelated tap must never revive an expired strike.
  if (event && pendingStrike?.pointerId != null && pendingStrike.pointerId === event.pointerId) {
    pendingStrike.pointerId = null;
    pendingStrike.until = visualTime() + unlockGrace;
  }
  // Allow a retry on release, and let later gestures try again if the
  // browser never settles its previous resume promise.
  const now = visualTime();
  if (unlocking && now < unlocking.until && (!event || unlocking.released)) return;
  const attempt = unlocking = { released: !!event, until: now + unlockGrace };
  context.resume().then(audioStateChanged, () => {
    if (unlocking !== attempt) return;
    unlocking = null;
    transport?.sync(true);
  });
}
window.addEventListener('pointerup', resumeAudio);
window.addEventListener('pointercancel', event => {
  if (pendingStrike?.pointerId === event.pointerId) pendingStrike = null;
});

function audioStateChanged() {
  transport?.sync();
  if (context.state !== 'running') {
    // A device interruption can freeze even an already scheduled sweep.
    for (const voice of voices) {
      if (!voice.transient || voice.waiting) continue;
      voice.source.stop(audioTime());
      voices.delete(voice);
    }
    return;
  }
  unlocking = null;
  for (const voice of voices) voice.waiting = false;
  if (muted) return;
  const strike = pendingStrike;
  pendingStrike = null;
  if (strike && visualTime() <= strike.until) strike.play(audioTime());
}

// Never build a queue of sources on a frozen clock. Keep just the latest
// gesture for a brief unlock, or the current sustained string until Stop.
function whenRunning(play, { sustain = false, pointerId } = {}) {
  if (!sustain && (muted || !context)) return;
  pendingStrike = null;
  if (running()) play(audioTime());
  else pendingStrike = { play, pointerId, until: sustain ? Infinity : visualTime() + unlockGrace };
}

export function setMuted(value) {
  muted = value;
  if (muted) {
    if (pendingStrike?.until !== Infinity) pendingStrike = null;
  } else {
    if (transport || pendingStrike) startAudio();
    else resumeAudio();
    if (running() && pendingStrike) audioStateChanged();
  }
  transport?.sync();
  if (!master) return;
  const time = context.currentTime;
  const gain = master.gain;
  const current = gain.value;
  gain.cancelScheduledValues(time);
  // Disconnected or suspended graphs may never process a volume ramp.
  if (!voices.size || context.state !== 'running') {
    gain.value = muted ? 0 : volume;
    return;
  }
  gain.setValueAtTime(current, time);
  gain.linearRampToValueAtTime(muted ? 0 : volume, time + .009);
}

function initAudio() {
  let candidate;
  try {
    candidate = new AudioContext({ latencyHint: 'interactive' });
    const gain = candidate.createGain();
    gain.gain.value = volume;
    const limiter = candidate.createDynamicsCompressor();
    limiter.threshold.value = -15;
    limiter.knee.value = 8;
    limiter.ratio.value = 10;
    limiter.attack.value = .003;
    limiter.release.value = .16;
    gain.connect(limiter).connect(candidate.destination);

    const buffer = candidate.createBuffer(1, Math.ceil(.26 * candidate.sampleRate), candidate.sampleRate);
    const partials = new Float32Array([0, 1, .43, .24, .1, -.03, -.07, -.05, -.02, .02, .017]);
    const wave = candidate.createPeriodicWave(new Float32Array(partials.length), partials);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    candidate.addEventListener('statechange', audioStateChanged);
    // Publish the graph only once every instrument can use it.
    context = candidate;
    master = gain;
    noise = buffer;
    stringWave = wave;
  } catch {
    candidate?.close?.()?.catch(() => {});
  }
}

export function startAudio() {
  if (muted || !window.AudioContext) return visualTime();
  if (!context) initAudio();
  if (!context) return visualTime();
  resumeAudio();
  return running() ? audioTime() : visualTime();
}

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
  const playing = { source, gain, start: time, transient: !!decay, waiting: !running() };
  voices.add(playing);
  source.addEventListener('ended', () => {
    source.disconnect();
    filter?.disconnect();
    envelope.disconnect();
    voices.delete(playing);
  }, { once: true });
  source.start(time);
  if (decay) source.stop(time + decay + .005);
  return playing;
}

function sine(hz, time, level, attack, decay, endHz) {
  const source = context.createOscillator();
  source.frequency.setValueAtTime(hz, time);
  if (endHz) source.frequency.exponentialRampToValueAtTime(endHz, time + decay * .32);
  return voice(source, time, level, attack, decay);
}

function attack(time, hz, strength, decay, q = .9) {
  const source = context.createBufferSource();
  source.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = hz;
  filter.Q.value = q;
  return voice(source, time, strength, .001, decay, filter);
}

export function mallet(hz, time, beats = 1) {
  if (!context || muted) return [];
  // A tuned beam's first two overtones decay faster than the resonator.
  return [
    sine(hz, time, .8, .004, 1.28 * Math.sqrt(beats)),
    sine(4 * hz, time, .19, .002, .31),
    sine(9.2 * hz, time, .055, .001, .085),
    attack(time, 5.5 * hz, .125, .034),
  ];
}

// One clock and one visual timer per finger, shared by the bars and pegs.
// A fast swipe can sound all eight contacts. At capacity only the latest
// crossing waits for a slot, with no audio sources allocated for it.
const sweeps = new Map();
const previewLead = .17;
export function sweep(stroke, spacing, play, draw, advance) {
  // Try once per stroke, including when a finger starts out muted.
  if (!muted && !stroke.triedAudio) {
    stroke.triedAudio = true;
    startAudio();
  }
  const queue = sweeps.get(stroke) ?? { events: [] };
  const hit = queue.latest = { spacing, draw, advance };
  // Register every crossing at contact time, even if the preview queue is
  // full. A later timer must never revive a canceled or expired contact.
  whenRunning(time => {
    if (hit.shown) {
      // The silent preview already advanced the score. Repeat only its
      // feedback at the actual attack, even after a long held touch.
      play(time);
      draw(visualTime());
    } else if (hit.remaining) {
      // Unlock during a quick sweep. Keep the queued flash and sound
      // together in their original slot, after the earlier contacts.
      const onset = time + Math.max(0, hit.remaining());
      hit.remaining = countdown(audioTime, time, onset);
      play(onset);
    } else {
      hit.play = play;
    }
  }, stroke);
  if (queue.timer && queue.events[0].remaining() > 0) {
    schedulePreview(stroke, queue);
    return;
  }
  clearTimeout(queue.timer);
  sweeps.set(stroke, queue);
  showDue(stroke);
}

function countdown(source, time, onset) {
  const visualOnset = source === visualTime ? onset : visualTime() + (onset - time);
  return () => source === audioTime && running() ? onset - audioTime() : visualOnset - visualTime();
}

function schedulePreview(stroke, queue) {
  const source = running() ? audioTime : visualTime;
  const time = source();
  // Carry any queued flashes across a mute or unlock boundary.
  if (stroke.clock && stroke.clock !== source) stroke.next += time - stroke.clock();
  const onset = Math.max(time, stroke.next ?? time);
  stroke.clock = source;
  if (onset - time > previewLead) return;
  const hit = queue.latest;
  queue.latest = null;
  if (running()) hit.play?.(onset);
  stroke.next = onset + hit.spacing;
  hit.remaining = countdown(source, time, onset);
  queue.events.push(hit);
}

function showDue(stroke) {
  const queue = sweeps.get(stroke);
  if (queue.latest) schedulePreview(stroke, queue);
  while (queue.events.length) {
    const hit = queue.events[0];
    const delay = hit.remaining();
    if (delay > 0) {
      queue.timer = setTimeout(() => showDue(stroke), Math.ceil(delay * 1000));
      return;
    }
    queue.events.shift();
    hit.shown = true;
    hit.draw(visualTime() + delay);
    hit.advance?.();
  }
  sweeps.delete(stroke);
}

export function percussion(track, time, strength = 1) {
  if (!context || muted) return [];
  if (track === 'drum') return [
    attack(time, 850, strength * .48, .09),
    sine(176, time, strength, .002, .51, 61),
    sine(420, time, strength * .28, .001, .078, 212),
  ];
  if (track === 'snare') return [
    attack(time, 3900, strength * .85, .23, .55),
    sine(283, time, strength * .46, .001, .17, 184),
    sine(343, time, strength * .22, .001, .11),
  ];
  if (track === 'block') return [
    attack(time, 2600, strength * .36, .055),
    sine(972, time, strength * .5, .0015, .18, 864),
    sine(1632, time, strength * .16, .001, .089),
  ];
  return [[1318,.29,1.46],[2678,.14,.88],[3733,.074,.53],[5172,.04,.17]]
    .map(([hz, level, decay]) => sine(hz, time, strength * level, .002, decay));
}

// A pluck starts bright. A falling low-pass cutoff damps the high partials
// faster than the fundamental. A sustained comparison holds a quiet tail.
function sustain(hz, time, preview) {
  const source = context.createOscillator();
  source.setPeriodicWave(stringWave);
  source.frequency.value = hz;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = -.7;
  filter.frequency.setValueAtTime(Math.min(hz * 11, 15000), time);
  filter.frequency.exponentialRampToValueAtTime(1.65 * hz, time + .54);
  const { gain } = voice(source, time, .52, .004, preview ? 2.1 : undefined, filter);
  if (!preview) gain.exponentialRampToValueAtTime(.24, time + .32);
}

export function strings(first, second, preview, pointerId) {
  silence();
  startAudio();
  whenRunning(time => {
    sustain(first, time, preview);
    if (second) sustain(second, time, preview);
  }, preview ? { pointerId } : { sustain: true });
}

// Each look-ahead event owns its musical snapshot and the sources that
// will play it. Edits affect only future events, even if a frame is late.
export function sequence(step, draw, finish) {
  startAudio();
  // Keep the first onset on the audio clock during a normal short unlock.
  // After rejection, timeout or a later interruption, advance visually until
  // audio is actually running again. Only future beats are then rescheduled.
  let waitUntil = !muted && context && !running() ? visualTime() + unlockGrace : 0;
  const clock = () => running() || visualTime() < waitUntil ? audioTime : visualTime;
  let readClock = clock();
  let deadline = readClock() + .025;
  let index = 0, done = false, current;
  const queue = [];

  function cancel(event) {
    for (const voice of event.voices) {
      voice.source.stop(audioTime());
      voices.delete(voice);
    }
    event.voices = [];
  }

  function sync(failed = false) {
    if (failed || muted || running()) waitUntil = 0;
    const next = clock();
    if (next === readClock) return;
    const offset = next() - readClock();
    readClock = next;
    deadline += offset;
    if (current) current.time += offset;
    for (const event of queue) {
      cancel(event);
      event.time += offset;
      if (next === audioTime && event.time > next()) event.voices = event.play(event.time);
    }
  }

  function schedule() {
    sync();
    const now = readClock();
    if (deadline < now) deadline = now; // Avoid a burst after a main-thread stall.
    while (!done && deadline < now + .085) {
      const data = step(index);
      if (!data) {
        done = true;
        clearInterval(timer);
        return;
      }
      const event = { ...data, index, time: deadline, voices: [] };
      if (readClock === audioTime) event.voices = event.play(deadline);
      queue.push(event);
      deadline += event.duration;
      index++;
    }
  }

  function render() {
    sync();
    const now = readClock();
    while (queue.length && queue[0].time <= now) {
      current = queue.shift();
    }
    if (done && now >= deadline) {
      transport = null;
      return finish();
    }
    // Run the next transport tick before the stage's next animation frame.
    animation = requestAnimationFrame(render);
    if (current) {
      const elapsed = now - current.time;
      draw(current, Math.min(1, elapsed / current.duration), visualTime() - elapsed);
    }
  }

  schedule();
  transport = { sync };
  if (!done) timer = setInterval(schedule, 25);
  animation = requestAnimationFrame(render);
  return beat => {
    sync();
    for (const event of queue) {
      if (event.beat !== beat || event.time <= readClock()) continue;
      cancel(event);
      const { tracks, play } = step(event.index);
      Object.assign(event, { tracks, play });
      if (readClock === audioTime) event.voices = play(event.time);
    }
  };
}

export function silence() {
  pendingStrike = transport = null;
  for (const { timer } of sweeps.values()) clearTimeout(timer);
  sweeps.clear();
  clearInterval(timer);
  cancelAnimationFrame(animation);
  if (!context) return;
  const time = audioTime();
  for (const { source, gain, start } of voices) {
    if (start >= time || context.state !== 'running') {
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
