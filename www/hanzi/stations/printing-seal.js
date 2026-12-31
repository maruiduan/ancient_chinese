import { group, box, ball, drum, ring, lathe, tube, bench, sheet, face, font, label, relief, v,
  ease, clamp, spring, dispose } from '../model.js';
import { sound } from '../audio.js';
import { glyph } from '../glyphs.js';

const stock=[...'马铭山水龙福明日'];
const woodblock=[...'山水日月'];
export const printing=[
  ['print','印刷术','Printing',print,stock.join('')+woodblock.join('')],
  ['seal','篆刻印章','Seals',seal],
];

function print({s,t,title,read,pick,actions}) {
  const custom=stock.slice(0,4);
  const slots=[];
  let movable=false,inked=false,selected=0,dragOrigin;
  const pitch=.87;
  s.flat(7.64,7.95,1.86,pitch);
  const desk=group(s.root,0,1.86,0);
  desk.rotation.x=-pitch;
  box(desk,'walnut',0,0,-.343,6.974,6.024,.532,.166);
  box(desk,'oak',0,0,-.086,6.878,5.913,.091);
  const frame=group(desk,0,-.294,0);
  box(frame,'dark',0,0,.035,5.738,1.907,.222);
  box(frame,'brass',0,0,.133,5.576,1.762,.143);
  for (const k of [-1,1]) for (const j of [-1,1]) ball(frame,'gold',k*2.707,j*.832,.231,.065);
  const fixed=box(frame,'walnut',0,0,.282,5.311,1.595,.428,.074);
  const selection=box(frame,'jade',0,-.838,.324,1.219,.118,.14);
  const roller=group(desk);
  const cylinder=group(roller);
  drum(cylinder,'ink',0,0,0,.274,1.872);
  box(cylinder,'#644e41',0,0,.269,.043,1.83,.018);
  for (const k of [-1,1]) {
    drum(roller,'brass',0,k*.947,0,.241,.061);
    tube(roller,'brass',[[0,k*.959,0],[0,k*1.043,.413],[.035,k*.73,.613],[0,0,.637]],.046);
  }
  drum(roller,'oak',0,0,.644,.133,1.161);
  const sheetGroup=group(desk,0,1.778,.174);
  box(sheetGroup,'paper',0,0,0,5.619,1.873,.07);
  const page=sheet(1152,384);
  const pageFace=face(sheetGroup,0,0,.044,5.55,1.85,page.canvas);
  const rack=group(desk,0,-2.131,0);
  box(rack,'dark',0,0,0,6.394,1.119,.205);
  const typePosition=i=>(1.5-i)*1.311; // The plate reads right to left before transfer.
  const letters=()=>movable?custom:woodblock;
  function info() {
    read(inked?t('已上墨','Inked'):movable?t('第 '+(selected+1)+' 格','Slot '+(selected+1)):t('整块雕版','One block'));
    buttons.press.disabled=!inked;
  }
  function rest() {roller.position.set(-3.04,-.296,.812);}
  function slot(i,char) {
    const target=slots[i];
    for (const child of [...target.children]) dispose(child);
    if (movable) box(target,'walnut',0,0,.294,1.274,1.567,.418,.058);
    const raised=label(target,char,0,0,.573,1.24,1.364,'#ffdd9b',true);
    relief(raised,.082,'#c78c52');
  }
  function redraw() {
    selection.visible=movable;
    selection.position.x=typePosition(selected);
    fixed.visible=!movable;
    rack.visible=movable;
    letters().forEach((char,i)=>slot(i,char));
    info();s.request();
  }
  function clean() {
    inked=false;
    s.jobs.delete('roll');
    rest();redraw();
  }
  function locked() {
    sound('lock');read(t('整版锁定','Locked'));
    s.tween(481,p=>{frame.position.x=.092*Math.sin(32*p)*(1-p);},info,'shake');
  }
  function select(i) {
    if (!movable) return locked();
    sound('click');selected=i;mark(i);selection.position.x=typePosition(i);info();s.request();
  }
  function place(char,i=selected) {
    if (!movable) return locked();
    custom[i]=char;
    select((i+1)%4);clean();sound('snap');
    const tile=slots[i];
    s.tween(440,p=>tile.position.z=.671*(1-spring(p)),null,tile);
  }
  function index(x) {return clamp(Math.round(1.5-x/1.311),0,3);}
  for (let i=0;i<4;i++) {
    const block=group(frame,typePosition(i));
    slots.push(block);
    s.watch(block,{
      start(){dragOrigin=block.position.clone();},
      move({dx}){if(movable) block.position.set(clamp(dragOrigin.x+dx,-2.14,2.14),0,.713);},
      end(_,moved,cancel) {
        const next=index(block.position.x);
        block.position.copy(dragOrigin);
        if (cancel) return;
        if (movable && moved && next!==i) {
          [custom[i],custom[next]]=[custom[next],custom[i]];
          clean();select(next);sound('snap');
        } else select(i);
      },
    });
  }
  s.watch(fixed,locked);
  stock.forEach((char,i)=>{
    const tile=group(rack,(i-3.5)*.759,0,.263);
    box(tile,'bamboo',0,0,0,.698,.838,.34);
    label(tile,char,0,0,.182,.672,.771);
    let origin;
    s.watch(tile,{
      start(){origin=tile.position.clone();},
      move({dx,dy}) {tile.position.copy(origin).add(v(dx,dy,.52));},
      end:(_,moved,cancel)=>{
        const target=moved?index(tile.position.x):selected;
        tile.position.copy(origin);
        if (!cancel) place(char,target);
      },
    });
  });
  function roll(from=0) {
    if (s.jobs.has('press')) return;
    sound('roll');inked=false;info();
    s.tween(760,p=>across(from+(1-from)*ease(p)),()=>{
      inked=true;info();
      s.tween(433,p=>{
        roller.position.x=3.04-6.08*ease(p);
        roller.position.z=.812+1.51*Math.sin(Math.PI*p);
      },rest,'roll');
    },'roll');
  }
  function across(f) {
    roller.position.x=6.08*(f-.5);
    cylinder.rotation.y=-f*19.5;
    slots.forEach((g,i)=>{
      const paint=g.children.at(-1);
      const black=g.position.x<=roller.position.x+.23;
      if (paint.userData.black===black) return;
      const c=paint.material.map.image.getContext('2d');
      c.save();c.resetTransform();c.globalCompositeOperation='source-in';
      c.fillStyle=black?'#201813':'#ffdd9b';c.fillRect(0,0,c.canvas.width,c.canvas.height);
      c.restore();
      paint.material.map.needsUpdate=true;paint.userData.black=black;
    });
  }
  s.watch(roller,{
    start(){s.jobs.delete('roll');rest();},
    move({point}){across(clamp(desk.worldToLocal(point).x/6.08+.5));},
    end:({point},moved)=>roll(moved?clamp(desk.worldToLocal(point).x/6.08+.5):0),
  });
  function positionSheet(f) {
    sheetGroup.position.set(0,1.778-2.072*f,.174+.437*f+.774*Math.sin(Math.PI*f));
    sheetGroup.rotation.x=.18*Math.sin(Math.PI*f);
  }
  function press(from=0) {
    if (!inked || s.jobs.has('press')) return;
    const phrase=letters().join('');
    s.jobs.delete('roll');rest();
    page.clearRect(0,0,1152,384);
    pageFace.material.map.needsUpdate=true;
    let printed=false;
    inked=false;info();
    s.tween(1103,p=>{
      positionSheet(p<.5?from+(1-from)*ease(p*2):ease(2-2*p));
      if (p>=.5 && !printed) {
        printed=true;sound('stamp');
        page.fillStyle='#211c18';page.textAlign='center';page.textBaseline='middle';
        page.font='bold 253px '+font;
        [...phrase].forEach((char,i)=>page.fillText(char,160+i*277,186));
        pageFace.material.map.needsUpdate=true;
        read(phrase);s.burst(sheetGroup,0,0,.1);
      }
    },()=>{
      redraw();read(phrase);
    },'press');
  }
  let pulled=0;
  s.watch(sheetGroup,{
    start(){pulled=0;},
    move({dy}) {
      if (!inked) return;
      pulled=clamp(-dy/2.072);
      positionSheet(pulled);
    },
    end:()=>press(pulled),
  });
  function mode(value) {
    movable=value==='movable';
    title(movable?'活字排版':'雕版印刷',movable?'Movable type':'Woodblock',movable?'拖字入框':'滚动墨辊',movable?'Drag a tile':'Roll the ink',
      movable?'每块活字都能搬家，换一个字再印，马上就有一句新话！':'整页反字刻在同一块板上，一压就印出正字，可是单个字搬不走！');
    for (const item of document.querySelectorAll('[data-group=slot],[data-group=stock]')) item.parentElement.hidden=!movable;
    clean();
  }
  pick('pressType',[['fixed','雕版','Fixed'],['movable','活字','Movable']],'fixed',mode);
  const mark=pick('slot',[1,2,3,4].map(i=>[i-1,'第'+i+'格','Slot '+i]),0,select,'',t('排字框','Frame'));
  pick('stock',stock,'',char=>place(char),'tray',t('选活字','Type tray'));
  const buttons=actions(['ink',t('滚墨','Roll ink'),()=>roll(),true],['press',t('压印','Press'),()=>press(),true]);
  mode('fixed');
}

// Both the underside of the stone and each impression come from the same
// mask. Removing the ink inside a stroke makes it an intaglio impression.
function sealFace(char,white,mirror=false) {
  const c=sheet(512);
  if (mirror) {c.translate(512,0);c.scale(-1,1);}
  c.fillStyle=c.strokeStyle='#b72c1a';
  c.lineWidth=22;
  c.strokeRect(18,18,476,476);
  if (white) {
    c.fillRect(14,14,484,484);
    c.globalCompositeOperation='destination-out';
  }
  glyph(c,char,2,'#b72c1a');
  return c.canvas;
}

function stoneSeal(root) {
  const g=group(root);
  box(g,'seal',0,-.136,0,1.316,1.504,1.316,.098);
  box(g,'gold',0,.434,0,1.361,.074,1.361,.037);
  box(g,'seal',0,.605,0,1.382,.273,1.382,.101);
  box(g,'ivory',0,-.875,0,1.305,.071,1.305,.041);
  // A little recumbent guardian lion and curled tail form the handle.
  ball(g,'jade',.111,.963,0,.499,.356,.392);
  ball(g,'jade',-.213,1.214,.099,.383);
  for (const k of [-1,1]) {
    ball(g,'jade',-.319,.833,k*.298,.326,.157,.165);
    ball(g,'jade',-.213+k*.243,1.473,.062,.149);
    ball(g,'gold',-.213+k*.14,1.272,.45,.048);
  }
  ball(g,'jade',-.212,1.111,.403,.214,.151,.153);
  ball(g,'brass',-.212,1.173,.547,.065);
  tube(g,'jade',[[.42,.96,-.088],[.595,1.19,-.077],[.491,1.381,-.1],[.313,1.316,-.094]],.071);
  return g;
}

function seal({s,t,title,read,pick,actions}) {
  title('寿山石印章','Carve a seal','拖印章','Drag the seal','古人用独特的印章签名防假冒，小篆的线条能弯能绕，正好排进方方的石头里！');
  s.view(7.46,7.15,.27,.86,-.096);
  const desk=bench(s.root,6.731,5.315);
  const pad=group(desk,-1.864,0,1.128);
  lathe(pad,'ivory',0,0,0,[[0,.036],[.777,.036],[.992,.148],[1.082,.368],[1.047,.497],[.921,.499],[.86,.31]]);
  ring(pad,'gold',0,.508,0,.991,.041).rotation.x=Math.PI/2;
  ring(pad,'#25618e',0,.361,0,1.076,.037).rotation.x=Math.PI/2;
  drum(pad,'red',0,.436,0,.931,.132);
  const paper=group(desk,1.168,.091,0);
  paper.rotation.x=-Math.PI/2;
  box(paper,'paper',0,0,0,3.891,4.79,.115);
  const page=sheet(963,1193);
  const layer=face(paper,0,0,.068,3.851,4.772,page.canvas);
  const home=v(-1.863,1.02,-1.148);
  const tool=stoneSeal(desk);
  tool.position.copy(home);
  let char='铭',white=false,flipped=false,charged=false,n=0,underside;
  function info() {
    buttons.stamp.disabled=!charged;
    buttons.flip.setAttribute('aria-pressed',flipped);
    read(char+' · '+(charged?t('已蘸泥','Ready'):n+t(' 枚',' seals')));
  }
  function refresh() {
    if (underside) dispose(underside);
    underside=face(tool,0,-.958,0,1.27,1.27,sealFace(char,white,true));
    underside.rotation.x=Math.PI/2;
    relief(underside,.05,'#ac4527');
    info();s.request();
  }
  function flip() {
    flipped=!flipped;
    sound('click');
    const start=tool.rotation.x,from=tool.position.clone();
    s.tween(668,p=>{
      tool.position.copy(from).lerp(flipped?v(-1.272,2.017,.417):home,ease(p));
      tool.rotation.x=start+((flipped?-2.415:0)-start)*ease(p);
      tool.scale.setScalar(1+(flipped?ease(p):1-ease(p))*.457);
    },null,'stone');
    info();
  }
  function place(u,vv) {
    const stamp=sealFace(char,white);
    page.drawImage(stamp,u*963-161,(1-vv)*1193-161,322,322);
    layer.material.map.needsUpdate=true;
    n++;charged=false;info();
    sound('stamp');s.burst(desk,tool.position.x,.247,tool.position.z,'red');
    s.tween(288,p=>desk.position.x=.054*Math.sin(p*22)*(1-p),null,'shake');
  }
  function arc(target,contact) {
    const start=tool.position.clone(),rotation=tool.rotation.x,scale=tool.scale.x;
    flipped=false;info();
    let landed=false;
    s.tween(1090,p=>{
      const f=ease(clamp(p/.52)), back=ease(clamp((p-.631)/.369));
      tool.position.copy(start).lerp(target,f).lerp(home,back);
      tool.position.y+=Math.sin(f*Math.PI)*1.34+Math.sin(back*Math.PI)*.975;
      tool.rotation.x=rotation*(1-f);
      tool.scale.setScalar(scale+(1-scale)*f);
      if (!landed && p>=.52) {landed=true;contact();}
    },null,'stone');
  }
  function dip() {
    sound('roll');
    arc(v(-1.864,1.399,1.128),()=>{charged=true;sound('click');info();});
  }
  function stamp(uv) {
    if (!charged) return dip();
    const u=clamp(uv?.x??.248+(n%2)*.493,.18,.82);
    const y=clamp(uv?.y??.786-(Math.floor(n/2)%3)*.289,.15,.85);
    arc(v(1.168+(u-.5)*3.851,1.061,(.5-y)*4.772),()=>place(u,y));
  }
  s.watch(pad,dip);
  s.watch(layer,({hit})=>stamp(hit.uv));
  let from;
  s.watch(tool,{
    start(){s.jobs.delete('stone');from=tool.position.clone();},
    move({delta}) {
      tool.rotation.x=0;tool.scale.setScalar(1);
      tool.position.copy(from).add(delta);
      tool.position.y=1.84;
      tool.position.z=clamp(from.z+delta.z-delta.y*.84,-2,2);
    },
    end:({on},moved,cancel)=>{
      if (cancel) {tool.position.copy(home);tool.rotation.x=0;tool.scale.setScalar(1);flipped=false;info();}
      else if (!moved) flip();
      else if (on(pad) || !charged) dip();
      else stamp(on(layer)?.uv);
    },
  });
  pick('seal',[...'铭龙山福马'],char,value=>{char=value;refresh();},'glyph',t('选印文','Seal character'));
  pick('style',[['red','朱文','Relief'],['white','白文','Intaglio']],'red',v=>{white=v==='white';refresh();});
  const buttons=actions(['flip',t('翻转看印面','Flip'),flip],['dip',t('蘸印泥','Dip'),dip,true],['stamp',t('盖章','Stamp'),()=>stamp(),true]);
  actions(['clean',t('清纸','Clear'),()=>{
    s.jobs.delete('stone');tool.position.copy(home);tool.rotation.x=0;tool.scale.setScalar(1);
    flipped=false;page.clearRect(0,0,963,1193);n=0;layer.material.map.needsUpdate=true;info();s.request();
  }]);
  refresh();
}
