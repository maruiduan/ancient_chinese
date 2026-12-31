import { unlock as unlockEffects, effect as impact } from '../phonics/audio.js';
import { clips } from './speech/index.js';

let muted = false, context, cancel, request = 0;
const banks = new Map();
export function setMuted(value) { muted = value; }
export function effect(kind) { if (!muted) impact(kind); }

// Resume on the original tap, before any async voice selection or MP3 fetch.
function prepare() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!context || context.state === 'closed') context = new AudioContext();
    if (context.state !== 'running') context.resume().catch(() => {});
    return context;
  } catch { return null; }
}
export function unlock() {
  prepare();
  return unlockEffects();
}

// A single soft bell with a short, bright overtone. Keep speech independent.
export function starChime() {
  if (muted || context?.state !== 'running') return;
  const t = context.currentTime;
  for (const [hz, volume, duration] of [[784, .055, .48], [1580, .018, .24], [2790, .006, .11]]) {
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    tone.connect(gain).connect(context.destination);
    tone.start(t);
    tone.stop(t + duration);
  }
}

export function stop() {
  ++request;
  cancel?.();
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}

// Each new tap supersedes even a pending fetch. Canceled requests settle their
// promises, but may neither start another voice nor trigger a stale fallback.
function play(token, setup, timeout) {
  if (token !== request) return Promise.resolve(false);
  return new Promise(resolve => {
    let cleanup, timer, done = false;
    function finish(ok) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancel = null;
      cleanup?.();
      resolve(ok);
    }
    cancel = () => finish(false);
    const deadline = ms => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(false), ms);
    };
    deadline(timeout);
    try { cleanup = setup(() => finish(true), () => finish(false), deadline); }
    catch { finish(false); }
  });
}

function recorded(token, url) {
  return play(token, (ended, failed) => {
    const audio = new Audio(url);
    audio.onended = ended;
    audio.onerror = failed;
    audio.play()?.catch(failed);
    return () => {
      audio.onended = audio.onerror = null;
      audio.pause();
    };
  }, 4500);
}

function speak(token, text, language) {
  return play(token, (ended, failed, deadline) => {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = .87;
    const installed = synth.getVoices?.() || [];
    const voices = installed.filter(v =>
      v.lang.replace('_', '-').toLowerCase() === language.toLowerCase());
    if (installed.length && !voices.length) return failed();
    if (voices.length) utterance.voice = voices.find(v => v.localService) || voices[0];
    utterance.onstart = () => deadline(10000);
    utterance.onend = ended;
    utterance.onerror = failed;
    if (synth.paused) synth.resume();
    synth.speak(utterance);
    return () => {
      utterance.onstart = utterance.onerror = utterance.onend = null;
      try { synth.cancel(); } catch { /* Optional platform speech provider. */ }
    };
  }, 2000);
}

// Keep only two short decoded banks. A browser without an English voice
// downloads the words it needs, with the same context as the spoken cue.
function bank(file, ctx) {
  if (!banks.has(file)) {
    if (banks.size >= 2) banks.delete(banks.keys().next().value);
    const loading = fetch(new URL('./speech/' + file, import.meta.url))
      .then(res => res.arrayBuffer()).then(data => ctx.decodeAudioData(data));
    banks.set(file, loading);
    loading.catch(() => { if (banks.get(file) === loading) banks.delete(file); });
  }
  return banks.get(file);
}

function local(token, key) {
  const clip = clips[key];
  if (!clip || token !== request) return false;
  const [file, offset, duration] = clip;
  return play(token, (ended, failed, deadline) => {
    const ctx = prepare();
    let source, closed = false;
    bank(file, ctx).then(buffer => {
      if (closed || token !== request) return;
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = ended;
      source.start(0, offset / 1000, duration / 1000);
      deadline(duration + 1000);
    }).catch(failed);
    return () => {
      closed = true;
      if (source) {
        source.onended = null;
        source.stop();
        source.disconnect();
      }
    };
  }, 4500);
}

export async function say(item) {
  stop();
  if (!item || item.transfer === 'pseudo') return false;
  const token = request;
  const text = typeof item === 'string' ? item : item.audioText || item.word;
  const mandarin = item.audioKey || item.group?.startsWith('py-');
  const url = item.audioKey && window.LuccaPinyinAudio?.url(item.audioKey);
  let ok = url ? await recorded(token, url) : false;
  if (text && !ok && token === request) {
    ok = await speak(token, text, mandarin ? 'zh-CN' : 'en-US');
    if (!ok && !mandarin) ok = await local(token, text);
  }
  return token === request ? ok : null;
}

const vowels = { a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɑ', u: 'ʌ' };
const consonants = { c: 'k', j: 'dʒ', y: 'j' };

// Non-target tiles in the current demonstration set. Adjacent letters that
// share a sound repeat the same cue. Silence or variable vowels replay the
// word rather than assigning an extra sound to that position.
const exceptions = {
  phone: { 2: 'oʊ' }, photo: { 2: 'oʊ', 4: 'oʊ' }, dolphin: { 1: '', 5: 'ɪ' },
  song: { 1: '' }, moth: { 1: '' }, frog: { 2: '' }, who: { 2: 'u' }, whole: { 2: 'oʊ' },
  city: { 3: 'i' }, cycle: { 1: 'aɪ', 3: 'əl', 4: 'əl' },
  giant: { 1: 'aɪ', 2: 'ə' }, gym: { 1: 'ɪ' },
  book: { 1: 'ʊ', 2: 'ʊ' }, beach: { 1: 'i', 2: 'i' }, page: { 1: 'eɪ' },
  large: { 1: 'ɑr', 2: 'ɑr' }, sauce: { 3: 's' }, table: { 1: 'eɪ' }, pale: { 1: 'eɪ' },
  played: { 2: 'eɪ', 3: 'eɪ' }, wanted: { 1: '' }, dogs: { 1: '' },
  two: { 1: '' }, the: { 0: 'ð', 1: 'ð' }, of: { 0: '' }, was: { 1: '' },
};

function phone(text, index, rule, example, active) {
  const { focus, word, baseSound, sound } = example;
  const start = word.indexOf(focus);
  if (text === word || text === example.base) return;
  if (text === 'e' && word.endsWith('e') && index === word.length - 1 &&
      (focus === 've' || index >= start + focus.length) && word !== 'cycle') return;
  if (index >= start && index < start + focus.length && rule.group !== 'blend') {
    return (!active && baseSound || sound).replaceAll('ː', '').replace('ɹ', 'r').replace('ɡ', 'g');
  }
  const special = exceptions[word]?.[index];
  if (special != null) return special && '/' + special + '/';
  const pair = word.slice(Math.max(index - 1, 0), index + 2);
  if (pair.includes('sh')) return '/ʃ/';
  if (pair.includes('ch')) return '/tʃ/';
  return '/' + (vowels[text] || consonants[text] || text) + '/';
}

export async function soundOf(text, index, rule, example, active) {
  if (rule.group.startsWith('py-')) return say(example);
  stop();
  const token = request;
  const key = phone(text, index, rule, example, active);
  if (await local(token, key)) return true;
  // For a silent or ambiguous letter, play the whole word in context.
  if (token !== request) return false;
  return say(example.base && !active ? example.base : example);
}
