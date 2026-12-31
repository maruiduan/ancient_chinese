// Addressed bytes and reads/writes: https://computerscience.chemeketa.edu/cs160Reader/ComputerArchitecture/Memory.html
// RAM vs persistent storage: https://courses.cs.umbc.edu/undergraduate/104/spring10/frey/powerpoint/L02Arch%26NumberSystems_notes.pdf
// This teaching machine uses one byte per row of a monochrome display, a
// one-byte working register, and one saved image. Boot explicitly zeroes RAM.
const robot = [24, 24, 126, 219, 219, 255, 66, 60];
const broken = robot.slice();
broken[4] = 255; // The bottom half of the eyes is missing.
const heart = [0, 102, 255, 255, 126, 60, 24, 0];
const weights = [128, 64, 32, 16, 8, 4, 2, 1];
const same = (a, b) => a.every((v, i) => v === b[i]);

export function memory() {
  return { ram: broken.slice(), disk: heart.slice(), address: 3, byte: 0 };
}

export function transfer(m, op, index) {
  if (op === 'reset') return memory();
  if (op === 'power') {
    return { ...m, ram: m.ram ? null : Array(8).fill(0), byte: 0, address: 0 };
  }
  if (!m.ram) return m;
  switch (op) {
    case 'address':
    case 'bit':
      if (!Number.isInteger(index) || index < 0 || index > 7) throw new RangeError(op);
      return op === 'address' ? { ...m, address: index } : { ...m, byte: m.byte ^ weights[index] };
    case 'read': return { ...m, byte: m.ram[m.address] };
    case 'write': {
      const ram = m.ram.slice();
      ram[m.address] = m.byte;
      return { ...m, ram };
    }
    case 'save': return { ...m, disk: m.ram.slice() };
    case 'load': return { ...m, ram: m.disk.slice() };
    default: throw new RangeError(op);
  }
}

function prompt({ ram, disk, address, byte }, op, t) {
  if (!ram) return [t('内存忘了，硬盘还记得。开机吧！', 'RAM lost its data. Power up!'), 'power'];
  if (op === 'power') return [t('开机了，试试从硬盘取回图案', 'Load the picture from disk'), 'load'];
  if (op === 'load') return [t('图案从硬盘回到了内存！', 'Picture copied back to RAM!')];
  if (op === 'save') return [t('整张图存好了，试试断电', 'Picture saved. Try power off!'), 'power'];
  if (op === 'bit') return [t(`写入后，${address} 号格就变成 ${byte}`, `Write to put ${byte} in row ${address}`), 'write'];
  if (same(ram, robot) && !same(ram, disk)) {
    return [t('眼睛修好了！把图存到硬盘吧', 'Eyes fixed! Save the picture'), 'save'];
  }
  if (same(ram, broken)) {
    if (byte === robot[4]) return address === 4
      ? [t('按“写入”，补好机器人的眼睛', 'Tap Write to fix the eyes'), 'write']
      : [t('选 4 号格，再按“写入”', 'Pick row 4, then tap Write'), 4];
    return [t('读出 3 号格，帮机器人修眼睛', 'Read row 3 to fix the eyes'), address === 3 ? 'read' : 3];
  }
  if (op === 'read') return [t(`从 ${address} 号格读出 ${byte}`, `Read ${byte} from row ${address}`)];
  if (op === 'write') return [t(`把 ${byte} 写进了 ${address} 号格`, `Wrote ${byte} to row ${address}`)];
  return [t(`${address} 号格里是 ${ram[address]}`, `Row ${address} holds ${ram[address]}`)];
}

const svg = path => `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="${path}"/></svg>`;

export function mount({ root, t, play, state, signal, refresh }) {
  state.machine ??= memory();
  const title = t('地址', 'Addr');
  root.innerHTML = `
    <div class="mem-unit">
      <div class="mem-board">
        <div class="mem-labels" aria-hidden="true">
          <span>${title}</span><strong>${t('内存 RAM', 'RAM')}</strong><span>${t('数值', 'Value')}</span>
        </div>
        <div class="mem-rows" role="group" aria-label="${t('选择内存地址', 'Select a RAM address')}">
          ${weights.map((_, i) => `
            <button type="button" data-mem="address" data-index="${i}">
              <b>${i}</b><span class="mem-bits">${'<i></i>'.repeat(8)}</span><em></em>
            </button>`).join('')}
        </div>
      </div>
      <div class="mem-deck">
        <div class="mem-message">
          <span role="status"></span>
          <button type="button" data-mem="reset" aria-label="${t('重新开始', 'Start over')}">
            ${svg('M4 10a8.3 8.3 0 1 1 1.7 7M4 4v6h6')}
          </button>
        </div>
        <div class="mem-io">
          <button type="button" data-mem="read">${svg('M4 4v6q0 4 4 4h12m-6-6 6 6-6 6')}${t('读出', 'Read')}</button>
          <div class="mem-byte">${t('暂存', 'Byte')}<output aria-label="${t('暂存区', 'Working byte')}"></output></div>
          <button type="button" data-mem="write">${svg('M20 20v-6q0-4-4-4H4m6-6-6 6 6 6')}${t('写入', 'Write')}</button>
        </div>
        <div class="mem-switches" role="group" aria-label="${t('拨动暂存区的开关', 'Edit the working byte')}">
          ${weights.map((w, i) => `
            <button type="button" data-mem="bit" data-index="${i}">
              <small>${w}</small><b></b>
            </button>`).join('')}
        </div>
        <div class="mem-storage">
          <div class="mem-disk">
            <svg viewBox="0 0 8 8" role="img"><path/></svg>
            ${t('硬盘', 'Disk')}
          </div>
          <button type="button" data-mem="save">${t('存图', 'Save')}</button>
          <button type="button" data-mem="load">${t('取回', 'Load')}</button>
          <button type="button" data-mem="power">${svg('M12 2v9M7 5a9 9 0 1 0 10 0')}<span></span></button>
        </div>
      </div>
    </div>`;

  const $ = selector => root.querySelector(selector);
  const el = op => $(`[data-mem="${op}"]`);
  const rows = [...root.querySelectorAll('[data-mem=address]')];
  const switches = [...root.querySelectorAll('[data-mem=bit]')];
  const unit = $('.mem-unit'), strip = $('.mem-switches');
  const disk = $('.mem-disk svg');
  let motion, drag;

  function render() {
    const { ram, address, byte, disk: saved } = state.machine;
    for (const b of unit.querySelectorAll('[data-mem]')) {
      b.disabled = !ram && !['power', 'reset'].includes(b.dataset.mem);
    }
    rows.forEach((row, i) => {
      const value = ram ? ram[i] : '–';
      row.ariaLabel = t(`${i} 号格，${value}`, `Address ${i}, value ${value}`);
      row.ariaPressed = String(!!ram && i === address);
      row.querySelector('em').textContent = value;
      row.querySelectorAll('i').forEach((pixel, j) => {
        pixel.classList.toggle('lit', !!(value & weights[j]));
      });
    });
    switches.forEach((key, i) => {
      const bit = Number(!!(byte & weights[i]));
      key.ariaPressed = String(!!bit);
      key.ariaLabel = t(`位值 ${weights[i]}，${bit}`, `Weight ${weights[i]}, ${bit}`);
      key.querySelector('b').textContent = ram ? bit : '–';
    });
    disk.querySelector('path').setAttribute('d', saved.map((v, y) => weights.map((w, x) =>
      v & w ? `M${x} ${y}h1v1h-1z` : '').join('')).join(''));
    disk.ariaLabel = t('已存图案', 'Saved rows') + ' ' + saved.join(', ');
    $('output').textContent = ram ? byte : '–';
    const [message, next] = prompt(state.machine, state.op, t);
    $('[role=status]').textContent = message;
    $('.primary')?.classList.remove('primary');
    if (next !== undefined) (rows[next] || el(next)).classList.add('primary');
    el('power').querySelector('span').textContent = ram ? t('断电', 'Off') : t('开机', 'On');
  }

  // Trace the source and destination without covering the numbers. Commit
  // immediately so a new gesture can interrupt the trace at any point.
  function stopMotion() {
    motion = null;
    $('.mem-transfer')?.classList.remove('mem-transfer');
  }
  function copy(from, to) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    motion = { from, to, elapsed: 0 };
    from.classList.add('mem-transfer');
    refresh();
  }
  function action(op, index) {
    stopMotion();
    if (op !== 'bit') drag = null;
    state.machine = transfer(state.machine, op, index);
    state.op = op;
    render();
    const { ram, address } = state.machine;
    const board = $('.mem-rows');
    if (op === 'write') copy(strip, rows[address]);
    if (op === 'read') copy(rows[address], strip);
    if (op === 'save') copy(board, disk);
    if (op === 'load') copy(disk, board);
    play(op === 'write' ? same(ram, robot) ? 'win' : 'stamp'
      : op === 'bit' || op === 'power' ? 'toggle'
      : op === 'read' || op === 'load' || op === 'save' ? 'chime' : 'click');
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-mem]');
    if (!button || button.disabled || (button.dataset.mem === 'bit' && event.detail)) return;
    action(button.dataset.mem, Number(button.dataset.index));
  }, { signal });

  // Paint a run of ones or zeros. Include keys skipped by fast swipes.
  function sweep(e) {
    if (drag?.id !== e.pointerId) return;
    const next = Math.min(7, Math.max(0, Math.round((e.clientX - drag.start) / drag.pitch)));
    const step = next < drag.last ? -1 : 1;
    for (let i = drag.last; i !== next + step; i += step) {
      if (!!(state.machine.byte & weights[i]) !== drag.on) action('bit', i);
    }
    drag.last = next;
  }
  strip.addEventListener('pointerdown', e => {
    const key = e.target.closest('button');
    if (!e.isPrimary || e.button !== 0 || !key || key.disabled || drag) return;
    strip.setPointerCapture(e.pointerId);
    const first = switches[0].getBoundingClientRect();
    drag = { id: e.pointerId, last: Number(key.dataset.index), on: key.ariaPressed !== 'true',
      start: first.left + first.width / 2, pitch: (switches[7].getBoundingClientRect().left - first.left) / 7 };
    sweep(e);
  }, { signal });
  strip.addEventListener('pointermove', sweep, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    strip.addEventListener(type, e => {
      if (drag?.id !== e.pointerId) return;
      if (type === 'pointerup') sweep(e);
      drag = null;
    }, { signal });
  }

  render();
  stopMotion();
  return {
    hint: t('点一行选地址，滑过开关改数字', 'Pick a row. Swipe the bits.'),
    parent: [
      t('左边的地址像门牌号，右边是格子里放的数。每格存一个字节，也就是 8 位。我们把 1 画成亮点，0 画成暗点。8 格正好能装下这张双色小图。',
        'The address on the left is like a house number. The value on the right is what lives there. Each row holds one byte of eight bits. We show a 1 as a bright dot and a 0 as a dark dot. Eight rows hold this entire two-colour picture.'),
      t('先读出 3 号格，再选 4 号格写入。两行都成了 219，眼睛就修好了。读出时，电脑会复制一份到暂存区，原来的数还在。拨动开关，猜猜哪一个点会变，再按写入。',
        'Read row 3, select row 4 and write. Both rows now hold 219 and the eyes are fixed. A read copies a byte to the working register and leaves the original in place. Flip one switch and predict which dot will change when you write.'),
      t('存图会用整张图替换硬盘里的旧图。断电后，常见的电脑内存不能保留数据，硬盘可以。这里模拟开机时把内存清零，真正的芯片通电时不一定全是零。这里的硬盘也只在这次打开的页面里有效。',
        'Save replaces the picture on disk with all eight rows. Ordinary RAM needs power to retain data. A disk keeps its copy. This model clears RAM to zero at startup. Real chips need not start at zero. The simulated disk lasts only until the page is reloaded.'),
    ],
    pause() {
      drag = null;
      stopMotion();
    },
    tick(dt) {
      if (!motion) return false;
      motion.elapsed += dt;
      if (motion.elapsed > .5) stopMotion();
      else if (motion.elapsed > .2) {
        motion.from.classList.remove('mem-transfer');
        motion.to.classList.add('mem-transfer');
      }
      return !!motion;
    },
  };
}
