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
  },
  {
    id:'fire_extinguisher', room:'fire', icon:'🧯', historyLink:{id:'fire_cooking',zh:'人类用火',en:'Taming fire'},
    name:text('灭火大作战','Putting out fire'),
    tagline:text('火苗少了谁都不行','Three things a flame needs'),
    question:text('只拿走一样东西，火就会灭吗？','Can you put out a fire by taking just one thing away?'),
    tryPrompt:text('在屏幕上试三种办法。每次先把力度拉回零。','Try all three ways on screen. Start at zero each time.'),
    answer:text('木柴是燃料，火还需要热和氧气。移走木柴、用水降温，或用二氧化碳挤开氧气，少了其中一样，火苗就灭了。','Wood is fuel. A fire also needs heat and oxygen. Take away the wood, cool it with water or push oxygen away with CO₂. Lose any one and the flame goes out.'),
    parentNote:text('只在模型里尝试。电器起火或油锅起火绝不能泼水。遇到火灾，孩子要赶快撤离，到安全处求助。','Keep this on screen. Never use water on electrical or grease fires. Children should get out and call for help from a safe place.'),
    homeLab:lab(false,text('火苗三角形','Fire triangle'),text('用三支彩笔摆个三角形。拿掉任意一支，三角形还在吗？','Make a triangle with three crayons. Take any one away. Is it still a triangle?')),
    controls:[select('method',text('灭火方法','Method'),{co2:text('二氧化碳毯','CO₂ blanket'),water:text('泼水降温','Cool with water'),fuel:text('移走木柴','Remove wood')}),range('spray',text('灭火力度','Action'),0,100,0,'%')]
  },
  {
    id:'apple_browning', room:'daily', icon:'🍎',
    name:text('切开的苹果为什么变黄','Why cut apples turn brown'),
    tagline:text('半个苹果穿上柠檬外衣','A lemon coat for half an apple'),
    question:text('同一个苹果，哪一半先变色？','Which half of the same apple will change colour first?'),
    tryPrompt:text('把时间拨到一小时，再关掉右边的柠檬保护。','Skip ahead an hour. Then turn off the lemon shield on the right.'),
    answer:text('苹果切开后，空气里的氧气碰到了果肉。果肉里的酶帮氧气和一些物质发生反应，慢慢生出棕色。柠檬汁能让变色慢下来。','Cutting lets oxygen in the air reach the apple flesh. Tiny helpers called enzymes help oxygen react with things in the apple. Brown colours form. Lemon juice slows the change.'),
    parentNote:text('这种变化叫酶促褐变。酸性环境降低酶的活性，维生素 C 也能延缓氧化变色。模型放大了保护效果。','Acidity slows the browning enzyme. Vitamin C also delays browning by reversing early oxidation steps. The model exaggerates the protection.'),
    homeLab:lab(true,text('苹果计时赛','Apple race'),text('请大人切两片苹果，给一片抹上柠檬汁。半小时后比较颜色。','Ask an adult to cut two apple slices. Dab lemon juice on one. Compare them after half an hour.')),
    controls:[range('minutes',text('放置时间','Time'),0,60,0,'min'),toggle('lemon',text('涂柠檬汁保护','Lemon juice shield'),true)]
  },
  {
    id:'yeast_balloon', room:'bubbles', icon:'🎈',
    name:text('面包发酵：酵母吹气球','Yeast blows up a balloon'),
    tagline:text('面包里的小气孔从哪来','The secret of holes in bread'),
    question:text('谁在瓶子里吹气球？','Who is blowing up the balloon inside the bottle?'),
    tryPrompt:text('糖量不变，试试 5°C、35°C 和 60°C。哪次气泡最多？','Keep the sugar the same. Try 5°C, 35°C and 60°C. When do you see the most bubbles?'),
    answer:text('酵母是活的小生物。它吃糖，放出二氧化碳。气体撑起气球，也能在面团里鼓起小泡，让面包又松又软。','Yeast is alive! It feeds on sugar and releases carbon dioxide. The gas fills the balloon. In dough it makes little pockets that give bread its fluff.'),
    parentNote:text('模型比较不同瓶子。约 30–40°C 时面包酵母很活跃，冷时变慢，超过 55°C 持续受热会失活。糖量只示意适量加糖的范围。','Compare separate bottles. Baker’s yeast works well around 30–40°C. Cold slows it down and sustained heat above 55°C can kill it. The slider covers modest sugar amounts.'),
    homeLab:lab(false,text('面包找洞洞','Bubble hunt'),text('看看一片面包的切面，找出最大的气孔，画下它的形状。','Look at a slice of bread. Find the biggest air pocket and draw its shape.')),
    controls:[range('sugar',text('加糖量','Sugar'),0,100,60,'%'),range('warmth',text('水温','Water warmth'),5,65,35,'°C')]
  },
  {
    id:'firefly_glow', room:'glow', icon:'✨',
    name:text('萤火虫的冷光魔法','Firefly cold light'),
    tagline:text('一盏会眨眼的小灯','A tiny blinking lantern'),
    question:text('萤火虫的肚子会烫吗？','Does a firefly get a hot tummy?'),
    tryPrompt:text('先让小灯闪得快一些，再把氧气调到零。','Speed up the flashes. Then turn the oxygen down to zero.'),
    answer:text('萤火虫肚子里的荧光素，在荧光素酶的帮助下和氧气反应，发出黄绿色的光。发光时产生的热很少，所以叫冷光。','Inside the firefly, a helper called luciferase helps luciferin react with oxygen. Out comes yellow-green light with very little heat. We call it cold light.'),
    parentNote:text('这种生物发光还需要细胞提供 ATP。两个滑块把亮度和节奏分开演示，真实的闪光由神经等调节。','This bioluminescence also needs ATP from cells. The model separates brightness and rhythm. Nerves help control real flashes.'),
    homeLab:lab(false,text('闪光暗号','Flash code'),text('张开手表示亮，握拳表示暗。试着跟上屏幕里的闪光。','Open your hand for light and close it for dark. Can you match the flashes on screen?')),
    controls:[range('oxygen',text('氧气开关','Oxygen pulse'),0,100,75,'%'),range('tempo',text('闪烁节奏','Flash rhythm'),20,100,55,'%')]
  },
  {
    id:'black_powder', room:'glow', icon:'🎆', historyLink:{id:'gunpowder',zh:'中国火药',en:'Chinese gunpowder'},
    name:text('中国火药：炼丹房的发现','Chinese black powder'),
    tagline:text('古代炼丹房里的意外发现','A surprise for ancient alchemists'),
    question:text('烟花为什么能冲上天？','What pushes a firework rocket into the sky?'),
    tryPrompt:text('点一下屏幕上的火花键，看金色亮点怎样散开。','Tap Spark on screen. Watch the golden dots fan out.'),
    answer:text('中国古代的炼丹家发现了火药的奥秘。火药燃烧时会冒出明亮的火花，热气飞快地膨胀。气体向下喷，就能把烟花火箭往上推。','Alchemists in ancient China discovered black powder. As it burns, sparks shine and hot gases expand fast. Gas rushing down pushes a firework rocket up.'),
    parentNote:text('黑火药中，木炭是燃料，硫黄有助于点燃，硝石（硝酸钾）提供氧。动画只示意现象，滑块不表示配方。切勿尝试制作或点燃。','Charcoal is a fuel, sulfur helps ignition and saltpeter (potassium nitrate) supplies oxygen. The slider illustrates the effect only. Never try to make or ignite black powder.'),
    homeLab:lab(false,text('纸上烟花','Paper fireworks'),text('用彩笔画出屏幕上火花走过的弧线。绝不要混合粉末或玩火！','Draw the paths of the sparks on paper with crayons. Never mix powders or play with fire!')),
    controls:[range('mix',text('三种原料混合','Mix ingredients'),0,100,70,'%'),button('spark',text('点亮火花','Spark!'))]
  },
  {
    id:'lavoisier_oxygen', room:'glow', icon:'⚖️', historyLink:{id:'lavoisier',zh:'拉瓦锡与近代化学',en:'Lavoisier & modern chemistry'},
    name:text('拉瓦锡：燃烧抓住了氧气','Lavoisier & oxygen'),
    tagline:text('水面升高，天平呢','The water rises. What about the scales?'),
    question:text('氧气小点去哪儿了？','Where did the oxygen dots go?'),
    tryPrompt:text('慢慢加热，跟着亮点看。拉到头，等天平停稳。','Turn up the heat slowly. Follow the dots. At the end, wait for the scales to settle.'),
    answer:text('热金属抓住了空气里的氧气，变成金属氧化物。罩里的气体少了，冷却后水面升高。把密闭容器里的一切一起称，还是一样重！','Hot metal catches oxygen from the air and forms a metal oxide. With less gas inside, water rises as the jar cools. Weigh everything in the sealed container together and it weighs just as much!'),
    parentNote:text('左边是水封罩，氧气约占空气体积的五分之一，水位示意冷却后的变化。右边另演示密闭系统的质量守恒。天平晃动只为提示反应。','The water seal on the left shows the result after cooling. Oxygen makes up about a fifth of air by volume. The separate sealed system on the right shows conservation of mass. The wobble just signals a reaction.'),
    homeLab:lab(false,text('书包里的搬家','Bag shuffle'),text('在拉好拉链的笔袋里摇动铅笔。铅笔换了位置，笔袋会变轻吗？','Gently shake a zipped pencil case. The pencils move. Does the whole case get lighter?')),
    controls:[range('heat',text('加热反应','Heat reaction'),0,100,0,'%')]
  },
  {
    id:'mendeleev_table', room:'matter', icon:'🧩', historyLink:{id:'mendeleev',zh:'门捷列夫与元素周期表',en:'Mendeleev’s periodic table'},
    name:text('门捷列夫的神奇预言','Mendeleev’s missing tiles'),
    tagline:text('空格里藏着线索','A gap can be a clue'),
    question:text('没见过的元素，也能猜出它的样子吗？','Can you describe an element nobody has found yet?'),
    tryPrompt:text('找找发光的空格。把镓送进去，再退回起点，换锗试试。','Spot the glowing gap. Slide gallium in, slide it back out and try germanium.'),
    answer:text('门捷列夫给元素排队，发现相似的性质会一再出现。他给还没找到的元素留了空格，连原子有多重、元素有什么本领都猜得很准！','Mendeleev lined up elements and saw their traits repeat. He left gaps for missing elements. He even predicted how heavy their atoms would be and what the elements could do!'),
    parentNote:text('镓的熔点约为 30°C，掌心的温度就可能让它熔化。锗是半导体。小拼图只演示找规律，格子位置经过简化。','Gallium melts near 30°C, so a warm palm could melt it. Germanium is a semiconductor. The puzzle simplifies the layout to show how patterns help.'),
    homeLab:lab(false,text('藏起一种颜色','Hide a colour'),text('画两排红、黄、蓝圆点。遮住一个，请家人猜它的颜色。','Draw two rows of red, yellow and blue dots. Cover one and ask someone to guess its colour.')),
    controls:[select('element',text('预言元素','Predicted tile'),{ga:text('镓 (Ga) · 掌心融化','Gallium (Ga)'),ge:text('锗 (Ge) · 半导体','Germanium (Ge)')}),range('snap',text('放入空位','Snap into place'),0,100,0,'%')]
  },
  {
    id:'sugar_dissolve', room:'matter', icon:'🍬',
    name:text('糖去哪了？溶解的秘密','Where did the sugar go?'),
    tagline:text('看不见的甜','Invisible sweetness'),
    question:text('方糖看不见了，杯子变轻了吗？','When the cube disappears, does the cup get lighter?'),
    tryPrompt:text('把搅拌拉到头，再慢慢升高水温。白点跑到了哪里？','Stir all the way, then warm the water slowly. Where do the white dots go?'),
    answer:text('水分子围住糖分子，把它们带到水里各个角落。糖分子小得看不见，可水还是甜的。只要没有洒掉或蒸发，总重量就不变。','Water molecules surround tiny sugar molecules and carry them all through the water. They are too small to see, but the water tastes sweet. If nothing spills or evaporates, the total weight stays the same.'),
    parentNote:text('白点把分子放大了。模型比较相同时间内溶解的快慢，冷水里剩下的糖也能继续溶解。','Dots magnify molecules. We compare how much dissolves in the same time. The sugar left in cold water can keep dissolving.'),
    homeLab:lab(true,text('追踪糖粒','Track the grains'),text('和大人往一杯常温水里放一小勺糖，轻轻搅拌，看杯底的糖粒变小。','With an adult, add a teaspoon of sugar to room-temperature water. Stir gently and watch the grains shrink.')),
    controls:[range('stir',text('搅拌溶解','Stir'),0,100,0,'%'),range('temp',text('水温','Water temp'),10,80,40,'°C')]
  },
  {
    id:'density_rainbow', room:'color', icon:'🌈',
    name:text('密度彩虹塔','Density rainbow tower'),
    tagline:text('一座有五层的彩色小楼','Five colourful floors'),
    question:text('葡萄和软木塞会停在同一层吗？','Will a grape and a cork stop on the same floor?'),
    tryPrompt:text('等颜色分清，一件件换小物。谁能一路沉到底？','Let the colours clear. Try each object. Which one goes all the way down?'),
    answer:text('同样满的一杯，越重，密度就越大。这里从下往上是蜂蜜、洗洁精、水、油和酒精。小物遇到比自己密度大的液体就能浮住，螺母却一路沉到底。','For equal cups, the heavier liquid is denser. From bottom to top we have honey, dish soap, water, oil and alcohol. A denser liquid can hold an object up. The metal nut sinks through them all.'),
    parentNote:text('模型选定了各物体的平均密度。空心积木里的空气会影响浮沉。有些液体会互溶，轻放形成的分层只能维持一段时间。','The model assumes particular average densities. Air trapped in a brick affects floating. Some liquids mix over time, so carefully poured layers can be temporary.'),
    homeLab:lab(true,text('两层小塔','Two floors'),text('和大人往一杯水里滴几滴食用油，看看哪一层在上面。只用水和食用油。','With an adult, add a few drops of cooking oil to water. Which layer is on top? Use only water and cooking oil.')),
    controls:[select('object',text('投入小物','Drop object'),{grape:text('葡萄','Grape'),lego:text('乐高积木','Plastic brick'),cork:text('软木塞','Cork'),bolt:text('小螺母','Metal nut')}),range('settle',text('静置分层','Layer clarity'),0,100,100,'%')]
  },
  {
    id:'lemon_battery', room:'daily', icon:'🍋',
    name:text('柠檬发电站','Lemon battery'),
    tagline:text('酸酸的果汁，亮亮的小灯','Sour juice, bright light'),
    question:text('多接几个柠檬，小灯会怎样？','What happens to the light when you add more lemons?'),
    tryPrompt:text('从一个加到四个。沿着铜线追一追黄色小点。','Go from one lemon to four. Follow the yellow dots along the wires.'),
    answer:text('锌片放出电子，电子沿着导线跑向铜片。酸酸的柠檬汁里有会移动的带电小粒子，帮电流绕一圈。柠檬电池串起来，电压加起来，模型里的灯更亮了！','Zinc gives up electrons. They travel through the wire towards copper. Charged bits move in the sour juice to complete the circuit. Link the lemon cells in a row and their voltages add up. Our model light gets brighter!'),
    parentNote:text('含柠檬酸的果汁是电解质。锌被氧化，铜表面发生还原反应。真实电池的内阻和 LED 的开启电压会影响能否点亮。','Juice containing citric acid is the electrolyte. Zinc oxidises and reduction occurs at the copper surface. Internal resistance and the LED voltage threshold can keep a real LED dark.'),
    homeLab:lab(false,text('手指走电路','Trace the circuit'),text('在纸上画两个柠檬和一盏灯，用线连成圈。用手指沿线走一圈。','Draw two lemons and a light. Join them in a loop and trace it with your finger.')),
    controls:[range('lemons',text('串联柠檬数','Lemons in series'),1,4,2,'')]
  },
  {
    id:'photosynthesis_leaf', room:'daily', icon:'🌿',
    name:text('光合作用：叶子做食物','Leaf food factory'),
    tagline:text('阳光照进绿色小厨房','Sunshine in a green kitchen'),
    question:text('叶子做糖，光有阳光够吗？','Is sunshine alone enough for a leaf to make sugar?'),
    tryPrompt:text('把太阳调亮，关掉根部供水，再打开。找找糖块和氧气泡。','Brighten the sun. Turn the root water off and on. Look for sugar and oxygen bubbles.'),
    answer:text('绿叶借阳光的能量，把空气里的二氧化碳和根吸来的水变成糖，给植物当食物。它还放出我们呼吸需要的氧气。这就是光合作用！','Green leaves use energy from sunlight to turn carbon dioxide from the air and water from the roots into sugar for the plant. They also release oxygen we breathe. That’s photosynthesis!'),
    parentNote:text('气泡和糖块用来表示产物。陆生植物的氧气通常从气孔扩散出去。模型省略了储水和反应所需的时间。','Bubbles and the cube stand for products. Oxygen usually diffuses out through tiny pores in land plants. The model skips water reserves and time delays.'),
    homeLab:lab(false,text('画一片忙碌的叶子','Draw a busy leaf'),text('画一片叶子。用金箭头画阳光，用蓝箭头画水从根走到叶子的路。','Draw a leaf. Add gold arrows for sunshine and blue arrows for water travelling from roots to leaf.')),
    controls:[range('sunlight',text('阳光强度','Sunlight'),0,100,70,'%'),toggle('water',text('根部供水','Root water'),true)]
  },
  {
    id:'oil_water_emulsion', room:'daily', icon:'🥗',
    name:text('油和水怎么做好朋友','Oil, water & emulsion'),
    tagline:text('给小油滴穿外套','Little coats for oil drops'),
    question:text('停下摇晃，油滴还会聚在一起吗？','Will oil drops join up again when you stop shaking?'),
    tryPrompt:text('摇一摇，再把滑块拉回零。加上蛋黄乳化剂，重复一次。','Shake the jar and slide back to zero. Add the egg-yolk emulsifier and try again.'),
    answer:text('油和水容易分层。摇一摇，油散成小滴。蛋黄里的卵磷脂一头喜欢水，一头喜欢油，围着油滴排成一圈，让它们不容易合在一起。','Oil and water form layers. Shaking breaks oil into drops. Lecithin in egg yolk has a water-loving end and an oil-loving end. It coats the drops and helps keep them apart.'),
    parentNote:text('小液滴分散在另一种液体里就形成了乳浊液。乳化剂能延缓分离，模型只展示短时间的变化。','Tiny drops of one liquid spread through another form an emulsion. Emulsifiers slow separation. The model shows a short observation period.'),
    homeLab:lab(true,text('追小油滴','Watch the drops'),text('请大人把水和少量食用油装进透明塑料瓶，拧紧盖子。轻摇后放稳，看看油滴往哪儿跑。','Ask an adult to seal water and a little cooking oil in a clear plastic bottle. Shake gently, set it down and watch where the drops go.')),
    controls:[toggle('emulsifier',text('加入蛋黄乳化剂','Add egg-yolk emulsifier'),false),range('shake',text('摇一摇','Shake jar'),0,100,0,'%')]
  }
]
