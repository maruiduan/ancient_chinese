// Short resonances plus a filtered impact. No samples or audio work at boot.
let audio, bus, noise;
const sources = new Set();
let enabled = true;
try { enabled = localStorage.getItem('cs-sound') !== 'off'; } catch {}

export function audible() { return enabled; }
export function toggleSound() {
  enabled = !enabled;
  try { localStorage.setItem('cs-sound', enabled ? 'on' : 'off'); } catch {}
  if (bus) bus.gain.setTargetAtTime(enabled ? .65 : 0, audio.currentTime, .006);
  if (enabled) {
    unlock();
    play('click');
  } else silence();
}

export function silence() {
  for (const source of sources) source.stop();
  sources.clear();
}

export function closeAudio() {
  if (!audio) return;
  silence();
  bus.disconnect();
  audio.close().catch(() => {});
  audio = bus = noise = null;
}

export function unlock(event) {
  // Touch activation arrives on pointerup. A synthetic click or a timer
  // must never create a context or queue sounds for the next interaction.
  if (!enabled || event?.isTrusted === false || navigator.userActivation?.isActive === false) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  if (!audio) {
    try { audio = new Context(); } catch { return; }
    bus = audio.createGain();
    bus.gain.value = .65;
    bus.connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate * .15, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume().catch(() => {});
}

export function play(effect, delay = 0) {
  if (!audio || !enabled) return;
  const time = audio.currentTime + delay;

  function strike(hz, end, duration, level, offset = 0, type = 'sine') {
    const at = time + offset;
    const envelope = audio.createGain();
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(level, at + .003);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    envelope.connect(bus);
    const hiss = type === 'noise';
    const source = hiss ? audio.createBufferSource() : audio.createOscillator();
    const filter = hiss ? audio.createBiquadFilter() : source;
    if (hiss) {
      source.buffer = noise;
      source.connect(filter);
      filter.type = 'bandpass';
    } else source.type = type;
    filter.frequency.setValueAtTime(hz, at);
    filter.frequency.exponentialRampToValueAtTime(end, at + duration);
    filter.connect(envelope);
    sources.add(source);
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
      if (hiss) filter.disconnect();
      envelope.disconnect();
    };
    source.start(at);
    source.stop(at + duration);
  }
  switch (effect) {
    case 'toggle':
      strike(3200, 1350, .045, .32, 0, 'noise');
      strike(860, 480, .06, .17, .004, 'triangle');
      strike(1900, 1740, .11, .08, .042);
      strike(420, 190, .07, .16, .043);
      break;
    case 'wood': {
      const pitch = 550 + Math.random() * 120;
      strike(2200, 1200, .04, .21, 0, 'noise');
      strike(pitch, pitch * .86, .105, .31);
      strike(pitch * 2.4, pitch * 2, .07, .11);
      break;
    }
    case 'feed':
      strike(3600, 1500, .085, .25, 0, 'noise');
      strike(1300, 980, .045, .16);
      strike(700, 330, .075, .17, .06, 'triangle');
      break;
    case 'stamp':
      strike(255, 55, .17, .44);
      strike(1750, 250, .095, .33, 0, 'noise');
      strike(630, 530, .055, .11, .07);
      break;
    case 'door':
      for (let i = 0; i < 9; i++) strike(275 + i * 25, 235 + i * 30, .068, .07, i * .024, 'triangle');
      strike(840, 320, .09, .16, .235, 'noise');
      strike(1047, 1047, .4, .077, .28);
      break;
    case 'win':
      for (const [i, hz] of [523, 659, 784, 1047].entries()) {
        strike(hz, hz, .83, .14, i * .048);
        strike(2 * hz, 2 * hz, .44, .05, i * .048);
      }
      break;
    default:
      strike(1250, 640, .05, .14, 0, 'triangle');
      strike(2900, 1500, .045, .15, 0, 'noise');
  }
}
