(() => {
  'use strict';
  const C = window.CSCore;
  const { stops, library } = window.CSReading;
  const $ = selector => document.querySelector(selector);
  const stage = $('#stage');
  const liveStatus = $('#live-status');
  function announce(message) {
    if (liveStatus.textContent !== message) liveStatus.textContent = message;
  }

  const url = new URL(location.href);
  let lang = url.searchParams.get('lang');
  if (!['en', 'zh'].includes(lang)) {
    try { lang = localStorage.getItem('lucca-lang'); } catch { lang = 'zh'; }
  }
  const t = (zh, en) => lang === 'en' ? en : zh;
  const tr = pair => t(...pair);
  const many = (length, fn) => Array.from({ length }, (_, i) => fn(i)).join('');
  const random = count => Math.floor(Math.random() * count);
  const icons = {
    binary: '<rect x="2" y="4" width="5" height="7" rx="1"/><rect x="17" y="4" width="5" height="7" rx="1"/><path d="M12 4v7M4.5 15v5M19.5 15v5"/><rect x="9.5" y="14" width="5" height="7" rx="1"/>',
    gates: '<path d="M2 6h5v12H2m5-12h4a6 6 0 0 1 0 12H7m10-6h5"/><circle cx="3" cy="12" r="1"/>',
    origins: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7m8-10v5l4 3"/>',
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 7 7M6 10h8"/>',
    lamps: '<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM9 20h6m-4 3h2M12 17v-6l-2-2m2 2 2-2"/>',
    puzzles: '<path d="M4 4h6a3 3 0 1 1 5 0h5v6a3 3 0 1 0 0 5v5h-6a3 3 0 1 0-5 0H4v-5a3 3 0 1 1 0-5z"/>',
    pixels: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    telegraph: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7M3 18l6-7m12 7-6-7"/>',
    random: '<path d="M2 6h3c6 0 7 12 13 12h4m-4-4 4 4-4 4M2 18h3q3 0 5-4m4-5q2-3 4-3h4m-4-4 4 4-4 4"/>',
    reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
    book: '<path d="M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M5 9h4m-4 4h4m6-4h4m-4 4h4"/>',
    star: '<path d="m12 2 3 6.4 7 .9-5 5 1.2 7L12 18l-6.2 3.3 1.2-7-5-5 7-.9z" fill="#f7c95c"/>',
    next: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    check: '<path d="M3 12l6 6L21 5"/>',
    play: '<path d="m6 3 14 9-14 9z" fill="currentColor"/>',
    pause: '<path d="M8 4v16m8-16v16" stroke-width="4"/>',
    step: '<path d="m5 4 11 8-11 8zM20 4v16"/>',
    link: '<path d="M8 5H4v15h15v-4M10 14 21 3m-8 0h8v8"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">${icons[name]}</svg>`;
  const button = (action, label, cls = '', attrs = '') =>
    `<button type="button" class="${cls}" data-act="${action}" ${attrs}>${label}</button>`;
  const link = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}${icon('link')}</a>`;
  const source = ([label, href]) => `<div class="source">${t('延伸阅读', 'Further reading')} ${link(href, label)}</div>`;
  const drawer = (label, content, id) => `<details id="${id}"><summary>${label}${icon('plus')}</summary>${content}</details>`;
  const note = (title, text) => `<aside class="note">${icon('lamps')}<div><strong>${title}</strong> ${text}</div></aside>`;
  const useCase = (zh, en) => note(t('这能用来干嘛？', 'What is this for?'), t(zh, en));
  const heading = (title, modes = '') => `<div class="heading"><h2 id="lab-title">${title}</h2>${modes}</div>`;

  function selector(key, choices, active, label, cls = '') {
    return `<div class="options ${cls}" role="group" aria-label="${label}">${Object.entries(choices).map(([id, name]) =>
      button(key + ':' + id, (key === 'mode' ? icon(id) : '') + name, '',
        'data-' + key + '="' + id + '" aria-pressed="' + (id === String(active)) + '"')).join('')}</div>`;
  }

  let lab = 'binary';
  function renderTabs() {
    const names = {
      binary: t('二进制工坊', 'Binary'),
      gates: t('逻辑门', 'Logic gates'),
      origins: t('计算机起源', 'Origins'),
      search: t('二分查找', 'Binary search'),
    };
    $('#labs').ariaLabel = t('实验室', 'Labs');
    $('#labs').innerHTML = Object.entries(names).map(([id, name]) =>
      button('lab:' + id, icon(id) + name, '', `data-lab="${id}" data-testid="tab-${id}" aria-pressed="${id === lab}"`)).join('');
  }

  function renderLibrary() {
    const open = [...document.querySelectorAll('#library details[open]')].map(d => d.id);
    $('#library').innerHTML = `<h2 id="reading-title">${icon('book')}${t('给爸爸的亲子共读资料库', 'Read together with Dad')}</h2>` +
      library.map((entry, i) => drawer(
        `<span class="index">0${i + 1}</span><span>${tr(entry.title)}</span>`,
        `<article>${entry.sections.map((part, j) => `<h3>${i === 3 ? j + 1 + '. ' : ''}${part.url ?
          link(part.url, tr(part.title)) : tr(part.title)}</h3><p>${tr(part.body)}</p>`).join('')}
        ${entry.source ? source(entry.source) : ''}</article>`, 'reading-' + i)).join('');
    for (const id of open) document.getElementById(id).open = true;
  }

  // Binary workshop
  let mode = 'lamps';
  let number = 13;
  let ripple = null;
  const puzzle = { type: 'make', target: 13, value: 0, mask: 0, hint: false, tried: false, solved: false, position: 1 };
  let pixels = C.draw([], 'heart');
  let pixelRow = 0;
  let picture = 'heart';
  let word = 'HI';
  let width = 5;
  let telegramTimer;
  let playingLetter = -1;

  function lamp(on) {
    return `<svg viewBox="0 -6 100 120" aria-hidden="true" class="bulb ${on ? 'lit' : ''}">
      ${on ? '<use href="#rays"/>' : ''}<use href="#filament"/></svg>`;
  }

  function blocks(weight) {
    return `<span class="blocks w${weight}" aria-hidden="true">${many(weight, () => '<i></i>')}</span>`;
  }

  function bank(value, kind, flips = []) {
    return `<div class="bank ${kind}">${C.WEIGHTS.map(weight => {
      const bit = Number(Boolean(value & weight));
      const index = flips.indexOf(weight);
      const predict = kind === 'carry' && !puzzle.solved;
      const selected = predict && (puzzle.mask & weight) !== 0;
      const inert = kind === 'read' || (kind !== 'lamps' && puzzle.solved);
      const label = predict ? t('猜这盏灯会变', 'Predict a change at') : t('开关', 'Switch');
      const toggle = `<span class="switch ${bit ? 'on' : ''}">${bit}</span>`;
      const inner = `${lamp(bit)}${toggle}<b>${weight}</b>${kind === 'lamps' ? blocks(weight) : ''}
        ${predict ? '<span class="mark">' + (selected ? icon('check') : '') + '</span>' : ''}`;
      const cls = 'column' + (index >= 0 ? ' flipped' : '') + (selected ? ' selected' : '');
      const attrs = `style="--order:${index}" data-bit="${weight}"`;
      if (inert) return `<div class="${cls}" ${attrs}>${inner}</div>`;
      return button('bit:' + weight, inner, cls,
        `${attrs} aria-label="${label} ${weight}, ${bit}" aria-pressed="${predict ? selected : !!bit}"`);
    }).join('')}</div>`;
  }

  const terms = value => C.parts(value).join(' + ') || '0';
  const sum = value => terms(value) + ' = ' + value;
  const screws = '<i class="screws" aria-hidden="true"></i>';
  function lamps() {
    let tip = t('先凑出 7，再按「+1」。哪几盏灯变了？',
      'Make 7, then press +1. Which lamps change?');
    if (number === 63) tip = t('六盏灯全亮了，最大是 63！再加 1 会怎样？',
      'All six are lit. You reached 63! What happens if you add one more?');
    if (ripple && number !== 63) {
      const path = ripple.flips.join(' → ');
      tip = ripple.overflow ? t('六盏灯全灭了！63 加 1 要用第七盏灯，这里又回到 0。',
        'All six go dark! 63 + 1 needs a seventh lamp, so this counter wraps to 0.') :
        t(`从右向左，${path}。遇到亮灯就熄灭并向左进一位，遇到灭灯就点亮，停下。`,
          `Follow ${path}. Turn off each lit lamp and carry left. Light the first dark one and stop.`);
    }
    const bits = [...C.binary(number)];
    const digits = bits.join(' ');
    let reading = t(`十进制 ${number}，二进制 ${digits}。`, `Decimal ${number}, binary ${digits}.`);
    if (ripple) {
      const flips = ripple.flips.join(t('、', ', '));
      reading += ripple.overflow ? ' ' + tip :
        t(`进位时，${flips} 号灯翻转了。`, ` The carry flipped ${ripple.flips.length === 1 ? 'lamp' : 'lamps'} ${flips}.`);
    }
    announce(reading);
    return `<div class="bench lamp-bench">
      <div class="instruments dotted">${screws}
        <p class="guide">${t('点一下开关，把亮灯下面的积木加起来。', 'Tap a switch. Count the blocks under lit lamps.')}</p>
        ${bank(number, 'lamps', ripple?.flips)}
      </div>
      <div class="meter">
        <div class="reading">
          <div class="decimal"><span>${t('十进制', 'Decimal')}</span><output id="decimal" aria-live="off">${number}</output></div>
          <div class="code"><span>${t('二进制', 'Binary')}</span>
            <output id="binary" aria-live="off">${bits.map(b => `<b class="digit-${b}">${b}</b>`).join('')}</output>
          </div>
          <div id="formula">${sum(number)}</div>
        </div>
        <div class="actions">
          ${button('carry', t('+1 看进位', '+1 Carry'), 'primary')}
          ${button('reset', icon('reset') + t('全部归零', 'Reset'))}
          ${button('random', icon('random') + t('随机一个数', 'Random'))}
        </div>
      </div>
    </div>${note(t('试一试', 'Try it'), tip)}`;
  }
  function newPuzzle(type, next) {
    let target = type === 'make' ? 13 : type === 'read' ? 21 : 7;
    if (next) {
      target = 1 + (puzzle.target + random(62)) % 63;
      if (type === 'carry') target |= 1;
      if (target === puzzle.target) target = target === 63 ? 1 : target + 2;
    }
    Object.assign(puzzle, { type, target, value: 0, mask: 0, hint: false, tried: false, solved: false, position: random(4) });
  }

  function puzzles() {
    const { target, type, value, hint, solved, tried, position } = puzzle;
    const adding = type === 'carry';
    const changes = C.carry(target);
    const shown = type === 'make' ? value : adding && solved ? changes.result : target;
    const prompt = type === 'make' ? t('点亮灯泡凑出', 'Light the lamps to make') + ` <em>${target}</em>` :
      adding ? t(`${target} 再加 1，哪几盏灯会变？`, `${target} plus 1. Which lamps change?`) :
        t('这排灯泡代表几？', 'What number do the lamps show?');
    const options = selector('puzzle', { make: t('凑数', 'Make'), read: t('读数', 'Read'), carry: t('猜进位', 'Carry') },
      type, t('挑战玩法', 'Challenge'), 'small');
    let answer, clue, encouragement, solution = '';
    if (type === 'make') {
      answer = `<output class="equation" aria-live="off">${sum(value)}</output>`;
      clue = t('从放得下的最大一块开始。', 'Start with the largest block that fits. ') + sum(target);
      encouragement = t('有点多了，关掉一盏再看看。', 'A little high. Try turning one off.');
    } else if (type === 'read') {
      answer = `<div class="answers">${C.choices(target, position).map(n =>
        button('answer:' + n, n, n === target && solved ? 'primary' : '', solved ? 'disabled' : '')).join('')}</div>`;
      clue = t('把亮着的灯加起来：', 'Add the lit lamps: ') + terms(target);
      encouragement = t('再数数看，只加亮着的灯。', 'Try counting just the lit lamps.');
      solution = sum(shown);
    } else {
      answer = solved ? `<div class="equation">${C.binary(target)} → ${C.binary(shown)}</div>` :
        `<p>${t('点选所有会变的灯，再核对。', 'Mark every lamp that will change, then check.')}</p>`;
      const path = changes.flips.join(' → ');
      clue = t(`从 1 开始依次翻转 ${path}。`, `Flip ${path} in order.`);
      encouragement = changes.overflow ?
        t('六盏灯都亮着，再加 1 就会全部熄灭，回到 0。', 'All six lamps are lit. Adding 1 turns them all off and wraps back to 0.') :
        t('从最右边开始，找到第一盏没亮的灯。', 'Start on the right. Find the first dark lamp.');
      solution = changes.overflow ? t('第七盏灯接住进位，63 + 1 = 64。', 'A seventh lamp takes the carry. 63 + 1 = 64.') :
        target + ' + 1 = ' + shown;
    }
    const feedback = solved ? (t('猜对了！', 'You got it!') + ' ' + solution).trim() :
      hint ? clue : tried || (type === 'make' && value > target) ? encouragement : '';
    announce(type === 'make' ? (sum(value) + ' ' + feedback).trim() : feedback);
    return `<div class="bench puzzle-bench dotted">${options}
      <h3>${prompt}</h3>
      ${bank(shown, type, adding && solved ? changes.flips : [])}
      ${answer}
      <div class="feedback">
        ${solved ? `<strong class="stamp">${icon('star')}${feedback}</strong>` : feedback}
      </div>
      <div class="row">
        ${!solved ? button('hint', icon('lamps') + t('提示', 'Hint')) : ''}
        ${adding && !solved ? button('check', icon('check') + t('核对', 'Check'), 'primary') : ''}
        ${button('next', t('下一题', 'Next') + icon('next'), solved ? 'primary' : '')}
      </div></div>`;
  }

  function pixelBoard() {
    const rows = C.pixelRows(pixels);
    const current = rows[pixelRow];
    const rowLabel = t('第 ' + (pixelRow + 1) + ' 行', 'Row ' + (pixelRow + 1));
    announce(`${rowLabel} ${[...current.bits].join(' ')} = ${current.byte}`);
    return `<div class="bench pixel-bench">
      <div class="pixel-tools">
        ${selector('picture', { heart: t('爱心', 'Heart'), smiley: t('笑脸', 'Smiley'), rocket: t('火箭', 'Rocket'), cat: t('小猫', 'Cat') },
          picture, t('图案', 'Patterns'))}
        <div class="row">${button('draw:clear', t('清空', 'Clear'))}${button('draw:invert', t('反色', 'Invert'))}</div>
      </div>
      <output class="byte-preview" aria-live="off">
        ${rowLabel} <code>${current.bits} = ${current.byte}</code>
      </output>
      <div class="bitmap">${rows.map(({ bits }, r) => [...bits].map((bit, col) =>
        button('draw:' + (8 * r + col), '', 'pixel', `aria-pressed="${bit === '1'}" aria-label="${t(
          '第 ' + (r + 1) + ' 行，第 ' + (col + 1) + ' 列', 'Row ' + (r + 1) + ', column ' + (col + 1))}"`)).join('')).join('')}</div>
      <div class="byte-labels"><span>${t('行', 'Row')}</span><span>${t('二进制', 'Binary')}</span><span>${t('十进制', 'Decimal')}</span></div>
      <div class="bytes">${rows.map(({ bits, byte }, i) =>
        `<div aria-current="${i === pixelRow}"><span>${i + 1}</span><code>${bits}</code><b>${byte}</b></div>`).join('')}</div>
      </div>${note(t('一行一个字节', 'One byte per row'), t('点一格，看看同一行的数字怎么变。这里 1 表示涂色，0 表示空白。8 个格子正好用 8 位来记。', 'Tap a square and watch its row change. A 1 paints a pixel and a 0 leaves it blank. Eight squares fit in eight bits.'))}`;
  }

  function telegram() {
    announce('');
    return `<div class="bench telegram">
      <div class="entry">
        <label for="word">${t('输入 1–8 个字母', 'Enter 1–8 letters')}</label>
        <input type="text" id="word" maxlength="8" value="${word}" autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="A–Z">
        <div class="row">${['HI', 'LUCCA', 'CAT', 'MOM', 'DAD'].map(w => button('word:' + w, w)).join('')}</div>
        ${selector('width', { 5: t('5 位字母码', '5-bit alphabet'), 8: t('8 位 ASCII', '8-bit ASCII') }, width, t('编码', 'Encoding'))}
        <p>${width === 5 ? 'A = 1, B = 2, …, Z = 26' : 'A = 65, B = 66, …, Z = 90'}</p>
        ${button('send', '', 'primary', 'id="send"')}
      </div>
      <div id="message" class="dotted"></div>
    </div>`;
  }

  function showMessage() {
    const sending = playingLetter >= 0;
    $('#send').innerHTML = sending ? icon('pause') + t('停止', 'Stop') : icon('play') + t('发送电报', 'Play telegraph');
    $('#send').disabled = !word;
    $('#message').innerHTML = C.encode(word, width).map(({ letter, value, bits }, i) =>
      `<div class="signal ${i === playingLetter ? 'sending' : ''}"><strong>${letter}</strong>
        <span class="beacons">${[...bits].map(bit => `<span class="beacon b${bit}">${bit}</span>`).join('')}</span>
        <b>${value}</b></div>`).join('') || '<p>' + t('输入字母或点一个单词。', 'Type letters or choose a word.') + '</p>';
  }

  function silence() {
    clearInterval(telegramTimer);
    playingLetter = -1;
  }

  function transmit() {
    if (playingLetter >= 0) silence();
    else {
      playingLetter = 0;
      telegramTimer = setInterval(() => {
        if (++playingLetter === word.length) silence();
        showMessage();
      }, 820);
    }
    showMessage();
  }

  function binaryLab() {
    const modes = selector('mode', {
      lamps: t('灯泡开关', 'Lamps'), puzzles: t('数字挑战', 'Puzzles'),
      pixels: t('像素画板', 'Pixels'), telegraph: t('秘密电报', 'Telegraph'),
    }, mode, t('二进制工坊', 'Binary workshop'), 'modes');
    const titles = {
      lamps: t('六盏灯，能数到几？', 'How high can six lamps count?'),
      puzzles: t('数字小挑战', 'Number puzzles'),
      pixels: t('8 × 8 像素画板', '8 × 8 pixel art'),
      telegraph: t('秘密字母电报', 'Secret letter telegraph'),
    };
    return heading(titles[mode], modes) + ({ lamps, puzzles, pixels: pixelBoard, telegraph: telegram })[mode]();
  }
  // Logic bench. Keep HTML switches and the drawing in the same 360 × 210
  // coordinate system so their positions stay aligned when the page resizes.
  let gate = 'and';
  const inputs = [0, 0];

  function circuit(outputs) {
    const [a, b] = inputs;
    const [out, carry] = outputs;
    let switches = '';
    const toggle = (index, x, y) => {
      const on = inputs[index];
      switches += button('input:' + index, 'AB'[index] + `<span class="switch ${on ? 'on' : ''}">${on}</span>`,
        'contact', `style="left:${x / 3.6}%;top:${y / 2.1}%" data-input="${'AB'[index]}" aria-pressed="${!!on}"`);
    };
    const wire = (d, live) => `<path class="wire" d="${d}"/>${live ? `<path class="flow" d="${d}"/>` : ''}`;
    const dot = (x, y) => `<circle class="junction" cx="${x}" cy="${y}" r="3.5"/>`;
    const label = (x, y, text) => `<text x="${x}" y="${y}">${text}</text>`;
    const bulb = (on, x, base, scale) =>
      `<g class="bulb ${on ? 'lit' : ''}" transform="translate(${x} ${base}) scale(${scale}) translate(-50 -109)">
        ${on ? '<use href="#rays"/>' : ''}<use href="#filament"/></g>`;
    const blade = (x, y, on, powered) => wire(`M${x - 20} ${y}l40 ${on ? 0 : -13}`, powered) +
      dot(x - 20, y) + dot(x + 20, y);
    let drawing;
    if (gate === 'and' || gate === 'or') {
      drawing = wire('M19 132V110H45', true) + wire('M258 110H294M306 110V187H19V143', out) +
        '<path class="symbol" d="M8 132h22m-17 11h12"/>' + bulb(out, 300, 111, .89);
      if (gate === 'and') {
        toggle(0, 95, 66);
        toggle(1, 204, 66);
        drawing += wire('M45 110H75', true) + blade(95, 110, a, true) +
          wire('M115 110H184', a) + blade(204, 110, b, a) + wire('M224 110H258', out);
      } else {
        drawing += wire('M45 110V71H128M45 110V157H128', true) +
          wire('M168 71H258V110', a) + wire('M168 157H258V110', b) +
          blade(148, 71, a, true) + blade(148, 157, b, true) + dot(45, 110) + dot(258, 110);
        toggle(0, 148, 33);
        toggle(1, 148, 119);
      }
    } else if (gate === 'not') {
      toggle(0, 60, 120);
      drawing = wire('M64 120H146', a) + wire('M217 120H304', out) +
        '<path class="symbol" d="M146 81l62 39-62 39Z"/><circle class="symbol" cx="215" cy="120" r="7"/>' +
        label(178, 185, 'NOT') + bulb(out, 304, 121, .88);
    } else {
      toggle(0, 54, 53);
      toggle(1, 54, 158);
      drawing = wire('M54 53H119V43H179M119 53V148H165', a) +
        '<path d="M144 155a7 7 0 0 0 0-14" fill="none" stroke="var(--surface)" stroke-width="8"/>' +
        wire('M54 158H144V168H165M144 158V155a7 7 0 0 0 0-14V63H179', b) + dot(119, 53) + dot(144, 158) +
        wire('M230 53H306', out) + wire('M231 158H306', carry) +
        '<path class="symbol" d="M164 29q24 24 0 48 45 0 66-24-21-24-66-24Z M165 134h42a24 24 0 0 1 0 48h-42Z"/>' +
        '<path d="M156 29q24 24 0 48" fill="none" stroke="var(--ink)" stroke-width="1.8"/>' +
        label(197, 58, 'XOR') + label(195, 163, 'AND') +
        bulb(out, 306, 54, .46) + bulb(carry, 306, 159, .46) +
        label(306, 76, t('本位', 'Sum') + ' ' + out) + label(306, 182, t('进位', 'Carry') + ' ' + carry);
    }
    return `<div class="circuit"><svg viewBox="0 0 360 210" aria-hidden="true">${drawing}</svg>${switches}</div>`;
  }

  const tableHead = labels => `<thead><tr>${labels.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead>`;
  function gateLab() {
    const [a, b] = inputs;
    const outputs = C.gate(gate, a, b);
    const kinds = {
      and: t('与门 AND', 'AND'), or: t('或门 OR', 'OR'), not: t('非门 NOT', 'NOT'), half: t('1 位加法器', 'Half-adder'),
    };
    const tips = {
      and: t('两只开关串成一条路。都接通，灯才亮。', 'Both switches share one path. Close both to light the lamp.'),
      or: t('两条路并排，接通任意一条，灯就亮。', 'Two paths run side by side. Either one can light the lamp.'),
      not: t('小圆圈把信号反过来。开关关着，灯反而亮了。', 'The little circle flips the signal. Switch off to light the lamp.'),
      half: t('半加器用异或门算本位，与门算进位。读答案时，进位写在左边。', 'XOR gives the sum bit. AND gives the carry. Write the carry on the left.'),
    };
    // The circuit returns sum then carry. Write the high bit first in both the equation and table.
    const displayBits = bits => gate === 'half' ? [bits[1], bits[0]] : bits;
    const operation = gate === 'half' ? `${a} + ${b}` : gate === 'not' ? `NOT ${a}` : `${a} ${gate.toUpperCase()} ${b}`;
    const equation = operation + ' = ' + displayBits(outputs).join('');
    const names = gate === 'not' ? ['A'] : ['A', 'B'];
    const results = gate === 'half' ? [t('进位', 'Carry'), t('本位', 'Sum')] : [t('输出', 'Output')];
    announce(equation);
    return heading(t('开关逻辑门与加法器', 'Logic gates and addition'),
      selector('gate', kinds, gate, t('逻辑门', 'Logic gates'), 'gate-options')) +
      `<div class="bench gate-bench">
        <div class="dotted diagram">${screws}${circuit(outputs)}</div>
        <div class="table-side">
          <output class="equation" id="gate-result" aria-live="off">${equation}</output>
          <p>${tips[gate]}</p>
          <table class="truth"><caption>${t('真值表', 'Truth table')}</caption>
            ${tableHead([...names, ...results])}
            <tbody>${C.truthTable(gate).map(({ input, output }) =>
              `<tr ${input.every((v, i) => v === inputs[i]) ? 'aria-current="true"' : ''}>
                ${[...input, ...displayBits(output)].map(bit => `<td>${bit}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </div>` + useCase('手机芯片里有数十亿个微小的晶体管，像开关一样一起工作。你按下快门时，电路正忙着把亮度和颜色加起来。',
        'A phone chip has billions of tiny transistors acting like switches. Tap the shutter and circuits add up light and colour values for your photo.');
  }
  // Origins and paper tape
  let stop = 0;
  let initial = C.machine('flip');
  let m = initial;
  let lastRule;
  let timer = null;

  function milestone() {
    const item = stops[stop];
    return `<div class="story">
      <svg class="plate" viewBox="0 0 200 136" aria-hidden="true">${item.plate}</svg>
      <div><span class="date">${tr(item.date)}</span><h3>${tr(item.title)}</h3>
        <p>${tr(item.story)}</p>
        ${drawer(`<span>${t('给爸爸看的深度资料', 'Deep dive for Dad')}</span>`,
          `<article>${item.notes.map(pair => `<p>${tr(pair)}</p>`).join('')}${source(item.source)}</article>`, 'deep-dive')}
      </div></div>`;
  }

  function stateName(state) {
    const names = {
      flip: t('翻转', 'Flip'), add: t('加一', 'Add 1'), take: t('取左端', 'Take left'),
      seek0: t('带 0 右移', 'Seek 0'), seek1: t('带 1 右移', 'Seek 1'),
      test0: t('比对 0', 'Test 0'), test1: t('比对 1', 'Test 1'), back: t('返回', 'Return'),
      halt: t('停机', 'Halt'), yes: t('停机 · 对称', 'Halt · palindrome'), no: t('停机 · 不对称', 'Halt · not a palindrome'),
    };
    return names[state];
  }

  function originsLab() {
    const programs = { flip: t('翻转 0 和 1', 'Flip bits'), inc: t('二进制加 1', 'Binary +1'), palindrome: t('检查回文', 'Palindrome') };
    return heading(t('计算机起源时间轴', 'Origins of computing')) +
      `<div class="timeline">${stops.map((item, i) => button('stop:' + i,
        `<small>${tr(item.date)}</small><span>${tr(item.name)}</span>`, '',
        `data-stop="${i}" aria-pressed="${i === stop}"`)).join('')}</div>
      <div class="bench exhibit">${milestone()}</div>
      <section id="machine">
        <div class="heading"><h2>${t('迷你图灵机', 'Mini Turing machine')}</h2>
          ${selector('program', programs, m.program, t('程序', 'Program'))}</div>
        <div class="bench">
          <div class="dotted tape-area">
            <p>${t('先点纸带改数字。每走一步，读写头就照着高亮的规则做一次。', 'Tap the tape to edit it. Each step follows the highlighted rule.')}</p>
            <div id="tape">
              ${many(11, i => i === 0 || i === 10 ? '<span class="square margin"></span>' :
                button('cell:' + i, '', 'square', `data-cell="${i}"`))}
              <svg id="head" viewBox="0 0 44 34" aria-hidden="true">
                <path d="M6 1h32v16L22 32 6 17Z" stroke="#835118" stroke-width="1.7" fill="url(#brass)"/>
                <circle cx="22" cy="12" r="5" fill="#9b3325"/>
              </svg>
            </div>
            <div class="row tape-controls">
              ${button('step', icon('step') + t('单步', 'Step'))}
              ${button('play', '', 'primary')}
              ${button('rewind', icon('reset') + t('重置', 'Reset'))}
              ${button('blank', t('清空纸带', 'Blank tape'))}
            </div>
          </div>
          <div class="transition">
            <div class="status">
              <span id="state"></span><span>${t('步数', 'Steps')} <b id="steps"></b></span>
            </div>
            <p>${m.program === 'palindrome' ?
              t('每次擦掉左右两端，看看它们是否相同。表里只列出当前状态的规则。', 'Erase the two ends and compare them. The table shows the rules for the current state.') :
              t('下划线表示空白。纸带两端各留一个空格。', 'An underscore means blank. Each end has a spare square.')}</p>
            <table class="rules">
              ${tableHead([t('状态', 'State'), t('读', 'Read'), t('写', 'Write'), t('移动', 'Move'), t('新状态', 'Next state')])}
              <tbody></tbody>
            </table>
          </div>
        </div>
      </section>`;
  }

  function paintTape() {
    const active = C.activeRule(m) || lastRule;
    const tape = $('#tape');
    tape.style.setProperty('--pos', m.head);
    tape.style.setProperty('--col', m.head % 6);
    tape.style.setProperty('--row', Math.floor(m.head / 6));
    tape.querySelectorAll('.square').forEach((cell, i) => {
      cell.textContent = m.tape[i];
      cell.setAttribute('aria-current', i === m.head);
      if (cell.tagName === 'BUTTON') {
        cell.disabled = !!m.steps || !!timer;
        cell.ariaLabel = t('第 ' + (i + 1) + ' 格', 'Cell ' + (i + 1)) + ', ' + m.tape[i];
      }
    });
    const state = stateName(m.state);
    $('#state').textContent = state;
    $('#state').dataset.state = m.state;
    $('#steps').textContent = m.steps;
    announce(t(`第 ${m.steps} 步，${state}，第 ${m.head + 1} 格。`, `Step ${m.steps}, ${state}, cell ${m.head + 1}.`));
    $('[data-act="step"]').disabled = m.halted || !!timer;
    const play = $('[data-act="play"]');
    play.disabled = m.halted;
    play.innerHTML = timer ? icon('pause') + t('暂停', 'Pause') : icon('play') + t('自动运行', 'Play');
    $('.rules tbody').innerHTML = C.PROGRAMS[m.program].rules.filter(rule => rule[0] === active[0]).map(rule => {
      const [state, read, write, move, next] = rule;
      return `<tr ${rule === active ? 'aria-current="true"' : ''}><td>${stateName(state)}</td><td>${read}</td>
        <td>${write}</td><td>${move < 0 ? '←' : move > 0 ? '→' : '·'}</td><td>${stateName(next)}</td></tr>`;
    }).join('');
  }

  function pause() {
    clearInterval(timer);
    timer = null;
  }

  function advance() {
    lastRule = C.activeRule(m);
    m = C.step(m);
    if (m.halted) pause();
    paintTape();
  }

  function rewind(next) {
    pause();
    initial = m = next;
    lastRule = null;
    paintTape();
  }

  // Search
  let player = 'computer';
  let secret = 1 + random(64);
  let hunt = C.search();

  function searchLab() {
    const computer = player === 'computer';
    const { low, high, path, turns, found, direction, guess, conflict } = hunt;
    const pivot = C.middle(hunt);
    const modes = selector('player', { computer: t('电脑猜你想的数', 'Computer guesses'), you: t('你猜电脑的数', 'You guess') },
      player, t('谁来猜', 'Who guesses'));
    const question = found ? t(`答案是 ${low}！`, `It’s ${low}!`) : computer ?
      t(`是 ${pivot} 吗？`, `Is it ${pivot}?`) : t('你猜是几？', 'What’s your guess?');
    const clue = conflict ? t('这边没有数了，换个提示试试。', 'No numbers on that side. Try another clue.') :
      found ? (direction === 0 ? t('猜中了！', 'Exactly!') : t('只剩一个数，不用再猜了。', 'One left. No more guesses needed.')) :
      !turns ? (computer ? t('心里想一个 1 到 64 的数。', 'Think of a number from 1 to 64.') :
        t('我选好了，点一个数来猜。', 'I picked a secret. Tap a number.')) :
      (direction > 0 ? t(`比 ${guess} 大，保留右边。`, `Higher than ${guess}. Keep the right side.`) :
        t(`比 ${guess} 小，保留左边。`, `Lower than ${guess}. Keep the left side.`));
    const remaining = high - low + 1;
    announce(`${clue} ${question} ` + t(`剩余 ${remaining} 个数，已猜 ${turns} 次。`, `${remaining} left. Steps ${turns}.`));
    return heading(t('猜数字，每次砍一半', 'Cut the range in half'), modes) +
      `<div class="bench search-bench">
        <div class="search-controls">
          <p>${clue}</p>
          <h3 id="question">${found ? icon('star') : ''}${question}</h3>
          <div class="clues">
            ${found ? '' : computer ?
              button('reply:-1', t('猜大了，我的更小', 'Too high. Mine is smaller.')) +
              button('reply:0', t('猜中了！', 'That’s it!'), 'primary') +
              button('reply:1', t('猜小了，我的更大', 'Too low. Mine is bigger.')) :
              button('middle', t('选正中间', 'Pick middle') + ' · ' + pivot, 'primary')}
            ${button('restart', icon('reset') + t('重新开始', 'Start again'), found ? 'primary' : '')}
          </div>
          <div class="count"><span>${t('剩余', 'Left')} <b id="remaining">${remaining}</b></span>
            <span>${t('步数', 'Steps')} <b id="turns">${turns}</b></span>
            ${computer ? '<small>' + t('最多 6 步', '6 at most') + '</small>' : ''}</div>
          <div class="decisions">${many(Math.max(6, path.length), i =>
            `<b class="beacon b${path[i] ?? ''}">${path[i] ?? '·'}</b>`)}</div>
          <p>${t('0 留小的一边，1 留大的一边。', '0 keeps the smaller side, 1 the larger.')}</p>
        </div>
        <div class="numbers">${many(64, i => {
          const n = i + 1;
          const eliminated = n < low || n > high;
          const cls = eliminated ? 'out' : found ? 'winner' : n === pivot ? 'middle' : '';
          return computer ? `<span class="${cls}">${n}</span>` :
            button('guess:' + n, n, cls, eliminated || found ? 'disabled' : '');
        })}</div>
      </div>
      ${note(t('2⁶ = 64', '2⁶ = 64'), t('六盏灯能摆出 64 种图样。每次都选中间，最多 6 步就能锁定一个数。选在两头可能要多猜几次。',
        'Six lamps make 64 patterns. Pick the middle every time and you’ll know the answer in at most 6 steps. Edge guesses can take longer.'))}
      ${useCase('字典和通讯录都排好了顺序，翻到中间就知道该往哪边找。就算有十亿条排好序的记录，能直接跳到中间的话，约 30 次比较就够了。',
        'A dictionary or contact list is sorted, so a peek in the middle tells you which way to go. With direct access to the middle, even a billion sorted records take about 30 comparisons.')}`;
  }
  function renderStage() {
    const open = lab === 'origins' && $('#deep-dive')?.open;
    stage.innerHTML = ({ binary: binaryLab, gates: gateLab, origins: originsLab, search: searchLab })[lab]();
    if (lab === 'binary' && mode === 'telegraph') showMessage();
    if (lab === 'origins') {
      if (open) $('#deep-dive').open = true;
      paintTape();
    }
  }

  function language(next) {
    lang = next;
    document.documentElement.lang = t('zh-CN', 'en');
    $('h1').textContent = t('计算机启蒙馆', 'Computing Hall');
    document.title = $('h1').textContent + ' · lucca';
    $('#home').ariaLabel = t('返回首页', 'Back to home');
    $('.languages').ariaLabel = t('语言', 'Language');
    for (const el of document.querySelectorAll('[data-lang]')) el.ariaPressed = el.dataset.lang === lang;
    try { localStorage.setItem('lucca-lang', lang); } catch {
      // The URL still works if a private browser denies storage.
    }
    renderTabs();
    renderStage();
    renderLibrary();
  }

  function switchBit(weight) {
    if (mode === 'lamps') {
      number = C.toggle(number, weight);
      ripple = null;
    } else if (puzzle.type === 'make') {
      puzzle.value = C.toggle(puzzle.value, weight);
      puzzle.solved = puzzle.value === puzzle.target;
    } else {
      puzzle.tried = false;
      puzzle.mask = C.toggle(puzzle.mask, weight);
    }
  }

  function updateWord(event) {
    if (event.target.id !== 'word' || event.isComposing) return;
    silence();
    const field = event.target;
    const cursor = C.cleanWord(field.value.slice(0, field.selectionStart)).length;
    field.value = word = C.cleanWord(field.value);
    field.setSelectionRange(cursor, cursor);
    showMessage();
  }
  stage.addEventListener('input', updateWord);
  stage.addEventListener('compositionend', updateWord);

  document.addEventListener('click', event => {
    const el = event.target.closest('button');
    if (!el || el.disabled) return;
    if (el.dataset.lang) {
      url.searchParams.set('lang', el.dataset.lang);
      history.replaceState(null, '', url);
      language(el.dataset.lang);
      return;
    }

    if (!el.dataset.act) return;
    const [action, arg] = el.dataset.act.split(':');
    const n = Number(arg);
    const focused = el === document.activeElement;
    switch (action) {
      case 'lab':
        silence();
        pause();
        lab = arg;
        renderTabs();
        break;
      case 'mode': silence(); mode = arg; break;
      case 'bit': switchBit(n); break;
      case 'carry': ripple = C.carry(number); number = ripple.result; break;
      case 'random': number = (number + 1 + random(63)) % 64; ripple = null; break;
      case 'reset': number = 0; ripple = null; break;
      case 'puzzle': newPuzzle(arg, false); break;
      case 'hint': puzzle.hint = true; break;
      case 'next': newPuzzle(puzzle.type, true); break;
      case 'answer':
      case 'check':
        puzzle.hint = false;
        puzzle.tried = true;
        puzzle.solved = action === 'answer' ? n === puzzle.target :
          puzzle.mask === (puzzle.target ^ C.carry(puzzle.target).result);
        break;
      case 'picture':
      case 'draw':
        picture = action === 'picture' ? arg : '';
        pixelRow = Number.isInteger(n) ? Math.floor(n / 8) : 0;
        pixels = C.draw(pixels, Number.isInteger(n) ? n : arg);
        break;
      case 'word': silence(); word = arg; break;
      case 'width': silence(); width = n; break;
      case 'send': transmit(); return;
      case 'gate': gate = arg; break;
      case 'input': inputs[n] ^= 1; break;
      case 'stop': stop = n; $('#deep-dive').open = false; break;
      case 'program':
        pause();
        initial = m = C.machine(arg);
        lastRule = null;
        break;
      case 'cell': rewind(C.editTape(m, n)); return;
      case 'blank': rewind(C.machine(m.program, '')); return;
      case 'rewind': rewind(initial); return;
      case 'step': advance(); return;
      case 'play':
        if (timer) pause();
        else timer = setInterval(advance, 520);
        paintTape();
        return;
      case 'player':
      case 'restart':
        if (action === 'player') player = arg;
        hunt = C.search();
        secret = 1 + random(64);
        break;
      case 'reply': hunt = C.narrow(hunt, C.middle(hunt), n); break;
      case 'guess':
      case 'middle': {
        const guess = action === 'middle' ? C.middle(hunt) : n;
        hunt = C.narrow(hunt, guess, C.compare(secret, guess));
        break;
      }
      default: return;
    }
    renderStage();
    if (focused) {
      const next = $('[data-act="' + el.dataset.act + '"]:enabled') ||
        $('[data-act="next"]') || $('[data-act="middle"]') || $('[data-act="restart"]');
      next?.focus({ preventScroll: true });
    }
  });

  language(lang === 'en' ? 'en' : 'zh');
})();
