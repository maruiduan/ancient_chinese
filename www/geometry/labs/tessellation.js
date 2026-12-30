import { add, bounds, center, clamp, contains, distance, matchingPose, placePiece, polar, puzzles, scale, sub,
  tangramPieces, TAU, tiling } from '../geometry-core.js';
import { button, formula, options, row, stat, t } from '../ui.js';
import { dot, finish, gold, grid, hatch, ink, lettering, line, paper, path, red } from '../draw.js';

const tiles = {
  3: ['正三角形', 'Triangle', 'triangle'], 4: ['正方形', 'Square', 'square'],
  5: ['正五边形', 'Pentagon', 'pentagon'], 6: ['正六边形', 'Hexagon', 'polygon'],
};
const colors = ['#d19b44', '#52917c', '#be6345', '#658ba6', '#dbb566', '#96b8a3', '#a64131'];

function floor(n) {
  const { count, angle } = tiling(n);
  const list = [], seen = new Set();
  function insert(points, ring) {
    const mid = center(points), key = mid.map(v => Math.round(v*100)).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    list.push({ points, mid, ring });
  }
  for (let i=0; i<count; i++) {
    const points = [[0,0]], start = i*angle*Math.PI/180 - Math.PI/2;
    for (let j=0; j<n-1; j++) points.push(add(points.at(-1),polar(1,start+j*TAU/n)));
    insert(points,0);
  }
  if (n !== 5) {
    // Half-turn around each edge midpoint to find its neighbour.
    for (const { points, ring } of list) {
      if (ring >= 3) break;
      points.forEach((a,j) => {
        const sum = add(a,points[(j+1)%n]);
        insert(points.map(p => sub(sum,p)),ring+1);
      });
    }
  }
  return list;
}

export function tessellation({ stage, controls, state: s, read, hint, insight }) {
  s.n ??= 6;
  let progress = 1, pieces;
  function fill() {
    progress = 0;
    stage.animate(1350, p => { progress = p; stage.draw(); });
  }
  function update() {
    const { count, angle, sum, gap } = tiling(s.n);
    pieces = floor(s.n);
    read(formula(count + ' × ' + angle + '° = ' + sum + '°' + (gap ? ' < 360°' : '')),
      gap ? t('还差 36°', '36° gap') : t('正好一圈', 'One full turn'));
    hint(t('点图形铺地板', 'Tap a tile'));
    insight(gap ? t('三个角挤在一起，还空着红色的 36°。再放一块就会叠起来。',
      'Three corners leave a red gap of 36°. A fourth tile would overlap.') :
      t(count + ' 个 ' + angle + '° 的角围住一个点。没有缝，也没叠在一起！',
        count + ' corners of ' + angle + '° meet at a point. No gaps or overlaps!'),
      s.n === 6 ? t('蜜蜂把蜂房做成一个个六边形，紧紧挨在一起。', 'Bees build honeycombs with six-sided cells that fit snugly together.') :
        gap ? t('铺浴室地板时，找一找哪种砖能盖住每一条小缝。', 'Choose bathroom tiles that leave no little holes for your toes.') :
          t('试试在方格纸上拼一条花砖小路，每块砖都能挨得紧紧的。', 'Draw a tiled path on square paper. Fit the edges together like paving stones.'));
    fill();
  }
  controls.append(options('tile',tiles,s.n,key => { s.n = +key; update(); }),
    button('fill',t('再铺一次','Tile again'),fill,'primary','play'));
  stage.paint = (c,w,h) => {
    const { count, angle, gap } = tiling(s.n);
    const step = angle*Math.PI/180, origin = [w/2,h/2];
    const size = Math.min(w,h) * ({ 3:.32, 4:.28, 5:.235, 6:.205 })[s.n];
    const map = p => add(origin,scale(p,size));
    pieces.forEach(({ points, mid, ring },i) => {
      const start = ring ? .55+ring*.07 : .54*i/count;
      const t = clamp((progress-start)/.22,0,1);
      if (!t) return;
      const poly = points.map(p => map(add(p,scale(mid, (1-t)*.43))));
      c.globalAlpha = t * (ring ? .38/ring : .9);
      path(c,poly,colors[i%6],paper,2.8);
      c.globalAlpha = 1;
    });
    const labels = lettering(c,w,h);
    for (let i=0; i<count+(gap ? 1 : 0); i++) {
      if (progress < .54*i/count + .18) continue;
      const a = i*step-Math.PI/2, empty = i === count;
      const span = empty ? gap*Math.PI/180 : step;
      const radius = size * (empty ? 1.7 : .56);
      c.beginPath();
      c.moveTo(...origin);
      c.arc(...origin,radius,a,a+span);
      c.closePath();
      finish(c, empty ? '#bc462eb0' : '#fffdf644', empty ? red : '#fffdf6ac', 1.6);
      labels.label((empty ? gap : angle)+'°', add(origin,polar(size*(empty ? 1.2 : .66), a+span/2)),
        empty ? red : ink, w<520 ? 13 : 16, '#fffaf0ef');
    }
    dot(c,origin,6,ink,paper,2);
  };
  update();
}

const puzzlesList = {
  free: ['自由拼', 'Free build'], cat: ['小猫', 'Cat'], rocket: ['火箭', 'Rocket'],
  sailboat: ['帆船', 'Sailboat'], house: ['小房子', 'House'],
};

export function tangram({ stage, controls, state: s, read, hint, insight }) {
  let board, selected = 0, anchor, origin, moved, burst = 1;
  s.kind ??= 'free';
  function restart(key) {
    stage.stop();
    s.kind = key;
    selected = 0;
    s.pieces = tangramPieces.map(() => ({ turns: 0, flipped: false, slot: null, pos: null }));
    update();
  }
  const free = () => s.kind === 'free';
  const count = () => s.pieces.filter(p => p.slot !== null).length;
  function update() {
    const n = count(), p = s.pieces[selected];
    read(stat(t('拼板', 'Pieces'), free() ? '7' : n + ' / 7'),
      stat(t('转动', 'Turn'), p.turns*45 + '°'));
    hint(free() ? t('拖积木 · 点按旋转', 'Drag & tap to rotate') :
      t('拖积木拼影子', 'Drag onto the shadow'));
    const turn = p.turns*45;
    const note = p.flipped ? t('平行四边形翻面了，斜边换了方向！', 'The parallelogram leans the other way when you flip it!') :
      turn ? t('转了 ' + turn + '°。转一整圈要点 8 次。', 'You turned it ' + turn + '°. Eight taps make a full turn.') :
        t('第 ' + (selected+1) + ' 块搬到哪里，大小都不变。', 'Piece ' + (selected+1) + ' keeps its size wherever it goes.');
    insight(free() ? note :
      n === 7 ? t('拼好了！七块拼板，一块不多，一块不少。', 'You did it! All seven pieces fit together.') :
        t('已经拼好 ' + n + ' 块，还差 ' + (7-n) + ' 块。', n + ' in place. ' + (7-n) + ' left to fit.'),
      t('用三角形拼出猫耳朵和帆船的帆，再照着画一张小卡片。', 'Use triangles for cat ears and sails. Trace your picture to make a card.'));
    stage.draw();
  }
  function turn(flip) {
    if (flip) selected = 6;
    const p = s.pieces[selected];
    if (p.slot !== null) {
      const [x,y] = center(board.pieces[selected]);
      p.pos = [x/board.w,y/board.h];
      p.slot = null;
    }
    if (flip) p.flipped = !p.flipped;
    else p.turns = (p.turns+1)%8;
    update();
  }
  controls.append(options('puzzle',puzzlesList,s.kind,restart,'picks'),
    row(button('rotate',t('转 45°','Turn 45°'),() => turn(false),'','rotate'),
      button('flip',t('翻平行四边形','Flip parallelogram'),() => turn(true),'','flip')),
    button('clear',t('重新摆放','Reset pieces'),() => restart(s.kind)));
  if (!s.pieces) restart(s.kind);
  else update();

  function layout(w,h) {
    const portrait = w < h*1.16;
    const unit = portrait ? Math.min(w/9,h/11.5) : Math.min(w/13,h/7.8);
    const middle = portrait ? [w*.5,h*.27] : [w*.27,h*.5];
    const tray = portrait ? [w*.5,h*.762] : [w*.765,h*.5];
    const slots = portrait ?
      [[-2.7,-1.1],[0,-1.1],[2.7,-1.1],[-3.2,1.35],[-1.35,1.35],[.5,1.35],[2.7,1.35]] :
      [[-1.4,-2.2],[1.4,-2.2],[-1.35,.15],[-1.85,2.35],[0,2.35],[1.9,2.35],[1.35,.15]];
    const target = puzzles[s.kind];
    const origin = target && bounds(target.flat()).middle;
    const silhouettes = (target || []).map(points => points.map(p => add(middle,scale(sub(p,origin), unit))));
    const pieces = s.pieces.map((piece,i) => {
      if (piece.slot !== null) return silhouettes[piece.slot];
      const pos = piece.pos ? [piece.pos[0]*w,piece.pos[1]*h] : add(tray,scale(slots[i],unit));
      const poly = placePiece(tangramPieces[i], [0,0], piece.turns, piece.flipped).map(p => scale(p,unit));
      const { left, top, width, height } = bounds(poly);
      const x = clamp(pos[0], 5-left, w-5-left-width), y = clamp(pos[1], 5-top, h-5-top-height);
      return poly.map(p => add(p,[x,y]));
    });
    return { pieces, silhouettes, w,h,unit,middle };
  }

  function available(i) {
    const like = i < 2 ? [0,1] : i === 3 || i === 4 ? [3,4] : [i];
    return free() ? [] : like.filter(k => !s.pieces.some(p => p.slot === k));
  }
  stage.paint = (c,w,h) => {
    board = layout(w,h);
    const { pieces, silhouettes, unit, middle } = board;
    grid(c,w,h,unit,middle,'#f0eadd');
    silhouettes.forEach((poly,i) => {
      const help = available(selected).includes(i);
      path(c,poly,help ? '#f3d699' : '#dbd7ca',help ? gold : '#f6f2e9',1.5);
      if (help) hatch(c,poly,'#94561735');
    });
    const order = pieces.map((_,i) => i).filter(i => i !== selected);
    for (const i of [...order, selected]) {
      const active = i === selected && count() !== 7;
      const poly = pieces[i];
      if (i === selected && moved) {
        const dpr = c.canvas.width / w;
        c.save();
        c.shadowColor = '#482b1566';
        c.shadowBlur = 10*dpr;
        c.shadowOffsetY = 6*dpr;
        c.shadowOffsetX = 2*dpr;
        path(c,poly,colors[i],null);
        c.restore();
        path(c,poly,null,ink,3);
      } else {
        path(c,poly,colors[i],active ? ink : paper, active ? 2.5 : 1.8);
      }
      if (active) dot(c,center(poly),4,paper,ink);
    }
    if (count() === 7) {
      for (let i=0; i<24; i++) {
        const d = polar(unit, i*TAU/24);
        const a = add(middle,scale(d, 2.6+burst*.25));
        line(c,a,add(a,scale(d,i%2 ? .12 : .31)),colors[i%7],3);
      }
    }
  };
  stage.drag(p => {
    if (!board) return false;
    const { pieces } = board;
    const order = [selected, ...pieces.map((_,i) => i).reverse()];
    const hit = order.find(i => contains(pieces[i],p)) ?? order.find(i => distance(p,center(pieces[i])) < 23);
    if (hit === undefined) return false;
    selected = hit;
    anchor = p;
    origin = center(pieces[selected]);
    moved = false;
    update();
  }, p => {
    if (!moved && distance(p,anchor)<5) return;
    moved = true;
    const [x,y] = add(origin,sub(p,anchor));
    Object.assign(s.pieces[selected], { pos:[x/board.w,y/board.h], slot:null });
    stage.draw();
  }, (p,cancelled) => {
    const dragged = moved;
    moved = false;
    if (cancelled) return update();
    if (!dragged) return turn(false);
    const drop = add(origin,sub(p,anchor));
    const slots = available(selected).map(i => ({ i, d:distance(center(board.silhouettes[i]),drop) }));
    const near = slots.sort((a,b) => a.d-b.d)[0];
    if (near && near.d < Math.max(22,board.unit*.57)) {
      const pose = matchingPose(tangramPieces[selected], puzzles[s.kind][near.i]);
      Object.assign(s.pieces[selected], pose, { slot:near.i });
      if (count() === 7) {
        burst = 0;
        stage.animate(550,t => { burst=t; stage.draw(); });
      }
    }
    update();
  });
}
