import { t, narration } from './i18n.js';
import { $, button } from './ui.js';

let context, master, noise, engine, speech, muted = false;
const AudioEngine = window.AudioContext || window.webkitAudioContext;

// Unlock sound only on a gesture. All effects share one gain control.
export function unlock() {
  if (!AudioEngine || muted) return;
  if (!context) {
    try {
      context = new AudioEngine();
      master = context.createGain();
      master.connect(context.destination);
      noise = context.createBuffer(1,context.sampleRate,context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1;
    } catch {
      context = master = noise = null;
      return;
    }
  }
  // On iOS, Safari can leave the context in the 'interrupted' state.
  try {
    if (context.state !== 'running') context.resume()?.catch?.(() => {});
  } catch { /* Retry on the next gesture. */ }
}

function hiss(frequency) {
  const source = context.createBufferSource(), filter = context.createBiquadFilter();
  source.buffer = noise;
  filter.frequency.value = frequency;
  source.connect(filter).connect(master);
  return source;
}

export function rumble(on) {
  try {
    if (!on || muted || document.hidden) {
      engine?.stop();
      engine = null;
    } else if (context && !engine) {
      engine = hiss(290);
      engine.loop = true;
      engine.start();
    }
  } catch {
    engine = null;
  }
}

export function effect(kind) {
  if (muted || !context || document.hidden) return;
  try {
    const now = context.currentTime;
    if (kind === 'pop') {
      const burst = hiss(2500);
      burst.start();
      burst.stop(now+.075);
    }
    const tones = { pop:[155], snap:[540], ping:[920,1380], boost:[460,690,1150], brake:[600,400] };
    tones[kind].forEach((hz,i) => {
      const tone = context.createOscillator(), env = context.createGain();
      const start = now+.085*i, end = start+(kind === 'snap' ? .09 : .42);
      tone.frequency.value = hz;
      if (kind === 'pop') tone.frequency.exponentialRampToValueAtTime(35,end);
      env.gain.setValueAtTime(0,start);
      env.gain.linearRampToValueAtTime(.095,start+.01);
      env.gain.exponentialRampToValueAtTime(.0001,end);
      tone.connect(env).connect(master);
      tone.start(start);
      tone.stop(end);
    });
  } catch { /* A closed audio context can no longer play effects. */ }
}

function clearSpeech() {
  speech = null;
  $('#listen')?.setAttribute('aria-pressed', 'false');
}

globalThis.addEventListener?.('lucca:guide', cancelSpeech);
function cancelSpeech() {
  globalThis.LuccaVoice?.stopReading();
  if (speech) {
    try { window.speechSynthesis.cancel(); } catch { /* Still clear the control. */ }
  }
  clearSpeech();
}

export function silence() {
  rumble(false);
  cancelSpeech();
}

export function audioControls(id) {
  const voice = button('listen',t('听讲解','Listen'),() => {
    if (speech) return cancelSpeech();
    const text = t(...narration[id]);
    speech = voice;
    voice.setAttribute('aria-pressed','true');
    if (!globalThis.LuccaVoice?.play(text, t('zh','en'), {
      done: clearSpeech, fallback: synthesize,
    })) synthesize();
  },'listen');
  function synthesize() {
    try {
      const line = new SpeechSynthesisUtterance(t(...narration[id]));
      line.lang = t('zh-CN','en-US');
      line.rate = .91;
      line.onend = line.onerror = () => {
        if (line === speech) clearSpeech();
      };
      speech = line;
      voice.setAttribute('aria-pressed','true');
      window.speechSynthesis.speak(line);
    } catch {
      clearSpeech();
    }
  }
  voice.setAttribute('aria-pressed','false');
  try {
    voice.disabled = !globalThis.LuccaVoice && (!window.speechSynthesis || !window.SpeechSynthesisUtterance);
  } catch {
    voice.disabled = true;
  }
  if (voice.disabled) voice.title = t(...narration[id]);
  const sound = button('sound','',() => {
    muted = !muted;
    unlock();
    try {
      if (master) master.gain.value = muted ? 0 : 1;
    } catch { /* Keep the mute control usable if the context closes. */ }
    if (muted) rumble(false);
    else effect('snap');
    sync();
  },null,'icon-only');
  function sync() {
    sound.show(t('音效','Sound'),muted ? 'mute' : 'sound');
    sound.setAttribute('aria-pressed',!muted);
  }
  sync();
  sound.disabled = !AudioEngine;
  $('#audio').append(voice,sound);
}
