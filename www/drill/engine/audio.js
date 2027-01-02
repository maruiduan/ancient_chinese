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
  globalThis.LuccaVoice?.stopReading();
  if (clip) clip.pause();
  clip = null;
  window.speechSynthesis?.cancel();
}
globalThis.addEventListener?.('lucca:guide', silence);

export function speak(item, lang, unavailable) {
  silence();
  globalThis.LuccaVoice?.stopGuide();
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
  if (!item.prompt.audio) {
    if (!globalThis.LuccaVoice?.play(item.prompt.speech || item.prompt.text, lang, {
      fallback: synthesize,
    })) synthesize();
    return;
  }
  clip = new Audio(item.prompt.audio);
  clip.play().catch(synthesize);
}

// A soft glass ping per star. Leave wrong answers quiet for the spoken correction.
export function chime(stars = 1) {
  if (context?.state !== 'running' || document.hidden) return;
  for (let i = 0; i < stars; i++) {
    const t = context.currentTime + i * .085;
    const osc = context.createOscillator(), gain = context.createGain();
    osc.frequency.value = [740, 925, 1110][i];
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.058, t + .014);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .42);
    osc.connect(gain).connect(context.destination);
    osc.start(t);
    osc.stop(t + .43);
  }
}
