// Keep one voice. Obsolete play() failures must never start a second prompt.
let context, clip, sequence = 0;
export function unlock() {
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume().catch(() => {});
  } catch { /* Sound is optional. */ }
}

export function silence() {
  sequence++;
  if (clip) clip.pause();
  clip = null;
  window.speechSynthesis?.cancel();
}

export function speak(item, lang, unavailable) {
  silence();
  const current = sequence;
  const fail = () => { if (current === sequence) unavailable?.(); };
  function synthesize() {
    if (current !== sequence) return;
    try {
      const voice = new SpeechSynthesisUtterance(item.prompt.speech || item.prompt.text);
      voice.lang = lang;
      voice.rate = .9;
      voice.onerror = fail;
      window.speechSynthesis.speak(voice);
    } catch { fail(); }
  }
  if (!item.prompt.audio) return synthesize();
  clip = new Audio(item.prompt.audio);
  clip.play().catch(synthesize);
}

export function effect(correct, combo) {
  if (context?.state !== 'running' || document.hidden) return;
  const t = context.currentTime;
  const osc = context.createOscillator(), gain = context.createGain();
  osc.type = correct ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(correct ? 560 + Math.min(combo, 8) * 28 : 235, t);
  osc.frequency.exponentialRampToValueAtTime(correct ? 1200 : 160, t + .11);
  gain.gain.setValueAtTime(.001, t);
  gain.gain.exponentialRampToValueAtTime(.105, t + .009);
  gain.gain.exponentialRampToValueAtTime(.0001, t + .19);
  osc.connect(gain).connect(context.destination);
  osc.start(t);
  osc.stop(t + .2);
}
