import { add, bounds, center, clamp, distance, matchingPose, placePiece, polar, silhouettes, scale, sub,
  tangramPieces, TAU, tiling } from '../geometry-core.js';
import { boardPosition, button, formula, options, row, spoken, stat, t } from '../ui.js';
import { sound } from '../audio.js';
import { drawTangram, drawTiles } from '../paper.js';

const tiles = {
  3: ['正三角形', 'Triangle', 'triangle'], 4: ['正方形', 'Square', 'square'],
  5: ['正五边形', 'Pentagon', 'pentagon'], 6: ['正六边形', 'Hexagon', 'polygon'],
};
const colors = ['#df693e','#318879','#efab33','#396fa3','#a83c2e','#98b257','#df8050'];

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
  let progress = 1, pieces;
  function fill() {
    progress = 0;
    stage.animate(1350,p => {
      if (Math.floor(p*6)!==Math.floor(progress*6)) sound(p===1?'clack':'tick');
      progress = p;
      stage.draw();
    });
  }
  function update() {
    const { count, angle, sum, gap } = tiling(s.n);
    pieces = floor(s.n);
    read(formula(count + ' × ' + angle + '° = ' + sum + '°' + (gap ? ' < 360°' : '')),
      gap ? t('还差 36°', '36° gap') : t('正好一圈', 'One full turn'));
    hint(t('点桌面重新铺放', 'Tap to lay the tiles'));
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
  stage.build = b => {
    const { root, group, slab, finish, wood, brass, stamp } = b;
    let key, blocks, vertex, width, depth;
    function build() {
      key = s.n;
      b.clear(root);
      const { count, angle, gap } = tiling(key);
      const { middle, width:w, height:h } = bounds(pieces.flatMap(p=>p.points));
      width = w+1.48;
      depth = h+1.48;
      b.board(root,width,depth,'#e4ceaa');
      const floor = group(root,-middle[0],0,-middle[1]);
      const step = angle*Math.PI/180;
      blocks = pieces.map(({points,mid,ring},i) => {
        const tile = group(floor);
        const local = points.map(p=>sub(p,mid));
        const mat = wood(ring ? ['#d49a67','#ecc388','#95b19a','#d59a73'][i%4] : colors[i]);
        const block = slab(tile,mat,local,.176,0,.027,.005);
        block.name = 'tile-'+i;
        if (!ring) {
          const a = i*step-Math.PI/2;
          const p = sub(polar(key===3 ? .505 : .64,a+step/2),mid);
          const arc = Array.from({length:16},(_,j) => {
            const [x,z] = sub(polar(.31,a+j*step/15),mid);
            return [x,.184,z];
          });
          b.tube(tile,finish('#ffebac','ink'),arc,.014);
          stamp(tile,angle+'°',p[0],.196,p[1],key===3 ? .23 : .32,'#46280f',false,'#fff0ceef');
        }
        return { tile,mid,start:ring ? .49+.28*(i-count)/(pieces.length-count) : .46*i/count };
      });
      vertex = group(floor);
      b.cylinder(vertex,brass,0,.19,0,.093,.09);
      if (gap) {
        const a = count*step-Math.PI/2;
        const points = [[0,0],...Array.from({length:20},(_,i)=>polar(1.12,a+gap*Math.PI*i/3420))];
        slab(vertex,finish('#c13722','ink'),points,.013,.01,0,0);
        const [x,z] = polar(.79,a+gap*Math.PI/360);
        stamp(vertex,'36°',x,.041,z,.29,'#fff8e2');
      }
    }
    return () => {
      if (key!==s.n) build();
      b.view(width+1.05,depth+.48,1.16,-.07);
      for (const { tile,mid:[x,z],start } of blocks) {
        const t = clamp((progress-start)/.22,0,1);
        tile.visible = t>0;
        const separation = 1+.12*(1-t);
        tile.position.set(x*separation,.012+.78*(1-t)**2,z*separation);
        tile.rotation.y = .14*(1-t);
      }
      vertex.visible = progress>.65;
    };
  };
  stage.paper = (c,w,h) => drawTiles(c,w,h,s,pieces,colors,progress);
  stage.tap(fill);
  update();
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
      spoken([face,edge,boardPosition(pos),guidance(i,pos)].filter(Boolean).join(' ')));
    flipButton.setAttribute('aria-pressed',s.pieces[6].flipped);
  }
  function update(blocked=false) {
    report(blocked);
    hint(t('拖动拼板 · 双击旋转','Drag · double-tap to turn'));
    insight(s.kind==='free' ? t('转一整圈要按 8 次。翻面能改变平行四边形的方向。','Eight turns make a circle. Flip the parallelogram to change its slope.') :
      count()===7 ? t('拼好了！七块拼板，一块不多，一块不少。','You did it! All seven pieces fit together.') :
      t('把积木拖到金色的影子上，靠近中心时会自动对齐。','Drag a piece to a gold outline. Near the centre it will turn and snap into place.'),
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
    const mid = tall ? [0,-2.39] : [-2.78,0];
    const target = silhouettes[s.kind] || [];
    const origin = target.length ? bounds(target.flat()).middle : [0,0];
    const targets = target.map(poly => {
      const p = center(poly);
      return { pos:add(mid,sub(p,origin)), local:poly.map(v=>sub(v,p)) };
    });
    layout = { w,d,tall,tray,mid,targets };
    report();
  }
  function pose(p,i) {
    const { w,d,targets,tray } = layout;
    const coords = p.slot!==null ? targets[p.slot].pos : p.pos || tray[i];
    const box = bounds(placePiece(tangramPieces[i],[0,0],p.turns,p.flipped));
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
      if (count()===7) sound('chime');
    } else sound('tick');
    update();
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
    const pieces = s.pieces.map((p,i) => placePiece(tangramPieces[i],pose(p,i),
      p.turns-(i===s.selected ? turnOffset*4/Math.PI : 0),p.flipped));
    ({ onTable,pick } = drawTangram(c,w,h,layout,pieces,colors,s.selected,slots(s.selected),lift,count()===7));
  };
  stage.build = b => {
    const { root, group, wood, brass, slab, finish, shade } = b;
    const pale = finish('#eac367'), dark = finish('#527268');
    let board;
    function build({ w,d,tall,mid,targets }) {
      b.clear(root);
      const mat = group(root);
      b.board(mat,w,d,'#a3baa4');
      if (s.kind!=='free') {
        const border = group(mat,...(tall ? [0,.007,-.036] : [.06,.007,0]));
        if (tall) border.rotation.y = Math.PI/2;
        const stitches = [], length = tall ? w : d;
        for (let z=-length/2+.58; z<length/2-.45; z+=.25) stitches.push([.022,.01,.14,0,0,z]);
        b.marks(border,'#efe4b9',stitches);
      }
      const faces = targets.map(({pos,local},i) => {
        const shape = group(mat,pos[0],.003,pos[1]);
        shape.name = 'slot-'+i;
        return slab(shape,dark,local,.013,0,0,.011);
      });
      const pieces = tangramPieces.map((poly,i) => {
        const piece = group(mat), centre = center(poly);
        piece.name = 'tan-'+i;
        const shape = poly.map(v=>sub(v,centre));
        const block = slab(piece,wood(colors[i]),shape,.22,0,.037,.006);
        const edge = group(piece);
        b.outline(edge,finish('#ffe6a1','ink'),b.inset(shape,.089),.225,.018);
        const shadow = shade(mat,0,.023,0,i<2?2.45:1.48,i<2?2.12:1.25,.16);
        return { piece,block,edge,shadow };
      });
      const win = group(mat,mid[0],.13,mid[1]);
      for (let i=0; i<24; i++) {
        const spoke = group(win);
        spoke.rotation.y = i*TAU/24;
        b.box(spoke,brass,.04,.04,i%2 ? .14 : .24,0,0,2.65);
      }
      const blocks = pieces.map(item=>item.block);
      onTable = p => b.onTable(p,.25);
      pick = p => {
        const hit = b.aim(p).intersectObjects(blocks,false)[0];
        if (hit) return blocks.indexOf(hit.object);
        const distances = pieces.map(({piece})=>distance(p,b.project(piece.position.toArray())));
        const near = Math.min(...distances);
        return near>22 ? -1 : distances.indexOf(near);
      };
      return { faces,pieces,win };
    }
    return (w,h) => {
      const tall = w/h<1.21;
      if (!board || !layout || tall!==layout.tall) {
        arrange(tall);
        board = build(layout);
      }
      b.view(layout.w+.89,layout.d+.23,1.23,-.035);
      const done = count()===7;
      const available = slots(s.selected);
      board.faces.forEach((face,i) => { face.material = available.includes(i)?pale:dark; });
      board.win.visible = done;
      board.pieces.forEach(({piece,edge,shadow},i) => {
        const state = s.pieces[i], active = i===s.selected, [x,z] = pose(state,i);
        const height = active ? lift : 0;
        piece.position.set(x,.027+height+(active && !done ? .027 : 0),z);
        piece.rotation.y = -state.turns*Math.PI/4+(active?turnOffset:0);
        piece.scale.x = state.flipped ? -1 : 1;
        edge.visible = active && !done;
        shadow.position.set(x+height*.35,.02,z+height*.29);
        shadow.scale.setScalar(1+height*.48);
        shadow.visible = height>.01;
      });
    };
  };
}
