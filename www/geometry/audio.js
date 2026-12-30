// Short, damped resonances. Unlock only from a real gesture and share the
// context across benches (including when the language changes).
let audio, pending, lastTick = -1;
function unlock(event) {
  if (!event.isTrusted || audio?.state === 'running') return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    // Touch activation can arrive on pointerup. Deliver just the latest
    // impact if the audio device takes a moment to start.
    audio.resume().then(() => {
      if (!pending || audio.state!=='running') return;
      const { kind, time } = pending;
      pending = null;
      if (performance.now()-time<500) sound(kind);
    }).catch(() => {});
  } catch { /* Audio may be disabled by the browser. */ }
}
for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) document.addEventListener(type, unlock, true);

export function sound(kind) {
  if (!audio) return;
  if (audio.state !== 'running') {
    pending = { kind, time:performance.now() };
    return;
  }
  pending = null;
  const now = audio.currentTime;
  function strike(hz, level, decay, type = 'sine', shift = 1, delay = 0) {
    const source = audio.createOscillator(), gain = audio.createGain(), at = now + delay;
    source.type = type;
    source.frequency.setValueAtTime(hz, at);
    source.frequency.exponentialRampToValueAtTime(hz * shift, at + decay * .33);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + .003);
    gain.gain.exponentialRampToValueAtTime(.0001, at + decay);
    source.connect(gain).connect(audio.destination);
    source.start(at);
    source.stop(at + decay);
  }
  try {
    switch (kind) {
      case 'pluck':
        strike(355, .075, .29, 'triangle', .74);
        strike(720, .035, .18, 'sine', .77);
        strike(2080, .022, .07);
        break;
      case 'tick':
        if (now - lastTick < .052) break;
        lastTick = now;
        strike(1010, .035, .054, 'triangle', .53);
        strike(2450, .012, .033);
        break;
      case 'snap':
        strike(1470, .04, .14);
        strike(340, .06, .092, 'triangle', .65);
        break;
      case 'chime':
        for (const [i, f] of [785, 1177, 1571].entries()) strike(f, .05 / (i+1), .85, 'sine', 1, .08);
        break;
      default:
        strike(380, .095, .15, 'triangle', .57);
        strike(930, .055, .08, 'sine', .74);
        strike(160, .07, .19);
    }
  } catch { /* A suspended or interrupted audio device must never stop a drag. */ }
}
