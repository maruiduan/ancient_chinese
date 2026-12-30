import { notes, scales, barLength, songs, frequency } from './music-core.js';
import { $, all, t, reduced, press, svg, glide, playButton } from './ui.js';
import { audioRunning, mallet, sequence, silence, startAudio } from './audio.js';

const keys = $('#keys');
let scale = 'major', song = songs.star, position = 0, played = 1;
let listening = false, heard = -1;

function slat(note, longest) {
  const height = 84 * barLength(note) / longest;
  const bar = svg('svg', { class: 'slat', height: height + '%', 'aria-hidden': true });
  // Grain lines stretch along each bar. The brass pins stay round.
  const grain = svg('svg', { viewBox: '0 0 80 290', preserveAspectRatio: 'none' });
  const pattern = svg('g', { transform: note % 2 ? 'rotate(180 40 145)' : '' });
  for (let i = 0; i < 18; i++) {
    const x = (i * 19 + note * note) % 80;
    const bend = 2 + 4 * Math.sin(i + note);
    const y = i * 43 % 150 - 140;
    pattern.append(svg('path', {
      d: `M${x} ${y}q${bend} 47 0 109t0 90t0 130t0 95`,
      stroke: i % 3 ? '#542307' : '#fffad8', opacity: i % 3 ? .09 : .2,
      'stroke-width': i % 4 ? .65 : 1.2, fill: 'none',
    }));
  }
  grain.append(pattern);
  bar.append(grain);
  for (const y of ['22%', '78%']) {
    const pin = svg('use', { href: '#pin', x: '50%', y });
    bar.append(pin);
  }
  return bar;
}

function makeKeys() {
  const degrees = song?.keys ?? scales[scale];
  const longest = barLength(degrees[0]);
  const buttons = degrees.map(degree => {
    const note = notes[degree];
    const key = document.createElement('button');
    key.dataset.note = degree;
    key.className = 'key';
    key.setAttribute('aria-label', pitchName(degree));
    const name = document.createElement('span');
    name.className = 'key-label';
    name.textContent = note.name;
    const subtitle = scale === 'major' ? t(note.zh, '') : t(note.pentatonic, note.pentatonicEn);
    if (subtitle) {
      const small = document.createElement('small');
      small.textContent = subtitle;
      name.append(small);
    }
    key.append(slat(degree, longest), name);
    return key;
  });
  keys.replaceChildren(...buttons);
}

function pitchName(degree) {
  const note = notes[degree];
  let name = note.name;
  if (degree === 8) name = t('高音 Do', 'High Do');
  if (degree < 0) name = t('低音 ', 'Low ') + notes[-degree].name;
  if (scale === 'pentatonic') name += t(`（${note.pentatonic}）`, ` (${note.pentatonicEn})`);
  return name;
}

function read(degree) {
  played = degree;
  const [n, d] = notes[degree].ratio;
  const label = pitchName(degree);
  $('#ratio').textContent = `${notes[degree].name} = ${n}:${d}`;
  let hint;
  if (degree === 1) {
    hint = keys.querySelector('[data-note="8"]')
      ? t('Do 振动一次，高音 Do 就振动两次。试试两根琴条一起敲。', 'High Do vibrates twice for every vibration of Do. Try both bars together.')
      : t('两条波形都表示 Do，所以一模一样。', 'Both waves show Do, so they match.');
  } else if (degree === 8) {
    hint = t('振动快一倍，琴条约是 Do 的七成那么长。', 'High Do vibrates twice as fast as Do. Its bar is about 70% as long.');
  } else {
    hint = t(`Do 振动 ${d} 次，${label} 就振动 ${n} 次。`, `Do vibrates ${d} times while ${label} vibrates ${n}.`);
  }
  $('#vibration-hint').textContent = `${label} · ${frequency(degree).toFixed(1)} Hz${t('。', '. ')}${hint}`;
  const lines = [d, n].map((count, j) => {
    const points = Array.from({ length: 241 }, (_, i) =>
      [3 + 100 * i / 240, 14 + 24 * j - 8.5 * Math.sin(2 * Math.PI * i * count / 240)]);
    return svg('polyline', { points: points.join(' '), stroke: j ? '#a03e2e' : '#2c7264' });
  });
  $('#vibrations').replaceChildren(...lines);
}

// A short moving strip of the score. Stems, flags and hollow heads
// distinguish the different note lengths without requiring a child to read music.
function showScore(index) {
  const start = Math.max(0, Math.min(index, song.steps.length - 6));
  const strip = song.steps.slice(start, start + 6).map(({ note, beats }, i) => {
    const cell = document.createElement('div');
    if (start + i === index) cell.className = 'next';
    else if (start + i < index) cell.className = 'past';
    const music = svg('svg', { viewBox: '0 0 44 62' });
    const y = 48 - (note < 0 ? -note - 7 : note) * 3;
    music.append(svg('path', { d: `M27 ${y}v-19`, stroke: 'currentColor', 'stroke-width': 1.8 }));
    if (beats === .5) music.append(svg('path', { d: `M27 ${y-20}q12 7 6 16q1-7-6-9` }));
    if (beats === 1.5) music.append(svg('circle', { cx: 32, cy: y, r: 2 }));
    for (let line = 45; line <= y; line += 6) {
      music.append(svg('path', { d: 'M10 ' + line + 'h22', stroke: 'currentColor' }));
    }
    music.append(svg('ellipse', { cx: 22, cy: y, rx: 5.4, ry: 3.8,
      transform: `rotate(-18 22 ${y})`, stroke: 'currentColor', 'stroke-width': 1.5,
      fill: beats === 2 ? '#fffdf8' : 'currentColor' }));
    cell.append(music, notes[note].name);
    return cell;
  });
  $('#score').replaceChildren(...strip);
}

function guide() {
  const index = listening ? Math.max(heard, 0) : position;
  const note = song?.steps[index]?.note;
  for (const key of keys.children) {
    const active = Number(key.dataset.note) === note;
    key.classList.toggle('cued', active);
    if (active) key.setAttribute('aria-current', 'step');
    else key.removeAttribute('aria-current');
  }
  if (!song) return;
  const count = listening ? heard + 1 : position;
  $('#count').textContent = count + ' / ' + song.steps.length;
  $('#progress').max = song.steps.length;
  $('#progress').value = count;
  $('#prompt').textContent = !note ? t('完成！', 'Done!')
    : (listening ? t('听 ', 'Hear ') : t('敲 ', 'Tap ')) + notes[note].name;
  playButton('#listen', listening, t('听一遍', 'Listen'), false);
  showScore(index);
}

function flash(note) {
  const key = keys.querySelector(`[data-note="${note}"]`);
  key.getAnimations().forEach(animation => animation.cancel());
  key.animate({
    filter: ['brightness(1.28)', 'none'],
    transform: reduced.matches ? ['none'] : ['translateY(5px)', 'translateY(-2px)', 'none'],
  }, { duration: 220, easing: 'ease-out' });
  read(note);
}

function stop() {
  if (listening) {
    listening = false;
    heard = -1;
    guide();
  }
}

function refresh() {
  press('[data-scale]', b => b.dataset.scale === scale);
  press('[data-song]', b => songs[b.dataset.song] === song);
  $('#free').setAttribute('aria-pressed', !song);
  $('#guide').hidden = !song;
  makeKeys();
  read(played);
  guide();
}

function select(nextSong, nextScale) {
  silence();
  stop();
  song = nextSong;
  scale = nextScale;
  played = 1;
  position = 0;
  refresh();
}

for (const button of all('[data-scale]')) button.addEventListener('click', () => select(null, button.dataset.scale));
for (const button of all('[data-song]')) button.addEventListener('click', () => {
  const next = songs[button.dataset.song];
  select(next, next.scale);
});
$('#free').addEventListener('click', () => select(null, scale));
$('#restart-song').addEventListener('click', () => select(song, scale));
$('#listen').addEventListener('click', () => {
  silence();
  if (listening) return stop();
  listening = true;
  guide();
  sequence((i, time) => {
    const step = song.steps[i];
    if (!step) return 0;
    mallet(frequency(step.note), time, step.beats);
    return (step.beats + step.rest) * 60 / song.bpm;
  }, i => {
    if (heard === i) return;
    heard = i;
    flash(song.steps[i].note);
    guide();
  }, stop);
});

function strike(key, delay = 0) {
  if (listening) {
    silence();
    stop();
  }
  const note = Number(key.dataset.note);
  const step = song?.steps[position];
  const match = step?.note === note;
  mallet(frequency(note), startAudio() + delay, match ? step.beats : 1);
  flash(note);
  if (match) {
    position++;
    guide();
  }
}

// Sound skipped bars on fast glissandi, but never queue a burst of notes
// while waiting for the browser to unlock the audio clock.
glide(keys, '.key', (key, previous) => {
  if (!previous) return strike(key);
  if (!audioRunning()) return;
  const list = [...keys.children];
  const from = list.indexOf(previous), to = list.indexOf(key);
  const direction = Math.sign(to - from);
  for (let i = from; i !== to; i += direction) strike(list[i + direction], .014 * Math.abs(i - from));
});

export const xylophone = { refresh, stop };
