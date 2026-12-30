const text=(zh,en)=>({zh,en})
const substance=(id,zh,en,formula,color,labOnly=false)=>({id,name:text(zh,en),formula,color,labOnly})
export const substances=[
  substance('vinegar','醋','Vinegar','CH₃COOH','#f6ce78'),
  substance('baking_soda','小苏打','Baking soda','NaHCO₃','#fafafa'),
  substance('lemon','柠檬汁','Lemon juice','C₆H₈O₇','#ffd623'),
  substance('cabbage','紫甘蓝汁','Red cabbage','花青素','#832aad'),
  substance('soap','肥皂水','Soap water','弱碱','#87dacb'),
  substance('iron_nail','铁钉','Iron nail','Fe','#8295ab'),
  substance('cuso4','硫酸铜溶液','Copper sulfate','CuSO₄','#008afa',true),
  substance('copper_wire','铜丝','Copper wire','Cu','#da6939'),
  substance('agno3','硝酸银溶液','Silver nitrate','AgNO₃','#eaf6ff',true),
  substance('limewater','澄清石灰水','Limewater','Ca(OH)₂','#d3f8fc',true),
  substance('h2o2','双氧水','Hydrogen peroxide','H₂O₂','#b5e8fc',true),
  substance('yeast','酵母水','Yeast','过氧化氢酶','#daad6a'),
  substance('starch','淀粉水','Starch','(C₆H₁₀O₅)ₙ','#fff6d9'),
  substance('iodine','碘酒','Iodine','I₂','#853110',true),
  substance('eggshell','蛋壳','Eggshell','CaCO₃','#f4efe2'),
  substance('salt_water','盐水','Salt water','NaCl','#d8f0ff'),
  substance('co2_breath','呼出的气','Exhaled breath','CO₂','#d9e6f7'),
  substance('magnesium','镁条','Magnesium','Mg','#cfd7e3',true)
]
// The atom spheres and the element key share these sRGB swatches.
export const cpk={H:0xf4f7fb,C:0x3b4252,O:0xed1c40,N:0x2861ec,S:0xfacc15,
  Fe:0x7d92ab,Cu:0xd96a36,Ag:0xdce5f0,Ca:0x8bd635,Mg:0x00ac7a,
  Na:0xa855f7,K:0xe34fa0,Cl:0x2dd4bf,I:0x6533bc}

// Each index follows one atom. Half-order links mark lattice contacts.
// Labels override the first occurrence of each element for changing ions.
function model(symbols,from,to,before,after,caption,species,labels={},electrons=[]) {
  const atoms=symbols.split(' ')
  const side=(positions,bonds,k)=>({atoms:atoms.map((element,i)=>({
    element,position:positions[i],label:labels[i]?.[k] ?? (atoms.indexOf(element)===i?element:'')
  })),bonds})
  return {reactants:side(from,before,0),products:side(to,after,1),caption,species,electrons}
}
function fizz(shell) {
  const from=[[-2,.8,.4],shell?[-1.9,-.6]:[.15,1.4],[.2,.73],[.75,0],[.3,-.86],[1.73,.08]]
  const to=[[-1.87,-.66],[-.59,-.66],[-1.23,-.18],[1.1,1.05],[.08,1.05],[2.12,1.05]]
  const bonds=[[2,3],[3,4,2],[3,5]]
  if(shell) {
    from.push([-.58,-.24])
    to.push([1,-.8,.4])
    bonds.push([6,2,.5],[6,4,.5])
  } else bonds.push([1,2])
  return model('H H O C O O'+(shell?' Ca':''),from,to,bonds,[[0,2],[1,2],[3,4,2],[3,5,2]],
    text('酸遇到'+(shell?'蛋壳':'小苏打')+'，二氧化碳升起','Acid releases CO₂ from '+(shell?'shell':'bicarbonate')),
    (shell?'CaCO₃ + 2H⁺ → Ca²⁺ + ':'HCO₃⁻ + H⁺ → ')+'H₂O + CO₂↑',
    {0:['H⁺','H'],6:['Ca²⁺','Ca²⁺']})
}
const proton=fizz(false), shellFizz=fizz(true)
const ring=Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)-1,Math.sin(i*Math.PI/3),.2*Math.sin(i*Math.PI/3)])
const aromatic=ring.map((_,i)=>[i,(i+1)%6,i%2?1:2]).concat([[0,6]])
function pigment(acid) {
  const site=[...ring,[.96,0]], free=[...site,[2.17,1]], bound=[...site,[1.46,.63]]
  const oh=[...aromatic,[6,7]]
  return model('C C C C C C O H',acid?free:bound,acid?bound:free,acid?aromatic:oh,acid?oh:aromatic,
    acid?text('色素片段接住氢离子','Pigment site binds H⁺'):text('色素片段放出氢离子','Pigment site releases H⁺'),
    acid?'In⁻ + H⁺ → HIn':'HIn → In⁻ + H⁺',
    {6:acid?['O⁻','O']:['O','O⁻'],7:acid?['H⁺','H']:['H','H⁺']})
}
const indicator=pigment(true), base=pigment(false)
const slab=Array.from({length:8},(_,i)=>[(i%4-1.5)*.85+(i<4?.14:-.14),i<4?-.53:-1.24,i<4?-.32:.36])
const lattice=[]
for(let i=0;i<8;i++) {
  if(i%4) lattice.push([i-1,i,.5])
  if(i<4) lattice.push([i,i+4,.5])
}
function swap(metal,ion) {
  const silver=ion==='Ag', gas=ion==='H'
  const incoming=silver||gas?[[.3,.86,.55],[1.65,.65,.25]]:[[1.35,.79,.45]]
  const from=[...slab,...incoming], to=[...slab,slab[2]]
  to[2]=[gas?-.2:.65,1.12,.47]
  const symbols=[...slab.map(()=>metal),...incoming.map(()=>ion)]
  const before=[...lattice], after=lattice.filter(b=>!b.includes(2))
  if(gas) {
    to.push([1.9,1.26])
    to[8]=[1.2,1.26]
    after.push([8,9])
  } else {
    after.push([1,8,.5],[8,3,.5],[8,6,.5])
    if(silver) {
      to.push([1.05,.1,-.02])
      after.push([8,9,.5],[3,9,.5])
    }
    // One representative spectator ion. Nitrate is planar, sulfate tetrahedral.
    const start=symbols.length
    const offsets=silver?[[0,.76,0],[-.66,-.38,0],[.66,-.38,0]]:
      [[-.53,.53,.53],[.53,-.53,.53],[.53,.53,-.53],[-.53,-.53,-.53]]
    symbols.push(silver?'N':'S')
    from.push([-1.33,.86,-.18])
    offsets.forEach(([x,y,z],i)=>{
      symbols.push('O')
      from.push([x-1.33,y+.86,z-.18])
      const bond=[start,start+i+1,i===0?2:1]
      before.push(bond)
      after.push(bond)
    })
    to.push(...from.slice(start))
  }
  const ionLabel=ion+(ion==='Cu'?'²⁺':'⁺')
  return model(symbols.join(' '),from,to,before,after,
    gas?text('金属把电子交给氢离子','Metal gives electrons to H⁺'):
      text('金属交出电子，晶格换新成员','Electron transfer at the metal surface'),
    metal+' + '+(incoming.length===2?'2':'')+ionLabel+' → '+metal+'²⁺ + '+(gas?'H₂↑':silver?'2Ag':'Cu'),
    {2:['',metal+'²⁺'],8:[ionLabel,ion],9:gas||silver?[ionLabel,'']:undefined},
    [0,1].map(i=>({from:slab[2],to:incoming[i]||incoming[0]})))
}
const corrosion=swap('Fe','H')
const peroxide=model('H O O H H O O H',
  [[-2.3,.8,.36],[-1.9,0],[-.9,0],[-.6,-.7,-.45],[.6,.7,.45],[.9,0],[1.9,0],[2.3,-.8,-.36]],
  [[-2.1,-.1],[-1.46,-.59],[0,.91],[-.82,-.1],[.82,-.1],[.99,.91],[1.46,-.59],[2.1,-.1]],
  [[0,1],[1,2],[2,3],[4,5],[5,6],[6,7]],[[0,1],[1,3],[2,5,2],[4,6],[6,7]],
  text('过氧化氢分解，氧气升起','Peroxide breaks down and O₂ rises'),'2H₂O₂ → 2H₂O + O₂↑',{2:['','O']})
function chalk(breath) {
  const common=[[1,2],[2,3,2],[2,4],[6,7]]
  return model('Ca O C O O H O H',
    breath?[[-1.65,-.73],[-1.7,.6],[.9,.85],[.01,.85],[1.79,.85],[-2.2,1.14],[.5,-.76],[1.22,-.76]]:
      [[-1.85,-.8],[.24,.66],[.91,.04],[1.78,.39],[.68,-.9],[.39,1.38],[-1.65,.81],[-.95,.81]],
    [[.26,-.9,.54],[.38,-.01],[1.2,-.46],[1.98,.02],[1.19,-1.37],[-2,.92],[-1.36,.43],[-.72,.92]],
    breath?[[2,3,2],[2,4,2],[1,5],[6,7]]:[...common,[1,5]],
    [...common,[5,6],[0,1,.5],[0,4,.5]],text('碳酸钙结晶下沉','Chalk crystals settle'),
    'Ca²⁺ + '+(breath?'CO₂ + 2OH⁻':'HCO₃⁻ + OH⁻')+' → CaCO₃↓ + H₂O',{0:['Ca²⁺','Ca²⁺']})
}
const carbonate=chalk(false)
function copperSalt(soap) {
  const from=[[0,1.25]], to=[[0,-.7]], bonds=[], crystal=[]
  for(const sign of [-1,1]) {
    const i=from.length
    from.push([sign*1.15,.35,.36],[sign*1.8,.83])
    to.push([sign*.83,-.74,sign*.35],[sign*1.39,-.14])
    bonds.push([i,i+1])
    crystal.push([0,i,.5])
    if(soap) {
      from.push([sign*2.14,-.06])
      to.push([sign*2.2,-.49])
      bonds.push([i+1,i+2,2])
    }
  }
  if(!soap) {
    from.push([0,-.7],[-.7,-.2],[.7,-.2])
    to.push([0,.72],[-.7,1.22],[.7,1.22])
    bonds.push([5,6],[5,7])
  }
  return model(soap?'Cu O C O O C O':'Cu O H O H O H H',from,to,bonds,[...bonds,...crystal],
    soap?text('铜皂沉降，省略长链','Copper soap settles. Tails omitted'):text('水中的氢氧化铜结晶','Copper hydroxide in water'),
    soap?'Cu²⁺ + 2RCOO⁻ → Cu(RCOO)₂↓':'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓',{0:['Cu²⁺','Cu²⁺']})
}
const hydroxide=copperSalt(false), soap=copperSalt(true)
const acidSoap=model('H O C O C C',[[-2,.9],[-.66,.24],[.26,.68],[.37,1.54],[1,.05,.35],[1.98,.44]],
  [[-1.96,-.12],[-1.46,-.71],[-.54,-.36],[-.42,.54],[.24,-1,.34],[1.25,-.61]],
  [[1,2],[2,3,2],[2,4],[4,5]],[[0,1],[1,2],[2,3,2],[2,4],[4,5]],
  text('脂肪酸析出，只画链头','Fatty acid separates. Head end only'),'RCOO⁻ + H⁺ → RCOOH↓',{0:['H⁺','H']})
const helix=Array.from({length:16},(_,i)=>[1.08*Math.cos(i*.87),i*.19-1.42,1.08*Math.sin(i*.87)])
const links=helix.slice(1).map((_,i)=>[i,i+1]).concat([[16,17]])
const iodine=model('C O C C O C C O C C O C C O C C I I',
  [...helix,[2.15,.55],[2.15,-.55]],[...helix,[0,.55],[0,-.55]],links,links,
  text('淀粉螺旋包住碘，骨架示意','Iodine enters a simplified starch helix'),'I₂ + (C₆H₁₀O₅)ₙ → (C₆H₁₀O₅)ₙ·I₂')
const chloride=model('Ag Cl Ag Cl Ag Cl Ag Cl',
  [[-2,1],[1.9,.65],[-1,.12],[.36,1.4],[-1.9,-.88],[1.5,-.69],[-.72,1.35],[.28,-.31]],
  [[-1,-.13,.52],[0,-.13,.52],[0,-1.13,.52],[-1,-1.13,.52],[0,-.13,-.48],[-1,-.13,-.48],[-1,-1.13,-.48],[0,-1.13,-.48]],
  [],[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,5],[1,4],[2,7],[3,6]].map(b=>[...b,.5]),
  text('银离子和氯离子排成晶格','Silver and chloride form a lattice'),'Ag⁺ + Cl⁻ → AgCl↓',{0:['Ag⁺','Ag⁺'],1:['Cl⁻','Cl⁻']})
const rust=model('Fe Fe Fe Fe O O O O O O O H H O H H',
  [[-.52,-.65,.48],[.52,-.65,.48],[.52,-.65,-.48],[-.52,-.65,-.48],
   [-2.15,-.23],[-2.15,.72],[-.5,1.38],[.5,1.38],[2.15,-.23],[2.15,.72],[-.91,.12,.51],[-1.5,.58,.51],[-.31,.58,.51],
   [.91,.12,-.51],[.31,.58,-.51],[1.5,.58,-.51]],
  [[-.86,-.8,.5],[.86,-.8,.5],[.86,.41,-.5],[-.86,.41,-.5],
   [-.86,.05,.44],[0,.84,-.5],[0,-1.26,.5],[.86,.05,.44],
   [-1.65,-.8,.65],[1.65,-.8,.65],[-1.65,.6,-.34],[-2.03,1.16,-.34],[-2,-.28,.65],
   [1.65,.6,-.34],[2,-.28,.65],[2.03,1.16,-.34]],
  [[0,1,.5],[1,2,.5],[2,3,.5],[3,0,.5],[4,5,2],[6,7,2],[8,9,2],[10,11],[10,12],[13,14],[13,15]],
  [[0,4],[4,3],[3,5],[5,2],[0,6],[6,1],[1,7],[7,2],[0,8],[1,9],[3,10],[2,13],[10,11],[8,12],[9,14],[13,15]],
  text('铁锈中的铁氧桥，局部示意','Iron–oxygen bridges in rust'),'4Fe + 3O₂ + 2H₂O → 4FeOOH')

// Show the enediol site where vitamin C loses two hydrogens and two electrons.
const vitaminC=model('C C O O H H I I',
  [[-.5,-.9],[.5,-.9],[-1.15,-.18],[1.15,-.18],[-1.85,.2],[1.85,.2],[-.5,1],[.5,1]],
  [[-.5,-.9],[.5,-.9],[-1.15,-.18],[1.15,-.18],[-2,-.7],[2,-.7],[-1.4,1],[1.4,1]],
  [[0,1,2],[0,2],[1,3],[2,4],[3,5],[6,7]],[[0,1],[0,2,2],[1,3,2]],
  text('维C的反应部位失去两个电子，碘变成碘离子','The active site of vitamin C gives two electrons to iodine'),
  'I₂ + 2e⁻ → 2I⁻',{4:['H','H⁺'],5:['','H⁺'],6:['I','I⁻'],7:['','I⁻']},
  [-1,1].map(sign=>({from:[sign*.5,-.9],to:[sign*.5,1]})))
const malachite=model('Cu Cu C O O O O H O H',
  [[-2,.9],[2,.9],[0,.64],[-.85,.2],[.85,.2],[0,1.5],[-1.8,-.8],[-1.15,-1.12],[1.8,-.8],[1.15,-1.12]],
  [[-1.38,-.55,.35],[1.38,-.55,-.35],[0,.44],[-.79,0],[.79,0],[0,1.35],[-.65,-1,.48],[-.22,-1.46,.6],[.65,-1,-.48],[.22,-1.46,-.6]],
  [[2,3],[2,4],[2,5,2],[6,7],[8,9]],
  [[2,3],[2,4],[2,5,2],[6,7],[8,9],[0,3,.5],[1,4,.5],[0,6,.5],[1,8,.5]],
  text('放大沉淀部分，铜离子与碳酸根、氢氧根结晶','Precipitation detail. Copper ions crystallise with carbonate and hydroxide.'),
  '2Cu²⁺ + CO₃²⁻ + 2OH⁻ → Cu₂(OH)₂CO₃↓',{0:['Cu²⁺','Cu²⁺'],1:['Cu²⁺','Cu²⁺'],6:['O⁻','O'],8:['O⁻','']})
const patina=model('Cu Cu O O H H H H',
  [[-.5,-1,.2],[.5,-1,-.2],[-.48,.75],[.48,.75],[-1.7,1.23],[-2,-.25],[1.7,1.23],[2,-.25]],
  [[-1,-1,.5],[1,-1,-.5],[-1.25,.53],[1.25,.53],[-1.87,1],[-.63,1],[.63,1],[1.87,1]],
  [[0,1,.5],[2,3,2]],[[2,4],[2,5],[3,6],[3,7]],
  text('铜失去电子，氧气和酸中的氢离子生成水','Copper loses electrons. Oxygen combines with protons to form water.'),
  '2Cu + O₂ + 4H⁺ → 2Cu²⁺ + 2H₂O',{0:['Cu','Cu²⁺'],1:['','Cu²⁺'],4:['H⁺','H'],5:['H⁺',''],6:['H⁺',''],7:['H⁺','']},
  [-1,1].map(sign=>({from:[sign*.5,-1],to:[sign*.48,.75]})))

function reaction(pair,title,wordEquation,kidSummary,chemEquation,realLife,color,effects,molecules) {
  return {id:pair,pair:pair.split('+'),title,wordEquation,kidSummary,chemEquation,realLife,
    vfx:{color,...effects},molecules}
}
const acidLife=text('蓝莓酸奶里的红紫色、加醋的紫甘蓝沙拉','Berry colours in yogurt and vinegared cabbage slaw')
const alkaliLife=text('碱水面里的色素变化、加苏打后变绿的紫甘蓝汤','Pigment changes in alkaline noodles and cabbage soup with soda')
const acidEq='In⁻ + H⁺ ⇌ HIn'
const baseEq='HIn + OH⁻ ⇌ In⁻ + H₂O'
const rainbowTitle=text('紫甘蓝酸碱彩虹','Red-cabbage pH rainbow')
const rainbow=[
  reaction('cabbage+vinegar',text('宝石红','Ruby red'),text('紫色素 + 醋酸 ⇌ 红色形态 + 醋酸根','Pigment + acetic acid ⇌ red form + acetate'),
    text('酸让花青素改变结构，紫汁变红。','Acid changes the pigment structure and the juice turns red.'),acidEq,acidLife,'#df123e',{wave:true},indicator),
  reaction('cabbage+lemon',text('玫瑰粉','Rose pink'),text('花青素 + 氢离子 ⇌ 红色形态','Pigment + hydrogen ions ⇌ red form'),
    text('柠檬汁越酸，红色形态通常越多。','More acidic juice usually favours red pigment.'),acidEq,acidLife,'#ff429d',{wave:true},indicator),
  reaction('cabbage+soap',text('翡翠绿','Emerald green'),text('花青素 + 碱 ⇌ 绿色形态 + 水','Pigment + hydroxide ⇌ green form + water'),
    text('肥皂水偏碱，紫色转向蓝绿。','Alkaline soap shifts purple towards blue-green.'),baseEq,alkaliLife,'#12b084',{wave:true},base),
  reaction('cabbage+baking_soda',text('蓝绿色','Teal blue'),text('花青素 + 小苏打 ⇌ 蓝色形态 + 碳酸','Pigment + bicarbonate ⇌ blue form + carbonic acid'),
    text('小苏打是温和的碱，颜色偏蓝。','Mildly alkaline soda brings out blue.'),'HIn + HCO₃⁻ ⇌ In⁻ + H₂CO₃',alkaliLife,'#008eac',{wave:true},base),
  reaction('cabbage+limewater',text('嫩叶黄绿','Leaf green'),text('花青素 + 碱 ⇌ 黄绿形态 + 水','Pigment + hydroxide ⇌ yellow-green form + water'),
    text('碱性更强，色素还可能逐渐分解。','Strong alkali can eventually break down the pigment.'),baseEq,alkaliLife,'#b4d630',{wave:true},base),
  reaction('cabbage+co2_breath',text('紫罗兰色','Violet'),
    text('二氧化碳 + 水 ⇌ 碳酸','Carbon dioxide + water ⇌ carbonic acid'),
    text('一小部分二氧化碳变成碳酸，紫汁可能微微偏红。','Some dissolved carbon dioxide forms carbonic acid. Purple can shift slightly towards pink.'),
    'CO₂ + H₂O ⇌ H₂CO₃',text('气泡水的微酸味','The tang of sparkling water'),'#9144ed',{breath:true,wave:true},indicator),
].map(r=>({...r,id:'cabbage_ph',subtitle:r.title,title:rainbowTitle}))
export const reactions=[
  reaction('vinegar+baking_soda',text('气泡小火山','Fizzing volcano'),
    text('醋酸 + 小苏打 → 醋酸钠 + 水 + 二氧化碳','Acetic acid + baking soda → sodium acetate + water + carbon dioxide'),
    text('密密的小泡里装着新生成的二氧化碳。','Fresh carbon dioxide fills the fizz.'),
    'CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑',text('松软的蛋糕、会冒泡的浴球','Fluffy cakes and fizzing bath bombs'),'#ffe9bb',{bubbles:1,foam:.38},proton),
  reaction('lemon+baking_soda',text('柠檬气泡泉','Lemon fountain'),
    text('柠檬酸 + 小苏打 → 柠檬酸钠 + 水 + 二氧化碳','Citric acid + baking soda → sodium citrate + water + carbon dioxide'),
    text('果汁里的酸也能让小苏打冒泡。','Fruit acid makes soda fizz too.'),
    'C₆H₈O₇ + 3NaHCO₃ → Na₃C₆H₅O₇ + 3H₂O + 3CO₂↑',text('泡腾片、柠檬松饼','Effervescent tablets and lemon muffins'),'#ffe171',{bubbles:1,foam:.48},proton),
  rainbow[0],
  reaction('iodine+lemon',text('维C让碘酒褪色','Vitamin C clears iodine'),
    text('碘 + 维生素C → 氢碘酸 + 脱氢抗坏血酸','Iodine + vitamin C → hydroiodic acid + dehydroascorbic acid'),
    text('维C把电子交给棕色的碘，生成无色的碘离子。维C足够多时，棕色就消失了。','Vitamin C gives electrons to brown iodine. With enough vitamin C, only colourless iodide remains.'),
    'I₂ + C₆H₈O₆ → 2HI + C₆H₆O₆',text('检测果汁里的维C、去除碘渍','Testing fruit juice for vitamin C and removing iodine stains'),'#edfcff',{clears:true},vitaminC),
  reaction('baking_soda+cuso4',text('铜绿沉淀与气泡','Green copper snow & fizz'),
    text('硫酸铜 + 小苏打 → 碱式碳酸铜 + 硫酸钠 + 二氧化碳 + 水','Copper sulfate + baking soda → basic copper carbonate + sodium sulfate + carbon dioxide + water'),
    text('蓝绿色的小颗粒慢慢下沉，二氧化碳气泡往上跑。','Turquoise grains settle while carbon dioxide bubbles rise.'),
    '2CuSO₄ + 4NaHCO₃ → Cu₂(OH)₂CO₃↓ + 2Na₂SO₄ + 3CO₂↑ + H₂O',text('青铜雕像的铜绿中也可能含有这种矿物。','Bronze statues can have this mineral in their patina.'),'#00c89c',{precipitate:true,bubbles:1},malachite),
  reaction('iron_nail+agno3',text('铁钉挂银霜','Silver frost on iron'),
    text('铁 + 硝酸银 → 硝酸亚铁 + 银','Iron + silver nitrate → iron(II) nitrate + silver'),
    text('铁钉把电子交给银离子，细小的银晶像霜一样挂在钉上。','Iron gives electrons to silver ions. Silver crystals frost the nail.'),
    'Fe + 2AgNO₃ → Fe(NO₃)₂ + 2Ag↓',text('用铁从含银废液中回收银','Recovering silver from waste solutions with iron'),'#b9eccf',{silverTree:'frost'},swap('Fe','Ag')),
  reaction('copper_wire+vinegar',text('铜丝生铜绿','Green copper coat'),
    text('铜 + 氧气 + 醋酸 → 醋酸铜 + 水','Copper + oxygen + acetic acid → copper acetate + water'),
    text('空气中的氧气也来帮忙。快放看铜丝表面泛绿，铜离子让水染上蓝绿色。','Oxygen from air helps. In time-lapse, the surface turns green and copper ions tint the water blue-green.'),
    '2Cu + O₂ + 4CH₃COOH → 2Cu(CH₃COO)₂ + 2H₂O',text('铜器上的醋酸盐铜绿曾用作绘画颜料。','Artists used acetate patina from copper as a green pigment.'),'#29c6bd',{patina:true},patina),
  reaction('magnesium+agno3',text('镁条银晶爆发','Rapid silver crystals'),
    text('镁 + 硝酸银 → 硝酸镁 + 银','Magnesium + silver nitrate → magnesium nitrate + silver'),
    text('镁很快交出电子，银晶像树枝一样伸展。镁和水的副反应也可能冒泡。','Magnesium gives up electrons quickly. Silver branches spread out. A side reaction with water can also produce bubbles.'),
    'Mg + 2AgNO₃ → Mg(NO₃)₂ + 2Ag↓',text('金属置换回收银，镁也能牺牲自己保护热水器内胆。','Metal displacement recovers silver. Magnesium also protects water heaters by corroding first.'),'#defaff',{silverTree:'rapid',bubbles:.8},swap('Mg','Ag')),
  reaction('iron_nail+cuso4',text('铁钉穿铜衣','A copper coat'),text('铁 + 硫酸铜 → 硫酸亚铁 + 铜','Iron + copper sulfate → iron sulfate + copper'),
    text('铁把电子交给铜离子，红铜附在钉上，蓝水变浅绿。','Iron gives electrons to copper ions. Copper coats the nail and blue fades to pale green.'),
    'Fe + CuSO₄ → FeSO₄ + Cu',text('废液回收铜、钢件表面镀铜的置换底层','Copper recovery and displacement coatings on steel'),'#83e3be',{copperPlating:true},swap('Fe','Cu')),
  reaction('copper_wire+agno3',text('银树开花','Silver branches'),text('铜 + 硝酸银 → 硝酸铜 + 银','Copper + silver nitrate → copper nitrate + silver'),
    text('银在铜丝上结晶，溶进水里的铜离子让水变蓝。','Silver grows on the wire. Dissolved copper ions turn the liquid blue.'),
    'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag',text('摄影废液回收银、实验室的银树展示','Silver recovery from photographic waste and silver tree demonstrations'),'#53c8ff',{silverTree:'wire'},swap('Cu','Ag')),
  reaction('limewater+baking_soda',text('白色小雪','Chalk snow'),text('石灰水 + 小苏打 → 碳酸钙 + 纯碱 + 水','Limewater + baking soda → calcium carbonate + sodium carbonate + water'),
    text('难溶的碳酸钙让水发白，再慢慢沉底。','Tiny chalk crystals cloud the water and settle.'),
    'Ca(OH)₂ + 2NaHCO₃ → CaCO₃↓ + Na₂CO₃ + 2H₂O',text('水壶里的水垢、石灰岩洞的钟乳石','Kettle scale and limestone stalactites'),'#f8faf7',{precipitate:true},carbonate),
  reaction('h2o2+yeast',text('大象牙膏','Elephant toothpaste'),text('双氧水 → 水 + 氧气','Hydrogen peroxide → water + oxygen'),
    text('酵母里的酶加快分解，放热又放氧。经典演示还用洗涤剂留住泡沫。','Yeast enzymes speed up decomposition, releasing heat and oxygen. The classic fountain uses detergent to trap foam.'),
    '2H₂O₂ → 2H₂O + O₂↑ (catalase)',text('细胞清除过氧化氢、科学馆的泡沫喷泉','Cells removing peroxide and science museum foam fountains'),'#ffe5ab',{bubbles:1.6,foam:1.65},peroxide),
  reaction('starch+iodine',text('蓝黑密码','Blue-black code'),text('淀粉 + 碘 ⇌ 蓝黑色复合物','Starch + iodine ⇌ blue-black complex'),
    text('淀粉螺旋容纳碘和多碘离子，颜色一下变深。','Iodine and polyiodides fit into starch helices, producing a dark colour.'),
    'I₂ + I⁻ ⇌ I₃⁻  ·  amylose + I₃⁻ ⇌ amylose·I₃⁻',text('土豆淀粉检测、面包里的淀粉检测','Starch tests on potatoes and bread'),'#181c6b',{instant:true},iodine),
  reaction('cuso4+limewater',text('波尔多液的蓝云','Bordeaux blue'),text('硫酸铜 + 石灰水 → 氢氧化铜 + 硫酸钙','Copper sulfate + limewater → copper hydroxide + calcium sulfate'),
    text('蓝色絮状物出现了。真正的波尔多液还含碱式铜盐。','Blue flocks appear. Bordeaux mixture also contains basic copper salts.'),
    'CuSO₄ + Ca(OH)₂ → Cu(OH)₂↓ + CaSO₄',text('葡萄园防霉、果树防病','Mildew control in vineyards and disease control in orchards'),'#50baff',{precipitate:true},hydroxide),
  reaction('cuso4+soap',text('蓝绿铜皂','Copper soap'),text('硫酸铜 + 肥皂 → 铜皂 + 硫酸钠','Copper sulfate + soap → copper soap + sodium sulfate'),
    text('铜离子和肥皂里的脂肪酸根结合，形成难溶的絮状物。','Copper ions bind fatty acid ions into insoluble flakes.'),
    'Cu²⁺ + 2RCOO⁻ → Cu(RCOO)₂↓',text('硬水洗手的皂垢、浴缸边的皂圈也含金属皂','Hard-water soap scum and bathtub rings also contain metal soaps'),'#43ccd7',{precipitate:true},soap),
  reaction('iron_nail+vinegar',text('慢慢冒泡的铁','Slow fizz'),text('铁 + 醋酸 → 醋酸亚铁 + 氢气','Iron + acetic acid → iron acetate + hydrogen'),
    text('酸慢慢腐蚀裸铁，产生微小氢气泡。潮湿空气里的生锈还需要氧。','Acid slowly attacks bare iron, releasing tiny hydrogen bubbles. Rusting in moist air also needs oxygen.'),
    'Fe + 2CH₃COOH → Fe(CH₃COO)₂ + H₂↑',text('酸性食物腐蚀铁锅、酸洗金属','Acidic foods attacking iron pans and metal pickling'),'#d1dbba',{bubbles:.16},corrosion),
  reaction('vinegar+soap',text('乳白薄雾','Milky mist'),text('醋酸 + 肥皂 → 脂肪酸 + 醋酸钠','Acetic acid + soap → fatty acid + sodium acetate'),
    text('酸让肥皂变成难溶的脂肪酸，水变浑浊。','Acid turns soap into poorly soluble fatty acids that cloud the water.'),
    'CH₃COOH + RCOONa ⇌ RCOOH↓ + CH₃COONa',text('酸性水里肥皂难起泡、制皂厂分离脂肪酸','Poor lather in acidic water and fatty acid recovery in soap making'),'#fff3d7',{precipitate:true,texture:'milk'},acidSoap),
  reaction('eggshell+vinegar',text('会跳舞的蛋壳','Dancing eggshell'),
    text('碳酸钙 + 醋酸 → 醋酸钙 + 水 + 二氧化碳','Calcium carbonate + acetic acid → calcium acetate + water + carbon dioxide'),
    text('小泡粘在蛋壳上，带着碎片上下跳舞。','Bubbles cling to shell flakes and lift them up.'),
    'CaCO₃ + 2CH₃COOH → Ca(CH₃COO)₂ + H₂O + CO₂↑',text('用醋去水垢、醋泡蛋','Descaling with vinegar and shell-less egg demonstrations'),'#ffe4ac',{bubbles:1,foam:.32,shell:true},shellFizz),
  reaction('eggshell+lemon',text('柠檬软蛋壳','Lemon soft shell'),
    text('碳酸钙 + 柠檬酸 → 柠檬酸钙 + 水 + 二氧化碳','Calcium carbonate + citric acid → calcium citrate + water + carbon dioxide'),
    text('柠檬酸慢慢溶掉硬壳，留下柔软的膜。','Citric acid gradually dissolves the hard shell, leaving a soft membrane.'),
    '3CaCO₃ + 2C₆H₈O₇ → Ca₃(C₆H₅O₇)₂ + 3H₂O + 3CO₂↑',text('柠檬酸清除水壶里的水垢','Citric acid removes kettle scale'),'#ffe470',{bubbles:1,foam:.36,shell:true},shellFizz),
  reaction('limewater+co2_breath',text('吹气变牛奶','Cloudy breath test'),
    text('氢氧化钙 + 二氧化碳 → 碳酸钙 + 水','Calcium hydroxide + carbon dioxide → calcium carbonate + water'),
    text('呼气里的二氧化碳让石灰水变白。白点是小晶体。','Carbon dioxide in breath makes tiny white crystals in limewater.'),
    'Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O',text('实验室检验二氧化碳','Testing for carbon dioxide in a lab'),'#f4faff',{precipitate:true,breath:true},chalk(true)),
  reaction('iron_nail+salt_water',text('海风生锈记','Salt-water rust'),
    text('铁 + 氧气 + 水 → 含铁的锈','Iron + oxygen + water → rust'),
    text('盐水让铁更快生锈。这里把漫长的变化快放了。','Salt water speeds up rusting. Watch it in fast motion.'),
    rust.species,text('海边的铁栏杆。方程式简写，这里只画出铁锈中的羟基氧化铁。','Seaside railings. The equation is simplified. It shows one part of rust called iron oxyhydroxide.'),'#d6995a',{rust:true},rust),
  reaction('agno3+salt_water',text('白色雪花沉淀','Silver chloride snow'),
    text('硝酸银 + 氯化钠 → 氯化银 + 硝酸钠','Silver nitrate + sodium chloride → silver chloride + sodium nitrate'),
    text('银离子碰到氯离子，结成白色小雪花。','Silver and chloride ions join into snowy white crystals.'),
    'AgNO₃ + NaCl → AgCl↓ + NaNO₃',text('水样里的氯离子检测','Testing water for chloride'),'#f7f8ff',{precipitate:true,texture:'snow'},chloride),
  reaction('magnesium+vinegar',text('镁条氢气喷泉','Magnesium hydrogen fizz'),
    text('镁 + 醋酸 → 醋酸镁 + 氢气','Magnesium + acetic acid → magnesium acetate + hydrogen'),
    text('酸让镁条慢慢变小，氢气泡接连升起。','Acid wears away the ribbon as hydrogen bubbles race up.'),
    'Mg + 2CH₃COOH → Mg(CH₃COO)₂ + H₂↑',text('实验室比较金属的活泼程度','Comparing metal reactivity in the lab'),'#ffeac6',{bubbles:1.4,foam:.35,warm:true},swap('Mg','H')),
  reaction('magnesium+cuso4',text('闪电换红铜','Rapid copper swap'),
    text('镁 + 硫酸铜 → 硫酸镁 + 铜','Magnesium + copper sulfate → magnesium sulfate + copper'),
    text('镁把电子交给铜离子，红铜长出来，蓝色渐渐消失。','Magnesium gives electrons to copper ions. Reddish copper grows and blue fades away.'),
    'Mg + CuSO₄ → MgSO₄ + Cu',text('实验室金属置换演示','Metal displacement demonstrations'),'#e4f9ff',{copperPlating:true},swap('Mg','Cu'))
]
export const quiet={title:text('安静的烧杯','A quiet beaker'),
  kidSummary:text('这两种物质在这里很安静，没有模拟出明显的化学变化，换一种试试！','No visible change is modelled for this pair. Try another combination!')}
export function findReaction(a,b) {
  const choices=a==='cabbage' || b==='cabbage'?rainbow:reactions
  return choices.find(r=>a!==b && r.pair.includes(a) && r.pair.includes(b)) ?? quiet
}
