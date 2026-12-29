export const CHEMISTRY_ROOMS = [
  { id: 'matter', zh: '万物由什么组成', en: 'Building Blocks' },
  { id: 'color', zh: '变色魔术', en: 'Color Magic' },
  { id: 'bubbles', zh: '冒泡和气体', en: 'Bubbles & Gases' },
  { id: 'fire', zh: '火的秘密', en: 'Secrets of Fire' },
  { id: 'crystals', zh: '晶体世界', en: 'World of Crystals' },
  { id: 'daily', zh: '生活里的化学', en: 'Everyday Chemistry' },
  { id: 'glow', zh: '发光与化学史', en: 'Glow & History' },
]

const text = (zh,en) => ({zh,en})
const range = (key,label,min,max,value,unit='') => ({key,label,type:'range',min,max,value,unit})
const button = (key,label) => ({key,label,type:'button'})
const toggle = (key,label,value=true) => ({key,label,type:'toggle',value})
const select = (key,label,options) => ({key,label,type:'select',options,value:Object.keys(options)[0]})
const lab = (adultNeeded,title,steps) => ({adultNeeded,title,steps})

export const CHEMISTRY_EXHIBITS = [
  {
    id:'water_lego', room:'matter', icon:'💧',
    name:text('3D 原子乐高拼水分子','Build a water molecule'),
    tagline:text('两个小白球，一个大红球','Two white balls and a red one'),
    question:text('水分子排成直线吗？','Do the atoms in water line up?'),
    tryPrompt:text('拆开再拼上，转一转。换成二氧化碳看看。','Split and snap the pieces together. Rotate them, then try carbon dioxide.'),
    answer:text('一个氧原子牵着两个氢原子，像张开的双臂，夹角约为 104.5°。二氧化碳的三个原子却排成直线。','One oxygen holds two hydrogens like open arms at about 104.5°. The three atoms in carbon dioxide form a straight line.'),
    parentNote:text('氧上的两对孤电子影响水分子的形状。小棒表示连接，拆拼模型不代表掰开水就能分解它。','Two lone pairs on oxygen help shape water. Sticks show connections. Breaking real chemical bonds takes energy.'),
    homeLab:lab(false,text('身体摆造型','Make the angle'),text('把手肘当氧，拳头和肩膀当氢。把手臂弯成比直角稍大的角。','Use your elbow as oxygen and your fist and shoulder as hydrogen. Bend your arm a little wider than a right angle.')),
    controls:[select('molecule',text('分子','Molecule'),{H2O:text('水 H₂O','Water H₂O'),CO2:text('二氧化碳 CO₂','Carbon dioxide CO₂'),O2:text('氧气 O₂','Oxygen O₂')}),button('snap',text('拆开 / 拼合','Split / Snap'))]
  },
  {
    id:'periodic_explorer', room:'matter', icon:'⚛', historyLink:{id:'mendeleev'},
    name:text('点亮元素周期表','Light up the periodic table'),
    tagline:text('给原子数电子','Count the electrons'),
    question:text('元素的座号藏在哪里？','Where is an element’s number hidden?'),
    tryPrompt:text('从氦换到碳，再选金。数数亮点和层数。','Go from helium to carbon, then gold. Count the dots and shells.'),
    answer:text('原子核里的质子数就是原子序数。中性原子的电子也有这么多，所以氦有两个亮点，碳有六个。','The number of protons in the nucleus is the atomic number. A neutral atom has just as many electrons, so helium gets two dots and carbon gets six.'),
    parentNote:text('门捷列夫按性质的周期变化为未知元素留了空位。今天按原子序数排序。圆环只示意电子层，颜色和速度用来区分元素。','Mendeleev used repeating properties to leave gaps for unknown elements. Today we order by atomic number. Rings represent shells. Colours and speeds are visual cues.'),
    homeLab:lab(false,text('元素排队','Number parade'),text('给六张纸写上元素符号和座号，打乱再从小到大排列。','Copy the six symbols and numbers onto cards. Shuffle and sort them by number.')),
    controls:[select('element',text('元素','Element'),{He:text('2 氦 He','2 Helium He'),C:text('6 碳 C','6 Carbon C'),O:text('8 氧 O','8 Oxygen O'),Na:text('11 钠 Na','11 Sodium Na'),Fe:text('26 铁 Fe','26 Iron Fe'),Au:text('79 金 Au','79 Gold Au')})]
  },
  {
    id:'states_molecules', room:'matter', icon:'🧊',
    name:text('冰、水、水蒸气的分子舞','Ice, water and steam'),
    tagline:text('换舞步，还是水','Same water, new moves'),
    question:text('冰里的分子睡着了吗？','Are molecules asleep in ice?'),
    tryPrompt:text('从 −20°C 慢慢升温，在 0°C 和 100°C 附近停一停。','Warm up from −20°C. Pause around 0°C and 100°C.'),
    answer:text('冰里的水分子在固定位置附近抖动。融化后它们滑过彼此，变成气体后就能跑得很远。','In ice the molecules jiggle in place. Once melted they slide past each other. As a gas they travel much farther apart.'),
    parentNote:text('按标准大气压简化展示，省略相变时两相共存的过程。水在沸点以下也能蒸发。','This model assumes normal atmospheric pressure and skips the time when two phases coexist. Water evaporates below boiling too.'),
    homeLab:lab(true,text('消失的冰角','Vanishing corners'),text('和大人把冰块放在盘子里，每隔几分钟画下轮廓。','With an adult, set an ice cube on a plate. Sketch its outline every few minutes.')),
    controls:[range('temperature',text('温度','Temperature'),-20,120,-10,'°C')]
  },
  {
    id:'cabbage_ph', room:'color', icon:'🥬',
    name:text('紫甘蓝汁变色魔术','Cabbage colour magic'),
    tagline:text('用颜色读酸碱','Read acidity in colour'),
    question:text('同一种菜汁能变出几种颜色？','How many colours can one juice make?'),
    tryPrompt:text('看中杯，试试柠檬汁约 2、纯水约 7、小苏打水约 8，再推到 12。','Watch the middle cup. Try lemon juice near 2, pure water near 7 and baking soda solution near 8. Then try 12.'),
    answer:text('紫甘蓝里的花青素会随酸碱度变色。酸里偏红，中性时偏紫，碱性增强时会转蓝、转绿。','Cabbage pigments called anthocyanins turn reddish in acid and purple near neutral. As the solution grows more basic they shift through blue towards green.'),
    parentNote:text('两侧是颜色参照。色素结构随 pH 改变，吸收的光也改变。颜色是近似的，小苏打水达不到强碱端。','The side cups are references. Changes in pigment structure affect light absorption. Colours are approximate. Baking soda is only mildly basic.'),
    homeLab:lab(true,text('柠檬画','Lemon art'),text('和大人用冷水揉出紫甘蓝汁涂在纸上，点上柠檬汁，观察斑点。','With an adult, squeeze cabbage in cold water. Paint the juice on paper and dab with lemon juice. Look for spots.')),
    controls:[range('ph',text('酸碱度 pH','Acidity pH'),2,12,7)]
  },
  {
    id:'iodine_starch', room:'color', icon:'🥔',
    name:text('碘酒碰到土豆变深蓝','Iodine meets potato'),
    tagline:text('追踪看不见的淀粉','Track down starch'),
    question:text('是谁让棕色的液滴变蓝？','What turns a brown drop blue?'),
    tryPrompt:text('滴一滴，再关闭淀粉，比较两次的斑点。','Add a drop. Switch off starch and compare the spots.'),
    answer:text('土豆里有淀粉。碘溶液中的一些粒子钻进淀粉的螺旋，形成深蓝色的组合。没有淀粉，斑点仍是棕色。','Potatoes contain starch. Particles in iodine solution fit inside starch coils and form a deep blue complex. Without starch the spot stays brown.'),
    parentNote:text('直链淀粉与多碘离子形成有色复合物。关闭开关代表无淀粉的对照样品。沾过碘酒的食物不能吃。','Amylose and polyiodide form the coloured complex. Switching off starch models a control sample. Never eat food treated with iodine.'),
    homeLab:lab(true,text('找淀粉','Starch hunt'),text('和大人翻看食品配料表，找找哪些写着淀粉。不用碘酒。','Read ingredient lists together. Which ones mention starch? Leave the iodine on the shelf.')),
    controls:[button('drop',text('滴碘酒','Add iodine')),toggle('starch',text('有淀粉','Starch present'))]
  },
  {
    id:'flame_test', room:'color', icon:'🎆', historyLink:{id:'gunpowder'},
    name:text('烟花为什么五颜六色','Firework colours'),
    tagline:text('金属盐的光指纹','Light fingerprints'),
    question:text('同一个火焰怎么换颜色？','How can one flame change colour?'),
    tryPrompt:text('轮流选钠、铜、锶、钾，看看火星的颜色。','Try sodium, copper, strontium and potassium. Watch the sparks.'),
    answer:text('火焰把能量交给盐里的粒子。粒子放出能量时会发光。不同粒子发出的光不同，钠的黄光特别亮。','The flame gives energy to particles in the salts. They emit light as they lose energy. Different particles give different colours. Sodium shines bright yellow.'),
    parentNote:text('电子在能级之间跃迁会发出特定波长的光。铜盐的焰色会随化合物和温度变化。','Electron transitions produce specific wavelengths. Copper flame colours depend on the compound and temperature.'),
    homeLab:lab(true,text('纸上烟花','Paper fireworks'),text('和大人用四种彩笔画烟花，标上元素符号。不要点火。','With an adult, draw fireworks in four colours and label the symbols. Keep flames out of this activity.')),
    controls:[select('salt',text('金属盐','Metal salt'),{Na:text('钠 · 黄','Na · Yellow'),Cu:text('铜 · 绿','Cu · Green'),Sr:text('锶 · 红','Sr · Red'),K:text('钾 · 紫','K · Lilac')})]
  },
  {
    id:'soda_volcano', room:'bubbles', icon:'🌋',
    name:text('小苏打加醋做火山','Baking soda volcano'),
    tagline:text('气泡把泡沫顶上山','Bubbles lift the foam'),
    question:text('火山里的气体从哪儿来？','Where does the gas come from?'),
    tryPrompt:text('用少量醋喷发一次，加量再试。','Erupt with a little vinegar. Try again with more.'),
    answer:text('醋里的酸和小苏打反应，生成二氧化碳。新生的小气泡挤在一起，把液体推过火山口。','Acid in vinegar reacts with baking soda to make carbon dioxide. The new bubbles crowd together and push liquid over the rim.'),
    parentNote:text('假设小苏打足够多。现实中只要一种原料耗尽，继续加另一种也不会多产气。','The model assumes spare baking soda. Once either ingredient runs out, extra amounts of the other cannot make more gas.'),
    homeLab:lab(true,text('盘里的小火山','Saucer fizz'),text('和大人在敞开的浅盘里放一小撮小苏打，滴几滴食醋。脸离远些，别密封。','With an adult, put a pinch of baking soda on an open saucer. Add drops of kitchen vinegar. Keep faces back and never seal it.')),
    controls:[range('vinegar',text('醋量','Vinegar'),0,100,60,'%'),button('erupt',text('喷发','Erupt'))]
  },
  {
    id:'elephant_toothpaste', room:'bubbles', icon:'🐘',
    name:text('冲天的大象牙膏','Elephant toothpaste'),
    tagline:text('把氧气装进泡泡','Trap oxygen in bubbles'),
    question:text('一小瓶液体怎么挤出这么多泡沫？','How can one small flask make so much foam?'),
    tryPrompt:text('加入酵母，调快速度，看看泡沫柱。','Add yeast and turn up the speed. Watch the column grow.'),
    answer:text('酵母里的酶让过氧化氢更快分解成水和氧气。洗涤剂把氧气包成一大串泡泡。','An enzyme in yeast speeds up the breakdown of hydrogen peroxide into water and oxygen. Detergent traps the oxygen in bubbles.'),
    parentNote:text('过氧化氢酶是催化剂。反应放热，泡沫可能含残余过氧化氢。白雾示意放热，泡沫不能碰或用来刷牙。','Catalase is the catalyst. Mist represents released heat. Foam may contain peroxide. Keep hands away and never brush with it.'),
    homeLab:lab(true,text('空气泡沫','Air foam'),text('和大人用打蛋器搅动一盆稀肥皂水，看空气被裹进去。只用肥皂和水。','With an adult, whisk dilute soapy water in a bowl to trap air. Use only soap and water.')),
    controls:[button('yeast',text('加入酵母','Add yeast')),range('speed',text('起泡速度','Foam speed'),10,100,55,'%')]
  },
  {
    id:'coke_mentos', room:'bubbles', icon:'🥤',
    name:text('可乐加曼妥思喷泉','Cola and Mentos fountain'),
    tagline:text('唤醒溶在饮料里的气体','Release the gas already inside'),
    question:text('糖果造出了新气体吗？','Did the sweets make new gas?'),
    tryPrompt:text('投下薄荷糖，盯住瓶口。想想和火山有什么不同。','Drop the mints. Watch the neck. How does this differ from the volcano?'),
    answer:text('这是物理成核现象，不是化学反应！糖果表面的小坑让可乐里已有的二氧化碳迅速聚成气泡，带着饮料冲出来。','This is physical nucleation, not a chemical reaction! Tiny pits on the mints let carbon dioxide already dissolved in cola form bubbles fast and carry the drink out.'),
    parentNote:text('大量成核点同时帮助气泡长大。对比小苏打火山，那里才有酸和碳酸氢盐反应生成新气体。','Many nucleation sites let bubbles grow at once. Compare the volcano, where acid reacts with bicarbonate to produce new gas.'),
    homeLab:lab(true,text('找气泡起点','Bubble detectives'),text('和大人把气泡水倒进透明塑料杯，观察杯壁哪些地方反复冒泡。不投糖，不盖盖。','With an adult, pour sparkling water into a clear plastic cup. Find spots that keep making bubbles. Leave it open and skip the sweets.')),
    controls:[button('drop',text('投下曼妥思','Drop Mentos'))]
  },
  {
    id:'fire_triangle', room:'fire', icon:'🔥', historyLink:{id:'lavoisier'},
    name:text('燃烧需要哪三样东西','The fire triangle'),
    tagline:text('少一项会怎样？','Take one away'),
    question:text('只给木头和空气就能烧起来吗？','Are wood and air enough to start a fire?'),
    tryPrompt:text('每次关掉一项，再恢复三项。观察火星。','Switch off one at a time. Restore all three and watch the embers.'),
    answer:text('木头提供燃料，空气提供氧气，还得足够热。拿走其中任何一样，这里的火就灭了。','Wood supplies fuel and air supplies oxygen. It must also be hot enough. Take away any one and this fire goes out.'),
    parentNote:text('燃烧释放的热能让反应持续。恢复热量开关表示重新点燃。罩子表示阻断氧气供应。','Released heat can sustain combustion. Restoring heat models ignition. The dome represents cutting off the oxygen supply.'),
    homeLab:lab(true,text('三张条件卡','Three cards'),text('和大人画木头、空气和热量三张卡，抽走一张，说说少了什么。只用纸笔。','Draw wood, air and heat with an adult. Hide a card and name what is missing. Use paper and pencils only.')),
    controls:[toggle('fuel',text('燃料','Fuel')),toggle('oxygen',text('氧气','Oxygen')),toggle('heat',text('热量','Heat'))]
  },
  {
    id:'candle_jar', room:'fire', icon:'🕯️', historyLink:{id:'lavoisier'},
    name:text('罩住蜡烛为什么会灭','Candle under glass'),
    tagline:text('留意罩里的水面','Look inside the rim'),
    question:text('火灭时氧气用光了吗？','Is all the oxygen gone when the flame dies?'),
    tryPrompt:text('把罩子降到底，等几秒，再观察水面。','Lower the jar fully. Wait a few seconds and watch the water.'),
    answer:text('罩子挡住了新鲜空气。氧气越来越少，剩下的已经不够维持燃烧，火就灭了。','The jar blocks fresh air. As oxygen levels fall, the flame goes out while some oxygen still remains.'),
    parentNote:text('气体冷却和水蒸气凝结等都会降低罩内气压，外界气压把水推入。水位变化不能直接量出氧气比例。抬罩后模型自动重燃。','Cooling and condensation help lower pressure inside. Outside pressure pushes water in. The rise cannot measure oxygen fraction directly. Lifting resets the candle.'),
    homeLab:lab(true,text('纸上预测','Sketch a prediction'),text('和大人画两只大小不同的罩子，猜哪只里面的火能坚持更久。不要点蜡烛。','Draw two different jar sizes with an adult. Predict which flame would last longer. Keep the candles unlit.')),
    controls:[range('jarHeight',text('罩子高度','Jar height'),0,100,100,'%')]
  },
  {
    id:'salt_crystal', room:'crystals', icon:'🧂',
    name:text('自己种出立方体盐晶体','Grow a salt cube'),
    tagline:text('一层一层搭方块','Build layer by layer'),
    question:text('小盐粒为什么常有方方的角？','Why do salt grains often have square corners?'),
    tryPrompt:text('从第 1 天走到第 7 天，转动看看细线。','Go from day 1 to day 7. Rotate to inspect the string.'),
    answer:text('水慢慢蒸发，钠离子和氯离子轮流排进整齐的队伍。这个队伍向三个方向重复，常长成立方体。','As water evaporates, sodium and chloride ions take alternating places. The pattern repeats in three directions and often grows into a cube.'),
    parentNote:text('溶液过饱和时，晶核可以长大。天数是示意，温度、杂质和蒸发速度都会影响晶形。','A seed can grow in supersaturated solution. Days are illustrative. Temperature, impurities and evaporation rate affect the shape.'),
    homeLab:lab(true,text('盐水印记','Salt prints'),text('和大人把浓盐水滴在深色盘子上，放到水干，用放大镜找直角。','With an adult, leave drops of strong salt water on a dark plate. Once dry, use a magnifier to find right angles.')),
    controls:[range('days',text('天数','Day'),1,7,1)]
  },
  {
    id:'snowflake_hex', room:'crystals', icon:'❄️',
    name:text('雪花为什么都是六个角','Six sides of snow'),
    tagline:text('找一找六重对称','Spot sixfold symmetry'),
    question:text('雪花的枝条为什么常隔着 60°？','Why are snowflake branches often 60° apart?'),
    tryPrompt:text('让雪花长大，点亮六个枝尖。','Grow the flake and pulse all six tips.'),
    answer:text('普通冰晶里的水分子能排成六角环。雪晶常沿六个方向生长，有些像星星，有些像小六角片。','Water molecules form six-sided rings in ordinary ice. Snow crystals often grow in six directions. Some look like stars and others like tiny plates.'),
    parentNote:text('温度和湿度影响分枝。六条臂一起穿过相似的空气，所以常相像，但真雪花很少完全对称。','Temperature and humidity shape branching. Arms share similar air as they fall, but real flakes are rarely perfectly symmetric.'),
    homeLab:lab(false,text('六点钟面','Clock dots'),text('在纸上画钟面，连起所有偶数时刻，再从中心向这六点画枝条。','Draw a clock. Join the even hours and add branches from the centre to those six points.')),
    controls:[range('growth',text('生长','Growth'),0,100,65,'%'),button('pulse',text('对称闪光','Pulse symmetry'))]
  },
  {
    id:'diamond_graphite', room:'crystals', icon:'💎',
    name:text('钻石和铅笔芯都是碳','Diamond and pencil lead'),
    tagline:text('同一种原子，两种排法','One atom, two patterns'),
    question:text('为什么铅笔能留下黑印，钻石却很硬？','Why can a pencil leave a mark while diamond is so hard?'),
    tryPrompt:text('切换结构。从侧面看，哪些层在滑动？','Switch structures. Look from the side. Which layers slide?'),
    answer:text('钻石里每个碳和四个邻居牢牢连成立体网。石墨里的碳每个连三个邻居，组成容易相互滑动的薄层。','In diamond each carbon bonds to four neighbours in a rigid network. In graphite each bonds to three in sheets that can slide past each other.'),
    parentNote:text('它们是碳的同素异形体。模型只截取一小块。铅笔芯常含石墨和黏土，写字时薄片留在纸上。','These are allotropes of carbon. Only fragments are shown. Pencil cores often mix graphite with clay and leave flakes on paper.'),
    homeLab:lab(false,text('石墨转印','Transfer a mark'),text('用铅笔涂黑一小块纸，折起来按一按，展开看看另一面。','Shade a patch with a pencil. Fold the paper over it, rub and unfold to find the copy.')),
    controls:[select('mode',text('结构','Structure'),{diamond:text('钻石立体网','Diamond cage'),graphite:text('石墨薄层','Graphite sheets')})]
  },
  {
    id:'iron_rust', room:'daily', icon:'🔩',
    name:text('铁钉为什么会生锈','Why iron rusts'),
    tagline:text('三根铁钉赛跑','A three-nail race'),
    question:text('哪根铁钉最先穿上棕色外衣？','Which nail gets a brown coat first?'),
    tryPrompt:text('从左到右是干燥、水、盐水。把时间推到第 14 天。','Left to right are dry air, water and salt water. Advance to day 14.'),
    answer:text('铁遇到水和氧气会慢慢生锈。盐水里电荷更容易移动，生锈通常更快。干燥的铁钉还能闪闪发亮。','Iron slowly rusts with water and oxygen. Salt water lets charge move more easily and usually speeds rusting. The dry nail stays shiny.'),
    parentNote:text('铁锈含多种铁的氧化物和氧羟化物。假设两杯水都有溶解氧，时间仅用于比较。','Rust contains iron oxides and oxyhydroxides. Both liquids contain dissolved oxygen here. The timeline illustrates relative rates.'),
    homeLab:lab(true,text('找锈迹','Rust walk'),text('和大人在户外找栏杆上的锈斑。比较掉漆处和完好的地方，只看不摸。','With an adult, look for rust on railings. Compare chipped and intact paint without touching.')),
    controls:[range('days',text('天数','Day'),0,14,0)]
  },
  {
    id:'soap_oil', room:'daily', icon:'🫧',
    name:text('肥皂为什么能洗掉油污','How soap lifts oil'),
    tagline:text('找出亲水头和亲油尾','Heads love water, tails love oil'),
    question:text('肥皂分子的哪一头钻进油里？','Which end of soap dives into oil?'),
    tryPrompt:text('加满肥皂再搅拌，追踪黄色的小尾巴。','Turn up the soap and stir. Follow the yellow tails.'),
    answer:text('黄色尾巴喜欢油，蓝色脑袋喜欢水。搅拌把油打散，肥皂分子围住小油滴，让水容易把它们带走。','Yellow tails seek oil and blue heads seek water. Stirring breaks oil into drops. Soap surrounds them so water can carry them away.'),
    parentNote:text('模型放大了表面活性剂。乳化油滴和包入少量油的胶束大小不同，亲水头都朝外。','Surfactants are enlarged here. Emulsified droplets and micelles holding small amounts of oil differ in size. Both face their water-loving heads out.'),
    homeLab:lab(true,text('摇散油滴','Scatter oil'),text('和大人在两杯水里各加一滴食用油。一杯加少量洗洁精，同时搅拌，比较油滴。','With an adult, put a drop of cooking oil in each of two cups of water. Add dish soap to one. Stir both and compare.')),
    controls:[range('soapAmount',text('肥皂量','Soap'),0,100,40,'%'),button('stir',text('搅拌','Stir'))]
  },
  {
    id:'glow_stick', room:'glow', icon:'✨',
    name:text('不用电也能亮的荧光棒','Glow without batteries'),
    tagline:text('把化学能变成光','Turn chemical energy into light'),
    question:text('为什么折一下就亮了？','Why does snapping start the glow?'),
    tryPrompt:text('折亮模型，换三种颜色。关闭开关可换新棒。','Snap the model and try three colours. Switch off for a fresh stick.'),
    answer:text('里面的小管破开，两种液体混合并反应。染料得到能量，再把能量以光的形式放出来。','An inner vial breaks and two liquids mix and react. A dye takes up energy and releases it as light.'),
    parentNote:text('这叫化学发光。染料影响颜色。真实荧光棒无法复原，里面可能有碎玻璃和刺激性液体，切勿拆开。','This is chemiluminescence. The dye sets the colour. Real sticks cannot reset. Never open one as it may contain glass shards and irritating liquid.'),
    homeLab:lab(true,text('亮度日记','Glow diary'),text('和大人观察一根已经发光、外壳完好的荧光棒，每隔一会儿记录亮度。不要剪开。','With an adult, observe an intact stick already glowing. Record how its brightness changes. Never cut it open.')),
    controls:[toggle('snap',text('折断并摇匀','Snap & shake'),false),select('color',text('颜色','Colour'),{green:text('绿','Green'),cyan:text('青','Cyan'),pink:text('粉','Pink')})]
  },
  {
    id:'radium_curie', room:'glow', icon:'🔬', historyLink:{id:'curie'},
    name:text('居里夫人与会发光的神秘元素','Marie Curie and the glowing element'),
    tagline:text('在暗处寻找微光','Find a faint glow'),
    question:text('调暗房间，样品就放出更多辐射吗？','Does dimming the room increase radiation?'),
    tryPrompt:text('慢慢关灯，比较小瓶和桌面的亮度。','Dim the room slowly. Compare the vial with the desk.'),
    answer:text('灯暗了，微光就更显眼。镭发出的辐射能让周围物质发光。关灯不会让镭放出更多辐射。','Faint light stands out in darkness. Radiation from radium can make surrounding matter glow. Turning off the lights does not increase the radiation.'),
    parentNote:text('居里夫妇发现了镭。模型用夸张的蓝绿色表现辐射发光。不能靠亮光判断放射性，切勿接触放射源。','Marie and Pierre Curie discovered radium. The blue-green glow exaggerates radioluminescence. Light cannot tell us whether something is radioactive. Stay away from radioactive sources.'),
    homeLab:lab(true,text('明暗对比','Contrast test'),text('和大人观察屏幕上的同一个亮点，调暗台灯再看。只改变背景光。','With an adult, observe one bright dot on a screen. Dim the desk lamp and look again. Change only the room lighting.')),
    controls:[range('roomDarkness',text('房间暗度','Darkness'),0,100,30,'%')]
  }
]
