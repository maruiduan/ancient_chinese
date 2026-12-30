// All states are values. A step never changes the state it was given.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CSCore = factory();
})(globalThis, function () {
  'use strict';

  const WEIGHTS = Object.freeze([32, 16, 8, 4, 2, 1]);

  function integer(n, min, max) {
    if (!Number.isInteger(n) || n < min || n > max) throw new RangeError('Expected ' + min + '…' + max);
    return n;
  }

  function binary(value, width = 6) {
    integer(width, 1, 32);
    return integer(value, 0, 2 ** width - 1).toString(2).padStart(width, '0');
  }

  function parts(value) {
    integer(value, 0, 63);
    return WEIGHTS.filter(weight => value & weight);
  }

  function toggle(value, weight) {
    if (!WEIGHTS.includes(weight)) throw new RangeError('Unknown lamp');
    return integer(value, 0, 63) ^ weight;
  }

  function carry(value) {
    const flips = [];
    let result = value;
    for (let weight = 1; weight <= 32; weight *= 2) {
      result = toggle(result, weight);
      flips.push(weight);
      if (result & weight) break;
    }
    return { result, flips, overflow: result === 0 };
  }

  function choices(value, position) {
    integer(value, 0, 63);
    integer(position, 0, 3);
    const answers = [value ^ 1, value ^ 4, value ^ 16];
    answers.splice(position, 0, value);
    return answers;
  }

  // Each row is one byte, with the most significant bit at the left.
  const PICTURES = Object.freeze({
    heart: [0, 102, 255, 255, 126, 60, 24, 0],
    smiley: [60, 66, 165, 129, 165, 153, 66, 60],
    rocket: [24, 60, 60, 126, 90, 219, 36, 66],
    cat: [129, 195, 255, 165, 255, 231, 126, 60],
  });
  Object.values(PICTURES).forEach(Object.freeze);

  function pixelRows(pixels) {
    if (!Array.isArray(pixels) || pixels.length !== 8) throw new RangeError('Expected eight rows');
    return Array.from(pixels, byte => ({ byte, bits: binary(byte, 8) }));
  }

  function draw(pixels, action) {
    if (Object.hasOwn(PICTURES, action)) return PICTURES[action].slice();
    if (action === 'clear') return Array(8).fill(0);
    if (action !== 'invert') integer(action, 0, 63);
    return pixelRows(pixels).map(({ byte }, row) => {
      if (action === 'invert') return 255 - byte;
      return row === Math.floor(action / 8) ? byte ^ (128 >> (action % 8)) : byte;
    });
  }

  function cleanWord(word) {
    return word.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 8);
  }

  function encode(word, width) {
    if (width !== 5 && width !== 8) throw new RangeError('Use 5 or 8 bits');
    return Array.from(cleanWord(word), letter => {
      const value = letter.charCodeAt(0) - (width === 5 ? 64 : 0);
      return { letter, value, bits: binary(value, width) };
    });
  }

  // The half-adder outputs are ordered as the two lamps: Sum, Carry.
  function gate(kind, a, b = 0) {
    integer(a, 0, 1);
    integer(b, 0, 1);
    switch (kind) {
      case 'and': return [a & b];
      case 'or': return [a | b];
      case 'not': return [1 - a];
      case 'xor': return [a ^ b];
      case 'half': return [a ^ b, a & b];
      default: throw new RangeError('Unknown gate');
    }
  }

  function truthTable(kind) {
    const inputs = kind === 'not' ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
    return inputs.map(input => ({ input, output: gate(kind, ...input) }));
  }

  // One five above the beam and four units below. Lower beads are
  // numbered from the beam down, and push their neighbours along the rod.
  function abacusValue(digits) {
    if (!Array.isArray(digits) || digits.length !== 4) throw new RangeError('Expected four rods');
    return Array.from(digits, n => integer(n, 0, 9)).reduce((value, n) => 10 * value + n, 0);
  }

  function slideBead(digits, rod, bead, towardBeam) {
    abacusValue(digits);
    integer(rod, 0, 3);
    integer(bead, 0, 4);
    const digit = digits[rod], units = digit % 5, five = digit - units;
    const engage = towardBeam ?? (bead ? bead > units : !five);
    const next = digits.slice();
    next[rod] = bead === 0 ? units + (engage ? 5 : 0)
      : five + (engage ? Math.max(units, bead) : Math.min(units, bead - 1));
    return next;
  }

  // Paper feeds top edge first. Each of the five pins sees one column.
  function decodeCard(card) {
    if (!Array.isArray(card) || card.length !== 4) throw new RangeError('Expected four rows');
    return Array.from(card, row => Array.from(binary(row, 5), Number));
  }

  function punch(card, index) {
    integer(index, 0, 19);
    decodeCard(card);
    const next = card.slice();
    next[Math.floor(index / 5)] ^= 16 >> (index % 5);
    return next;
  }

  // A rule reads one square, writes one symbol, moves the head by at most
  // one square and enters a state. Palindrome remembers the erased left
  // symbol in its state, so the tape needs no extra marker alphabet.
  const PROGRAMS = {
    flip: {
      sample: '10110', start: 'flip',
      rules: [
        ['flip', '0', '1', 1, 'flip'],
        ['flip', '1', '0', 1, 'flip'],
        ['flip', '_', '_', 0, 'halt'],
      ],
    },
    inc: {
      sample: '10111', start: 'add',
      rules: [
        ['add', '1', '0', -1, 'add'],
        ['add', '0', '1', 0, 'halt'],
        ['add', '_', '1', 0, 'halt'],
      ],
    },
    palindrome: {
      sample: '10101', start: 'take',
      rules: [
        ['take', '_', '_', 0, 'yes'],
        ['take', '0', '_', 1, 'seek0'],
        ['take', '1', '_', 1, 'seek1'],
        ...['0', '1'].flatMap(bit => [
          ['seek' + bit, '0', '0', 1, 'seek' + bit],
          ['seek' + bit, '1', '1', 1, 'seek' + bit],
          ['seek' + bit, '_', '_', -1, 'test' + bit],
          ['test' + bit, '_', '_', 0, 'yes'],
          ['test' + bit, bit, '_', -1, 'back'],
          ['test' + bit, bit === '1' ? '0' : '1', bit === '1' ? '0' : '1', 0, 'no'],
        ]),
        ['back', '0', '0', -1, 'back'],
        ['back', '1', '1', -1, 'back'],
        ['back', '_', '_', 1, 'take'],
      ],
    },
  };
  for (const program of Object.values(PROGRAMS)) {
    program.rules.forEach(Object.freeze);
    Object.freeze(program.rules);
    Object.freeze(program);
  }
  Object.freeze(PROGRAMS);

  function machine(program, input) {
    if (!Object.hasOwn(PROGRAMS, program)) throw new RangeError('Unknown program');
    const { sample, start } = PROGRAMS[program];
    const word = input === undefined ? sample : input;
    if (typeof word !== 'string' || !/^[01]{0,9}$/.test(word)) throw new RangeError('Use up to nine bits');
    const left = Math.floor((11 - word.length) / 2);
    const tape = ('_'.repeat(left) + word).padEnd(11, '_');
    const head = program === 'inc' && word ? left + word.length - 1 : left;
    return { program, tape, state: start, head, steps: 0, halted: false };
  }

  function write(tape, index, symbol) {
    return tape.slice(0, index) + symbol + tape.slice(index + 1);
  }

  // Leave a blank on either side for the head and the extra carry digit.
  // Extending the input fills intervening squares so the word stays contiguous.
  function editTape(m, index) {
    integer(index, 1, 9);
    if (m.steps) throw new Error('Reset before editing');
    let tape = write(m.tape, index, m.tape[index] === '1' ? '0' : '1');
    const left = tape.search(/[01]/);
    const right = Math.max(tape.lastIndexOf('1'), tape.lastIndexOf('0'));
    tape = tape.slice(0, left) + tape.slice(left, right + 1).replaceAll('_', '0') + tape.slice(right + 1);
    return { ...m, tape, head: m.program === 'inc' ? right : left };
  }

  function activeRule(m) {
    return PROGRAMS[m.program].rules.find(([state, read]) => state === m.state && read === m.tape[m.head]);
  }

  function step(m) {
    if (m.halted) return m;
    const rule = activeRule(m);
    if (!rule) throw new Error('Missing transition');
    const [, , symbol, move, state] = rule;
    return {
      program: m.program, tape: write(m.tape, m.head, symbol), state,
      head: integer(m.head + move, 0, 10), steps: m.steps + 1,
      halted: ['halt', 'yes', 'no'].includes(state),
    };
  }

  function search(size = 64) {
    return { low: 1, high: integer(size, 2, 64), turns: 0, path: '', found: false };
  }

  function middle(s) {
    return Math.floor((s.low + s.high) / 2);
  }

  function compare(secret, guess) {
    return Math.sign(integer(secret, 1, 64) - integer(guess, 1, 64));
  }

  // Direction -1 means the secret is smaller, +1 means larger.
  // Reveal a singleton immediately. Asking for confirmation would cost
  // a seventh comparison for 64 even when every guess was a midpoint.
  function narrow(s, guess, direction) {
    if (s.found) return s;
    integer(guess, s.low, s.high);
    integer(direction, -1, 1);
    const low = direction < 0 ? s.low : direction === 0 ? guess : guess + 1;
    const high = direction > 0 ? s.high : direction === 0 ? guess : guess - 1;
    if (low > high) return { ...s, conflict: true };
    return {
      low, high, guess, direction, turns: s.turns + 1, found: low === high,
      path: s.path + (direction === 0 ? '' : direction < 0 ? '0' : '1'),
    };
  }

  // Idealised n-channel switch. A high gate enables the path, even if the
  // source currently carries a zero. Each time slot includes all three gates.
  function transistor(gate, source = 1) {
    integer(gate, 0, 1);
    return { conducting: gate === 1, output: gate & integer(source, 0, 1) };
  }

  function pulses(value) {
    return Array.from(binary(value, 4), (digit, i) => {
      const bit = Number(digit);
      const gates = [];
      let level = bit;
      for (let j = 0; j < 3; j++) {
        const stage = transistor(level);
        gates.push(stage.conducting);
        level = stage.output;
      }
      return { bit, weight: 8 >> i, gates, received: level };
    });
  }

  // This little program adds two register values and stores the answer.
  function chipTrace(a, b) {
    const result = integer(a, 0, 15) + integer(b, 0, 15);
    const bits = binary(result, 4);
    return {
      a, b, result, bits,
      steps: ['cu', 'registers', 'alu', 'cache', 'result'],
    };
  }

  function bootTrace() {
    return { steps: ['power', 'disk', 'ram', 'cpu', 'screen'], picture: 'smiley' };
  }

  function keyTrace(picture) {
    if (!['smiley', 'heart'].includes(picture)) throw new RangeError('Boot before typing');
    return { steps: ['keyboard', 'cpu', 'ram', 'screen'], picture: picture === 'smiley' ? 'heart' : 'smiley' };
  }

  // Elapsed milliseconds, independent of render rate. In the +1 chain each
  // step needs its predecessor, so only one GPU lane can advance at a time.
  function race(task, elapsed) {
    if (!['paint', 'chain'].includes(task) || !Number.isFinite(elapsed) || elapsed < 0)
      throw new RangeError('Invalid race');
    const parallel = task === 'paint';
    const total = parallel ? 64 : 16, lanes = parallel ? 64 : 1;
    const cpuTime = 60 * total, gpuTime = 300 * total / lanes;
    const cpu = Math.min(total, Math.floor(elapsed / 60));
    const gpu = Math.min(total, lanes * Math.floor(elapsed / 300));
    const winner = elapsed < Math.min(cpuTime, gpuTime) ? null : cpuTime < gpuTime ? 'cpu' : 'gpu';
    return { cpu, gpu, total, winner, done: cpu === total && gpu === total };
  }

  return Object.freeze({
    WEIGHTS, binary, parts, toggle, carry, choices, PICTURES, pixelRows, draw,
    cleanWord, encode, gate, truthTable, abacusValue, slideBead, decodeCard, punch,
    PROGRAMS, machine, editTape, activeRule, step,
    search, middle, compare, narrow,
    transistor, pulses, chipTrace, bootTrace, keyTrace, race,
  });
});
