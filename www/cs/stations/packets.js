import { icon } from '../icons.js';

// IP forwarding and next-hop selection: RFC 1812 §5.2.4.3
// https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2.4.3
// Reliable, ordered byte streams and retransmission: RFC 9293 §§2.2, 3.8.1
// https://www.rfc-editor.org/rfc/rfc9293.html#section-2.2
// Four equal teaching pieces with one-based labels. The two transit times,
// spacing, alternate paths and manual retry are choices for this simulation.
const travel = [4.8, 3], spacing = 1.2;
const ids = [1, 2, 3, 4];
const letters = ['#f6bc51', '#82cebf', '#fa9b76', '#a7c4ec'];

export function network() {
  return { open: [true, true], order: [], lost: [], queue: [], flights: [], time: 0, next: 0 };
}

export function sendBatch(net) {
  if (net.queue.length || net.flights.length || !net.open.some(Boolean)) return;
  if (net.order.length === ids.length) net.order = [];
  net.queue = ids.filter(id => !net.order.includes(id));
  net.lost = [];
  net.time = net.next = 0;
  advance(net, 0);
}

export function switchRoute(net, route) {
  net.open[route] = !net.open[route];
  if (!net.open[route]) {
    for (const p of net.flights) if (p.route === route) net.lost.push(p.id);
    net.flights = net.flights.filter(p => p.route !== route);
  }
  // No further departures until the child reconnects and asks to retry.
  if (!net.open.some(Boolean)) net.queue = [];
}

export function advance(net, seconds) {
  net.time += seconds;
  while (net.queue.length && net.time >= net.next) {
    const id = net.queue.shift();
    const preferred = (id - 1) % 2;
    const route = net.open[preferred] ? preferred : 1 - preferred;
    net.flights.push({ id, route, start: net.next, end: net.next + travel[route] });
    net.next += spacing;
  }
  net.flights.sort((a, b) => a.end - b.end);
  while (net.flights.length && net.flights[0].end <= net.time) net.order.push(net.flights.shift().id);
}

export function inbox(net, word) {
  return ids.map(id => net.order.includes(id) ? word[id - 1] : net.lost.includes(id) ? '×' : '·').join('');
}

const wide = {
  w: 1024, h: 470,
  paths: [
    'M207 211 C257 211 245 64 338 64 H686 C779 64 767 211 817 211',
    'M207 211 C263 211 280 382 372 382 H652 C744 382 761 211 817 211',
  ],
  routers: [[[338,64], [686,64]], [[512,382]]],
  switches: [[512,125], [512,321]],
  screens: [[134,211,1.35], [890,211,1.35]],
  tiles: [[134,302,1.09], [890,302,1.09]],
  middle: [512,223,1.26],
};
const tall = {
  w: 360, h: 470,
  paths: [
    'M180 98 C86 98 35 127 35 177 V293 C35 343 86 372 180 372',
    'M180 98 C274 98 325 127 325 177 V293 C325 343 274 372 180 372',
  ],
  routers: [[[35,177], [35,293]], [[325,293]]],
  switches: [[115,292], [245,292]],
  screens: [[64,46,.9], [64,424,.9]],
  tiles: [[217,46,1], [217,424,1]],
  middle: [180,206,1],
};

const group = ([x,y,s=1], body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const router = `<ellipse cy="5" rx="22" ry="18" fill="#203e48"/>
  <ellipse rx="22" ry="18" fill="#416570" stroke="#203e48" stroke-width="2"/>
  <path d="M-14 0h28M0-12v24M-10-4l-4 4 4 4M10-4l4 4-4 4M-4-8l4-4 4 4M-4 8l4 4 4-4"
    fill="none" stroke="#fff8da" stroke-width="2.6"/>`;

function computer(label) {
  return `<ellipse rx="47" ry="6" cy="33" fill="#7c8d70" opacity=".3"/>
    <g stroke="#483e34" stroke-width="2">
      <rect x="-39" y="-30" width="78" height="58" rx="7" fill="#e1ccb0"/>
      <rect x="-39" y="-33" width="78" height="57" rx="7" fill="#fff6dc"/>
      <rect x="-33" y="-27" width="66" height="40" rx="3" fill="#224c4c"/>
      <path fill="#e2d1ac" d="M-38 24h76l6 7q0 3-4 3h-80q-4 0-4-3Z"/>
      <path fill="none" d="M-31 29h62M-26 18h17"/>
    </g>
    <circle cx="26" cy="18" r="2.8" fill="#167160"/>
    <text y="0" font-size="18" fill="#fffae4">${label}</text>`;
}

const grove = `<ellipse cy="3" rx="23" ry="4" fill="#a4b388" opacity=".6"/>
  <path d="M-11 1v-13M6 4v-14M17 0v-8" stroke="#6b5642" stroke-width="3"/>
  <path d="M-23-6l12-31L1-6Z" fill="#48806b"/><path fill="#326155" d="M-11-37L1-6h-12z"/>
  <path d="M7-23l10 21H-3Z" fill="#6c9768"/><path d="M18-18l8 14H10Z" fill="#498271"/>`;
const mountain = `<path d="M-46 0l25-34L3 0Z" fill="#9caa9a"/>
  <path d="M-29 0L6-53 42 0Z" fill="#798d89"/><path d="M6-53L42 0H12Z" fill="#607b79"/>
  <path d="M-10-29L6-53l16 24-14-5-5 6-5-5Z" fill="#fffdf1"/>`;
const sail = `<path d="M-29 9h58" stroke="#8abebd" stroke-width="3"/>
  <path d="M-22-1h45L14 8h-29Z" fill="#a94931" stroke="#843c29" stroke-width="1.5"/>
  <path d="M0-1v-44" stroke="#6a5747" stroke-width="2.8"/>
  <path d="M2-41L20-6H2Z" fill="#fffdeb"/><path d="M-3-34L-18-6h15Z" fill="#ffe0a2"/>
  <path d="M0-46l-13 5 13 4Z" fill="#b5412e"/>`;
const lighthouse = `<ellipse cy="2" rx="23" ry="5" fill="#a4b388"/>
  <path d="M-14 0l8-54H6l8 54Z" fill="#fffbdf" stroke="#7d6045" stroke-width="1.8"/>
  <path d="M-11-18l2-13H9l2 13Z" fill="#c95737"/>
  <path d="M-6-54v-11H6v11" fill="#f2af42" stroke="#604a3b" stroke-width="2"/>
  <path d="M-11-64L0-75l11 11ZM-8-48l1-8H7l1 8Z" fill="#b6452e"/>
  <path d="M-12-54h24M0 0v-9" stroke="#604a3b" stroke-width="4"/>`;

function coast(layout) {
  const portrait = layout === tall;
  const shore = portrait ?
    'M-12-12h384v147C304 123 264 161 228 128S107 155 63 137S20 149-12 142Z M-12 334C79 367 108 324 162 345S252 313 301 330S347 318 372 313V482H-12Z' :
    'M-15-15H340C304 61 388 111 347 162S293 221 332 280S266 366 356 485H-15Z M1039-15H668C701 31 620 104 683 146S766 222 706 256S754 376 691 485H1039Z';
  const draw = (art, ...places) => places.map(pos => group(pos, art)).join('');
  const waves = `<path stroke="#85b6b7" stroke-width="2" fill="none" d="M-16 0q4 4 8 0t8 0t8 0t8 0M-5 9q4 4 8 0t8 0"/>`;
  return `<rect width="100%" height="100%" fill="#cce7e4"/>
    <path d="${shore}" stroke="#b4dbd7" stroke-width="23"/>
    <path d="${shore}" stroke="#efe1b7" stroke-width="10"/>
    <path d="${shore}" fill="#dae4c4"/>
    ${portrait ? draw(grove,[27,119,.8],[327,112,.9],[34,379,.75],[334,446,.76]) +
      draw(sail,[101,169,.62]) + draw(waves,[236,156,.7],[283,319,.7],[74,324,.6]) :
      draw(grove,[74,131,1.12],[196,92,.84],[280,195,.74],[58,392],[245,426,1.3],
        [872,121,1.3],[963,99],[739,418,.72],[943,417,1.13]) +
      draw(mountain,[128,105,1.28],[128,427,.95],[799,420,.82]) +
      draw(lighthouse,[813,127,1.07]) + draw(sail,[388,316,1],[605,159,.63]) +
      draw(waves,[600,297],[396,151],[420,416],[588,440],[380,259,.7],[633,213,.8])}`;
}

function tiles(pos, message) {
  return group(pos, [...message].map((char, i) => {
    const empty = char === '·', lost = char === '×';
    return group([46*i - 69,0], `<rect x="-21" y="-28" rx="6" width="42" height="58"
      fill="${lost ? '#ffe6de' : empty ? '#f4f2db' : letters[i]}" stroke="${lost ? '#a14031' : '#5f5846'}"
      stroke-width="1.5" ${empty ? 'stroke-dasharray="4 3"' : ''}/>
      <text y="-11" font-size="15">${i+1}</text><text y="19" font-size="25" fill="${lost ? '#9b3325' : '#212f2f'}">${char}</text>`);
  }).join(''));
}

function envelope(id) {
  return `<g data-flight="${id}" visibility="hidden">
    <rect x="-22" y="-16" width="44" height="32" rx="4" fill="${letters[id-1]}" stroke="#42382d" stroke-width="2"/>
    <path d="M-21-13L0 2l21-15M-21 14l14-13M21 14L7 1" stroke="#896344" stroke-width="1.6" fill="none"/>
    <circle r="12" fill="#fffbea" stroke="#514333" stroke-width="1.6"/>
    <text y="7" font-size="19">${id}</text>
  </g>`;
}

const lanes = ['#22695d', '#ad4c2d'];
function map(layout, t) {
  const vertical = layout === tall;
  return `<svg viewBox="0 0 ${layout.w} ${layout.h}" aria-hidden="true">
    ${coast(layout)}
    ${layout.paths.map((d,r) => `<g data-wire="${r}" color="${lanes[r]}">
      <path d="${vertical ? ['M35 293H113','M325 293H247'][r] : ['M512 64V125','M512 382V321'][r]}"
        stroke="currentColor" stroke-width="2" stroke-dasharray="2 5"/>
      <path d="${d}" stroke="#fff8e6" stroke-width="12" fill="none"/>
      <path class="link" d="${d}" stroke="currentColor" stroke-width="7" fill="none"/>
      ${group(vertical ? [r ? 325 : 35,235] : [444,r ? 382 : 64],
          `<path class="flow" fill="none" stroke="currentColor" stroke-width="5"
            transform="rotate(${vertical ? 90 : 0})" d="M-7-9L4 0l-11 9M9-9l11 9-11 9"/>`)}
      ${layout.routers[r].map(pos => group(pos, router)).join('')}
      <path class="hit" d="${d}" stroke="transparent" stroke-width="44" fill="none"/>
    </g>`).join('')}
    <path d="${vertical ? 'M180 77v21m0 274v21' : 'M182 211h25m610 0h25'}" stroke="#5a5244" stroke-width="5"/>
    ${(vertical ? [[180,98],[180,372]] : [[207,211],[817,211]]).map(pos =>
      group(pos, '<circle r="7" fill="#e8b747" stroke="#554435" stroke-width="2"/>')).join('')}
    <g data-launch>${group(layout.screens[0],computer(t('发送','Send')))}</g>
    ${group(layout.screens[1],computer(t('接收','Inbox')))}
    <g class="ends"></g>
    ${group(layout.middle, '<g class="arrival"></g>')}
    ${ids.map(envelope).join('')}
  </svg>`;
}

export function mount({ root, state, t, signal, refresh, play }) {
  const words = [t('飞向火星','MARS'), t('星光闪闪','STAR'), t('爸爸爱你','LOVE')];
  state.word ??= 0;
  const net = state.net ??= network();
  let layout, running = false, lines, mapWidth;
  const $ = selector => root.querySelector(selector);
  const active = () => Boolean(net.flights.length || net.queue.length);
  root.innerHTML = `<div class="atlas">
    <div class="chart">
      <div class="drawing"></div>
      ${lanes.map((color,i) => `<button type="button" data-route="${i}"
        aria-label="${t('线路 ', 'Route ')}${'AB'[i]}" style="--wire:${color}">
        ${'AB'[i]}<span></span></button>`).join('')}
    </div>
  </div>
  <div class="actions">
    <div class="choices" role="group" aria-label="${t('换一封信','Message')}">
      ${['rocket','star','heart'].map((image,i) => `<button type="button" data-word="${i}" aria-label="${words[i]}">${icon(image)}</button>`).join('')}
    </div>
    <button type="button" class="primary" data-send></button>
    <button type="button" data-reset aria-label="${t('重来','Reset')}">${icon('reset')}</button>
  </div>
  <span class="sr-only" role="status"></span>`;

  function place() {
    for (const p of net.flights) {
      const line = lines[p.route], ratio = (net.time - p.start) / travel[p.route];
      const point = line.path.getPointAtLength(line.length * ratio);
      $(`[data-flight="${p.id}"]`).setAttribute('transform', `translate(${point.x} ${point.y})`);
    }
  }

  function sync() {
    const word = words[state.word], done = net.order.length === 4, connected = net.open.some(Boolean);
    const lost = net.lost.join(t('、', ', '));
    const message = !connected ? t('请接通线路','Turn a route on') :
      done ? t('按编号拼好啦！','Back in order!') :
      lost ? t(`${lost} 号丢了`, `Lost ${lost}`) :
      active() ? t('按编号放进格子','Match the numbers') : t('哪个包先到？','Which arrives first?');
    const arrival = t('到达顺序', 'Arrival order');
    $('.ends').innerHTML = tiles(layout.tiles[0],word) + tiles(layout.tiles[1],inbox(net, word));
    $('.arrival').innerHTML = `<text y="-23" font-size="16">${arrival}</text>` +
      ids.map((_,i) => {
        const id = net.order[i];
        return group([39*i-58.5,4],`<circle r="16" stroke="#5a6e6a" stroke-width="1.5"
          fill="${id ? letters[id-1] : '#e5f5ee'}" ${id ? '' : 'stroke-dasharray="4 4"'}/>
          <text y="7" font-size="20">${id || ''}</text>`);
      }).join('') +
      `<text y="47" font-size="17" fill="${connected && !lost ? '#204d49' : '#8b2e20'}">${message}</text>`;
    $('.sr-only').textContent = `${word} · ${arrival} ${net.order.join(', ')} · ${inbox(net, word)} · ${message}`;
    for (const id of ids) $(`[data-flight="${id}"]`).setAttribute('visibility',
      net.flights.some(p => p.id === id) ? 'visible' : 'hidden');
    net.open.forEach((on,i) => {
      $(`[data-route="${i}"]`).ariaPressed = String(on);
      $(`[data-wire="${i}"]`).classList.toggle('off', !on);
    });
    words.forEach((_,i) => { $(`[data-word="${i}"]`).ariaPressed = String(state.word === i); });
    const action = $('[data-send]');
    action.disabled = !connected;
    action.innerHTML = running ? icon('pause') + t('暂停','Pause') :
      active() ? icon('play') + t('继续','Resume') :
      lost ? icon('send') + t('补发','Retry') :
      icon('send') + (done ? t('再发','Again') : t('发送','Send'));
    place();
  }

  function fit() {
    const area = $('.atlas'), width = area.clientWidth, height = area.clientHeight;
    const next = width >= 800 && width >= 1.15 * height ? wide : tall;
    const w = Math.floor(Math.min(width, height * next.w / next.h, 1280));
    if (w !== mapWidth) {
      mapWidth = w;
      $('.chart').style.width = w + 'px';
    }
    if (layout === next) return;
    layout = next;
    $('.drawing').innerHTML = map(layout, t);
    lines = [...root.querySelectorAll('.link')].map(path => ({ path, length: path.getTotalLength() }));
    layout.switches.forEach(([x,y],i) => {
      const button = $(`[data-route="${i}"]`);
      button.style.left = x * 100 / layout.w + '%';
      button.style.top = y * 100 / layout.h + '%';
    });
    sync();
  }

  function pause() {
    if (!running) return;
    running = false;
    sync();
  }

  root.addEventListener('click', event => {
    const hit = event.target.closest('button,[data-wire],[data-launch]');
    if (!hit) return;
    if (hit.hasAttribute('data-launch')) return $('[data-send]').click();
    const { route, wire, word, send, reset } = hit.dataset;
    if (route != null || wire != null) {
      switchRoute(net, Number(route ?? wire));
      if (!active()) running = false;
      play('toggle');
    } else if (send != null) {
      if (!active()) sendBatch(net);
      running = !running;
      play(running ? 'start' : 'click');
    } else if (reset != null || word != null) {
      running = false;
      if (word != null) state.word = Number(word);
      const fresh = network();
      if (word != null) fresh.open = net.open;
      Object.assign(net, fresh);
      play('click');
    }
    sync();
    refresh();
  }, { signal });

  fit();
  return {
    hint: t('点线路开关，试着让包绕路。','Tap a route to change the path.'),
    parent: [
      t('先让两条路都通，再只留一条路。哪一次 2 号比 1 号先到？再试试趁包还在路上时断开线路。等其他包到齐，点「补发」，观察哪些编号重新出发。',
        'Try both routes, then just one. When does packet 2 beat packet 1? Turn off a route while a packet is on it. Once the others arrive, tap Retry and watch which numbers set out again.'),
      t('网上传的是字节。这里把一封信分成四小段，每段装进一个包。圆形的路由器根据目的地址，把包转给下一站。两条路都通时，我们让包轮流走 A、B 两条路，并让 A 花更久。真实网络中，同一次通信的包常走同一条路，排队和线路变化也会影响到达时间。',
        'The network carries bytes. We divide a message into four pieces, one per packet. The round devices are routers. Each uses the destination address to choose a next hop. Here packets take turns using routes A and B, and A takes longer. Real packets in one connection often follow the same route. Queues and route changes can affect arrival times.'),
      t('IP 不保证每个包都能到达，也不保证先后顺序。这里演示 TCP 怎样还原顺序。真实的 TCP 给字节编号，分段的边界也未必刚好落在两个字之间。发送端会根据确认信息或超时等情况自动重传。这里省略了确认过程，把重传交给孩子来做。',
        'IP does not guarantee arrival or order. This activity illustrates how TCP restores order. TCP numbers bytes, and a segment can end in the middle of a character. The sender can automatically retransmit based on acknowledgments or a timeout. We omit acknowledgments and let the child trigger the retry.'),
    ],
    pause,
    tick(dt) {
      fit();
      if (!running) return false;
      const received = net.order.length, pending = net.queue.length;
      advance(net, dt);
      if (!active()) running = false;
      if (received !== net.order.length || pending !== net.queue.length) {
        sync();
        play(net.order.length === 4 ? 'win' : received !== net.order.length ? 'chime' : 'key');
      } else place();
      return running;
    },
  };
}
