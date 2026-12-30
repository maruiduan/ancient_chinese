import { muted, save } from './i18n.js';

let context, output, noise;
let off = muted();
export function mute(value = off) {
  off = value;
  if (output) output.gain.value = off ? 0 : 1;
  const button = document.querySelector('#mute');
  button.setAttribute('aria-pressed', off);
  button.querySelector('use').setAttribute('href', off ? '#quiet' : '#sound');
  save('engineering-muted', off);
}

// Unlock once on a real gesture. A shared, filtered noise sample adds texture to the impacts.
export function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || off) return;
  if (!context) {
    context = new Audio();
    output = context.createGain();
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate / 3, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
}
export function sound(kind = 'tap', speed = 1) {
  if (!context || off) return;
  const now = context.currentTime;
  function knock(frequency, end, length, strength, delay = 0, noisy = false) {
    const time = now + delay;
    const volume = context.createGain();
    volume.gain.setValueAtTime(0, time);
    volume.gain.linearRampToValueAtTime(strength, time + .003);
    volume.gain.exponentialRampToValueAtTime(.0001, time + length);
    volume.connect(output);
    const source = noisy ? context.createBufferSource() : context.createOscillator();
    const tone = noisy ? context.createBiquadFilter() : source;
    if (noisy) {
      source.buffer = noise;
      tone.type = 'bandpass';
      source.connect(tone);
    }
    tone.frequency.setValueAtTime(frequency, time);
    tone.frequency.exponentialRampToValueAtTime(end, time + length * .6);
    tone.connect(volume);
    source.start(time);
    source.stop(time + length);
  }
  switch (kind) {
    case 'gear':
      knock(650 + Math.random() * 100, 340, .046, .052);
      knock(2300, 740, .038, .1, 0, true);
      break;
    case 'chug':
      knock(115 + speed * 40, 45, .22, .18);
      knock(610, 150, .23, .32, 0, true);
      knock(960, 300, .12, .16, .09, true);
      break;
    case 'thud':
      knock(162, 43, .32, .25);
      knock(980, 120, .26, .28, 0, true);
      break;
    case 'clatter':
      for (let i = 0; i < 7; i++) {
        const hz = 350 + Math.random() * 640;
        knock(hz, hz * .54, .1, .08, i * .063);
        knock(1800, 640, .08, .2, i * .063, true);
      }
      break;
    case 'release':
      knock(165, 65, .13, .15);
      knock(400, 2400, .27, .24, 0, true);
      break;
    default:
      knock(480, 220, .088, .1);
      knock(1200, 700, .05, .04);
  }
}
