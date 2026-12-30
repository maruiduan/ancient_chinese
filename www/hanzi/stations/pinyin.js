import { group, box, ball, drum, ring, bench, label, tube, dispose, spring, clamp, tau } from '../model.js';
import { sound, glide, speak } from '../audio.js';
import { prop } from '../props.js';
import { workbench } from './radicals.js';

export const pinyin=[
  ['fanqie','古代反切','Fanqie',fanqie],
  ['tones','四声过山车','Tone ride',tones],
];
const examples=[
  ['德','d','红','óng','东','dōng'],
  ['古','g','忽','ū','姑','gū'],
  ['徒','t','红','óng','同','tóng'],
];
function fanqie(ui) {
  const {t,title,actions,pick}=ui;
  let game;
  function choose(i) {
    const [a,onset,b,rime,result,py]=examples[i];
    title(i===1?'今音拼一拼':'反切拼音',i===1?'Modern sounds':'Fanqie','拼出读音','Join sounds',i===1?
      '用今天的读音玩一玩，拿古的开头和忽的尾巴拼出姑！':
      '古人借两个熟字，用前一个的声母和后一个的韵母、古声调，就拼出了'+result+'！');
    game=workbench(ui,{pieces:[a,b],sounds:[[onset,'#ad3222'],[rime,'#13665b']],result,py});
  }
  pick('fanqie',examples.map(([a,,b],i)=>[i,a+' + '+b]),0,choose,'pairs',t('声母 + 韵母和声调','Onset + final and tone'));
  actions(['merge',t('合音','Combine'),()=>game.snap(),true],['split',t('拆音','Split'),()=>game.home()]);
  choose(0);
}

const families=[
  ['m + a',['mā','má','mǎ','mà'],'妈麻马骂'],
  ['b + a',['bā','bá','bǎ','bà'],'八拔靶爸'],
  ['sh + i',['shī','shí','shǐ','shì'],'狮石矢柿'],
];
const cubeFaces=[['马','mǎ'],['妈','mā'],['山','shān']];
const contours=[
  ()=>1,
  f=>.27+.73*f,
  f=>f<.56?.53*(1-f/.56)**2:.92*((f-.56)/.44)**1.5,
  f=>1-f,
];
function tones({s,t,title,pick,actions,read}) {
  title('四声过山车','Ride the tones','推小球','Push the ball','小球走平路、爬上坡、先下再上、冲下坡，声音也跟着变，同一个音就能变出四个意思！');
  s.view(7.68,7.41,2.16,.238,-.058);
  bench(s.root,6.844,2.76);
  let family=0,tone=2,side=0,unlocked=false,track,model,badge;
  let markTone;
  const cube=group(s.root,-1.764,3.224,-.38);
  box(cube,'oak',0,0,0,1.585,1.585,1.585,.164);
  cubeFaces.forEach(([char],i)=>{
    const panel=group(cube);
    panel.rotation.y=i*Math.PI/2;
    box(panel,'ivory',0,0,.788,1.387,1.387,.107,.05);
    label(panel,char,0,0,.853,1.341,1.341);
  });
  const perch=group(s.root,1.26,2.52,-.413);
  drum(perch,'walnut',0,0,0,1.247,.247);
  drum(perch,'gold',0,.136,0,1.218,.071);
  drum(perch,'jade',0,-1.25,-.236,.124,2.392);
  drum(s.root,'brass',-1.763,1.262,-.499,.12,2.433);
  function map() {
    if (badge) dispose(badge);
    badge=group(s.root,-1.761,4.379,-.264);
    box(badge,unlocked?'jade':'ivory',0,0,0,1.862,.739,.246);
    if (unlocked) {
      const glow=box(badge,'gold',0,0,-.042,1.962,.82,.183);
      glow.material=glow.material.clone();
      glow.material.userData.shared=false;
      glow.material.emissive.setHex(0xffb626);
      glow.material.emissiveIntensity=.49;
    }
    label(badge,unlocked?cubeFaces[side][1]:'?',0,0,.147,1.72,.649,unlocked?'#fffdf6':'#a33a2b');
    s.tween(545,p=>badge.scale.setScalar(.45+.55*spring(p)),null,'badge');
    buttons.map.textContent=unlocked?t('藏起拼音','Hide map'):t('拼音地图','Sound map');
    buttons.map.setAttribute('aria-pressed',unlocked);
  }
  function spin() {
    side=(side+1)%3;
    unlocked=false;
    const start=cube.rotation.y;
    const dest=-side*Math.PI/2;
    s.tween(551,p=>cube.rotation.y=start+(dest-start)*spring(p),null,'cube');
    map();sound('click');
  }
  function unlock() {
    unlocked=!unlocked;map();
    if (unlocked) {
      sound('snap');s.burst(s.root,-1.76,4.369,.013);
      speak(cubeFaces[side][0]);
    }
  }
  let angle;
  s.watch(cube,{start(){angle=cube.rotation.y;},move({dx}){cube.rotation.y=angle+dx;},end:spin});
  const badgeTarget=box(s.root,'ivory',-1.762,4.376,-.323,1.94,.8,.343);
  badgeTarget.material=badgeTarget.material.clone();
  badgeTarget.material.userData.shared=false;
  badgeTarget.material.visible=false;
  badgeTarget.castShadow=false;
  s.watch(badgeTarget,unlock);
  const marble=group(s.root);
  const marbleBody=ball(marble,'red',0,0,0,.269);
  marbleBody.material=marbleBody.material.clone();
  marbleBody.material.userData.shared=false;
  marbleBody.material.emissive.setHex(0xb22205);
  ring(marble,'gold',0,0,0,.268,.022).rotation.y=Math.PI/2;
  ball(marble,'ivory',-.079,.132,.211,.049);
  function at(f) {
    return [5.819*(f-.5),.443+contours[tone](f)*1.622,.815+.18*Math.sin(f*Math.PI)];
  }
  function travel(f) {
    const [x,y,z]=at(f);
    marble.position.set(x,y+.263,z);
    marble.rotation.z=-f*7.2*Math.PI;
    marbleBody.material.emissiveIntensity=.43+.273*Math.sin(f*tau*3);
  }
  function refresh() {
    s.jobs.delete('launch');
    if (track) dispose(track);
    if (model) dispose(model);
    track=group(s.root);
    const points=Array.from({length:61},(_,i)=>at(i/60));
    for (const k of [-1,1]) tube(track,k===1?'red':'gold',points.map(([x,y,z])=>[x,y,z+k*.164]),.068,84);
    for (let i=0;i<=24;i++) {
      const [x,y,z]=at(i/24);
      box(track,'walnut',x,y-.065,z,.129,.121,.689,.029);
      if (i%4) continue;
      drum(track,'bronze',x,y/2-.028,z,.072,y-.048);
      drum(track,'gold',x,.056,z,.185,.118);
      ball(track,'brass',x,y-.106,z+.308,.082);
    }
    const [,syllables,chars]=families[family];
    model=prop(perch,chars[tone],0,.166,0,.922);
    read(syllables[tone]+' · '+chars[tone]);
    markTone(tone);travel(0);
    s.request();
  }
  function launch(from=0) {
    const duration=s.reduced.matches?.09:1.24;
    const pitch=Array.from({length:33},(_,i)=>contours[tone](from+(1-from)*i/32));
    glide(pitch,duration);
    s.tween(duration*1000,p=>{
      travel(from+(1-from)*p);
      model.scale.setScalar(.922*(.68+.32*spring(clamp(p*2))));
      model.rotation.y=.4*Math.sin(p*tau);
    },()=>{
      // Speak the character in Chinese to get the lexical tone, rather than
      // asking a speech engine to guess how a Latin spelling should sound.
      speak(families[family][2][tone]);
      s.burst(s.root,...marble.position.toArray());
    },'launch');
  }
  let f=0;
  s.watch(marble,{
    start(){s.jobs.delete('launch');f=0;},
    move({point}){f=clamp(point.x/5.819+.5);travel(f);},
    end:()=>launch(f>.95?0:f),
  });
  pick('family',families.map(([name],i)=>[i,name]),family,i=>{family=i;refresh();updateTones();},'',t('声母 + 韵母','Build a syllable'));
  markTone=pick('tone',[0,1,2,3].map(i=>[i,'']),tone,i=>{tone=i;refresh();launch();},'tones',t('选声调','Choose a tone'));
  function updateTones() {
    for (const button of document.querySelectorAll('[data-group=tone] button')) {
      const i=+button.dataset.value;
      button.textContent=families[family][1][i];
      button.setAttribute('aria-label',(i+1)+t(' 声 ',' tone ')+button.textContent);
    }
  }
  actions(['launch',t('发射','Launch'),()=>launch(),true]);
  const buttons=actions(['cube',t('转字块','Spin cube'),spin],['map','',unlock]);
  actions(['reason',t('为什么要有拼音','Why pinyin?'),()=>speak('拼音是汉字的声音地图，有了它，你能读新书里的生字、查字典，还能在电脑上打字！')]);
  map();updateTones();refresh();
}
