import { add, area, bounds, center, clamp, distance, dot, matchingPose, placePiece, polar, silhouettes, scale, sub,
  tangramPieces, TAU, tiling } from '../geometry-core.js';
import { boardPosition, button, formula, options, row, spoken, stat, t } from '../ui.js';
import { sound } from '../audio.js';
import { drawTangram, drawTiles } from '../paper.js';

const tiles = {
  3: ['正三角形', 'Triangle', 'triangle'], 4: ['正方形', 'Square', 'square'],
  5: ['正五边形', 'Pentagon', 'pentagon'], 6: ['正六边形', 'Hexagon', 'polygon'],
};
const colors = ['#c4734f','#548778','#d1a357','#577991','#a14e45','#9fa974','#cb8859'];

function floor(n) {
  const { count, angle } = tiling(n);
  const list = [], seen = new Set();
  function insert(points, ring) {
    const mid = center(points), key = mid.map(v => Math.round(v*100)).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    list.push({ points, ring });
  }
  for (let i=0; i<count; i++) {
    const points = [[0,0]], start = i*angle*Math.PI/180 - Math.PI/2;
    for (let j=0; j<n-1; j++) points.push(add(points.at(-1),polar(1,start+j*TAU/n)));
    insert(points,0);
  }
  if (n !== 5) {
    // Half-turn around each edge midpoint to find its neighbour.
    for (const { points, ring } of list) {
      if (ring >= 1) break;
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
  let progress = 1, pieces = floor(s.n), board, held;
  s.selected ??= 0;
  s.shifts ??= Array(tiling(s.n).count).fill(0);
  function report() {
    const { angle } = tiling(s.n);
    const count = s.shifts.filter(x=>x===0).length, sum = count*angle, gap = 360-sum;
    const open = gap ? t('还差 '+gap+'°', gap+'° gap') : t('正好一圈', 'One full turn');
    const selected = t('第 '+(s.selected+1)+' 块','Tile '+(s.selected+1));
    read(formula(count+' × '+angle+'° = '+sum+'°'+(gap ? ' < 360°' : '')),open,
      spoken(selected+(s.shifts[s.selected] ? t('已拉开。',' is out.') : t('已就位。',' in place.'))));
    stage.draw();
  }
  function fill() {
    held = board = null;
    s.selected = 0;
    s.shifts = Array(tiling(s.n).count).fill(0);
    progress = 0;
    report();
    stage.animate(1100,p => {
      if (Math.floor(p*6)!==Math.floor(progress*6)) sound(p===1?'clack':'tick');
      progress = p;
      stage.draw();
    });
  }
  function explain() {
    const { count, angle, gap } = tiling(s.n);
    hint(t('把砖拉开，再推回去','Pull a tile out and back'));
    insight(gap ? t('三个角挤在一起，还空着红色的 36°。再放一块就会叠起来。',
      'Three corners leave a red gap of 36°. A fourth tile would overlap.') :
      t(count + ' 个 ' + angle + '° 的角围住一个点。没有缝，也没叠在一起！',
        count + ' corners of ' + angle + '° meet at a point. No gaps or overlaps!'),
      s.n===6 ? t('蜜蜂把蜂房做成一个个六边形，紧紧挨在一起。', 'Bees build honeycombs with six-sided cells that fit snugly together.') :
        t('铺地板时，试试哪种砖能铺满每一道缝。', 'Which tiles leave no gaps in the floor?'));
  }
  controls.append(options('tile',tiles,s.n,key => { s.n = +key; pieces = floor(s.n); explain(); fill(); }),
    button('fill',t('再铺一次','Tile again'),fill,'primary','play'));
  stage.paper = (c,w,h) => { board = drawTiles(c,w,h,s,pieces,colors,progress); };
  function slide(amount) {
    const i = s.selected, wasIn = s.shifts[i]===0;
    s.shifts[i] = amount;
    if (wasIn!==(amount===0)) report();
    else stage.draw();
  }
  // Slide each tile along its angle bisector. Neighbouring tiles remain
  // independent, and returning a tile exactly closes its part of the turn.
  function move(p) {
    if (!held || (!held.moved && distance(held.start,p)<6)) return;
    held.moved = true;
    if (held.i<0) return;
    const v = board.vectors[held.i];
    const x = held.shift+dot(sub(p,held.start),v)/dot(v,v);
    slide(x<.16 ? 0 : Math.min(x,1));
  }
  stage.drag(p => {
    if (!board) return false;
    stage.stop();
    progress = 1;
    const i = board.pick(p);
    held = { start:p,i,shift:s.shifts[i],moved:false };
    if (i>=0) s.selected = i;
    report();
  },move,(p,cancelled) => {
    if (!held) return;
    if (!cancelled) move(p);
    const { i,shift,moved } = held;
    held = null;
    if (i<0) {
      if (!cancelled && !moved) fill();
    } else if (cancelled) slide(shift);
    else if (!moved) {
      slide(1-shift);
      sound('snap');
    } else slide(Math.round(s.shifts[i]));
  });
  stage.keyboard(t('空格键选砖，回车键拉开或推回。','Space selects a tile. Enter moves it out or back.'),key => {
    if (held) return;
    if (key==='Enter') {
      slide(1-s.shifts[s.selected]);
      sound('snap');
    } else {
      const n = s.shifts.length;
      s.selected = (s.selected+(['ArrowLeft','ArrowUp'].includes(key) ? n-1 : 1))%n;
      report();
    }
  });
  explain();
  report();
}

const puzzlesList = {
  square:['正方形','Square'], cat:['小猫','Cat'], boat:['帆船','Boat'],
  house:['小房子','House'], swan:['天鹅','Swan'], rocket:['火箭','Rocket'], free:['自由拼','Free build'],
};
const trays = {
  wide: [[1.41,-1.87],[4.48,-1.87],[1.81,.37],[1.13,2.38],[2.73,2.38],[4.48,2.06],[4.28,.35]],
  tall: [[-2.88,1.16],[0,1.16],[2.67,1.13],[-3.46,3.64],[-1.69,3.64],[.21,3.53],[2.83,3.53]],
};
const pieceNames = [
  ['橙色大三角形','Large orange triangle'], ['绿色大三角形','Large green triangle'],
  ['金色中三角形','Medium gold triangle'], ['蓝色小三角形','Small blue triangle'],
  ['红色小三角形','Small red triangle'], ['浅绿色正方形','Light green square'],
  ['橙色平行四边形','Orange parallelogram'],
];

export function tangram({ stage, controls, state:s, read, hint, insight }) {
  s.kind ??= 'cat';
  s.selected ??= 0;
  let layout, held, lift=0, lastTap, turnOffset=0, pick, onTable;
  const step = .25, snapRange = .64;
  const count = () => s.pieces.filter(p=>p.slot!==null).length;
  function restart(key) {
    stage.stop();
    s.kind = key;
    s.centered = false;
    s.selected = 0;
    lift = turnOffset = 0;
    lastTap = held = layout = null;
    s.pieces = tangramPieces.map(() => ({ turns:0,flipped:false,slot:null,pos:null }));
    update();
  }
  // Announce the same open destination that Enter will use, including
  // interchangeable triangles and the current portrait/landscape layout.
  function nearest(i,pos) {
    return slots(i).map(k => {
      const target = layout.targets[k].pos;
      return { k, delta:sub(target,pos), d:distance(target,pos) };
    }).sort((a,b)=>a.d-b.d)[0];
  }
  function guidance(i,pos) {
    if (s.pieces[i].slot!==null) return t('已就位。','In place.');
    const near = nearest(i,pos);
    if (!near) return '';
    if (near.d<snapRange) return t('已靠近目标，按回车键拼合。','On target. Press Enter to snap.');
    const [x,y] = near.delta, keys = [];
    const presses = (d,key) => {
      const n = Math.round(Math.abs(d)/step);
      if (n) keys.push(key+' '+n+t(' 次',''));
    };
    presses(x,x<0?t('左键','Left'):t('右键','Right'));
    presses(y,y<0?t('上键','Up'):t('下键','Down'));
    return t('移向目标，按'+keys.join('，')+'。','To reach the target, press '+keys.join(', ')+'.');
  }
  function report(blocked=false) {
    if (!layout) return;
    const i = s.selected, p = s.pieces[i], pos = pose(p,i);
    const face = i!==6 ? '' : p.flipped ? t('已翻面。','Flipped.') : t('正面。','Face up.');
    const edge = blocked ? t('已到边缘。','At the edge.') : '';
    read(stat(t('拼板','Pieces'),s.kind==='free'?'7':count()+' / 7'),stat(t(...pieceNames[i]),p.turns*45+'°'),
      stat(t('面积','Area'),area(tangramPieces[i])),
      spoken([face,edge,boardPosition(pos),guidance(i,pos)].filter(Boolean).join(' ')));
    flipButton.setAttribute('aria-pressed',s.pieces[6].flipped);
  }
  function update(blocked=false) {
    report(blocked);
    hint(t('拖动拼板 · 双击旋转','Drag · double-tap to turn'));
    insight(s.kind==='free' ? t('转一整圈要按 8 次。翻面能改变平行四边形的方向。','Eight turns make a circle. Flip the parallelogram to change its slope.') :
      count()===7 ? t('拼好了！七块拼板，一块不多，一块不少。','You did it! All seven pieces fit together.') :
      t('每格面积是 1，七块一共占 8 格。把拼板拖到金色的影子上，它会自动转到合适的方向。','The seven pieces cover eight grid squares. Drag one near a gold outline to turn it into place.'),
      t('用三角形拼出猫耳朵和帆船的帆，再照着画一张小卡片。','Use triangles for cat ears and sails. Trace your picture to make a card.'));
    stage.draw();
  }
  function release(i) {
    const p = s.pieces[i];
    if (p.slot!==null) {
      p.pos = layout.targets[p.slot].pos;
      p.slot = null;
    }
    return p;
  }
  function turn(flip=false) {
    if (!layout || held) return;
    if (flip) s.selected = 6;
    const p = release(s.selected);
    if (flip) p.flipped = !p.flipped;
    else p.turns = (p.turns+1)%8;
    sound('snap');
    lift = 0;
    turnOffset = flip ? 0 : Math.PI/4;
    stage.animate(160,t => { turnOffset = flip ? 0 : (1-t)*Math.PI/4; stage.draw(); });
    update();
  }
  const flipButton = button('flip',t('翻平行四边形','Flip parallelogram'),()=>turn(true),'','flip');
  controls.append(options('puzzle',puzzlesList,s.kind,restart,'picks'),
    row(button('rotate',t('转 45°','Turn 45°'),()=>turn(),'primary','rotate'),flipButton),
    button('clear',t('重新摆放','Reset pieces'),()=>restart(s.kind)));
  if (!s.pieces) restart(s.kind);
  else update();

  function slots(i) {
    const like = i<2 ? [0,1] : i===3 || i===4 ? [3,4] : [i];
    return s.kind==='free' ? [] : like.filter(k=>!s.pieces.some(p=>p.slot===k));
  }
  function arrange(tall) {
    const w = tall ? 9.55 : 12, d = tall ? 10.65 : 7.42;
    const tray = tall ? trays.tall : trays.wide;
    const mid = s.centered || s.kind==='free' ? [0,0] : tall ? [0,-2.39] : [-2.78,0];
    const target = silhouettes[s.kind] || [];
    const origin = target.length ? bounds(target.flat()).middle : [0,0];
    const targets = target.map(poly => {
      const p = center(poly);
      return { pos:add(mid,sub(p,origin)), local:poly.map(v=>sub(v,p)) };
    });
    layout = { w,d,tall,tray,mid,targets };
    report();
  }
  function pose(p,i,turns=p.turns) {
    const { w,d,targets,tray } = layout;
    const coords = p.slot!==null ? targets[p.slot].pos : p.pos || tray[i];
    const box = bounds(placePiece(tangramPieces[i],[0,0],turns,p.flipped));
    return [clamp(coords[0],-w/2+.35-box.left,w/2-.35-box.left-box.width),
      clamp(coords[1],-d/2+.35-box.top,d/2-.35-box.top-box.height)];
  }
  function raise(height) {
    const start = lift;
    stage.animate(120,t => { lift = start+(height-start)*t; stage.draw(); });
  }
  function move(p) {
    if (!held || (!held.moved && distance(p,held.start)<4)) return;
    held.moved = true;
    const point = onTable(p);
    if (!point) return;
    const pos = add(held.pos,sub(point,held.point));
    release(s.selected).pos = pos;
    stage.draw();
  }
  stage.drag(p => {
    if (!layout) return false;
    const point = onTable(p);
    if (!point) return false;
    const i = pick(p);
    if (i<0) return false;
    s.selected = i;
    turnOffset = 0;
    held = { start:p,point,pos:pose(s.pieces[i],i),moved:false };
    raise(.52);
    update();
  }, move, (p,cancelled) => {
    if (!held) return;
    if (!cancelled) move(p);
    const dragged = held.moved, i = s.selected;
    held = null;
    raise(0);
    if (cancelled) return update();
    if (!dragged) {
      const now = performance.now();
      if (lastTap?.i===i && now-lastTap.time<390) {
        lastTap = null;
        turn();
      } else lastTap = { i,time:now };
      return;
    }
    lastTap = null;
    drop(i);
  });
  function drop(i) {
    const piece = s.pieces[i];
    if (piece.slot!==null) return;
    const near = nearest(i,pose(piece,i));
    if (near && near.d<snapRange) {
      const pose = matchingPose(tangramPieces[i],silhouettes[s.kind][near.k]);
      Object.assign(piece,pose,{ slot:near.k,pos:null });
      sound('clack');
      if (count()===7) {
        s.centered = true;
        arrange(layout.tall);
        sound('chime');
      }
    } else if (s.kind==='free') joinCorner(i);
    else sound('tick');
    update();
  }
  // In free play, help two corners meet even when the pieces are turned
  // through 45°. Keep the finger in charge outside a small snap distance.
  function joinCorner(i) {
    const corners = s.pieces.map((p,k)=>placePiece(tangramPieces[k],pose(p,k),p.turns,p.flipped));
    const piece = s.pieces[i], pos = pose(piece,i);
    let closest = .25, shift;
    for (const a of corners[i]) for (const [k,points] of corners.entries()) {
      if (i===k) continue;
      for (const b of points) {
        const d = distance(a,b);
        if (d<closest) {
          closest = d;
          shift = sub(b,a);
        }
      }
    }
    piece.pos = shift ? add(pos,shift) : pos;
    sound(shift?'snap':'tick');
  }
  stage.keyboard(t('空格键选择拼板，方向键每次移动四分之一格，R 键旋转，回车键放下。F 键翻平行四边形。',
    'Space selects a piece. Move a quarter unit with arrows, turn with R and drop with Enter. F flips the parallelogram.'),(key,delta) => {
    if (!layout || held) return;
    if (key.toLowerCase()==='r') return turn();
    if (key.toLowerCase()==='f') return turn(true);
    if (key==='Enter') return drop(s.selected);
    if (key===' ') s.selected = (s.selected+1)%7;
    else {
      const piece = release(s.selected), before = pose(piece,s.selected);
      piece.pos = add(before,scale(delta,step));
      piece.pos = pose(piece,s.selected);
      return update(distance(before,piece.pos)<1e-6);
    }
    update();
  },['r','f']);
  stage.paper = (c,w,h) => {
    const tall = w/h<1.21;
    if (!layout || layout.tall!==tall) arrange(tall);
    const pieces = s.pieces.map((p,i) => {
      const turns = p.turns-(i===s.selected ? turnOffset*4/Math.PI : 0);
      return placePiece(tangramPieces[i],pose(p,i,turns),turns,p.flipped);
    });
    const near = held?.moved && nearest(s.selected,center(pieces[s.selected]));
    const snap = near && near.d<snapRange ? near.k : -1;
    ({ onTable,pick } = drawTangram(c,w,h,layout,pieces,colors,s.selected,slots(s.selected),lift,count()===7,snap));
  };
}
