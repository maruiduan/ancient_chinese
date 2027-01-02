// Create the context only during a gesture. Voice availability varies by device.
let ctx, output, muted = false;
const speech = window.speechSynthesis;
export function silence() {
  globalThis.LuccaVoice?.stopReading();
  speech?.cancel();
}
export function setMuted(value) {
  muted = value;
  if (muted) silence();
  if (output) output.gain.value = muted ? 0 : 1;
}
export function speak(text) {
  if (muted) return;
  silence();
  if (!globalThis.LuccaVoice?.play(text, document.documentElement.lang, {
    fallback: () => synthesize(text),
  })) synthesize(text);
}
function synthesize(text) {
  if (!speech || !window.SpeechSynthesisUtterance) return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = document.documentElement.lang === 'en' ? 'en-US' : 'zh-CN';
  line.rate = .91;
  line.pitch = 1.08;
  speech.speak(line);
}
export function sound(kind = 'tap') {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || muted) return;
  if (!ctx) {
    ctx = new Audio();
    output = ctx.createGain();
    output.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const now = ctx.currentTime;
  function hit(hz, end, length, volume, delay = 0, wave = 'sine') {
    const source = ctx.createOscillator(), gain = ctx.createGain(), start = now + delay;
    source.type = wave;
    source.frequency.setValueAtTime(hz, start);
    source.frequency.exponentialRampToValueAtTime(end, start + length * .65);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + .005);
    gain.gain.exponentialRampToValueAtTime(.0001, start + length);
    source.connect(gain).connect(output);
    source.start(start);
    source.stop(start + length);
  }
  if (kind === 'boing') {
    hit(360, 127, .26, .12, 0, 'triangle');
    hit(145, 250, .24, .06, .1);
  } else if (kind === 'pulse') {
    hit(150, 300, .64, .075);
    hit(300, 600, .58, .05, .1);
    hit(604, 920, .4, .036, .21);
  } else if (kind === 'win') {
    [523, 659, 784, 1047, 1568].forEach((hz, i) => hit(hz, hz, .75, .08, i * .098));
  } else if (kind === 'snap' || kind === 'lock') {
    hit(1100, 320, .055, .12);
    [784, 1175].forEach((hz, i) => hit(hz, hz, .45, .072, i * .065));
    if (kind === 'lock') hit(1568, 1568, .43, .05, .14);
  } else {
    hit(540, 186, .095, .115, 0, 'triangle');
    hit(1280, 800, .055, .038);
    if (kind === 'pop') hit(310, 990, .17, .09, .035);
  }
}
