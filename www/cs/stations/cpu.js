import { icon } from '../icons.js';

// Stored programs, the program counter and instruction cycle:
// https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c9/c9s1/
// https://zoo.cs.yale.edu/classes/cs200/lectures/Architecture.html
// ENIAC’s early wiring: https://penntoday.upenn.edu/2015-04-09/latest-news/documentary-film-showcases-women-eniac
// Our teaching CPU has seven byte-wide words. Instructions have a 4-bit
// opcode and a 4-bit direct address. HALT ignores the address. This is our
// own encoding, not the ISA of a particular commercial chip.
const HALT = 0, LOAD = 1, ADD = 2, MUL = 3, STORE = 4;
const opcode = word => word >> 4;
const address = word => word & 15;
const bits = word => word.toString(2).padStart(8, '0');

export function program(a = 3, b = 5, op = '+') {
  if (![a, b].every(n => Number.isInteger(n) && n >= 0 && n <= 9) || !['+', '×'].includes(op))
    throw new RangeError('Choose two digits and + or ×');
  const arithmetic = op === '+' ? ADD : MUL;
  return {
    ram: [LOAD << 4 | 4, arithmetic << 4 | 5, STORE << 4 | 6, HALT, a, b, 0],
    pc: 0, ir: null, acc: 0, decoded: null, phase: 'ready', halted: false,
  };
}

// One press advances exactly one phase. Only fetch reads the instruction,
// only execute reads/writes its operand, and the current word survives
// even when PC already points to the following instruction.
export function advance(cpu) {
  if (cpu.halted) return cpu;
  const { ram, pc, ir, acc, decoded } = cpu;
  switch (cpu.phase) {
    case 'ready':
    case 'execute':
      return { ...cpu, phase: 'fetch', ir: ram[pc], pc: pc + 1, decoded: null };
    case 'fetch':
      return { ...cpu, phase: 'decode', decoded: { op: opcode(ir), at: address(ir) } };
    case 'decode': {
      const next = { ...cpu, phase: 'execute' };
      const { op, at } = decoded;
      switch (op) {
        case LOAD: next.acc = ram[at]; break;
        case ADD: next.acc = acc + ram[at]; break;
        case MUL: next.acc = acc * ram[at]; break;
        case STORE:
          next.ram = ram.slice();
          next.ram[at] = acc;
          break;
        case HALT: next.halted = true; break;
        default: throw new RangeError('Unknown opcode');
      }
      return next;
    }
    default: throw new RangeError('Unknown phase');
  }
}

const lamps = '<i></i>'.repeat(8);
const editMark = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 7h13l-4-4m-1 14H3l4 4"/></svg>';

export function mount({ root, t, play, signal, state, refresh }) {
  state.cpu ??= program();
  const $ = selector => root.querySelector(selector);
  const names = [t('停', 'Stop'), t('读', 'Read'), '+', '×', t('存', 'Save')];
  const command = word => !word ? names[HALT] : names[opcode(word)] + ' [' + address(word) + ']';
  const phases = { fetch: t('取指令', 'Fetch'), decode: t('读懂', 'Decode'), execute: t('执行', 'Execute') };
  const editable = [1, 4, 5];
  const row = (word, i) => {
    const cell = editable.includes(i) ? `<button data-edit="${i}"><b></b>${editMark}</button>` : '<b></b>';
    return `<div class="slot" data-slot="${i}"><span>${i}</span>${cell}</div>`;
  };
  root.innerHTML = `
    <div class="cpu-tools">
      <div class="cycle">${Object.values(phases).map(name => `<span>${name}</span>`).join(icon('next'))}</div>
      <button data-cpu="bits" aria-label="${t('用二进制看内存', 'Show memory in binary')}">0 1</button>
    </div>
    <div class="console">
      <svg class="bus" aria-hidden="true">
        <path class="traces"/><path class="track"/><path class="wire"/><circle class="pin" r="4"/>
        <path class="direction" d="M-10 -7 0 0 -10 7Z"/><circle class="pulse" r="5"/>
      </svg>
      <div class="memory">
        <div class="plate">${t('内存', 'Memory')}</div>
        ${state.cpu.ram.map(row).join('')}
      </div>
      <div class="processor">
        <div class="plate">CPU</div>
        <div class="register pc"><span>${t('下一格', 'Next')} · PC</span><b></b></div>
        <div class="register ir"><span>${t('指令', 'Instruction')}</span><b></b><div>${lamps}</div></div>
        <div class="register acc"><span>${t('手里的数', 'Accumulator')}</span><b></b><div>${lamps}</div></div>
      </div>
    </div>
    <div class="cpu-status" role="status" aria-atomic="true"></div>
    <div class="cpu-controls">
      <button data-cpu="reset" aria-label="${t('回到开头', 'Rewind')}">${icon('reset')}</button>
      <button data-cpu="step">${icon('step')}${t('走一步', 'Step')}</button>
      <button data-cpu="run" class="primary"></button>
    </div>`;

  const slots = [...root.querySelectorAll('.slot')];
  const wire = $('.wire'), pulse = $('.pulse');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const operator = () => names[opcode(state.cpu.ram[1])];
  let running = false, clock = 0, travel = 1, length = 0, dirty = true;
  const layout = new ResizeObserver(() => { dirty = true; refresh(); });
  layout.observe($('.console'));
  signal.addEventListener('abort', () => layout.disconnect(), { once: true });

  function status() {
    const { phase, ram, pc, acc, decoded, halted } = state.cpu;
    const math = ram[4] + ' ' + operator() + ' ' + ram[5] + ' = ';
    if (halted) return math + ram[6];
    if (phase === 'ready') return math + '?';
    if (phase === 'fetch') return t(`从 ${pc - 1} 号格取指令`, `Fetch from slot ${pc - 1}`);
    const { op, at } = decoded;
    if (phase === 'decode') return [
      t('下一步就停', 'Ready to stop'),
      t(`要读 ${at} 号格的数`, `Read the number in slot ${at}`),
      t(`要加上 ${at} 号格的数`, `Add the number in slot ${at}`),
      t(`要乘以 ${at} 号格的数`, `Multiply by the number in slot ${at}`),
      t(`要把 ${acc} 存到 ${at} 号格`, `Save ${acc} in slot ${at}`),
    ][op];
    if (op === LOAD) return t(`读到了 ${acc}`, `Got ${acc}`);
    if (op === STORE) return t(`${acc} 已存入 ${at} 号格`, `${acc} saved in slot ${at}`);
    return math + acc;
  }

  function showRegister(key, value, label) {
    const register = $('.' + key);
    register.querySelector('b').textContent = label;
    register.querySelectorAll('i').forEach((lamp, i) => lamp.classList.toggle('lit', !!(value & (128 >> i))));
  }

  function buttons() {
    $('[data-cpu=step]').disabled = running || state.cpu.halted;
    $('[data-cpu=run]').innerHTML = running ? icon('pause') + t('暂停', 'Pause')
      : icon('play') + (state.cpu.halted ? t('再来', 'Replay') : t('运行', 'Run'));
  }

  function render() {
    const { phase, ram, pc, ir, acc, decoded, halted } = state.cpu;
    root.dataset.phase = phase;
    root.querySelectorAll('.cycle span').forEach((el, i) => {
      el.classList.toggle('current', phase === Object.keys(phases)[i]);
    });
    $('[data-cpu=bits]').ariaPressed = String(!!state.binary);
    slots.forEach((el, i) => {
      const value = i < 4 ? command(ram[i]) : ram[i];
      el.querySelector('b').textContent = state.binary ? bits(ram[i]) : value;
      const edit = el.querySelector('button');
      if (edit) edit.ariaLabel = t(`改 ${i} 号格，当前为 ${value}`, `Change slot ${i}, currently ${value}`);
      el.classList.toggle('active', !halted && (phase === 'ready' ? i === pc :
        phase === 'fetch' ? i === pc - 1 : decoded.op !== HALT && i === decoded.at));
    });
    $('.memory').classList.toggle('binary', !!state.binary);
    showRegister('pc', pc, pc);
    showRegister('ir', ir, ir === null ? '—' : decoded ? command(ir) : bits(ir));
    showRegister('acc', acc, acc);
    $('.cpu-status').textContent = status();
    buttons();
    dirty = true;
    refresh();
  }

  // Route through the actual centres of the sockets after layout. The
  // arrow stays visible at rest, so motion is never needed to read it.
  function connect() {
    const { phase, decoded } = state.cpu;
    const slot = $('.slot.active');
    const bus = $('.bus');
    const frame = bus.getBoundingClientRect();
    const x1 = $('.memory').getBoundingClientRect().right - frame.left;
    const x2 = $('.processor').getBoundingClientRect().left - frame.left;
    const x = (x1 + x2) / 2;
    const centre = el => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2 - frame.top;
    };
    const traces = slots.map(el => `M${x1} ${centre(el)}H${x}`);
    for (const reg of root.querySelectorAll('.register')) traces.push(`M${x2} ${centre(reg)}H${x}`);
    $('.traces').setAttribute('d', `M${x} ${centre(slots[0])}V${centre(slots.at(-1))}` + traces.join(''));
    bus.style.visibility = slot && phase !== 'decode' ? 'visible' : 'hidden';
    if (bus.style.visibility === 'hidden') return;
    const reg = $(phase === 'ready' ? '.pc' : phase === 'fetch' ? '.ir' : '.acc');
    const reverse = phase === 'ready' || decoded?.op === STORE;
    const from = slot.getBoundingClientRect().right - frame.left + 1;
    const to = reg.getBoundingClientRect().left - frame.left - 1;
    const y1 = centre(slot), y2 = centre(reg);
    const d = reverse ? `M${to} ${y2}H${x}V${y1}H${from}` : `M${from} ${y1}H${x}V${y2}H${to}`;
    $('.track').setAttribute('d', d);
    wire.setAttribute('d', d);
    $('.pin').setAttribute('transform', `translate(${reverse ? to : from} ${reverse ? y2 : y1})`);
    $('.direction').setAttribute('transform', `translate(${reverse ? from : to} ${reverse ? y1 : y2}) rotate(${reverse ? 180 : 0})`);
    length = wire.getTotalLength();
  }

  function step() {
    state.cpu = advance(state.cpu);
    if (state.cpu.halted) running = false;
    play(state.cpu.halted ? 'win' : state.cpu.phase === 'execute' ? 'stamp' : 'key');
    travel = state.cpu.halted || state.cpu.phase === 'decode' || reduced.matches ? 1 : 0;
    clock = 0;
    render();
  }

  function reset(edit, delta = 1) {
    const { ram } = state.cpu;
    const digit = i => i === edit ? (ram[i] + delta + 10) % 10 : ram[i];
    const op = edit === 1 ? (operator() === '+' ? '×' : '+') : operator();
    state.cpu = program(digit(4), digit(5), op);
    running = false;
    travel = 1;
    play(edit ? 'toggle' : 'click');
    render();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { cpu, edit } = button.dataset;
    if (edit) return reset(Number(edit));
    switch (cpu) {
      case 'bits':
        state.binary = !state.binary;
        play('toggle');
        render();
        break;
      case 'reset': reset(); break;
      case 'step': step(); break;
      case 'run':
        if (state.cpu.halted) reset();
        running = !running;
        if (running) step();
        else buttons();
        break;
    }
  }, { signal });
  root.addEventListener('keydown', event => {
    const edit = event.target.dataset.edit;
    if (!edit || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    reset(Number(edit), event.key === 'ArrowUp' ? 1 : -1);
  }, { signal });

  render();
  return {
    hint: t('点黄键改题，再按运行', 'Tap gold keys, then run'),
    parent: [
      t('先问孩子，读 [4] 是拿到数字 4，还是打开 4 号格？按三次「走一步」，看 CPU 先取指令，再读懂指令，最后照做。试着改掉 4 号格的数，再把加号换成乘号。每次改动都会回到开头。',
        'Does Read [4] mean the number 4, or what’s in slot 4? Press Step three times to fetch, decode and execute. Change the number in slot 4, then switch addition to multiplication. Each edit rewinds the program.'),
      t('早期的 ENIAC 靠插接电缆、拨动开关来编程，这里只要改内存中的指令就能换一种算法。',
        'Early ENIAC programmers connected cables and set switches. Here, changing an instruction in memory changes the calculation.'),
      t('这是冯·诺依曼结构的简化模型。指令和数据住在同一块内存里。程序计数器 PC 指出下次去哪一格取指令，每取一次就加 1。取来的指令放进指令寄存器，手里的数放在累加器里。存入 6 号格后，手里的数仍然保留。停机后就不再取指令了。',
        'In this simplified von Neumann computer, instructions and data share memory. The program counter (PC) points to the next instruction and advances on each fetch. The instruction register holds the fetched word. The accumulator keeps the running value, even after saving a copy in slot 6. Stop prevents the next fetch.'),
      t('按「0 1」看每格的 8 位。我们为这台小电脑设计了一套指令，前四位说做什么，后四位说用哪一格。比如 0001 0100 就是读 4 号格。停机指令不用地址。真实处理器的编码各有不同，取指、译码和执行也可能重叠。',
        'Tap 0 1 to see eight bits per slot. In our invented instruction set, four bits select the operation and four give the address. For example, 0001 0100 reads slot 4. Stop needs no address. Real processors use different encodings and may overlap these phases.'),
    ],
    pause() {
      running = false;
      travel = 1;
      pulse.style.visibility = 'hidden';
      buttons();
    },
    tick(dt) {
      if (running && (clock += dt) >= 1.08) step();
      if (dirty || !dt) {
        connect();
        dirty = false;
      }
      travel = Math.min(1, travel + dt / .56);
      pulse.style.visibility = travel < 1 ? 'inherit' : 'hidden';
      if (travel < 1) {
        const point = wire.getPointAtLength(length * travel);
        pulse.setAttribute('transform', `translate(${point.x} ${point.y})`);
      }
      return running || travel < 1;
    },
  };
}
