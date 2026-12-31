import { board, binomial, pascal, clamp, mix } from './math-core.js';
import { THREE, studio, texture, material, mesh, box, group, wood } from './studio.js';
import { rect, dot, line, path, label, paint, ink, paper, jade, gold, red } from './draw.js';

const { rows, ball, peg, pitch } = board;
const width = 10.5, height = 14, top = 2.23, gutter = top + rows*pitch, bottom = 12.78;
const leverX = 3.11, leverY = 1.39, travel = 2.02;
const colors = ['#a34532','#316d61','#b77a2f','#395c77','#874862','#6d7843'];
const counts = pascal(rows), chances = binomial(rows);
const pegs = [];
for (let j = 0; j < rows; j++) for (let i = 0; i <= j; i++) pegs.push([i-j/2, top+j*pitch]);
const paintText = (ctx, text, x, y, size, color) => {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(.01,.01);
  label(ctx,text,0,0,color,100*size);
  ctx.restore();
};

// The etched backing and printed glass share coordinates with the fallback.
// Only the glass needs repainting when a count changes.
function backing(ctx) {
  rect(ctx,-4.68,.38,9.36,13.24,.12,'#fff5d8');
  for (let i = 0; i < 230; i++) {
    const y = .45 + i*.057;
    line(ctx,-4.61,y,4.61,y+Math.sin(i)*.04,'#bb81230e',.024);
  }
  for (const s of [-1,1]) {
    const edge = [[s*1.43,.5],[s*.34,1.63],[s*.34,1.93]];
    path(ctx,edge,null,'#61351d',.18);
    path(ctx,edge,null,'#da9e51',.118);
    path(ctx,edge,null,'#fff0a9',.026);
    line(ctx,s*.61,2.07,s*4.48,gutter-.12,'#ae762e',.09);
    line(ctx,s*.61,2.04,s*4.48,gutter-.15,'#f3c570',.05);
  }
  for (const [x,y] of pegs) {
    for (const s of [-1,1]) {
      for (let i = 1; i <= 3; i++) dot(ctx,x+s*.125*i,y+pitch*.25*i,.026,'#92542148');
    }
    dot(ctx,x+.04,y+.068,.15,'#73431642');
  }
  // Recessed release mechanism and supply window.
  rect(ctx,2.12,.79,2.14,3.96,.38,'#ae7036','#643b22',.045);
  rect(ctx,2.2,.87,1.98,3.8,.32,'#215a50','#ffda85',.045);
  rect(ctx,leverX-.29,1.12,.58,3.23,.24,'#143e36');
  for (let i=0;i<3;i++) {
    const y = leverY+i*travel/2;
    dot(ctx,3.7,y,.043,'#f9da9d');
    paintText(ctx,[1,10,50][i],3.97,y,.302,paper);
  }
  path(ctx,[[2.56,1.91],[2.56,2.72],[2.4,2.5],[2.56,2.72],[2.72,2.5]],null,'#f9da9d',.069);
  rect(ctx,-4.13,.84,2.04,2.5,.4,'#854821','#b57741',.1);
  rect(ctx,-4.03,.94,1.84,2.3,.31,'#1d5448','#efbd65',.055);
  for (let i=0;i<=rows;i++) {
    const x = i-rows/2;
    rect(ctx,x-.475,gutter,.95,bottom-gutter,.065,i===4?'#c5dec7':'#fcf7e8','#b78c58',.033);
    rect(ctx,x-.38,gutter+.02,.082,bottom-gutter-.18,.04,'#ffffffc7');
  }
  rect(ctx,-4.56,bottom,9.12,.74,.08,'#edded0');
}

function packing(state) {
  const landed = state.bins.reduce((a,b) => a+b,0);
  const peak = Math.max(...state.bins);
  const levels = Math.max(8,peak,Math.ceil(landed*chances[4]));
  const cols = Math.min(4,Math.ceil(levels/11));
  const radius = Math.min(.217,.43/cols,(bottom-gutter-.14)/Math.ceil(levels/cols)/2);
  const dense = radius < .052;
  const dy = dense ? (bottom-gutter-.14)/levels : 2*radius/cols;
  const seat = (bin,k) => [bin-4+(k%cols-(cols-1)/2)*2*radius, bottom-radius*(1+2*Math.floor(k/cols))];
  return { landed, dy, dense, seat, radius };
}

function glass(ctx, state, pack) {
  const { landed, dy, dense } = pack;
  const g = ctx.createLinearGradient(-4.6,0,4.6,4.8);
  for (const [t, alpha] of [[0,.23],[.18,.045],[.22,.21],[.29,.025],[.65,.0],[.75,.155],[.77,.0],[1,.05]]) {
    g.addColorStop(t,'rgba(255,255,255,'+alpha+')');
  }
  rect(ctx,-4.61,.45,9.22,13.07,.14,g,'#ffffffa8',.045);
  if (state.overlay) {
    counts.forEach((values, j) => values.forEach((n,i) => {
      const x = i-j/2, y = top+j*pitch;
      dot(ctx,x,y,.292,paper,gold,.03);
      paintText(ctx,n,x,y,.318,j===rows?jade:ink);
    }));
  }
  state.bins.forEach((n,i) => {
    if (dense && n) rect(ctx,i-4.33,bottom-dy*n,.66,dy*n,.045,'#c7893c');
    paintText(ctx,n,i-4,13.16,n<100?.394:.3,i===4?jade:ink);
  });
  if (!landed && !state.overlay) return;
  const amplitude = landed ? landed * dy : (bottom-gutter-.55)/chances[4];
  const y = i => bottom - chances[i]*amplitude;
  ctx.beginPath();
  ctx.moveTo(-4,y(0));
  for (let i=1;i<=rows;i++) {
    // Cubic Hermite interpolation through the exact expected bin heights.
    const a = y(i-1), b = y(i);
    const m0 = (b-y(Math.max(i-2,0)))/2, m1 = (y(Math.min(i+1,rows))-a)/2;
    ctx.bezierCurveTo(i-4-2/3,a+m0/3,i-4-1/3,b-m1/3,i-4,b);
  }
  paint(ctx,null,'#fffef3ca',.11);
  paint(ctx,null,state.overlay?red:'#ac442caa',.066);
}

function eachSphere(state, pack, emit) {
  for (let i=0;i<9;i++) emit(-3.11+(i%3-1)*.51,1.51+Math.floor(i/3)*.54,.25,i%6);
  if (!state.balls.length) emit(0,1.17,.258,state.total%6);
  if (!pack.dense) state.bins.forEach((n,i) => {
    for (let k=0;k<n;k++) emit(...pack.seat(i,k),pack.radius,state.colors[i][k]);
  });
  const pending = state.bins.slice();
  for (const b of state.balls) {
    if (b.bin == null) emit(b.x,top+b.y,ball,b.color);
    else {
      const [x,y] = pack.seat(b.bin,pending[b.bin]++);
      emit(mix(b.x,x,b.fall),mix(gutter,y,b.fall**2),mix(ball,pack.radius,b.fall),b.color);
    }
  }
}

function paintBoard(ctx, layout, state, pack, pull, flashes) {
  const { unit, dx, center, margin } = layout;
  ctx.save();
  ctx.translate(center, margin);
  ctx.scale(unit*dx,unit);
  rect(ctx,-width/2,0,width,height,.27,'#8b4928','#69321c',.067);
  rect(ctx,-4.94,.16,9.88,13.68,.18,'#be7841','#ffc969',.085);
  backing(ctx);
  function sphere(x,y,r,color) {
    const gloss = ctx.createRadialGradient(x-.34*r,y-.53*r,.018,x,y,r);
    gloss.addColorStop(0,paper);
    gloss.addColorStop(.43,color);
    gloss.addColorStop(1,'#692f1f');
    dot(ctx,x,y,r,gloss);
  }
  pegs.forEach(([x,y],i) => sphere(x,y,peg*(1+flashes[i]*.46),flashes[i]?'#fff377':'#eab34f'));
  eachSphere(state,pack,(x,y,r,k) => sphere(x,y,r,colors[k]));
  const py = leverY+pull*travel;
  for (let i=0;i<11;i++) {
    const y = py + (4.37-py)*i/11;
    line(ctx,leverX-.222,y,leverX+.222,y+.07,'#dda356',.075);
  }
  sphere(leverX,py,.49,'#a33c27');
  glass(ctx,state,pack);
  ctx.restore();
}

function cabinet({ scene, camera, frame, draw, renderer, contact }) {
  // Fixed frontal lights and baked sockets keep the moving glass board down
  // to a single pass with one instanced draw each for pegs and marbles.
  renderer.shadowMap.enabled = false;
  const root = group(scene,0,height);
  const frameGroup = group(root);
  const walnut = wood('#644331','#362116'), oak = wood('#987252','#56412c');
  const brass = material(0xd7af70,{metalness:.74,roughness:.33});
  const trim = material(0x245c4c,{roughness:.32});
  box(frameGroup,walnut,width,height,.67,0,-7,-.32,.23);
  box(frameGroup,brass,10.11,13.77,.19,0,-7,.011,.09);
  box(frameGroup,oak,10.01,13.66,.16,0,-7,.09,.065);
  box(frameGroup,trim,9.5,13.29,.13,0,-7,.132,.057);
  const pin = new THREE.SphereGeometry(.13,16,12);
  for (const x of [-4.91,4.91]) {
    for (const y of [-.4,-7,-13.6]) {
      mesh(frameGroup,pin,brass,x,y,.195);
      box(frameGroup,trim,.15,.024,.024,x,y,.324,.009).rotation.z = .48;
    }
  }
  const shade = contact(0,15,19,.24);
  shade.rotation.x = 0;
  shade.position.set(.06,6.68,-.8);

  function sheet(map,z) {
    const mat = new THREE.MeshBasicMaterial({ map, toneMapped:false, transparent:true, depthWrite:false });
    const layer = mesh(frameGroup,new THREE.PlaneGeometry(width,height),mat,0,-7,z);
    layer.renderOrder = z;
  }
  const scale = ctx => { ctx.scale(1024/width,1360/height); ctx.translate(width/2,0); };
  const paperMap = texture(ctx => { scale(ctx); backing(ctx); },1024,1360);
  const glassMap = texture(scale,1024,1360);
  glassMap.generateMipmaps = false;
  glassMap.minFilter = THREE.LinearFilter;
  sheet(paperMap,.211);
  sheet(glassMap,.96);
  for (let j=0;j<=9;j++) box(frameGroup,brass,.053,bottom-gutter,.32,j-4.5,-(bottom+gutter)/2,.38,.019);
  box(frameGroup,brass,9.25,.085,.29,0,-bottom,.38,.034);
  for (const s of [-1,1]) {
    box(frameGroup,brass,.14,1.62,.23,.89*s,-1.066,.36,.064).rotation.z = -s*.758;
  }
  const coil = new THREE.CatmullRomCurve3(Array.from({ length:161 },(_,i) => {
    const a = i*Math.PI/8;
    return new THREE.Vector3(.203*Math.cos(a), i/160, .203*Math.sin(a));
  }));
  const spring = mesh(frameGroup,new THREE.TubeGeometry(coil,184,.032,6,false),brass,leverX,-4.3,.49);
  mesh(frameGroup,new THREE.CylinderGeometry(.095,.095,3.08,18),brass,leverX,-2.8,.46);
  const knob = group(frameGroup,leverX,-leverY,.55);
  mesh(knob,new THREE.CylinderGeometry(.514,.514,.211,36),brass).rotation.x = Math.PI/2;
  mesh(knob,new THREE.SphereGeometry(.458,32,18),material(0xa33c27,{roughness:.35}),0,0,.077).scale.z = .75;
  mesh(knob,new THREE.TorusGeometry(.27,.029,8,32),brass,0,0,.358);
  const matrix = new THREE.Matrix4();
  function pool(n,mat) {
    const spheres = new THREE.InstancedMesh(new THREE.SphereGeometry(1,22,15),mat,n);
    spheres.frustumCulled = false;
    root.add(spheres);
    return spheres;
  }
  const pins = pool(pegs.length,material(0xffffff,{metalness:.71,roughness:.22}));
  const balls = pool(1300,material(0xffffff,{roughness:.17,metalness:.16}));
  const tint = new THREE.Color();
  // Keep the pull knob, pins and printed paths on the same screen coordinates.
  camera.position.set(0,7,32);
  camera.lookAt(0,7,0);

  return {
    print(state,pack) {
      const ctx = glassMap.image.getContext('2d');
      ctx.clearRect(-width/2,0,width,height);
      glass(ctx,state,pack);
      glassMap.needsUpdate = true;
    },
    draw(layout,state,pack,pull,flashes) {
      const { dx } = layout;
      frame((width+.38)*dx,height+.38);
      frameGroup.scale.x = dx;
      shade.scale.x = dx;
      spring.scale.y = 4.3 - leverY - pull*travel;
      knob.position.y = -leverY-pull*travel;
      knob.scale.x = 1/dx;
      pegs.forEach(([x,y],i) => {
        const r = peg*(1+flashes[i]*.51);
        pins.setMatrixAt(i,matrix.makeScale(r,r,.22).setPosition(x*dx,-y,.399));
        pins.setColorAt(i,tint.set(0xd4a565).multiplyScalar(1+flashes[i]*5));
      });
      pins.instanceMatrix.needsUpdate = pins.instanceColor.needsUpdate = true;
      let k = 0;
      eachSphere(state,pack,(x,y,r,index) => {
        balls.setMatrixAt(k,matrix.makeScale(r,r,r).setPosition(x*dx,-y,.598));
        balls.setColorAt(k++,tint.set(colors[index]));
      });
      balls.count = k;
      balls.instanceMatrix.needsUpdate = balls.instanceColor.needsUpdate = true;
      draw();
    },
  };
}

export function galtonView(stage, state, step, flashes) {
  const room = studio(stage);
  const model = room && cabinet(room);
  let pack;
  function layout() {
    const dx = clamp(stage.width/stage.height*(height+.38)/(width+.38),1,1.4);
    const unit = Math.min(stage.width/((width+.38)*dx),stage.height/(height+.38));
    return { dx, unit, center:stage.width/2, margin:(stage.height-height*unit)/2 };
  }
  if (model) stage.render(dt => {
    const { pull, moving } = step(dt);
    model.draw(layout(),state,pack,pull,flashes);
    return moving;
  });
  else stage.draw2D((ctx,w,h,dt) => {
    const { pull, moving } = step(dt);
    paintBoard(ctx,layout(),state,pack,pull,flashes);
    return moving;
  });
  return {
    refresh() { pack = packing(state); model?.print(state,pack); },
    travel() { return travel*layout().unit; },
    hit(x,y,pull) {
      const { center, margin, unit, dx } = layout();
      return Math.abs(x-center-unit*dx*leverX) < Math.max(24,.96*unit*dx) &&
        Math.abs(y-margin-unit*(leverY+pull*travel)) < Math.max(24,unit*.86);
    },
  };
}
