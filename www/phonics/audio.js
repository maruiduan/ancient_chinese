// Each impact has a short attack and an independently decaying resonance.
// Keep the mechanical sounds separate from speech so a replay can interrupt it.
let context, pending;
export async function unlock() {
  // WebKit can start suspended even during a trusted tap. Keep only this
  // gesture's impacts while resume settles, never a backlog of older taps.
  let impacts;
  pending = null;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio && (!context || context.state === 'closed')) context = new Audio();
    if (context?.state === 'suspended' || context?.state === 'interrupted') {
      impacts = new Set();
      pending = impacts;
      await context.resume();
      if (pending === impacts && context.state === 'running' && !window.document?.hidden) impacts.forEach(effect);
    }
  } catch { /* Audio can be disabled by the host web view. */ }
  finally { if (pending === impacts) pending = null; }
}

function tone(hz, end, length, gain, delay = 0, shape = 'sine') {
  const t = context.currentTime + delay;
  const osc = context.createOscillator(), envelope = context.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(hz, t);
  osc.frequency.exponentialRampToValueAtTime(end, t + length * .65);
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(gain, t + .003);
  envelope.gain.exponentialRampToValueAtTime(.0001, t + length);
  osc.connect(envelope).connect(context.destination);
  osc.start(t);
  osc.stop(t + length + .01);
}

export function effect(kind) {
  if (context?.state !== 'running') {
    pending?.add(kind);
    return;
  }
  try {
    if (kind === 'click') {
      tone(2240, 1350, .038, .052, 0, 'triangle');
      tone(685, 425, .064, .075);
      tone(3110, 3080, .09, .019, .01);
    } else if (kind === 'wood') {
      tone(440, 175, .096, .11, 0, 'triangle');
      tone(1370, 530, .049, .044);
    } else if (kind === 'spring') {
      tone(232, 635, .155, .049, 0, 'triangle');
      tone(545, 380, .11, .025, .09);
    } else if (kind === 'arc') {
      for (let i = 0; i < 5; i++) tone(760 + 220 * i, 1180 + 330 * i, .21, .024, i * .036);
    } else {
      tone(940, 140, .08, .105, 0, 'triangle');
      tone(3650, 1630, .052, .043);
      tone(655, 655, .28, .048, .023);
      tone(1317, 1317, .38, .029, .039);
    }
  } catch { /* A closed context should never break a gesture. */ }
}

export function hush() {
  globalThis.LuccaVoice?.stopReading();
  try { window.speechSynthesis?.cancel(); } catch { /* Speech provider is optional. */ }
}

export function speak(word, slow = false, native = false) {
  hush();
  if (!native && globalThis.LuccaVoice?.play(word, 'en', {
    rate: slow ? .66 : 1, fallback: () => speak(word, slow, true),
  })) return;
  try {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const speech = new window.SpeechSynthesisUtterance(word);
    speech.lang = 'en-US';
    speech.rate = slow ? .55 : .88;
    let voices = [];
    try { voices = synth.getVoices?.() || []; } catch { /* Let the provider choose by language. */ }
    const american = voices.filter(v => /^en[-_]US$/i.test(v.lang));
    const voice = american.find(v => v.localService) || american[0];
    if (voice) speech.voice = voice;
    synth.speak(speech);
  } catch { /* Some embedded browsers expose speech without a provider. */ }
}
