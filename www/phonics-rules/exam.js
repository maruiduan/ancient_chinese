import { say, stop, starChime } from './audio.js';
import { star } from './star-ui.js';

const paths = {
  close: 'M6 6l12 12M18 6 6 18',
  listen: 'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
  next: 'M3 12h18m-7-7 7 7-7 7',
  check: 'M4 12l5 5L20 6',
  placement: 'M3 13v7h7M21 11V4h-7M3 20l6-6 4 1 8-11',
  quick: 'M14 2 4 14h7l-1 8 10-12h-7Z',
  boss: 'M7 4h10v5a5 5 0 1 1-10 0ZM7 6H3v2a5 5 0 0 0 5 5M17 6h4v2a5 5 0 0 1-5 5M12 14v6M8 20h8',
  review: 'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l3 2',
  mistakes: 'M5 3h14v18l-7-4-7 4ZM9 10l2 2 4-5',
  transfer: 'M4 5h16v14H4zM9 5v14M12 12h6m-2-2 2 2-2 2',
  bonus: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  pseudo: 'M3 14a9 8 0 0 1 18 0v4c0 3-18 3-18 0ZM12 6V3m-2 0h4M8 12v1m8-1v1m-6 3q2 2 4 0',
};
const icon = name => `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="${paths[name]}"/></svg>`;
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const probe = item => item.probeKey ? { audioKey: item.probeKey, audioText: item.probeText } : item;

function choices(item) {
  const options = [item.answer, ...item.decoys];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  const sort = item.kind === 'sort';
  const wide = options.some(choice => choice.length > 7);
  return `${sort ? '<p class="ex-guide">点一下合适的盒子</p>' : ''}
    <div class="ex-grid${options.length === 3 ? ' ex-three' : ''}${wide ? ' ex-wide' : ''}">${options.map(choice => {
      const text = escape(choice);
      const listen = item.choiceAudio?.[choice];
      return `<div class="ex-option">
        <button data-choice="${text}">
          <span class="${/^\p{Script=Latin}+$/u.test(choice) ? 'ex-latin' : item.cue === 'pinyin' ? 'ex-char' : ''}">${text}</span>
        </button>
        ${listen ? `<button data-sound="${text}" aria-label="听 ${text}">${icon('listen')}</button>` : ''}
      </div>`;
    }).join('')}</div>`;
}

function stimulus(item) {
  const word = item.cue !== 'audio' && item.word;
  const pseudo = item.transfer === 'pseudo';
  return `<div class="ex-stimulus">
    ${pseudo ? `<strong class="ex-alien">${icon('pseudo')} 外星词</strong>` : ''}
    <h2 id="ex-prompt" tabindex="-1" ${word ? 'aria-describedby="ex-word"' : ''}>${escape(item.prompt)}</h2>
    ${word ? `<div id="ex-word" class="ex-word">${escape(word)}</div>` : ''}
  </div>`;
}

function listening() {
  return `<div class="ex-audio">
    <button data-listen>${icon('listen')}再听一遍</button>
    <button data-help>听不到？</button>
    <div class="ex-help" hidden>
      <span>没有声音，可请家长读。</span>
      <button data-parent>家长读题</button>
      <button data-reveal>看答案（不计分）</button>
    </div>
  </div>`;
}

function starMeter({ today = 0, total = 0, goal = 30 } = {}) {
  return `<div class="ex-bank">${star()}累计 <b data-star-total>${total}</b></div>
    <progress value="${Math.min(today, goal)}" max="${goal}" aria-label="今天的星星"></progress>
    <span>今日 ${today} / ${goal}</span>`;
}

function gain({ earned, combo, reached, unlocked }) {
  const cheer = earned === 3 ? `${combo} 连击！` : earned === 2 ? '又快又准！' : '答对啦！';
  return `<div class="ex-gain">
    <span class="ex-flight">${star().repeat(earned)}</span>
    <b>${cheer} +${earned} 颗星</b>
    ${combo === 2 && !reached && !unlocked.length ? '<span>下一题又快又准就能拿 3 星！</span>' : ''}
    ${reached ? '<span class="ex-celebrate">今天的目标达成啦！</span>' : ''}
    ${unlocked.length ? `<span>解锁了${escape(unlocked.join('、'))}！</span>` : ''}
  </div>`;
}

// Measure both endpoints after the feedback has taken its final place.
function flyStars(dialog) {
  starChime();
  const target = dialog.querySelector('.ex-bank .gold-star').getBoundingClientRect();
  const flight = dialog.querySelector('.ex-flight');
  for (const svg of flight.children) {
    const from = svg.getBoundingClientRect();
    svg.style.setProperty('--dx', target.x - from.x + (target.width - from.width) / 2 + 'px');
    svg.style.setProperty('--dy', target.y - from.y + (target.height - from.height) / 2 + 'px');
  }
  flight.classList.add('ex-flying');
  dialog.querySelector('.ex-bank').classList.add('ex-pulse');
}

export function renderQuestion(dialog, item, { mode, title, done, total, fast, stars }) {
  const playCue = item.cue === 'audio' || !!item.probeKey;
  dialog.dataset.itemId = item.id;
  dialog.dataset.kind = item.kind;
  dialog.innerHTML = `<div class="ex-sheet">
    <div class="ex-top">
      <span class="ex-symbol">${icon(mode)}</span>
      <strong id="ex-title">${escape(title)}</strong>
      <span class="ex-count">${fast ? icon('check') : ''}${done + 1} / ${total}</span>
      <button data-close aria-label="结束本轮">${icon('close')}</button>
    </div>
    <progress value="${done}" max="${total}" aria-label="本轮进度"></progress>
    <div class="ex-stars">${starMeter(stars)}</div>
    <div class="ex-stage">
      ${stimulus(item)}
      <div class="ex-work">
        ${playCue ? listening() : ''}
        ${choices(item)}
      </div>
      <div class="ex-notice" role="status"></div>
    </div>
  </div>`;
  return playCue;
}

// Underline the letters or tone that distinguish the two choices.
function correction(item, chosen) {
  const word = item.answer;
  if (item.kind !== 'match' || word === chosen) return escape(word);
  let start = 0, tail = 0;
  while (word[start] && word[start] === chosen[start]) start++;
  while (tail + start < Math.min(word.length, chosen.length) && word.at(-1 - tail) === chosen.at(-1 - tail)) tail++;
  const end = word.length - tail;
  if (start === end) return escape(word);
  return escape(word.slice(0, start)) + '<u>' + escape(word.slice(start, end)) + '</u>' + escape(word.slice(end));
}

export function showExam(dialog, { session, mode, title, stars, onAnswer, onDone, onClose }) {
  const events = new AbortController();
  const opts = { signal: events.signal };
  const find = selector => dialog.querySelector(selector);
  let turn, playback = 0, hiddenAt, advance;

  function finish(complete) {
    clearTimeout(advance);
    events.abort();
    ++playback;
    stop();
    dialog.close();
    dialog.replaceChildren();
    delete dialog.dataset.itemId;
    delete dialog.dataset.kind;
    if (complete) onDone();
    else onClose();
  }

  function help() {
    find('[data-help]').hidden = true;
    find('.ex-help').hidden = false;
  }

  async function listen(source, button, timed = false) {
    const token = ++playback;
    find('.ex-playing')?.classList.remove('ex-playing');
    button?.classList.add('ex-playing');
    const ok = await say(source);
    if (token !== playback) return;
    button?.classList.remove('ex-playing');
    if (timed) {
      if (!ok) return help();
      // Exclude the first presentation. Replays never buy more time.
      if (!turn.heard) turn.start = performance.now();
      turn.heard = true;
    } else if (!ok && button) {
      find('.ex-notice').textContent = '声音暂不可用';
    }
  }

  function next(previous) {
    ++playback;
    stop();
    const item = session.current();
    if (!item) return finish(true);
    const { done, total } = session.progress();
    const playCue = renderQuestion(dialog, item, { mode, title, done, total, fast: previous?.fast, stars });
    turn = { item, heard: !playCue };
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    find('#ex-prompt').focus({ preventScroll: true });
    turn.start = performance.now();
    if (playCue) listen(probe(item), find('[data-listen]'), true);
  }

  function submit(text, assisted = false) {
    if (turn.done || turn.parent || !text) return;
    const ms = Math.round(performance.now() - turn.start);
    const { item } = turn;
    turn.done = true;
    ++playback;
    stop();
    const result = session.answer(text, ms, { assisted });
    stars = onAnswer(item, result);
    find('.ex-stars').innerHTML = starMeter(stars);
    if (result.fast) {
      // Keep the next question and its timer off screen until the stars land.
      find('.ex-stage').classList.add('ex-win');
      find('.ex-notice').innerHTML = gain(stars);
      flyStars(dialog);
      advance = setTimeout(() => {
        if (document.hidden) turn.pending = result;
        else next(result);
      }, stars.reached || stars.unlocked.length ? 1500 : 850);
      return;
    }
    const caption = assisted ? '一起读一遍 · 这题不计分' :
      stars.earned ? gain(stars) : '这次没有星星，没关系！一起读一遍。';
    const audio = item.transfer !== 'pseudo' && (item.audioText || item.audioKey);
    const hint = item.hint ? `<p>${escape(item.hint)}</p>` : '';
    const answer = escape(item.answer);
    // In a sound comparison the target word and the answer often differ.
    // Keep the two replay controls visibly paired with their own words.
    const focus = find('.ex-word');
    const replay = audio ? `<button data-correct aria-label="听题目读音">${icon('listen')}</button>` : '';
    if (focus) focus.insertAdjacentHTML('beforeend', replay);
    const hearAnswer = item.choiceAudio?.[item.answer]
      ? `<button data-sound="${answer}" aria-label="听 ${answer}">${icon('listen')}</button>` : '';
    find('.ex-notice').textContent = '';
    find('.ex-work').innerHTML = `<div class="ex-feedback" role="status">
      ${caption}
      <div class="ex-answer">${!result.correct && !assisted ? `<s>${escape(text)}</s>${icon('next')}` : ''}
        <strong>${correction(item, text)}</strong>
        ${focus ? hearAnswer : replay}
      </div>${hint}
    </div>
    <button class="ex-go" data-next>${session.current() ? '下一题' : '看结果'}${icon('next')}</button>`;
    if (stars.earned) flyStars(dialog);
    find('[data-next]').focus({ preventScroll: true });
    if (audio) listen(item, find('[data-correct]'));
  }

  function readAloud() {
    ++playback;
    stop();
    turn.parent = true;
    find('.ex-work').hidden = true;
    const cue = document.createElement('div');
    cue.className = 'ex-parent';
    const { item } = turn;
    const reading = item.probeWord || (item.audioKey && item.word);
    cue.innerHTML = `<p>请家长读出下面的内容</p>
      <strong>${escape(probe(item).audioText)}${reading ? ' · ' + escape(reading) : ''}</strong>
      <button class="ex-go" data-ready>藏起题目，交给孩子${icon('next')}</button>`;
    find('.ex-sheet').append(cue);
    find('[data-ready]').focus();
  }

  dialog.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const { item } = turn, data = button.dataset;
    if ('close' in data) finish(!session.current());
    else if ('next' in data) next();
    else if ('choice' in data) submit(data.choice);
    else if ('sound' in data) listen(item.choiceAudio[data.sound], button);
    else if ('listen' in data) listen(probe(item), button, true);
    else if ('correct' in data) listen(item, button);
    else if ('help' in data) help();
    else if ('parent' in data) readAloud();
    else if ('reveal' in data) submit(item.answer, true);
    else if ('ready' in data) {
      find('.ex-parent').remove();
      find('.ex-work').hidden = false;
      find('.ex-help').hidden = true;
      find('[data-help]').hidden = false;
      find('.ex-playing')?.classList.remove('ex-playing');
      find('#ex-prompt').focus({ preventScroll: true });
      turn.parent = false;
      turn.heard = true;
      turn.start = performance.now();
    }
  }, opts);

  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    finish(!session.current());
  }, opts);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = performance.now();
      ++playback;
      stop();
      find('.ex-playing')?.classList.remove('ex-playing');
    } else if (hiddenAt != null) {
      turn.start += performance.now() - hiddenAt;
      hiddenAt = null;
      if (turn.pending) return next(turn.pending);
      if (!turn.done && !turn.heard && !turn.parent) listen(probe(turn.item), find('[data-listen]'), true);
    }
  }, opts);
  dialog.setAttribute('aria-labelledby', 'ex-title');
  next();
}
