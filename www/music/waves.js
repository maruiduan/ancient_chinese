import { scales, notes, harmony, sample } from './music-core.js';
import { $, all, t, reduced, press, svg, glide, playButton } from './ui.js';
import { startAudio, now, sustain, silence } from './audio.js';

let a = 1, b = 8, pair = harmony(a, b);
let playing = false, started, animation;
const canvas = $('#plot');
const ctx = canvas.getContext('2d');
const inks = ['#ab412c', '#176e62', '#483221'];

function draw() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const scale = window.devicePixelRatio || 1;
  const w = Math.round(width * scale), h = Math.round(height * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const left = 6, right = width - 6, top = 40, bottom = height - 6;
  // The bottom row is taller so the sum can use the same amplitude scale
  // as the two inputs, even when both reach their peak at the same time.
  const row = (bottom - top) / 3.5;
  const centers = [top + .5 * row, top + 1.5 * row, top + 2.75 * row];
  // Keep the same time scale for all five presets, fitting at least one
  // full repeat even for a user-selected interval like Fa + Si (45:32).
  const span = Math.max(10 / pair.hzA, pair.period * 1.15);
  const periodEnd = left + (right - left) * pair.period / span;
  const phase = playing && !reduced.matches ? (now() - started) / 1200 : 0; // Slow-motion display.
  const line = (x, y, endX, endY, ink, weight = 1) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = ink;
    ctx.lineWidth = weight;
    ctx.stroke();
  };
  ctx.fillStyle = '#f6e4b5a6';
  ctx.fillRect(left, top, periodEnd - left, bottom - top);
  for (let i = 0; i <= 10; i++) {
    const x = left + (right - left) * i / 10;
    line(x, top, x, bottom, '#e2d8c4');
  }
  for (let i = 0; i < 3; i++) {
    const y = centers[i];
    line(left, y, right, y, '#c8bdab');
    if (i > 0) line(left, top + i * row, right, top + i * row, '#e5ddca');
  }
  ctx.setLineDash([4, 4]);
  for (const x of [left, periodEnd]) line(x, top, x, bottom, '#956627', 1.3);
  ctx.setLineDash([]);
  const steps = Math.max(Math.ceil(width), Math.ceil(Math.max(pair.hzA, pair.hzB) * span * 32));
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  for (let i = 0; i <= steps; i++) {
    const values = sample(pair, phase + span * i / steps);
    for (let j = 0; j < 3; j++) {
      const x = left + (right - left) * i / steps;
      const y = centers[j] - .34 * row * values[j];
      paths[j].lineTo(x, y);
    }
  }
  paths.forEach((path, i) => {
    if (i === 1 && !b) return;
    ctx.lineWidth = width > 420 ? 2.5 : 1.8;
    ctx.strokeStyle = inks[i];
    ctx.stroke(path);
  });
  // The dimension line spans exactly one period. Its label also fits a short octave bracket.
  const ink = '#80501c';
  line(left, 30, periodEnd, 30, ink, 1.5);
  for (const x of [left, periodEnd]) line(x, 25, x, 35, ink, 1.5);
  ctx.fillStyle = ink;
  ctx.font = '600 13px system-ui, sans-serif';
  const text = (pair.period * 1000).toFixed(2) + ' ms';
  ctx.fillText(text, Math.max(left, (periodEnd + left - ctx.measureText(text).width) / 2), 17);
}

function describe() {
  const { n, d, hzA, hzB, beatHz } = pair;
  const hz = value => value.toFixed(1) + ' Hz';
  $('#freq-a').textContent = hz(hzA);
  $('#freq-b').textContent = b ? hz(hzB) : '—';
  const rough = beatHz > 0 && beatHz / Math.min(hzA, hzB) < .15;
  const title = b ? `${notes[b].name} / ${notes[a].name} = ${n}:${d}` : t('单音 ', 'Solo ') + notes[a].name;
  $('#wave-ratio').textContent = title + (rough ? t(' · 拍频 ', ' · Beats ') + hz(beatHz) : '');
  let hint = t(`黄色带子里，A 走 ${d} 圈，B 走 ${n} 圈，波形就重复了。`,
    `The yellow band shows one repeat. A makes ${d} ${d === 1 ? 'cycle' : 'cycles'} and B makes ${n}.`);
  if (rough) hint += t(' 两列波一会儿加强，一会儿抵消，听起来就像在抖。', ' The waves add up, then cancel out. Hear the buzz?');
  if (!b) hint = t('只有 A 在响，合起来的波也和 A 一样。', 'Only A sounds. The bottom wave looks just like A.');
  $('#wave-hint').textContent = hint;
}

function frame() {
  draw();
  if (!reduced.matches) animation = requestAnimationFrame(frame);
}

reduced.addEventListener('change', () => {
  if (!playing) return;
  cancelAnimationFrame(animation);
  frame();
});

function play(preview = false) {
  silence();
  cancelAnimationFrame(animation);
  started = startAudio();
  sustain(pair.hzA, started, preview);
  if (b) sustain(pair.hzB, started, preview);
  if (preview) return draw();
  playing = true;
  playButton('#play-waves', true);
  frame();
}

function stop() {
  cancelAnimationFrame(animation);
  playing = false;
  playButton('#play-waves', false);
  draw();
}

function update() {
  $('#note-a').value = a;
  $('#note-b').value = b;
  press('[data-pair]', button => a === 1 && b === Number(button.dataset.pair));
  describe();
}

function change(first, second) {
  a = first;
  b = second;
  pair = harmony(a, b);
  update();
  play(!playing);
}

function refresh() {
  for (const element of all('.selectors select')) {
    const options = scales.major.map(i => new Option(i === 8 ? t('高音 Do', 'High Do') : notes[i].name, i));
    if (element.id === 'note-b') options.unshift(new Option(t('不加音', 'Off'), 0));
    element.replaceChildren(...options);
  }
  update();
  draw();
  playButton('#play-waves', false);
}

$('#note-a').addEventListener('change', event => change(Number(event.target.value), b));
$('#note-b').addEventListener('change', event => change(a, Number(event.target.value)));
// Put one complete cycle of the combined waveform on each playable pad.
for (const button of all('[data-pair]')) {
  const interval = harmony(1, Number(button.dataset.pair));
  const shape = svg('svg', { viewBox: '0 0 100 44', 'aria-hidden': true });
  const points = Array.from({ length: 241 }, (_, i) =>
    [1 + 98 * i / 240, 22 - 10 * sample(interval, interval.period * i / 240)[2]]);
  shape.append(svg('polyline', { points: points.join(' ') }));
  button.prepend(shape);
}
glide($('#pairs'), '[data-pair]', button => change(1, Number(button.dataset.pair)), { deferTouch: true });
$('#play-waves').addEventListener('click', () => {
  if (!playing) return play();
  silence();
  stop();
});
new ResizeObserver(draw).observe(canvas);

export const waves = { refresh, stop };
