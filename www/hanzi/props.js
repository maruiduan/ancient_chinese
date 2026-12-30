// Small painted figurines, approximately two units tall with feet at y=0.
import { group, box, ball, drum, lathe, tube, ring, tau } from './model.js';

function person(g,coat='jade',hair='ink') {
  for (const k of [-1,1]) {
    drum(g,'dark',k*.16,.27,0,.118,.42);
    ball(g,'ink',k*.16,.1,.057,.155,.109,.21);
    ball(g,coat,k*.37,.84,0,.124,.32,.16).rotation.z=k*.42;
    ball(g,'#ffd49d',k*.48,.57,0,.122);
  }
  drum(g,coat,0,.8,0,.224,.76,.39);
  drum(g,'gold',0,.74,0,.33,.079);
  ball(g,'#ffd49d',0,1.47,0,.405);
  ball(g,hair,0,1.665,-.055,.42,.275,.404);
  for (const k of [-1,1]) {
    ball(g,'ink',k*.156,1.461,.383,.04,.057,.026);
    ball(g,'#eb9062',k*.238,1.352,.305,.061,.037,.035);
  }
  tube(g,'dark',[[-.062,1.32,.386],[0,1.3,.39],[.062,1.32,.386]],.014);
}
function tree(g) {
  drum(g,'walnut',0,.51,0,.114,1,.197);
  for (const k of [-1,1]) tube(g,'walnut',[[0,.38,0],[k*.36,.68,0],[k*.51,1.11,0]],.074);
  ball(g,'jade',-.42,1.14,0,.484,.48,.47);
  ball(g,'#79ab56',.4,1.14,.06,.51,.473,.48);
  ball(g,'#2b8866',-.095,1.52,-.01,.55,.61,.55);
  for (const [x,y] of [[-.62,1.27],[.37,1.37],[-.14,1.7]]) ball(g,'red',x,y,.432,.102);
}
function horse(g) {
  const coat='#c9793d';
  for (const k of [-1,1]) for (const j of [-1,1]) {
    const leg=group(g,k*.427,.78,j*.23);
    leg.rotation.z=j*k*.125;
    drum(leg,coat,0,-.3,0,.14,.72,.09);
    drum(leg,'dark',0,-.684,0,.12,.18,.131);
  }
  ball(g,coat,0,.866,0,.78,.432,.415);
  ball(g,'dark',.398,1.32,0,.25,.662,.231).rotation.z=-.35;
  ball(g,coat,.522,1.291,0,.28,.62,.296).rotation.z=-.326;
  ball(g,coat,.735,1.68,0,.374,.328,.304);
  ball(g,'#f6cb90',1,1.58,0,.32,.228,.259);
  for (const k of [-1,1]) {
    ball(g,coat,.63,1.965,k*.146,.086,.19,.065).rotation.z=.23;
    ball(g,'ink',.832,1.754,k*.288,.054);
    ball(g,'ink',1.243,1.627,k*.152,.031);
  }
  tube(g,'dark',[[-.58,1,0],[-.89,.974,0],[-1.02,.544,0],[-1.22,.386,0]],.119);
  box(g,'red',-.083,1.192,0,.65,.22,.772,.09);
  for (const k of [-1,1]) {
    box(g,'red',-.085,1.025,k*.386,.62,.464,.085);
    ring(g,'gold',-.085,1.035,k*.445,.115,.039);
  }
}
function bird(g) {
  ball(g,'pond',0,.894,0,.699,.506,.495);
  ball(g,'ivory',.168,.71,.076,.53,.398,.432);
  ball(g,'jade',.415,1.357,0,.484);
  for (const k of [-1,1]) {
    ball(g,'#247679',-.207,1,k*.414,.544,.28,.121).rotation.z=.34;
    ball(g,'ink',.6,1.432,k*.434,.067);
    drum(g,'gold',k*.21,.243,0,.049,.458);
    ball(g,'gold',k*.21,.05,0,.143,.061,.1);
  }
  ball(g,'#297372',-.75,1.148,0,.524,.151,.186).rotation.z=-.409;
  drum(g,'#f09220',.968,1.335,0,.01,.452,.167).rotation.z=-Math.PI/2;
}
function fish(g) {
  ball(g,'#ef6432',.16,.89,0,.83,.63,.462);
  for (const k of [-1,1]) {
    ball(g,'#e99926',-.8,.88+k*.236,0,.192,.453,.132).rotation.z=k*.51;
    ball(g,'red',-.058,.883,k*.44,.294,.166,.084).rotation.z=-.352;
    ball(g,'ivory',.601,1.05,k*.383,.127);
    ball(g,'ink',.624,1.07,k*.474,.064);
    ball(g,'gold',.016,.89+k*.551,0,.389,.222,.09).rotation.z=-k*.365;
  }
  ring(g,'gold',.961,.82,0,.095).rotation.y=Math.PI/2;
}
function sun(g) {
  ball(g,'#ffac19',0,1,0,.644);
  for (let i=0;i<12;i++) {
    const axis=group(g,0,1);
    axis.rotation.z=tau*i/12;
    ball(axis,'gold',0,.885,0,.072,.157,.072);
  }
}
function drop(g) {
  lathe(g,'pond',0,0,0,[[0,.035],[.35,.12],[.562,.32],[.638,.614],[.59,.81],[.38,1.15],[.18,1.46],[0,1.975]]);
  ball(g,'ivory',-.281,.78,.488,.088,.185,.031).rotation.z=-.36;
}
function eye(g) {
  ball(g,'ivory',0,1,0,.979,.605,.49);
  ball(g,'jade',0,1,.43,.43,.472,.122);
  ball(g,'ink',0,1,.558,.242,.278,.061);
  ball(g,'ivory',-.121,1.113,.606,.107);
  for (const k of [-1,1]) tube(g,'dark',[[-.97,1,0],[0,1+.61*k,.206],[.97,1,0]],.052);
}
function fire(g) {
  for (const k of [-1,0,1]) {
    const flame=lathe(g,k?'red':'#ef7615',k*.252,0,0,[[0,.02],[.308,.136],[.411,.518],[.285,.995],[.116,1.41],[0,1.966]]);
    flame.rotation.z=-k*.262;
    if (k) flame.scale.y=.704;
  }
  ball(g,'#ffc324',0,.5,.314,.342,.497,.172);
}
function foot(g) {
  ball(g,'#f6a974',-.176,.929,0,.491,.874,.276).rotation.z=-.285;
  for (let i=0;i<5;i++) ball(g,'#f6a974',-.356+i*.282,1.856-i*i*.028,0,.167-i*.012);
}
function dragonfly(g) {
  ball(g,'#1a7873',0,.928,0,.093,1,.128);
  for (const k of [-1,1]) {
    for (const j of [-1,1]) ball(g,'#a1dfde',k*.557,1.168+j*.252,0,.636,.182,.1).rotation.z=k*j*.37;
    ball(g,'gold',k*.146,1.78,0,.164);
    ball(g,'ink',k*.146,1.81,.141,.059);
  }
  for (let j=0;j<5;j++) drum(g,'gold',0,.3+j*.168,0,.1,.043);
}
function bubble(g) {
  box(g,'ivory',0,1.2,0,2,1.23,.43,.215);
  box(g,'ivory',-.518,.579,0,.451,.451,.26).rotation.z=.74;
  for (const x of [-.532,0,.532]) ball(g,'jade',x,1.2,.226,.133);
}
function heart(g) {
  for (const k of [-1,1]) ball(g,'red',k*.315,.962,0,.555,.9,.362).rotation.z=-k*.574;
}
function tank(g) {
  box(g,'bronze',0,.624,0,1.97,.69,1.2,.164);
  for (const k of [-1,1]) {
    box(g,'dark',0,.28,k*.459,2.13,.52,.47,.195);
    for (let i=-2;i<=2;i++) drum(g,'brass',i*.383,.272,k*.698,.175,.049).rotation.x=Math.PI/2;
  }
  box(g,'#769456',0,1.133,0,1.202,.528,.983,.151);
  drum(g,'bronze',.813,1.23,0,.109,1.574).rotation.z=Math.PI/2;
}
function cloud(g) {
  for (let i=-1;i<=1;i++) ball(g,'#b2d2e1',i*.531,1.5,0,i?.454:.61);
  for (let i=0;i<6;i++) ball(g,'pond',i*.295-.771,.4+i%2*.25,0,.066,.222,.066).rotation.z=-.24;
}
function mountain(g) {
  for (const [x,h,z,color] of [[0,2.15,-.3,'#236b61'],[-.631,1.37,.04,'#42836e'],[.556,1.15,.26,'jade']]) {
    drum(g,color,x,h*.447,z,.138,h*.894,.786);
    drum(g,'ivory',x,h*.869,z,.028,h*.289,.261);
  }
  drum(g,'jade',0,.024,0,1.31,.09);
}
const makers={
  山:mountain, 木:tree, 马:horse, 鱼:fish, 鸟:bird, 人:person, 日:sun, 雨:cloud, 火:fire,
  月(g) {
    const points=Array.from({length:28},(_,i)=>{
      const a=(i/27-.5)*4.65;
      return [-.682*Math.cos(a)+.126,1+.74*Math.sin(a),0];
    });
    for (const [i,p] of points.entries()) ball(g,'gold',...p,.08+.179*Math.sin(i*Math.PI/27));
  },
  水(g) {
    for (let j=-1;j<=1;j++) tube(g,j?'pond':'#307fbc',Array.from({length:13},(_,i)=>[i*.183-1.098,.34+.13*Math.sin(i),j*.308]),.164);
    prop(g,'清',.08,.53,0,.719);
  },
  门(g) {
    for (const k of [-1,1]) {
      box(g,'red',k*.49,.996,0,.937,1.855,.22);
      box(g,'gold',k*.49,1.712,.136,.886,.075,.085);
      box(g,'gold',k*.49,.292,.136,.886,.075,.085);
      ring(g,'gold',k*.225,1.054,.231,.109);
    }
    box(g,'walnut',0,1.946,0,2.2,.18,.321);
  },
  明(g) {prop(g,'日',-.6,.254,0,.753);prop(g,'月',.6,.377,0,.73);},
  休(g) {prop(g,'木',.394,0,0,.994);prop(g,'人',-.512,0,.212,.689).rotation.z=-.294;},
  林(g) {prop(g,'木',-.541,0,0,.746);prop(g,'木',.555,0,0,.99);},
  尖(g) {drum(g,'red',0,.993,0,.008,1.986,.783);drum(g,'gold',0,.13,0,.786,.26,.828);},
  看(g) { eye(g);box(g,'oak',-.067,1.638,.458,1.55,.202,.396).rotation.z=.14; },
  清:drop,晴:sun,睛:eye,情:heart,蜻:dragonfly,请:bubble,
  泡(g) { for (const [x,y,r] of [[-.3,.6,.56],[.399,1.546,.411],[.57,.5,.225]]) {
    ball(g,'pond',x,y,0,r);ball(g,'ivory',x-r*.39,y+r*.296,r*.815,r*.188);
  }},
  跑:foot, 抱(g) { person(g);prop(g,'情',0,.586,.48,.51); },
  炮(g) {drum(g,'bronze',.02,1,0,.291,1.854,.403).rotation.z=-1.16;
    for (const k of [-1,1]) ring(g,'walnut',-.343,.484,k*.396,.379,.106);},
  coffee(g) {
    drum(g,'ivory',0,.658,0,.758,1.194,.528);
    drum(g,'dark',0,1.263,0,.666,.021);
    ring(g,'ivory',.701,.698,0,.365,.099);
    drum(g,'jade',0,.069,0,.985,.111);
    for (const k of [-1,1]) tube(g,'#e1d1b4',[[k*.145,1.298,0],[k*.3,1.6,0],[k*.193,1.92,0]],.036);
  },
  sofa(g) {
    box(g,'jade',0,.482,0,2.21,.657,1.222,.183);
    box(g,'#378680',0,1.054,-.458,2.202,1.123,.511,.215);
    for (const k of [-1,1]) {
      box(g,'jade',k*.98,.858,0,.382,.729,1.302,.166);
      box(g,'gold',k*.86,.115,0,.215,.29,.898);
    }
  },
  chocolate(g) { for (let i=-1;i<2;i++) for (let j=0;j<4;j++)
    box(g,'dark',i*.532,.286+j*.526,0,.518,.518,.32,.088); },
  tank,妈(g) {person(g,'red');ball(g,'ink',0,1.949,-.091,.202);},
  麻(g) {for (let i=-3;i<=3;i++) tube(g,'cord',[[i*.165,.092,0],[i*.041,1,0],[i*.202,1.931,0]],.071);
    drum(g,'red',0,.832,0,.264,.255);},
  骂(g) {person(g,'red');ball(g,'ink',0,1.309,.37,.117,.119,.063);
    for (const k of [-1,1]) tube(g,'red',[[k*.478,1.4,0],[k*.748,1.71,0],[k*.975,1.537,0]],.048);},
  八(g) {for (let i=0;i<8;i++) ball(g,i%2?'red':'gold',i%4*.472-.708,.551+Math.floor(i/4)*.62,0,.208);},
  拔(g) {drum(g,'#f27b2e',0,.729,0,.397,1.419,.012);
    for (const k of [-1,0,1]) ball(g,'jade',k*.167,1.636,0,.171,.416,.114).rotation.z=-.515*k;},
  靶(g) {for (let i=0;i<5;i++) drum(g,i%2?'ivory':'red',0,1,i*.08,.957-i*.196,.143).rotation.x=Math.PI/2;},
  爸(g) {person(g,'pond');ball(g,'dark',0,1.37,.412,.167,.041,.02);},
  狮(g) {for(let i=0;i<12;i++) ball(g,'walnut',.729*Math.cos(i*tau/12),1+.729*Math.sin(i*tau/12),0,.282);
    ball(g,'#ffaa33',0,1,0,.745);ball(g,'ivory',0,.783,.604,.391,.286,.224);ball(g,'dark',0,.94,.8,.121);
    for(const k of [-1,1]) ball(g,'ink',k*.279,1.185,.669,.095);},
  石(g) {ball(g,'#858c91',-.14,.473,0,.95,.475,.65);ball(g,'#b1b3a9',.073,1.16,0,.689,.334,.52);},
  矢(g) {drum(g,'walnut',0,.724,0,.073,1.441);drum(g,'bronze',0,1.687,0,.005,.724,.307);
    box(g,'red',0,.198,0,.431,.395,.135);g.rotation.z=-.315;},
  柿(g) {ball(g,'#f2611a',0,.802,0,.843,.768,.842);drum(g,'walnut',0,1.641,0,.079,.321);
    for(let i=0;i<4;i++) ball(g,'jade',0,1.496,0,.562,.088,.174).rotation.y=i*tau/4;},
};
export function prop(parent,name,x=0,y=0,z=0,size=1) {
  const g=group(parent,x,y,z);
  makers[name](g);
  g.scale.setScalar(size);
  return g;
}
