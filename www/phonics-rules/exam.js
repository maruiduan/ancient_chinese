import { say, stop, effect } from './audio.js';

const paths = {
  close: 'M6 6l12 12M18 6 6 18',
  listen: 'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
  erase: 'M8 5h13v14H8l-6-7ZM11 9l6 6m0-6-6 6',
  next: 'M3 12h18m-7-7 7 7-7 7',
  check: 'M4 12l5 5L20 6',
  placement: 'M3 13v7h7M21 11V4h-7M3 20l6-6 4 1 8-11',
  quick: 'M14 2 4 14h7l-1 8 10-12h-7Z',
  boss: 'M7 4h10v5a5 5 0 1 1-10 0ZM7 6H3v2a5 5 0 0 0 5 5M17 6h4v2a5 5 0 0 1-5 5M12 14v6M8 20h8',
  review: 'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l3 2',
  mistakes: 'M5 3h14v18l-7-4-7 4ZM9 10l2 2 4-5',
  transfer: 'M4 5h16v14H4zM9 5v14M12 12h6m-2-2 2 2-2 2',
  pseudo: 'M3 14a9 8 0 0 1 18 0v4c0 3-18 3-18 0ZM12 6V3m-2 0h4M8 12v1m8-1v1m-6 3q2 2 4 0',
  sort: 'M5 11v7q0 3 3 3h7q3 0 4-3v-6q0-2-2-2h-4V5q0-3-3-3t-3 3v9M5 11q-3-1-3 2l3 6',
};
const icon = name => `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="${paths[name]}"/></svg>`;
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const isDictation = item => item.kind === 'spell' && !item.showWord;
const probe = item => item.probeKey ? { audioKey: item.probeKey, audioText: item.probeText } : item;

function keyboard(pinyin) {
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  return `<output class="ex-writing" aria-label="你的拼写"></output>
    <div class="ex-board" role="group" aria-label="字母键盘">${rows.map((row, i) =>
      `<div>${[...row].map(k => `<button data-key="${k}">${k}${pinyin && k === 'v' ? '<small>ü</small>' : ''}</button>`).join('')}
      ${i === 2 ? `<button data-key="Backspace" aria-label="删除一个字母">${icon('erase')}</button>` : ''}</div>`
    ).join('')}</div>
    <button class="ex-go" data-submit disabled>确认${icon('next')}</button>`;
}

function choices(item) {
  const options = [item.answer, ...item.decoys];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  const sort = item.kind === 'sort';
  return `${sort ? '<p class="ex-guide">拖进盒子，或直接点选</p>' : ''}
    <div class="ex-grid ${options.length === 3 ? 'ex-three' : ''}">${options.map((choice, index) => {
      const text = escape(choice);
      const listen = item.choiceAudio?.[choice];
      return `<div class="ex-option">
        <button data-choice="${text}" aria-keyshortcuts="${index + 1}">
          <kbd aria-hidden="true">${index + 1}</kbd>
          <span class="${/^\p{Script=Latin}+$/u.test(choice) ? 'ex-latin' : ''}">${text}</span>
        </button>
        ${listen ? `<button data-sound="${text}" aria-label="听 ${text}">${icon('listen')}</button>` : ''}
      </div>`;
    }).join('')}</div>`;
}

function stimulus(item) {
  const sort = item.kind === 'sort';
  const word = !isDictation(item) && item.kind !== 'odd' && item.word;
  const pseudo = item.transfer === 'pseudo';
  return `<div class="ex-stimulus">
    ${pseudo ? `<strong class="ex-alien">${icon('pseudo')} 外星词</strong>` : ''}
    <h2 id="ex-prompt" tabindex="-1" ${word ? 'aria-describedby="ex-word"' : ''}>${escape(item.prompt)}</h2>
    ${word ? `<div id="ex-word" class="ex-word" ${sort ? 'data-drag-word' : ''}>${sort ? icon('sort') : ''}${escape(word)}</div>` : ''}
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

// Keep shared letters in place and underline the spelling to look at again.
// Deleting an extra letter can leave no new letters to mark.
function correction(item, typed) {
  const word = item.answer;
  if (item.kind !== 'spell' || word === typed) return escape(word);
  let start = 0, tail = 0;
  while (word[start] && word[start] === typed[start]) start++;
  while (tail + start < Math.min(word.length, typed.length) && word.at(-1 - tail) === typed.at(-1 - tail)) tail++;
  const end = word.length - tail;
  return escape(word.slice(0, start)) + '<u>' + escape(word.slice(start, end)) + '</u>' + escape(word.slice(end));
}

// Pointer capture keeps sorting usable with touch, mouse and pen. Bins are
// ordinary answer buttons as well, so drag accuracy is never a prerequisite.
function enableSort(dialog, submit) {
  const word = dialog.querySelector('[data-drag-word]');
  let start, bin;
  function move(e) {
    if (start?.id !== e.pointerId) return;
    const x = e.clientX - start.x, y = e.clientY - start.y;
    word.style.transform = `translate(${x}px,${y}px)`;
    bin?.classList.remove('ex-over');
    bin = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ex-option');
    bin?.classList.add('ex-over');
  }
  function release(e) {
    if (start?.id !== e.pointerId) return;
    start = null;
    word.style.transform = '';
    word.classList.remove('ex-dragging');
    bin?.classList.remove('ex-over');
    if (e.type === 'pointerup' && bin) {
      const answer = bin.querySelector('[data-choice]').dataset.choice;
      // Let touchend reach the original drag target before replacing the DOM.
      // Otherwise Chrome can suppress the first tap on the next question.
      if (e.pointerType === 'touch') {
        requestAnimationFrame(() => {
          if (dialog.contains(word)) submit(answer);
        });
      } else submit(answer);
    }
    bin = null;
  }
  word.onpointerdown = e => {
    if (start || e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    word.setPointerCapture(e.pointerId);
    word.classList.add('ex-dragging');
  };
  word.onpointermove = move;
  word.onpointerup = e => { move(e); release(e); };
  word.onlostpointercapture = release;
}

export function showExam(dialog, { session, mode, title, onAnswer, onDone, onClose }) {
  const events = new AbortController();
  const opts = { signal: events.signal };
  const find = selector => dialog.querySelector(selector);
  let turn, playback = 0, hiddenAt;

  function finish(complete) {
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
      if (!turn.heard && !turn.typed) turn.start = performance.now();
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
    const heard = !(isDictation(item) || item.probeKey);
    turn = { item, typed: '', heard };
    dialog.dataset.itemId = item.id;
    dialog.dataset.kind = item.kind;
    dialog.innerHTML = `<div class="ex-sheet">
      <div class="ex-top">
        <span class="ex-symbol">${icon(mode)}</span>
        <strong id="ex-title">${escape(title)}</strong>
        <span class="ex-count">${previous?.fast ? icon('check') : ''}${done + 1} / ${total}</span>
        <button data-close aria-label="结束本轮">${icon('close')}</button>
      </div>
      <progress value="${done}" max="${total}" aria-label="本轮进度"></progress>
      ${stimulus(item)}
      <div class="ex-work">
        ${heard ? '' : listening()}
        ${item.kind === 'spell' ? keyboard(item.group.startsWith('py-')) : choices(item)}
      </div>
      <div class="ex-notice" role="status"></div>
    </div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    find('#ex-prompt').focus({ preventScroll: true });
    if (item.kind === 'sort') enableSort(dialog, submit);
    turn.start = performance.now();
    if (!heard) listen(probe(item), find('[data-listen]'), true);
  }

  function submit(text, assisted = false) {
    if (turn.done || turn.parent || !text) return;
    const { item } = turn;
    turn.done = true;
    ++playback;
    stop();
    const ms = Math.round(performance.now() - turn.start);
    const result = session.answer(text, ms, { assisted });
    onAnswer(item, result);
    if (result.correct && result.fast && !assisted) {
      effect('win');
      return next(result);
    }
    const caption = assisted ? '一起读一遍 · 这题不计分' :
      result.correct ? '答对了，下次再快一点' : '一起看看正确答案';
    const audio = item.transfer !== 'pseudo' && (item.audioText || item.audioKey);
    const hint = item.hint ? `<p>${escape(item.hint)}</p>` : '';
    const answer = escape(item.answer);
    // In a sound comparison the target word and the answer often differ.
    // Keep the two replay controls visibly paired with their own words.
    const focus = find('.ex-word');
    const replay = audio ? `<button data-correct aria-label="听题目读音">${icon('listen')}</button>` : '';
    if (focus) {
      const label = document.createElement('div');
      label.id = 'ex-word';
      label.className = 'ex-word';
      label.innerHTML = `${escape(item.word)} ${replay}`;
      focus.replaceWith(label);
    }
    const hearAnswer = item.choiceAudio?.[item.answer]
      ? `<button data-sound="${answer}" aria-label="听 ${answer}">${icon('listen')}</button>` : '';
    find('.ex-notice').textContent = '';
    find('.ex-work').innerHTML = `<div class="ex-feedback" role="status">
      <p>${caption}</p>
      <div>${!result.correct && !assisted ? `<s>${escape(text)}</s>${icon('next')}` : ''}
        <strong>${correction(item, text)}</strong>
        ${focus ? hearAnswer : replay}
      </div>${hint}
    </div>
    <button class="ex-go" data-next>${session.current() ? '下一题' : '看结果'}${icon('next')}</button>`;
    find('[data-next]').focus({ preventScroll: true });
    if (audio) listen(item, find('[data-correct]'));
  }

  function type(key) {
    if (turn.done || turn.parent || turn.item.kind !== 'spell') return;
    if (key === 'Backspace') turn.typed = turn.typed.slice(0, -1);
    else if (/^[a-z]$/i.test(key) && turn.typed.length < 16) turn.typed += key.toLowerCase();
    else return;
    const output = find('.ex-writing');
    output.textContent = turn.typed;
    output.classList.toggle('ex-long', turn.typed.length > 9);
    find('[data-submit]').disabled = !turn.typed;
    effect('click');
  }

  function readAloud() {
    ++playback;
    stop();
    turn.parent = true;
    find('.ex-work').hidden = true;
    const cue = document.createElement('div');
    cue.className = 'ex-parent';
    cue.innerHTML = `<p>请家长读出下面的内容</p>
      <strong>${escape(probe(turn.item).audioText)}</strong>
      <button class="ex-go" data-ready>藏起题目，交给孩子${icon('next')}</button>`;
    find('.ex-sheet').append(cue);
    find('[data-ready]').focus();
  }

  // A quick tap just after a drag can receive a touchend without a synthetic
  // click in Chrome. Handle those taps directly, keeping the same click path
  // for the keyboard, mouse and assistive technology. Leave scrolling alone.
  let finger;
  dialog.addEventListener('touchstart', e => {
    const button = e.target.closest('button');
    finger = button && e.touches.length === 1 ? { button, start: e.touches[0] } : null;
  }, { ...opts, passive: true });
  dialog.addEventListener('touchend', e => {
    if (!finger || !e.cancelable) return;
    const { button, start } = finger;
    finger = null;
    const end = e.changedTouches[0];
    if (!end || end.identifier !== start.identifier || !dialog.contains(button)) return;
    if (Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 12) return;
    e.preventDefault();
    button.click();
  }, { ...opts, passive: false });

  dialog.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const { item } = turn, data = button.dataset;
    if ('close' in data) finish(false);
    else if ('next' in data) next();
    else if ('choice' in data) submit(data.choice);
    else if ('submit' in data) submit(turn.typed);
    else if ('key' in data) {
      type(data.key);
      if (e.detail) find('#ex-prompt').focus({ preventScroll: true });
    }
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

  dialog.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing || turn.parent) return;
    const { key } = e;
    if (key === 'Enter' && (!e.target.closest('button') || e.target.matches('[data-submit], [data-next]'))) {
      e.preventDefault();
      if (e.repeat) return;
      if (turn.done) next();
      else if (turn.item.kind === 'spell') submit(turn.typed);
    } else if (!turn.done && turn.item.kind === 'spell' && (key === 'Backspace' || /^[a-z]$/i.test(key))) {
      e.preventDefault();
      if (e.target.closest('button')) find('#ex-prompt').focus({ preventScroll: true });
      if (!e.repeat || key === 'Backspace') type(key);
    } else if (!turn.done && !e.repeat && /^[1-9]$/.test(key)) {
      dialog.querySelectorAll('[data-choice]')[Number(key) - 1]?.click();
    }
  }, opts);
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    finish(false);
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
      if (!turn.done && !turn.heard && !turn.parent) listen(probe(turn.item), find('[data-listen]'), true);
    }
  }, opts);
  dialog.setAttribute('aria-labelledby', 'ex-title');
  next();
}
