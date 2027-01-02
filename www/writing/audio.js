let context, output, enabled = true;

export function setSound(on) {
  enabled = on;
  if (output) output.gain.value = on ? 1 : 0;
}

// Call from a gesture so mobile browsers can resume the audio context.
export function unlockSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!enabled || !Audio) return;
  try {
    if (!context) {
      context = new Audio();
      output = context.createGain();
      output.connect(context.destination);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
  } catch { /* Practice also works with device audio disabled. */ }
}

export function chime(complete) {
  if (!enabled || !output) return;
  const now = context.currentTime;
  function ring(hz, delay, duration) {
    const source = context.createOscillator(), gain = context.createGain();
    const start = now + delay;
    source.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.075, start + .009);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    source.connect(gain).connect(output);
    source.start(start);
    source.stop(start + duration);
  }
  ring(784, 0, .38);
  if (complete) ring(1175, .11, .68);
}

// The shared recordings use numeric tone keys, including nv3 for nǚ.
function recording(pinyin) {
  const marks = '\u0304\u0301\u030c\u0300';
  const syllable = pinyin.normalize('NFD').replace('u\u0308', 'v');
  const tone = [...syllable].find(c => marks.includes(c));
  if (!tone) return '';
  const key = syllable.replace(tone, '') + (marks.indexOf(tone) + 1);
  return window.LuccaPinyinAudio?.url(key);
}

let clip, cancelLine;

export function stopSpeech() {
  globalThis.LuccaVoice?.stopReading();
  clip?.pause();
  clip = null;
  cancelLine?.();
}
globalThis.addEventListener?.('lucca:guide', stopSpeech);

async function playClip(url) {
  if (!url || !window.Audio) return false;
  const sample = clip = new Audio(url);
  try {
    await sample.play();
    return true;
  } catch {
    return clip !== sample; // Interrupted by a new selection.
  }
}

// Resolve false only when the caller needs to display a no-audio hint.
export async function speak(text, pinyin = '') {
  stopSpeech();
  globalThis.LuccaVoice?.stopGuide();
  const url = recording(pinyin);
  if (url && await playClip(url)) return true;
  if (globalThis.LuccaVoice?.has(text, 'zh')) {
    return new Promise(resolve => {
      LuccaVoice.play(text, 'zh', {
        done: ok => { if (ok !== false) resolve(true); },
        fallback: () => resolve(synthesize(text)),
      });
    });
  }
  return synthesize(text);
}

function synthesize(text) {
  const synth = window.speechSynthesis;
  const voices = synth?.getVoices?.();
  const voice = voices?.find(v => /^zh[-_]CN$/i.test(v.lang)) ||
    voices?.find(v => /^(cmn|zh)([-_]Hans)?([-_](CN|SG|TW))?$/i.test(v.lang));
  if (!synth || !window.SpeechSynthesisUtterance || (voices && !voice)) return false;

  return new Promise(resolve => {
    const line = new SpeechSynthesisUtterance(text);
    line.lang = 'zh-CN';
    if (voice) line.voice = voice;
    line.rate = .85;
    // Some speech engines stay silent without dispatching an error.
    const timer = setTimeout(() => finish(false), 1800);
    function finish(ok) {
      clearTimeout(timer);
      line.onend = line.onerror = null;
      cancelLine = null;
      if (!ok) synth.cancel();
      resolve(ok);
    }
    cancelLine = () => { finish(true); synth.cancel(); };
    line.onstart = () => clearTimeout(timer);
    line.onend = () => finish(true);
    line.onerror = () => finish(false);
    try { synth.speak(line); } catch { finish(false); }
  });
}
