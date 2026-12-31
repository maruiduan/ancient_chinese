import { scales, notes, harmony, sample } from './music-core.js';
import { $, all, t, press, svg, glide, playButton } from './ui.js';
import { strings, silence } from './audio.js';
import { mount } from './stage3d.js';
import { monochord } from './monochord.js';

let a = 1, b = 8, mode = 1, pair = harmony(a, b);
let playing = false, instrument;
const length = note => [...notes[note].ratio].reverse().join('/');

function describe() {
  const { n, d, hzA, hzB, beatHz } = pair;
  const hz = value => (value * mode).toFixed(1) + ' Hz';
  $('#freq-a').textContent = hz(hzA);
  $('#freq-b').textContent = b ? hz(hzB) : '—';
  for (const label of all('#trace-key span:not(:first-child)')) label.hidden = !b;
  const rough = beatHz > 0 && beatHz / Math.min(hzA, hzB) < .15;
  const title = b ? `${n}:${d}` : t('单音 ', 'Solo ') + notes[a].name;
  $('#wave-ratio').textContent = title + (rough ? t(' · 拍频 ', ' · Beats ') + hz(beatHz) : '');
  const comparison = b
    ? t(`上方的细实线是 A，虚线是 B，粗线是它们相加的波形。A 振动 ${d} 次，B 振动 ${n} 次，两列波就一起回到起点。`,
      `The thin line shows A, the dashed line shows B and the thick line shows their sum. A makes ${d} ${d === 1 ? 'cycle' : 'cycles'} while B makes ${n}. Then the pattern repeats.`)
    : t('弦长减半，频率就会加倍。', 'Halve the string length and the frequency doubles.');
  $('#wave-hint').textContent = t(`琴码左边的弦长是整根弦的 ${length(a)}。弦分成 ${mode} 段振动，亮点处的弦不动。`,
    `The vibrating length is ${length(a)} of the string. It moves in ${mode} ${mode === 1 ? 'section' : 'sections'}. The glowing points stay still. `) + comparison;
}

function play(preview = false, pointerId) {
  strings(pair.hzA * mode, pair.hzB * mode, preview, pointerId);
  playing = !preview;
  playButton('#play-waves', playing);
  instrument.excite(playing);
}

function stop() {
  cancelPairs();
  playing = false;
  playButton('#play-waves', false);
  instrument.stop();
}

function update() {
  $('#note-a').value = a;
  $('#note-b').value = b;
  press('[data-length]', button => a === Number(button.dataset.length));
  press('[data-mode]', button => mode === Number(button.dataset.mode));
  press('[data-pair]', button => a === 1 && b === Number(button.dataset.pair));
  describe();
  instrument.tune(pair, mode);
}

function change(first, second, pointerId) {
  a = first;
  b = second;
  pair = harmony(a, b);
  update();
  play(!playing, pointerId);
}

function refresh() {
  instrument ??= monochord((note, id) => change(note, b, id), id => play(true, id));
  for (const element of all('.selectors select')) {
    const options = scales.major.map(i => new Option(i === 8 ? t('高音 Do', 'High Do') : notes[i].name, i));
    if (element.id === 'note-b') options.unshift(new Option(t('不加音', 'Off'), 0));
    element.replaceChildren(...options);
  }
  update();
  mount($('#plot'), instrument);
  playButton('#play-waves', false);
}

$('#note-a').addEventListener('change', event => change(Number(event.target.value), b));
$('#note-b').addEventListener('change', event => change(a, Number(event.target.value)));
for (const note of scales.major) {
  const button = document.createElement('button');
  button.dataset.length = note;
  button.textContent = length(note);
  button.addEventListener('click', () => change(note, b));
  $('#rail').append(button);
}
for (const button of all('[data-mode]')) button.addEventListener('click', () => {
  mode = Number(button.dataset.mode);
  change(a, b);
});

for (const button of all('[data-pair]')) {
  const interval = harmony(1, Number(button.dataset.pair));
  const shape = svg('svg', { viewBox: '0 0 100 44', 'aria-hidden': true });
  const points = Array.from({ length: 241 }, (_, i) =>
    [1 + 98 * i / 240, 22 - 10 * sample(interval, interval.period * i / 240)[2]]);
  shape.append(svg('polyline', { points: points.join(' ') }));
  button.prepend(shape);
}
const cancelPairs = glide($('#pairs'), '[data-pair]', (button, previous, stroke) =>
  change(1, Number(button.dataset.pair), stroke.pointerId), { deferTouch: true });
$('#pluck').addEventListener('click', () => play(true));
$('#play-waves').addEventListener('click', () => {
  if (!playing) return play();
  silence();
  stop();
});

export const waves = { refresh, stop };
