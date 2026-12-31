import { grooves, fraction, stepTime } from './music-core.js';
import { $, all, t, reduced, press, svg, glide, playButton } from './ui.js';
import { percussion, sequence, silence, sweep } from './audio.js';
import { mount, present, release, wake } from './stage3d.js';
import { tracks, drumWheel, largePegs } from './drum-wheel.js';

const names = {
  drum: ['大鼓', 'Kick'], snare: ['军鼓', 'Snare'], block: ['木鱼', 'Woodblock'], chime: ['铜铃', 'Chime'],
};
const groove = id => ({ snare: [], chime: [], ...structuredClone(grooves[id]) });
let preset = 'eight', pattern = groove(preset);
let playing = false, cursor = 0, hand = 0, selected = 'drum', instrument, reschedule;
const wheel = $('#wheel'), rings = $('#rings');

// Only consecutive taps on the wheel can refer to a peg's old location.
// Include keyboard activation, slider edits and taps on the numbered strip.
for (const type of ['pointerdown', 'click', 'input']) {
  document.addEventListener(type, event => {
    if (!wheel.contains(event.target)) instrument?.cancelRepeat();
  }, true);
}

function update(patternChanged = true) {
  const { slices, bpm } = pattern;
  press('[data-groove]', button => button.dataset.groove === preset);
  press('[data-slices]', button => Number(button.dataset.slices) === slices);
  $('#slice-select').value = slices;
  press('[data-voice]', button => button.dataset.voice === selected);
  $('#tempo').value = bpm;
  $('#speed').textContent = bpm + ' BPM';
  const share = fraction(pattern.drum, slices);
  $('#unit').textContent = t(`每格是 1/${slices} 圈。大鼓敲了 ${pattern.drum.length} 下，占 ${share}。试试三对四，看看三角形和正方形在哪一拍相遇。`,
    `Each step is 1/${slices} of a turn. The kick plays on ${share} of the steps. Try the 3:4 rhythm. Where do the triangle and square meet?`);
  for (const track of tracks) $('#' + track + '-fraction').textContent = fraction(pattern[track], slices);
  rings.className = selected;
  rings.setAttribute('aria-label', t(...names[selected]));
  for (const [i, pad] of [...rings.children].entries()) {
    pad.dataset.track = selected;
    pad.setAttribute('aria-label', t(...names[selected]) + ' ' + (i + 1));
    pad.setAttribute('aria-pressed', pattern[selected].includes(i));
  }
  if (patternChanged) wheel.dataset.polygons = JSON.stringify(instrument.update(pattern));
  else wake();
}

function selectTrack(track) {
  selected = track;
  update(false);
}

// Both the pegs and the numbered strip paint with the first contact's
// intent. Another finger can change the visible track during this stroke.
function paintStep(track, index, stroke) {
  const active = pattern[track];
  const i = active.indexOf(index);
  if (!stroke.track) {
    stroke.track = selected = track;
    stroke.paint = i === -1;
    stroke.trace = true;
  }
  if (track !== stroke.track || stroke.paint === (i !== -1)) return;
  if (i === -1) active.push(index);
  else active.splice(i, 1);
  if (playing) reschedule(index);
  else sweep(stroke, .024, time => percussion(track, time, stroke.paint ? 1 : .25),
    onset => instrument.strike(track, onset));
  preset = null;
  update();
}

// The numbered strip mirrors one entire ring at a time. Even the innermost
// twelve pegs have full-size buttons and ordinary keyboard activation.
const cancelPads = glide(rings, '[data-track]', (pad, previous, stroke) => {
  paintStep(stroke.track ?? pad.dataset.track, Number(pad.dataset.index), stroke);
});
for (const button of all('[data-voice]')) button.addEventListener('click', () => {
  selectTrack(button.dataset.voice);
});

function refresh() {
  const { slices } = pattern;
  if (instrument?.slices !== slices || instrument.roomy !== largePegs.matches) {
    if (instrument) release(instrument.root);
    instrument = drumWheel(slices, paintStep, () => selected, selectTrack);
  }
  if (rings.childElementCount !== slices) {
    rings.replaceChildren(...Array.from({ length: slices }, (_, i) => {
      const pad = document.createElement('button');
      pad.dataset.index = i;
      pad.textContent = i + 1;
      return pad;
    }));
  }
  update();
  moveHand(hand);
  mount(wheel, instrument);
  playButton('#play-rhythm', playing);
}

largePegs.addEventListener('change', () => {
  if (!$('#rhythm').hidden) refresh();
});

function moveHand(step) {
  hand = step;
  wheel.dataset.angle = step * 360 / pattern.slices;
  instrument.move(step);
}

function play() {
  silence();
  const start = cursor;
  let lastStep, lastEvent;
  reschedule = sequence(index => {
    const { slices, bpm } = pattern;
    const beat = (start + index) % slices;
    const hits = tracks.filter(track => pattern[track].includes(beat));
    return {
      beat, tracks: hits, duration: stepTime(slices, bpm),
      play: time => hits.flatMap(track => percussion(track, time)),
    };
  }, (event, progress, onset) => {
    const { beat } = event;
    cursor = (beat + 1) % pattern.slices;
    if (lastEvent !== event) {
      lastEvent = event;
      for (const track of event.tracks) instrument.strike(track, onset);
      for (const pad of rings.children) pad.classList.toggle('current', Number(pad.dataset.index) === beat);
    }
    const step = beat + (reduced.matches ? 0 : progress);
    if (step === lastStep) return;
    lastStep = step;
    moveHand(step);
    present();
  });
  playing = true;
  playButton('#play-rhythm', true);
}

function stop() {
  cancelPads();
  instrument.cancelRepeat();
  reschedule = null;
  playing = false;
  playButton('#play-rhythm', false);
  cursor = 0;
  for (const pad of rings.children) pad.classList.remove('current');
  moveHand(0);
}

function change(next, id = null) {
  const resume = playing;
  silence();
  stop();
  pattern = next;
  preset = id;
  refresh();
  if (resume) play();
}

$('#play-rhythm').addEventListener('click', () => {
  if (!playing) return play();
  silence();
  playing = false;
  reschedule = null;
  playButton('#play-rhythm', false);
});
$('#clear').addEventListener('click', () => {
  stop();
  change({ ...pattern, drum: [], snare: [], block: [], chime: [] });
});
$('#tempo').addEventListener('input', event => {
  pattern.bpm = Number(event.target.value);
  $('#speed').textContent = pattern.bpm + ' BPM';
});
function divide(slices) {
  if (slices === pattern.slices) return;
  const snap = i => Math.round(i * slices / pattern.slices) % slices;
  const next = { slices, bpm: pattern.bpm };
  for (const track of tracks) next[track] = [...new Set(pattern[track].map(snap))];
  change(next);
}
for (const button of all('[data-slices]')) {
  const { slices } = button.dataset;
  $('#slice-select').append(new Option(slices, slices));
  button.addEventListener('click', () => divide(Number(slices)));
}
$('#slice-select').addEventListener('change', event => divide(Number(event.target.value)));
for (const button of all('[data-groove]')) {
  const id = button.dataset.groove;
  const { drum, block, slices } = grooves[id];
  const preview = svg('svg', { viewBox: '0 0 120 22', 'aria-hidden': true });
  [drum, block].forEach((row, j) => {
    for (let i = 0; i < slices; i++) {
      const hit = row.includes(i);
      preview.append(svg('circle', {
        cx: (i + .5) * 120 / slices, cy: 6 + 10 * j,
        class: hit ? j === 0 ? 'drum' : 'block' : 'rest', r: hit ? 4.4 : 2,
      }));
    }
  });
  button.prepend(preview);
  button.addEventListener('click', () => change(groove(id), id));
}

export const rhythm = { refresh, stop };
