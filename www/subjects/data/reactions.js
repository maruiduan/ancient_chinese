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
  substance('iodine','碘酒','Iodine','I₂','#853110',true)
]
export const cpk={H:0xffffff,O:0xff2424,C:0x424957,Fe:0xe06633,Cu:0xc88033,
  Ag:0xc0c0c0,Ca:0x3dff00,I:0x940094}

// Net reactions or local functional groups. Atom indices persist through
// each rearrangement. Separate ions and host–guest complexes have no sticks.
function model(symbols,from,to,before,after,caption) {
  const atoms=symbols.split(' ')
  const side=(positions,bonds)=>({atoms:atoms.map((element,i)=>({element,position:positions[i]})),bonds})
  return {reactants:side(from,before),products:side(to,after),caption}
}
const proton=model('H H O C O O',
  [[-2,0],[2,1.3],[1.35,.85],[.6,0],[1,-1],[-.45,.2]],
  [[-2,-.25],[-.65,-.25],[-1.33,.32],[1.25,0],[2.3,0],[.2,0]],
  [[1,2],[2,3],[3,4],[3,5]],[[0,2],[1,2],[3,4],[3,5]],
  text('氢离子和碳酸氢根 → 水和二氧化碳','H⁺ + HCO₃⁻ → water and carbon dioxide'))
const indicator=model('C O H',[[-1.5,0],[-.5,0],[1.6,0]],[[-1,0],[0,0],[.7,.6]],
  [[0,1]],[[0,1],[1,2]],text('花青素局部结合氢离子','A pigment site picks up H⁺'))
const base={reactants:indicator.products,products:indicator.reactants,
  caption:text('花青素局部释放氢离子','A pigment site releases H⁺')}
const swap=(metal,ion,n)=>model([metal,...Array(n).fill(ion)].join(' '),
  [[-1.4,-.8],[1,.8],[2,.6]],[[1.5,.9],[-1,-.8],[-2,-.8]],[],[],
  text('下方是金属，上方是溶液中的离子','Metal below, dissolved ions above'))
const carbonate=model('Ca O C O O H O H',
  [[-2,0],[.5,0],[1.5,0],[2,.9],[2,-.9],[.1,.7],[-1,1.5],[-1.8,1.5]],
  [[.75,-.7],[.7,.35],[1.7,.35],[2.25,1.2],[2.25,-.5],[-1,.25],[-1.65,-.4],[-2.3,.25]],
  [[1,2],[2,3],[2,4],[1,5],[6,7]],[[1,2],[2,3],[2,4],[5,6],[6,7]],
  text('钙离子与碳酸根一起沉降，旁边是水','Calcium and carbonate settle together beside water'))
const peroxide=model('H O O H H O O H',
  [[-2.3,.8],[-1.9,0],[-.9,0],[-.5,-.8],[.5,.8],[.9,0],[1.9,0],[2.3,-.8]],
  [[-2.3,0],[-1.65,-.65],[0,.45],[-1,0],[1,0],[0,1.5],[1.65,-.65],[2.3,0]],
  [[0,1],[1,2],[2,3],[4,5],[5,6],[6,7]],[[0,1],[1,3],[2,5],[4,6],[6,7]],
  text('两份过氧化氢 → 两份水和一份氧气','Two peroxide molecules → two waters and one oxygen'))
const hydroxide=model('Cu O H O H',[[0,-1],[-2,.5],[-2,1.4],[2,.5],[2,1.4]],
  [[0,0],[-1,0],[-1.6,.6],[1,0],[1.6,-.6]],[[1,2],[3,4]],[[1,2],[3,4],[0,1],[0,3]],
  text('氢氧化铜沉淀的局部结构','Part of a copper hydroxide precipitate'))
const soap=model('Cu O C O O C O',[[0,-1],[-1,.6],[-1.8,.1],[-2,-.9],[1,.6],[1.8,.1],[2,-.9]],
  [[0,0],[-1,0],[-1.8,.55],[-1.8,1.5],[1,0],[1.8,-.55],[1.8,-1.5]],
  [[1,2],[2,3],[4,5],[5,6]],[[1,2],[2,3],[4,5],[5,6],[0,1],[0,4]],
  text('铜离子连接两个羧酸根，长链省略','Copper links two carboxylates. Long tails omitted'))
const corrosion=model('Fe H H',[[-1,-1],[.5,.3],[1.7,.7]],[[-1,.5],[.6,1],[1.4,1]],[],[[1,2]],
  text('铁进入溶液，氢气逸出','Iron dissolves and hydrogen escapes'))
const acidSoap=model('H O C O',[[-2,0],[0,0],[1,.4],[1.8,-.3]],
  [[-1.6,.6],[-1,0],[0,.5],[.9,0]],[[1,2],[2,3]],[[0,1],[1,2],[2,3]],
  text('羧酸根接住氢离子，长链省略','A carboxylate picks up H⁺. Long tail omitted'))
const helix=Array.from({length:14},(_,i)=>[1.15*Math.cos(i),i*.22-1.43,1.15*Math.sin(i)])
const links=helix.slice(1).map((_,i)=>[i,i+1])
const iodine=model('C O C C O C C O C C O C C O I I',
  [...helix,[2.25,.55],[2.25,-.55]],[...helix,[0,.55],[0,-.55]],
  [...links,[14,15]],[...links,[14,15]],text('螺旋包住碘，示意淀粉骨架的一部分','A partial starch backbone hosts iodine inside its helix'))

function reaction(pair,title,wordEquation,kidSummary,chemEquation,realLife,color,effects,molecules) {
  return {pair:pair.split('+'),title,wordEquation,kidSummary,chemEquation,realLife,
    vfx:{color,...effects},molecules}
}
const acidLife=text('蓝莓酸奶里的红紫色、加醋的紫甘蓝沙拉','Berry colours in yogurt and vinegared cabbage slaw')
const alkaliLife=text('碱水面里的色素变化、加苏打后变绿的紫甘蓝汤','Pigment changes in alkaline noodles and cabbage soup with soda')
const acidEq='In⁻ + H⁺ ⇌ HIn'
const baseEq='HIn + OH⁻ ⇌ In⁻ + H₂O'
export const reactions=[
  reaction('vinegar+baking_soda',text('气泡小火山','Fizzing volcano'),
    text('醋酸 + 小苏打 → 醋酸钠 + 水 + 二氧化碳','Acetic acid + baking soda → sodium acetate + water + carbon dioxide'),
    text('密密的小泡里装着新生成的二氧化碳。','Fresh carbon dioxide fills the fizz.'),
    'CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑',text('松软的蛋糕、会冒泡的浴球','Fluffy cakes and fizzing bath bombs'),'#ffe9bb',{bubbles:1,foam:.38},proton),
  reaction('lemon+baking_soda',text('柠檬气泡泉','Lemon fountain'),
    text('柠檬酸 + 小苏打 → 柠檬酸钠 + 水 + 二氧化碳','Citric acid + baking soda → sodium citrate + water + carbon dioxide'),
    text('果汁里的酸也能让小苏打冒泡。','Fruit acid makes soda fizz too.'),
    'C₆H₈O₇ + 3NaHCO₃ → Na₃C₆H₅O₇ + 3H₂O + 3CO₂↑',text('泡腾片、柠檬松饼','Effervescent tablets and lemon muffins'),'#ffe171',{bubbles:1,foam:.48},proton),
  reaction('cabbage+vinegar',text('宝石红','Ruby red'),text('紫色素 + 醋酸 ⇌ 红色形态 + 醋酸根','Pigment + acetic acid ⇌ red form + acetate'),
    text('酸让花青素改变结构，紫汁变红。','Acid changes the pigment structure and the juice turns red.'),acidEq,acidLife,'#df123e',{},indicator),
  reaction('cabbage+lemon',text('玫瑰果汁','Rose pink'),text('花青素 + 氢离子 ⇌ 红色形态','Pigment + hydrogen ions ⇌ red form'),
    text('柠檬汁越酸，红色形态通常越多。','More acidic juice usually favours red pigment.'),acidEq,acidLife,'#ee184c',{},indicator),
  reaction('cabbage+soap',text('翡翠绿','Emerald green'),text('花青素 + 碱 ⇌ 绿色形态 + 水','Pigment + hydroxide ⇌ green form + water'),
    text('肥皂水偏碱，紫色转向蓝绿。','Alkaline soap shifts purple towards blue-green.'),baseEq,alkaliLife,'#12b084',{},base),
  reaction('cabbage+baking_soda',text('蓝绿墨水','Teal ink'),text('花青素 + 小苏打 ⇌ 蓝色形态 + 碳酸','Pigment + bicarbonate ⇌ blue form + carbonic acid'),
    text('小苏打是温和的碱，颜色偏蓝。','Mildly alkaline soda brings out blue.'),'HIn + HCO₃⁻ ⇌ In⁻ + H₂CO₃',alkaliLife,'#008eac',{},base),
  reaction('cabbage+limewater',text('嫩叶黄绿','Leaf green'),text('花青素 + 碱 ⇌ 黄绿形态 + 水','Pigment + hydroxide ⇌ yellow-green form + water'),
    text('碱性更强，色素还可能逐渐分解。','Strong alkali can eventually break down the pigment.'),baseEq,alkaliLife,'#b4d630',{},base),
  reaction('iron_nail+cuso4',text('铁钉穿铜衣','A copper coat'),text('铁 + 硫酸铜 → 硫酸亚铁 + 铜','Iron + copper sulfate → iron sulfate + copper'),
    text('铁把电子交给铜离子，红铜附在钉上，蓝水变浅绿。','Iron gives electrons to copper ions. Copper coats the nail and blue fades to pale green.'),
    'Fe + CuSO₄ → FeSO₄ + Cu',text('废液回收铜、钢件表面镀铜的置换底层','Copper recovery and displacement coatings on steel'),'#acd9af',{copperPlating:true},swap('Fe','Cu',1)),
  reaction('copper_wire+agno3',text('银树开花','Silver branches'),text('铜 + 硝酸银 → 硝酸铜 + 银','Copper + silver nitrate → copper nitrate + silver'),
    text('银在铜丝上结晶，溶进水里的铜离子让水变蓝。','Silver grows on the wire. Dissolved copper ions turn the liquid blue.'),
    'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag',text('摄影废液回收银、实验室的银树展示','Silver recovery from photographic waste and silver tree demonstrations'),'#53c8ff',{silverTree:true},swap('Cu','Ag',2)),
  reaction('limewater+baking_soda',text('白色小雪','Chalk snow'),text('石灰水 + 小苏打 → 碳酸钙 + 纯碱 + 水','Limewater + baking soda → calcium carbonate + sodium carbonate + water'),
    text('难溶的碳酸钙让水发白，再慢慢沉底。','Tiny chalk crystals cloud the water and settle.'),
    'Ca(OH)₂ + 2NaHCO₃ → CaCO₃↓ + Na₂CO₃ + 2H₂O',text('水壶里的水垢、石灰岩洞的钟乳石','Kettle scale and limestone stalactites'),'#f8faf7',{precipitate:true},carbonate),
  reaction('h2o2+yeast',text('大象牙膏','Elephant toothpaste'),text('双氧水 → 水 + 氧气','Hydrogen peroxide → water + oxygen'),
    text('酵母里的酶加快分解，放热又放氧。经典演示还用洗涤剂留住泡沫。','Yeast enzymes speed up decomposition, releasing heat and oxygen. The classic fountain uses detergent to trap foam.'),
    '2H₂O₂ → 2H₂O + O₂↑ (catalase)',text('细胞清除过氧化氢、科学馆的泡沫喷泉','Cells removing peroxide and science museum foam fountains'),'#ffe5ab',{bubbles:1.6,foam:1.28},peroxide),
  reaction('starch+iodine',text('蓝黑密码','Blue-black code'),text('淀粉 + 碘 ⇌ 蓝黑色复合物','Starch + iodine ⇌ blue-black complex'),
    text('淀粉螺旋容纳碘和多碘离子，颜色一下变深。','Iodine and polyiodides fit into starch helices, producing a dark colour.'),
    'I₂ + I⁻ ⇌ I₃⁻  ·  amylose + I₃⁻ ⇌ amylose·I₃⁻',text('土豆淀粉检测、面包里的淀粉检测','Starch tests on potatoes and bread'),'#10094c',{instant:true},iodine),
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
    'CH₃COOH + RCOONa ⇌ RCOOH↓ + CH₃COONa',text('酸性水里肥皂难起泡、制皂厂分离脂肪酸','Poor lather in acidic water and fatty acid recovery in soap making'),'#fff3d7',{precipitate:true},acidSoap)
]
export const quiet={title:text('安静的烧杯','A quiet beaker'),
  kidSummary:text('这两种物质在这里很安静，没有模拟出明显的化学变化，换一种试试！','No visible change is modelled for this pair. Try another combination!')}
export function findReaction(a,b) {
  return reactions.find(r=>a!==b && r.pair.includes(a) && r.pair.includes(b)) ?? quiet
}
