import { grooves, point, polygon, fraction, stepTime } from './music-core.js';
import { $, all, t, reduced, press, svg, glide, playButton } from './ui.js';
import { audioRunning, percussion, sequence, silence, startAudio } from './audio.js';

const tracks = ['drum', 'block'];
const name = track => track === 'drum' ? t('鼓', 'Drum') : t('木鱼', 'Block');
const radius = track => track === 'drum' ? 140 : 91;
let preset = 'eight', pattern = structuredClone(grooves[preset]);
let playing = false, cursor = 0;

function sector(i, slices, r) {
  const outer = r + 24, inner = r - 24;
  const a = i - .5, b = i + .5;
  return `M${point(a, slices, outer)} A${outer} ${outer} 0 0 1 ${point(b, slices, outer)}
    L${point(b, slices, inner)} A${inner} ${inner} 0 0 0 ${point(a, slices, inner)}Z`;
}

function trace() {
  const chords = $('#chords');
  chords.replaceChildren();
  for (const track of tracks) {
    const vertices = polygon(pattern[track], pattern.slices, radius(track));
    if (!vertices.length) continue;
    const points = vertices.join(' ');
    chords.append(svg('polygon', { points, class: 'backing' }), svg('polygon', { points, class: track }));
    for (const [cx, cy] of vertices) chords.append(svg('circle', { cx, cy, r: 4.3, class: track }));
  }
}

function update() {
  const { slices, bpm } = pattern;
  press('[data-groove]', button => button.dataset.groove === preset);
  press('[data-slices]', button => Number(button.dataset.slices) === slices);
  $('#tempo').value = bpm;
  $('#speed').textContent = bpm + ' BPM';
  const share = fraction(pattern.drum, slices);
  $('#unit').textContent = t(`每格是 1/${slices} 圈。外圈亮了 ${pattern.drum.length} 格，占 ${share}。滑过几格，看看连线变成什么形状。`,
    `Each slice is 1/${slices} of a turn. The drum covers ${share} of the wheel. Slide across a few slices. What shape do you see?`);
  for (const track of tracks) {
    $('#' + track + '-fraction').textContent = fraction(pattern[track], slices);
  }
  press('[data-track]', pad => pattern[pad.dataset.track].includes(Number(pad.dataset.index)));
  trace();
}

function toggle(pad, previous) {
  // Start on an empty slice to paint, or a filled one to erase. Going
  // back over a slice in the same stroke must not undo the edit.
  if (previous && previous.getAttribute('aria-pressed') === pad.getAttribute('aria-pressed')) return;
  const { track, index } = pad.dataset;
  const active = pattern[track];
  const i = active.indexOf(Number(index));
  if (i === -1) active.push(Number(index));
  else active.splice(i, 1);
  if (!previous || audioRunning()) percussion(track, startAudio(), i === -1 ? 1 : .25);
  preset = null;
  update();
}

glide($('#rings'), '[data-track]', toggle);

function refresh() {
  const { slices } = pattern;
  const rings = $('#rings');
  rings.replaceChildren();
  for (const track of tracks) {
    const r = radius(track);
    for (let i = 0; i < slices; i++) {
      const pad = svg('path', {
        class: track, d: sector(i, slices, r), tabindex: 0, role: 'button',
        'data-track': track, 'data-index': i, 'aria-label': name(track) + ' ' + (i + 1),
      });
      pad.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) toggle(pad);
        }
      });
      const [cx, cy] = point(i, slices, r);
      rings.append(pad, svg('circle', { cx, cy, r: 8, 'aria-hidden': true }));
    }
  }
  update();
  moveHand(0);
  playButton('#play-rhythm', false);
}

function moveHand(step) {
  $('#hand').setAttribute('transform', 'rotate(' + step * 360 / pattern.slices + ')');
}

function play() {
  playing = true;
  playButton('#play-rhythm', true);
  const start = cursor;
  let lastStep;
  sequence((index, time) => {
    const { slices, bpm } = pattern;
    const step = (start + index) % slices;
    for (const track of tracks) {
      if (pattern[track].includes(step)) percussion(track, time);
    }
    return stepTime(slices, bpm);
  }, (index, progress) => {
    cursor = (start + index + 1) % pattern.slices;
    const step = (start + index) % pattern.slices + (reduced.matches ? 0 : progress);
    if (step === lastStep) return;
    lastStep = step;
    moveHand(step);
  });
}

function stop() {
  playing = false;
  playButton('#play-rhythm', false);
  cursor = 0;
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
  playButton('#play-rhythm', false);
});
$('#clear').addEventListener('click', () => {
  stop();
  change({ ...pattern, drum: [], block: [] });
});
$('#tempo').addEventListener('input', event => {
  pattern.bpm = Number(event.target.value);
  $('#speed').textContent = pattern.bpm + ' BPM';
});
for (const button of all('[data-slices]')) button.addEventListener('click', () => {
  const slices = Number(button.dataset.slices);
  if (slices === pattern.slices) return;
  // Snap existing hits to the nearest new slot and merge coincident hits.
  const snap = i => Math.round(i * slices / pattern.slices) % slices;
  const resample = track => [...new Set(pattern[track].map(snap))];
  change({ slices, bpm: pattern.bpm, drum: resample('drum'), block: resample('block') });
});
for (const button of all('[data-groove]')) {
  const id = button.dataset.groove;
  const groove = grooves[id];
  // Read the two rings left to right on the preset buttons.
  const preview = svg('svg', { viewBox: '0 0 120 22', 'aria-hidden': true });
  tracks.forEach((track, row) => {
    for (let i = 0; i < groove.slices; i++) {
      const hit = groove[track].includes(i);
      preview.append(svg('circle', {
        cx: (i + .5) * 120 / groove.slices, cy: 6 + 10 * row,
        class: hit ? track : 'rest', r: hit ? 4.4 : 2,
      }));
    }
  });
  button.prepend(preview);
  button.addEventListener('click', () => change(structuredClone(groove), id));
}

export const rhythm = { refresh, stop };
