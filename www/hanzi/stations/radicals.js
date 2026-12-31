import { group, box, ball, ring, lathe, drum, tube, bench, label, face, sheet, font,
  ease, spring, clamp, dispose } from '../model.js';
import { prop } from '../props.js';
import { speak, sound } from '../audio.js';

const meanings=[
  ['日','月','明','míng','太阳和月亮一起点灯，天就亮了，猜猜是什么字？'],
  ['人','木','休','xiū','一个人走累了，靠在树边歇一歇，就是休息的休！'],
  ['木','木','林','lín','一棵树旁又长出一棵树，两块木头就变成小树林！'],
  ['小','大','尖','jiān','上面小、下面大，拼出一个尖尖的山顶！'],
  ['手','目','看','kàn','把手搭在眼睛上挡住太阳，就能看得更远啦！'],
];
const phonetics={
  青:[['氵','清','qīng','清水'],['日','晴','qíng','晴天'],['目','睛','jīng','眼睛'],
    ['忄','情','qíng','心情'],['虫','蜻','qīng','蜻蜓'],['言','请','qǐng','请问']],
  包:[['氵','泡','pào','泡泡'],['⻊','跑','pǎo','跑步'],['扌','抱','bào','拥抱'],['火','炮','pào','大炮']],
};
const loans=[
  ['coffee','咖啡','口','咖啡是喝的，两个字都带口，听听它和英语的声音多像！'],
  ['sofa','沙发','','沙发是借声音搬来的家具，听听这两个字模仿了哪个英语词！'],
  ['chocolate','巧克力','','三块汉字排成一排，把巧克力的外国名字学得多像呀！'],
  ['tank','坦克','','坦克开过来啦，这两个字借了英语的声音来起名字！'],
];

export const radicals=[
  ['meaning','会意','Ideas',ideograms,meanings.map(([a,b,c])=>a+b+c).join('')],
  ['phonetic','形声','Sound',phonetic,Object.entries(phonetics).map(([key,rows])=>
    key+rows.map(([radical,result])=>radical+result).join('')).join('')],
  ['loan','音译','Loans',loan,loans.map(([,word])=>word).join('')],
];

function horn(parent) {
  const g=group(parent,0,2.45,-.21);
  box(g,'walnut',0,.191,0,1.997,.343,.884);
  tube(g,'brass',[[-.562,.255,0],[-.602,.876,0],[-.177,1,0]],.114);
  const bell=group(g,-.177,1,0);
  bell.rotation.set(.89,0,-.91);
  lathe(bell,'gold',0,0,0,[[.108,0],[.156,.296],[.291,.612],[.529,.906],[.786,1.05],[.802,1.123],
    [.71,1.125],[.448,.932],[.274,.683],[.114,.29]]);
  drum(bell,'dark',0,.347,0,.148,.023);
  ring(bell,'brass',0,1.092,0,.777,.057).rotation.x=Math.PI/2;
  return g;
}
function block(parent,char,x,w,tint,highlight) {
  const g=group(parent,x,1.113,0);
  box(g,'walnut',0,0,0,w,1.944,.69,.132);
  box(g,'bamboo',0,0,.307,w-.068,1.871,.238,.109);
  box(g,'ivory',0,0,.425,w-.27,1.593,.051,.026);
  box(g,tint,0,.771,.466,w-.261,.08,.048,.024);
  for (const k of [-1,1]) ball(g,'brass',k*(w/2-.119),-.763,.442,.05);
  const c=sheet(384);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 287px '+font;
  c.fillStyle='#332219';c.fillText(char,192,181);
  if (highlight) {
    c.beginPath();c.rect(0,0,146,384);c.clip();c.fillStyle='#be3524';c.fillText(char,192,181);
  }
  face(g,0,0,.482,Math.min(w-.26,1.57),1.57,c.canvas);
  return g;
}

// A shared magnetic rail for meaning pairs, phonetic cores and fanqie.
// The split syllable tags slide independently of the source characters.
export function workbench({s,t,read},spec) {
  s.clear();
  s.flat(7.25,6.71,1.931);
  const {pieces,result,py,loan,phonetic,sounds,stack,highlight}=spec;
  const base=bench(s.root,6.63,2.21);
  box(base,'dark',0,.055,0,5.952,.102,.792);
  box(base,'brass',0,.109,0,5.892,.027,.089);
  const w=pieces.length===3?1.484:1.817;
  const rail=group(s.root);
  const blocks=pieces.map((char,i)=>{
    const side=i-(pieces.length-1)/2;
    const g=block(rail,char,side*(pieces.length===3?2.05:3.733),w,i?'jade':'red',highlight);
    g.userData.home=g.position.clone();
    return g;
  });
  const speaker=loan?horn(s.root):null;
  const tags=sounds?.map(([text,color],i)=>{
    const g=group(s.root,blocks[i].position.x,2.552,.139);
    const lamp=box(g,color,0,0,0,1.458,.701,.272);
    lamp.material=lamp.material.clone();
    lamp.material.userData.shared=false;
    lamp.material.emissive.set(color);
    lamp.material.emissiveIntensity=0;
    box(g,'ivory',0,0,.111,1.354,.614,.069,.032);
    label(g,text,0,.02,.156,1.269,.612,color);
    return g;
  });
  let joined=false,art;
  const home=()=>{
    s.jobs.delete('snap');
    if (art) {dispose(art);art=null;}
    joined=false;
    for (const g of blocks) {
      g.visible=true;g.position.copy(g.userData.home);g.rotation.z=0;g.scale.setScalar(1);
    }
    tags?.forEach((tag,i)=>{
      tag.position.set(blocks[i].position.x,2.552,.139);
      tag.children[0].material.emissiveIntensity=0;
      tag.scale.setScalar(1);tag.visible=true;
    });
    if (speaker) speaker.visible=true;
    read(loan?loan:pieces.join(' + '));
    s.request();
  };
  function reveal() {
    art=group(s.root);
    if (!loan && !phonetic) {
      for (const o of blocks) o.visible=false;
      const word=block(art,result,0,2.04,'red');
      word.position.z=.208;
    }
    if (loan && speaker) speaker.visible=false;
    if (sounds) {
      box(art,'ivory',0,3.625,0,2.27,.85,.276);
      label(art,py,0,3.625,.166,2.02,.744,'#9a3527');
    } else {
      const x=phonetic?-.948:0;
      drum(art,'gold',x,2.2,0,1.027,.135);
      prop(art,loan || result,x,2.296,0,phonetic?.872:1.049);
      if (phonetic) {
        const rings=group(art,1.012,3.188,0);
        for (let i=0;i<3;i++) {
          const glow=ring(rings,'gold',0,0,-.04*i,.691+i*.168,.036);
          glow.material=glow.material.clone();
          glow.material.userData.shared=false;
          glow.material.emissive.setHex(0xffbd58);
        }
        label(rings,py,0,0,.215,1.14,.48,'#692a15');
        s.tween(1450,p=>{
          rings.scale.setScalar(1+.094*Math.sin(18*p));
          rings.children.slice(0,3).forEach((o,i)=>o.material.emissiveIntensity=.8+.75*Math.sin(18*p-i));
        },null,'rings');
      }
    }
    sound('snap');
    if (!loan) speak(result);
    read(result+(py?' · '+py:highlight?' · '+highlight:''));
    s.burst(s.root,0,1.953,.652);
    const model=art;
    s.tween(690,p=>{
      model.scale.setScalar(.48+.52*spring(p));
      model.rotation.y=.225*Math.sin(9*p)*(1-p);
    },null,'pop');
  }
  function snap() {
    if (joined) home();
    joined=true;
    if (loan) speak(loan,'en-US');
    sound('click');
    const from=blocks.map(g=>g.position.clone());
    s.tween(loan?940:594,p=>{
      const f=ease(clamp(p*1.28));
      blocks.forEach((g,i)=>{
        const side=i-(blocks.length-1)/2;
        g.position.copy(from[i]);
        const dest=stack?0:side*(w+.053);
        g.position.x+=(dest-g.position.x)*f;
        const top=stack ? i===0?2.106:.884 : 1.113;
        g.position.y+=(top-g.position.y)*f+Math.sin(Math.PI*f)*.224;
        g.position.z*=1-f;
        g.rotation.z*=1-f;
        if (stack) g.scale.setScalar(1-.363*f);
        if (tags) {
          const k=i?1:-1;
          tags[i].children[0].material.emissiveIntensity=.9*f+1.7*Math.sin(p*Math.PI);
          tags[i].position.set(k*(1.87+.34*Math.sin(p*Math.PI*2)-1.167*f),2.552+.13*f,.139+.22*f);
          tags[i].scale.setScalar(1+.207*Math.sin(Math.PI*p));
        }
      });
    },reveal,'snap');
  }
  for (const g of blocks) {
    let from;
    s.watch(g,{
      start() {if (joined) home();from=g.position.clone();},
      move({delta,dx}) {
        g.position.copy(from).add(delta);
        g.position.x=clamp(g.position.x,-2.43,2.43);
        g.position.y=clamp(g.position.y,1.11,3.12);
        g.position.z=.54;g.rotation.z=-dx*.068;
      },
      end:(_,__,cancel)=>cancel?home():snap(),
    });
  }
  if (speaker) s.watch(speaker,snap);
  for (const tag of tags||[]) s.watch(tag,snap);
  home();
  return {home,snap};
}

function magnets(ui,loan=false) {
  const {t,actions}=ui;
  let game;
  actions(['snap',loan?t('听英语','Hear word'):t('吸在一起','Snap'),()=>game.snap(),true],
    ['split',t('拆开','Split'),()=>game.home()]);
  return spec=>game=workbench(ui,spec);
}
function ideograms(ui) {
  const {title,pick,t}=ui;
  function choose(i) {
    const [a,b,result,py,cue]=meanings[i];
    title('会意拼字','Join meanings','拖到一起','Bring together',cue);
    build({pieces:[a,b],result,py,stack:i>=3});
  }
  pick('pair',meanings.map(([a,b],i)=>[i,a+' + '+b]),0,choose,'pairs',t('拼出新意思','Join two ideas'));
  const build=magnets(ui);
  choose(0);
}
function phonetic(ui) {
  const {pick,title,t}=ui;
  let build;
  function core(key) {
    // Rebuild the small radical palette when switching sound families.
    const controls=document.querySelector('#controls');
    while (controls.children.length>1) controls.lastElementChild.remove();
    const rows=phonetics[key];
    function choose(i) {
      const [rad,result,py,example]=rows[i];
      title('形声密码','Sound clues','拖动形旁','Drag a radical',
        '左边的形旁给你意思的线索，右边的'+key+'提示读音，合起来就是'+example+'的'+result+'！');
      build({pieces:[rad,key],result,py,phonetic:true});
    }
    pick('radical',rows.map(([rad],i)=>[i,rad]),0,choose,'glyph',t('形旁','Meaning clue'));
    build=magnets(ui);
    choose(0);
  }
  pick('core',['青','包'],'青',core,'glyph',t('声旁','Sound clue'));
  core('青');
}
function loan(ui) {
  const {pick,title,t}=ui;
  function choose(i) {
    const [loan,result,highlight,cue]=loans[i];
    title('音译积木','Sound loans','点小喇叭','Tap the horn',cue);
    build({pieces:[...result],loan,result,highlight});
  }
  pick('loan',loans.map(([,word],i)=>[i,word]),0,choose,'pairs',t('借来的声音','Borrowed sounds'));
  const build=magnets(ui,true);
  choose(0);
}
