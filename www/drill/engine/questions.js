import { button, element, icon, shuffle } from './ui.js';

export const instructions = {
  read: '看答案，选题面', choice: '选出正确答案', listen: '听音选答案',
  hear: '听音选题面', contrast: '易混辨一辨', rule: '看单词，辨发音',
};

export function chooseMode(round, item) {
  if (item.task) return item.task.mode;
  const { modes } = round.pack;
  let mode = round.mode;
  if (mode === 'mixed') {
    // Probe opposite directions before skipping. Keep a missed card's task on retry.
    const pool = round.island?.id === 'twins' ? modes.slice(0, 2) : modes;
    const daily = pool.filter(m => (round.island || m !== 'contrast') &&
      (round.state.settings.sound || !questionFor(item, m).audioOnly));
    const rotation = daily.length ? daily : modes;
    mode = round.retry && modes.includes(round.retryMode) ? round.retryMode
      : round.probe ? modes[round.probe - 1] ?? modes[0]
      : rotation[round.count % rotation.length];
  }
  // Old custom cards can have identical faces or only spelling alternatives.
  if (item.prompt.text === item.answer) {
    if (mode === 'read') return 'hear';
    if (mode === 'choice') return 'listen';
  }
  return mode === 'rule' && !item.rule ? 'listen' : mode;
}

export function questionFor(item, mode) {
  if (item.task) {
    const { audioOnly, question, probe } = item.task;
    return {
      stimulus: audioOnly ? '' : item.prompt.text,
      answer: item.answer, decoys: item.decoys, question, audioOnly, probe,
    };
  }
  const reverse = mode === 'read' || mode === 'hear';
  const audioOnly = mode === 'listen' || mode === 'hear' ||
    (mode === 'contrast' && item.prompt.text === item.answer);
  if (mode === 'rule') {
    return { ...item.rule, stimulus: item.answer, audioOnly: false };
  }
  return {
    stimulus: audioOnly ? '' : reverse ? item.answer : item.prompt.text,
    answer: reverse ? item.prompt.text : item.answer,
    decoys: reverse ? item.choices : item.decoys,
    audioOnly,
  };
}

export function renderQuestion(root, { pack, item, mode, play, done, elapsed }, assisted = false) {
  const { stimulus, answer, decoys, audioOnly, question, probe } = questionFor(item, mode);
  root.dataset.id = item.id;
  root.dataset.mode = mode;
  root.dataset.status = 'ready';
  const hero = element('div', 'hero');
  const label = question || pack.labels?.[mode] || instructions[mode];
  const instruction = element('h2', 'instruction', label);
  const face = element('div', 'face');
  const context = element('div', 'context');
  context.setAttribute('aria-live', 'polite');
  const options = element('div', decoys.length === 1 ? 'answers pair' : 'answers');
  const listening = audioOnly || !!probe;
  function sound() {
    if (root.dataset.status !== 'ready') return;
    if (!listening) assisted = true;
    play(() => {
      if (!root.contains(hero) || root.dataset.status !== 'ready') return;
      if (!listening) {
        context.textContent = '暂时无法播放';
        return;
      }
      const reveal = button('听不到？点这里看题', 'reveal', () => {
        if (item.task) {
          assisted = true;
          const cue = probe || item.prompt;
          context.textContent = '请家长读一读 ' + cue.speech + ' · ' + cue.text;
          return;
        }
        // Switch to a visual recognition task, keeping the clock running.
        const fallback = mode === 'hear' ? 'read' : item.rule ? 'rule' : 'choice';
        renderQuestion(root, { pack, item, mode: fallback, play, done, elapsed }, true);
      });
      context.replaceChildren(reveal);
    });
  }
  const replay = button(null, audioOnly ? 'replay hear' : 'replay', sound);
  replay.append(icon('sound'));
  replay.setAttribute('aria-label', '听一听');
  if (audioOnly) {
    replay.append('听一听');
    if (!item.prompt.audio && item.prompt.speech?.endsWith(item.prompt.text) &&
        item.prompt.speech !== item.prompt.text) context.textContent = '听最后一个字';
  } else {
    face.append(element('strong', stimulus.length > 4 ? 'stimulus long' : 'stimulus', stimulus));
    if (['choice', 'contrast'].includes(mode)) context.textContent = item.prompt.context || '';
    if (mode === 'rule' && item.transfer === 'pseudo') context.textContent = '试读假词';
  }
  face.append(replay);
  hero.append(instruction, face, context);

  let solution;
  for (const text of shuffle([answer, ...decoys])) {
    const option = button(null, 'option', () => {
      if (root.dataset.status !== 'ready' || !root.contains(options)) return;
      const ms = elapsed();
      const correct = text === answer;
      root.dataset.status = correct ? 'correct' : 'wrong';
      if (!correct) option.classList.add('miss');
      solution.classList.add('right');
      const pair = mode === 'rule' ? [item.answer, answer] : [item.prompt.text, item.answer];
      context.textContent = item.task?.hint ||
        (correct ? '答对了  ' : '正确答案  ') + [...new Set(pair)].join(' · ');
      for (const b of root.querySelectorAll('button')) b.disabled = true;
      done({ correct, assisted, ms });
    });
    if (text === answer) solution = option;
    option.dataset.answer = text;
    option.append(element('span', text.length > 4 ? 'long' : '', text));
    options.append(option);
  }
  root.replaceChildren(hero, options);
  if (listening) sound();
}
