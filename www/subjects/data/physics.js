import force_cart from './force_cart.js'
import falling_race from './falling_race.js'
import wedge_split from './wedge_split.js'
import screw_jack from './screw_jack.js'
import water_pressure from './water_pressure.js'
import ice_steam from './ice_steam.js'
import lens_focus from './lens_focus.js'
import coil_crane from './coil_crane.js'
import motor_dynamo from './motor_dynamo.js'
import rail_brake from './rail_brake.js'

const teeth = {8:{zh:'8 齿',en:'8 teeth'},16:{zh:'16 齿',en:'16 teeth'},24:{zh:'24 齿',en:'24 teeth'}}

export const PHYSICS = [
  {
    id: "prism_rainbow",
    name: {"zh": "三棱镜与彩虹", "en": "Prism rainbow"},
    question: {"zh": "为什么一道白光能变成彩虹？", "en": "Why does white light make a rainbow?"},
    tryPrompt:{zh:'拖动棱镜，让彩虹落到屏上。',en:'Drag the prism to aim the rainbow.'},
    answer: {"zh": "白光里藏着好多颜色。穿过三棱镜时，不同颜色拐弯的大小不同，就排成了彩虹。", "en": "White light carries many colours. Each bends a little differently in the prism, spreading into a rainbow."},
    parentNote: {"zh": "普通玻璃在可见光范围内通常让紫光比红光偏折更多。七条光线代表连续光谱。", "en": "In ordinary glass violet usually bends more than red. Seven beams stand for a continuous spectrum."},
    homeLab: {"title": {"zh": "泡泡上的彩虹", "en": "Bubble colours"}, "steps": {"zh": "请大人吹肥皂泡，找找流动的颜色。这里是薄膜反光叠加的魔术。", "en": "Ask an adult to blow bubbles. Find the moving colours. Here light reflected from a thin film overlaps."}, "adultNeeded": true},
    room: "optics",
    controls: [{key:'sweet',type:'button',label:{zh:'最佳彩虹角',en:'Sweet spot'}}],
    historyLink:{id:'newton'}
  },
  {
    id:'marble_coaster',room:'mechanics',
    name:{zh:'弹珠过山车',en:'Marble coaster'},
    question:{zh:'弹珠能翻过比起点高的山吗？',en:'Can the marble climb higher than its start?'},
    tryPrompt:{zh:'拖金色把手，再点弹珠。',en:'Drag a gold handle, then tap the marble.'},
    answer:{zh:'下坡时，高处存的势能变成动能。爬坡又要花掉动能，起点太低就会滑回来。',en:'Going down turns stored energy into motion. Climbing spends it again. Start too low and the marble rolls back.'},
    parentNote:{zh:'动能包括平动和转动。轨道接触会损耗能量，比较各山顶的高度和速度。',en:'Kinetic energy includes translation and spin. Track contacts dissipate energy. Compare speeds at the crests.'},
    homeLab:{adultNeeded:true,title:{zh:'纸板山谷',en:'Cardboard valley'},steps:{zh:'和大人把纸板弯成谷，用网球试试不同的起点。',en:'With an adult, bend cardboard into a valley. Roll a tennis ball from different heights.'}},
    controls:[{key:'release',type:'button',label:{zh:'放球',en:'Release'}},{key:'ready',type:'button',label:{zh:'放回起点',en:'Return to start'}}]
  },
  {
    id:'lever_balance',room:'mechanics',
    name:{zh:'杠杆原理',en:'Lever & Balance'},
    question:{zh:'为什么小朋友能撬起大石头？',en:'How can a kid lift a giant boulder?'},
    tryPrompt:{zh:'拖动砝码，让两边一样高。',en:'Slide the weights to balance both sides.'},
    answer:{zh:'把支点放在大石头旁边。你在长长的另一头轻轻一压，就能把石头撬起来！',en:'Put the pivot close to the rock. Push down at the far end. The long arm gives your push more turning power!'},
    parentNote:{zh:'平衡时，两边的力矩相等，F₁ × L₁ = F₂ × L₂。多个砝码的力矩要相加。这里忽略杆重，用千克数乘离支点的格数比较两边，重力加速度和每格长度相同。',en:'Balance means equal turning moments, F₁ × L₁ = F₂ × L₂. Add the moments on each side. We ignore beam weight and compare kg × divisions since gravity and division length are common factors.'},
    homeLab:{adultNeeded:true,title:{zh:'尺子跷跷板',en:'Ruler seesaw'},steps:{zh:'和大人把尺子架在橡皮上。一边放两枚硬币，另一边放一枚一样的硬币。移动它找平衡。',en:'With an adult, balance a ruler on an eraser. Put two coins on one side. Slide one matching coin along the other side until it balances.'}},
    controls:[{key:'balance',type:'button',label:{zh:'一键平衡',en:'Auto-balance'}},{key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}]
  },
  {
    id:'circuit_board',room:'circuits',
    name:{zh:'电路与开关',en:'Circuit Board'},
    question:{zh:'为什么拧掉一盏灯，有时两间屋都黑了？',en:'Why does removing one bulb sometimes turn both lights off?'},
    tryPrompt:{zh:'合上开关，拖走一个灯泡。',en:'Close the switch, then drag a bulb away.'},
    answer:{zh:'只有一条路时，两盏灯分着用电池的电力。拧掉一盏，路就断了，两盏都灭了。有两条路时，每盏灯都有自己的路。拧掉一盏，另一条路还通着，那盏灯就还亮着！',en:"With one path, both bulbs share the battery's push. Take one out and the path breaks. Both lights go out! With two paths, each bulb has its own path. Take one out and the other stays lit!"},
    parentNote:{zh:'欧姆定律 V = I·R。这里把两个灯泡看作相同的定值电阻。串联时每只分到一半电压，功率为并联时的四分之一。短路时电阻很小，电流过大，导线会发热，断路器会跳闸保护电路。只在屏幕上试短路。',en:'By Ohm’s law, V = I·R. We model equal bulbs with fixed resistance. Half voltage in series gives each a quarter of its parallel power. A short has very low resistance. Excess current heats wires and trips a breaker to protect the circuit. Only try shorts on screen.'},
    homeLab:{adultNeeded:false,title:{zh:'画两条路',en:'Draw two paths'},steps:{zh:'只用纸和笔画两个并排的圈，每圈画一盏灯。擦掉一条路，另一圈还连着吗？',en:'Use just paper and pencil. Draw two loops side by side with a lamp in each. Erase part of one path. Is the other loop still whole?'}},
    controls:[
      {key:'power',type:'button',label:{zh:'通电 / 断电开关',en:'Switch ON / OFF'}},
      {key:'series',type:'button',label:{zh:'串联',en:'Series'}},
      {key:'parallel',type:'button',label:{zh:'并联',en:'Parallel'}},
      {key:'short',type:'button',label:{zh:'短路演示',en:'Short circuit'}}
    ]
  },
  {
    id:'pulley_hoist',room:'mechanics',
    name:{zh:'滑轮省力机',en:'Pulley Hoist'},
    question:{zh:'只用一半的力，也能吊起箱子吗？',en:'Can you lift the box with half the pull?'},
    tryPrompt:{zh:'下拉金环，吊起箱子。',en:'Pull the gold ring to lift the box.'},
    answer:{zh:'两段绳子一起托着箱子，每段只要出一半的力。箱子升高一米，两段绳子各缩短一米，你就得拉两米！',en:'Two strands share the load. Each pulls half as hard. To lift the box one metre, each side gets one metre shorter. You pull two metres!'},
    parentNote:{zh:'定滑轮改变用力方向。忽略摩擦、绳和滑轮的重量，匀速吊起 10 N 的箱子时，滑轮组的省力倍数是 2。功 W = F·s，10 N × 1 m 和 5 N × 2 m 都是 10 J。',en:'A fixed pulley changes direction. At steady speed, ignoring friction and the weight of rope and wheels, two supporting strands give a mechanical advantage of 2. Work W = F·s. Both 10 N × 1 m and 5 N × 2 m give 10 J.'},
    homeLab:{adultNeeded:false,title:{zh:'手指分担',en:'Share the load'},steps:{zh:'用一根手指托起空纸杯，再换两根。哪次每根手指更轻松？',en:'Balance an empty paper cup on one finger, then two. When does each finger do less?'}},
    controls:[
      {key:'fixed',type:'button',value:true,label:{zh:'定滑轮 (1×)',en:'Fixed (1×)'}},
      {key:'double',type:'button',value:false,label:{zh:'双滑轮 (省一半力)',en:'Two pulleys (2×)'}},
      {key:'pull',type:'button',label:{zh:'拉一米',en:'Pull 1 m'}},
      {key:'lower',type:'button',label:{zh:'放下箱子',en:'Lower box'}}
    ]
  },
  {
    id:'buoyancy_tank',room:'mechanics',
    name:{zh:'浮力与沉浮',en:'Archimedes’ tank'},
    question:{zh:'同一块橡皮泥，捏成船就能浮起来吗？',en:'Can the same clay float if you shape it into a boat?'},
    tryPrompt:{zh:'点橡皮泥球，再点小船。',en:'Tap the clay ball, then the boat.'},
    answer:{zh:'球沉底了！小船肚子空空的，能排开更多水。水往上托的力刚好抵住重力，小船就浮住了。',en:'The ball sinks! The hollow boat pushes more water aside. When the water pushes up as hard as gravity pulls down, the boat floats.'},
    parentNote:{zh:'浮力等于排开的水的重量。两种形状的橡皮泥一样重，比较水位上升的毫升数。箭头只画重力和浮力，沉底时还有槽底的支持力。盐水密度更大，漂浮时排开的体积更小。',en:'Buoyancy equals the weight of the water pushed aside. Compare the rise in millilitres for the same mass of clay. The arrows show weight and buoyancy. The floor also supports a sunken object. A floating object displaces less volume in denser salt water.'},
    homeLab:{adultNeeded:true,title:{zh:'小船挑战',en:'Boat challenge'},steps:{zh:'和大人用一盆浅水试试防水橡皮泥球和小船。玩好倒掉水。',en:'With an adult, try a waterproof modelling clay ball and boat in shallow water. Empty the bowl afterwards.'}},
    controls:[
      ...[['wood','木块','Wood'],['iron','铁块','Iron'],['ice','冰块','Ice'],['duck','橡皮鸭','Duck'],
        ['clay_ball','橡皮泥球','Clay ball'],['clay_boat','橡皮泥小船','Clay boat']]
        .map(([key,zh,en])=>({key,type:'button',value:false,label:{zh,en}})),
      {key:'salt',type:'button',value:false,label:{zh:'加盐',en:'Add salt'},activeLabel:{zh:'换淡水',en:'Fresh water'}},
      {key:'tray',type:'button',label:{zh:'放回架上',en:'Put back'}}
    ]
  },
  {
    id:'magnet_field',room:'circuits',
    name:{zh:'磁铁与磁场',en:'Magnets & magnetic fields'},
    question:{zh:'两块磁铁还没碰到，怎么就动了？',en:'How can magnets move before they touch?'},
    tryPrompt:{zh:'把两块磁铁慢慢推近。',en:'Slide the magnets closer.'},
    answer:{zh:'磁铁周围有看不见的磁场。红头和蓝头互相吸，两个红头或两个蓝头互相推。看，小磁针也跟着转了！',en:'An invisible magnetic field surrounds each magnet. Red and blue ends pull together. Two red ends or two blue ends push apart. Watch the little needles turn too!'},
    parentNote:{zh:'每块磁铁都有北极 N 和南极 S。模型把每块磁铁近似成一对磁极，叠加两块磁铁的磁场。磁铁外的磁力线从 N 指向 S，指南针的红端沿着当地磁场的水平方向。',en:'Each bar has a north pole (N) and a south pole (S). We model each as a pair of poles and add their fields. Outside the bars, field lines run from N to S. The red end of each needle follows the horizontal field.'},
    homeLab:{adultNeeded:true,title:{zh:'隔着纸也能吸吗？',en:'Through paper?'},steps:{zh:'请大人拿一块大冰箱贴，隔一张纸吸冰箱门。多放几张纸，还吸得住吗？',en:'Ask an adult to hold a large fridge magnet against the fridge door with paper in between. How many sheets can it hold?'}},
    controls:[
      {key:'flip',type:'button',label:{zh:'翻转磁铁 B',en:'Flip magnet B'}},
      {key:'field',type:'button',value:true,label:{zh:'磁力线',en:'Field lines'}},
      {key:'compasses',type:'button',value:true,label:{zh:'指南针',en:'Compasses'}},
      {key:'clips',type:'button',value:true,label:{zh:'回形针',en:'Paperclips'}},
      {key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}
    ]
  },
  {
    id:'gear_train',room:'mechanics',
    name:{zh:'齿轮传动',en:'Gear train'},
    question:{zh:'大齿轮转一圈，小齿轮转几圈？',en:'How many times does the little gear turn when the big one turns once?'},
    tryPrompt:{zh:'转动 A，数一数 B 转几圈。',en:'Spin A and count B’s turns.'},
    answer:{zh:'A 每拨过一个齿，B 也走一个齿。A 有 16 个齿，B 只有 8 个齿，A 转一圈，B 就转两圈！挨着的齿轮转向相反。',en:'One tooth on A pushes one tooth on B. If A has 16 teeth and B has 8, one turn of A makes B turn twice! Neighbours turn opposite ways.'},
    parentNote:{zh:'齿轮啮合时，两轮节圆上的线速度相同。B 与 A 的转速之比等于 A 与 B 的齿数之比。加一个中间轮会改变输出转向，传动比的大小不变。',en:'The pitch circles roll at the same speed at contact. Divide the teeth on A by those on B to get the speed of B relative to A. An idler reverses the output direction while keeping the speed ratio.'},
    homeLab:{adultNeeded:false,title:{zh:'两只瓶子一起转',en:'Rolling bottles'},steps:{zh:'把两个空塑料瓶立在桌上，让瓶身挨在一起。轻轻转一个，另一个往哪边转？',en:'Stand two empty plastic bottles side by side. Hold them gently together and turn one. Which way does the other turn?'}},
    controls:[
      {key:'driver',type:'select',value:'16',options:teeth,label:{zh:'主动轮 A',en:'Gear A'}},
      {key:'driven',type:'select',value:'8',options:teeth,label:{zh:'从动轮 B',en:'Gear B'}},
      {key:'idler',type:'button',value:false,label:{zh:'加中间轮',en:'Add idler'},activeLabel:{zh:'取下中间轮',en:'Remove idler'}},
      {key:'auto',type:'button',value:false,label:{zh:'自动转',en:'Auto-spin'},activeLabel:{zh:'暂停',en:'Pause'}},
      {key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}
    ]
  },
  {
    id:'light_shadows',room:'optics',
    name:{zh:'光与影子',en:'Light & shadows'},
    question:{zh:'小木偶没变大，影子怎么变大了？',en:'How can a little puppet make a big shadow?'},
    tryPrompt:{zh:'拖动灯，让影子变大。',en:'Move the lamp to grow the shadow.'},
    answer:{zh:'木偶挡住了光，屏上就有了影子。灯越近，木偶挡住的光越多，影子就越大。把灯举高，影子会往下移。',en:'The puppet blocks light and makes a shadow on the screen. A closer lamp spreads the shadow wider. Lift the lamp and the shadow moves down.'},
    parentNote:{zh:'把灯看成点光源，光沿直线传播。屏幕上的放大倍数取决于灯到屏幕和灯到木偶的垂直距离之比。灯升高时，一部分影子落在桌上，屏上露出的影子变短。',en:'Light travels in straight lines from a point source. Magnification is the ratio of the perpendicular distances from the light to the screen and to the puppet. A higher lamp sends part of the shadow onto the table, shortening the part on the screen.'},
    homeLab:{adultNeeded:true,title:{zh:'手影小剧场',en:'Hand shadows'},steps:{zh:'请大人用手电照墙，把手放在光里。手靠近灯，再靠近墙，哪次影子大？',en:'Ask an adult to shine a torch at a wall. Hold your hand in the beam. Move it near the light, then near the wall. When is the shadow bigger?'}},
    controls:[
      {key:'figure',type:'select',value:'Cat',label:{zh:'木偶',en:'Puppet'},options:{
        Cat:{zh:'木头猫',en:'Wooden cat'},Robot:{zh:'木头机器人',en:'Robot'},Pine:{zh:'松树',en:'Pine tree'}}},
      {key:'morning',type:'button',value:true,label:{zh:'早晨',en:'Morning'}},
      {key:'noon',type:'button',value:false,label:{zh:'正午',en:'Noon'}},
      {key:'evening',type:'button',value:false,label:{zh:'傍晚',en:'Evening'}},
      {key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}
    ]
  },
  {
    id:'pulley_system',room:'mechanics',
    name:{zh:'滑轮与省力',en:'Pulleys & pulling force'},
    question:{zh:'把同一个箱子升到一样高，哪种拉法最省力？',en:'Which pulley makes it easiest to lift the same box just as high?'},
    tryPrompt:{zh:'拖红环，换滑轮比拉力。',en:'Drag the red ring.'},
    answer:{zh:'四段绳子一起托住箱子，每段只用出四分之一的力。箱子升高 1 米，你得拉 4 米绳子！',en:'Four strands share the load. Each needs just a quarter of the force. Lift the box 1 metre and you pull 4 metres of rope!'},
    parentNote:{zh:'定滑轮改变拉的方向。绕过一个动滑轮，两段绳子分担重量。忽略摩擦和绳、滑轮的重量，匀速提升时拉力乘拉绳距离等于箱重乘升高距离。N 是力的单位牛顿。',en:'A fixed pulley changes the pull direction. Two strands support each moving wheel. At steady speed, ignoring friction and the weight of the pulleys and rope, force times rope travel equals weight times lift. N stands for newtons.'},
    homeLab:{adultNeeded:false,title:{zh:'一根带子，两只手',en:'Two hands, one bag'},steps:{zh:'一只手提起空布袋，再用两只手各提一边。哪次每只手更轻松？',en:'Lift an empty cloth bag with one hand. Then put one handle in each hand. When does each hand do less?'}},
    controls:[
      {key:'fixed',type:'button',value:true,label:{zh:'定 1×',en:'Fixed 1×'}},
      {key:'movable',type:'button',value:false,label:{zh:'动 2×',en:'Movable 2×'}},
      {key:'tackle2',type:'button',value:false,label:{zh:'组 2×',en:'Block 2×'}},
      {key:'tackle4',type:'button',value:false,label:{zh:'组 4×',en:'Block 4×'}},
      {key:'lift',type:'range',min:0,max:100,value:0,unit:' cm',label:{zh:'箱子升高',en:'Lift'}},
      {key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}
    ]
  },
  {
    id:'sound_waves',room:'waves',
    name:{zh:'声音与振动',en:'Sound & vibration'},
    question:{zh:'哪根弦唱得最高？声音怎么跑到耳朵里？',en:'Which string sings the highest? How does sound reach your ear?'},
    tryPrompt:{zh:'点长弦、短弦，再敲音叉。',en:'Tap the strings, then the fork.'},
    answer:{zh:'这里的弦越短，振动越快，声音越高。弦推着空气来回动，挤一挤，松一松，声波就传到耳朵里啦！',en:'Here, shorter strings wiggle faster and sound higher. A string makes air move back and forth. Patches of squeezed and spread-out air carry sound to your ear!'},
    parentNote:{zh:'音高取决于频率。相同材质和粗细的弦，缩短或拉紧会升高音调。在同样的空气里，声速基本不变，频率越高，波长越短。画面放慢并放大了振动，小球代表空气。',en:'Frequency sets pitch. Shortening or tightening the same string raises its pitch. In the same air, sound travels at nearly constant speed, so a higher frequency means a shorter wavelength. We slow down and magnify the vibrations.'},
    homeLab:{adultNeeded:true,title:{zh:'会唱歌的尺子',en:'Singing ruler'},steps:{zh:'请大人把塑料尺一端按在桌上。轻拨伸出桌沿的一端，让它短一点再试。',en:'Ask an adult to hold a plastic ruler on a table. Gently pluck the overhanging end. Shorten the overhang and try again.'}},
    controls:[
      ...['C4','E4','G4','C5'].map((note,i)=>({key:'pluck'+(i+1),type:'button',
        label:{zh:'弦 '+(i+1)+' · '+note,en:'String '+(i+1)+' · '+note}})),
      {key:'fork',type:'button',value:false,label:{zh:'敲音叉',en:'Ring fork'},activeLabel:{zh:'停音叉',en:'Stop fork'}},
      {key:'sound',type:'button',value:true,label:{zh:'声音',en:'Sound'}}
    ]
  },
  {
    id:'inclined_plane',room:'mechanics',
    name:{zh:'斜面与摩擦力',en:'Ramps & friction'},
    question:{zh:'坡度一样，为什么木块在冰上滑，在砂纸上却不动？',en:'Why does the block slide on ice but stay put on sandpaper?'},
    tryPrompt:{zh:'拖红把手，点木块。',en:'Drag the red grip. Tap the block.'},
    answer:{zh:'砂纸的摩擦力能拉住木块。冰面滑，木块就溜下去啦！把坡放缓，往上拉也省力。',en:'Friction on sandpaper can hold the block still. Ice is slippery, so down it goes! A gentler slope makes pulling up easier too.'},
    parentNote:{zh:'坡越陡，重力沿坡向下的分力越大。这里用同一个摩擦系数 μ 估算最大静摩擦力和滑动摩擦力。弹簧秤沿坡匀速拉动 1 千克木块时，读数等于重力沿坡的分力加上摩擦力。',en:'On a steeper ramp, more of gravity pulls downhill. Here the same friction coefficient μ models sliding and the limit of static friction. Pulling the 1 kg block uphill at steady speed takes enough force to balance both friction and the downhill pull.'},
    homeLab:{adultNeeded:true,title:{zh:'给书搭个坡',en:'Book ramp'},steps:{zh:'和大人把硬纸板一端垫高，放上橡皮。盖一条毛巾再试，哪次先滑？',en:'With an adult, prop up one end of a piece of cardboard on a book. Try sliding an eraser, then cover the ramp with a towel and try again.'}},
    controls:[
      {key:'angle',type:'range',min:10,max:50,value:30,unit:'°',label:{zh:'坡度',en:'Slope'}},
      {key:'ice',type:'button',value:false,label:{zh:'冰面',en:'Ice'}},
      {key:'wood',type:'button',value:true,label:{zh:'木板',en:'Wood'}},
      {key:'sandpaper',type:'button',value:false,label:{zh:'砂纸',en:'Sandpaper'}},
      {key:'release',type:'button',label:{zh:'放手滑下',en:'Release to slide'}},
      {key:'pull',type:'button',label:{zh:'弹簧秤拉上去',en:'Pull with scale'}}
    ]
  },
  {
    id:'optical_prism',room:'optics',
    name:{zh:'棱镜与透镜',en:'Prism & lens'},
    question:{zh:'白光穿过棱镜后，还能聚成一个亮点吗？',en:'Can the colours of a rainbow meet in one bright spot?'},
    tryPrompt:{zh:'转动棱镜，再加凸透镜。',en:'Turn the prism, then add the lens.'},
    answer:{zh:'棱镜让白光里的颜色拐了不同的弯。看，凸透镜又把它们聚到白屏上的一个亮点啦！',en:'The prism bends each colour a little differently. Look how the curved lens brings them together in a bright spot on the screen!'},
    parentNote:{zh:'玻璃对紫光的折射率比红光大。这里用七条光线代表连续光谱，为便于观察放大了色散角。理想薄透镜对准光束并自动调焦，忽略色差。',en:'Glass bends violet light more than red. Seven rays represent a continuous spectrum, with the colour spread enlarged for visibility. An ideal thin lens follows the beam and adjusts its focus, ignoring chromatic aberration.'},
    homeLab:{adultNeeded:true,title:{zh:'找彩虹',en:'Find a rainbow'},steps:{zh:'和大人用手电照斜放在浅水里的小镜子，用白纸接住反射的光。',en:'With an adult, shine a torch on a mirror tilted in shallow water. Catch the reflected light on white paper.'}},
    controls:[
      {key:'angle',type:'range',min:34,max:56,value:36,unit:'°',label:{zh:'入射角',en:'Incidence'}},
      {key:'lamp',type:'range',min:0,max:100,value:42,unit:'%',label:{zh:'手电位置',en:'Torch'}},
      {key:'lens',type:'button',value:false,label:{zh:'加凸透镜',en:'Convex lens'},activeLabel:{zh:'移开透镜',en:'Remove lens'}}
    ]
  },
  {
    id:'circuit_lab_v2',room:'circuits',
    name:{zh:'串联与并联',en:'Series & parallel'},
    question:{zh:'拧松 1 号灯泡，2 号还会亮吗？',en:'If you loosen bulb 1, will bulb 2 stay on?'},
    tryPrompt:{zh:'点一号灯泡，换接法。',en:'Tap bulb one. Change the wiring.'},
    answer:{zh:'串联只有一条路，拧松一个，两个都灭。并联有两条路，电流还能绕着 2 号灯泡那条路跑！',en:'In series there’s one path. Break it and both bulbs go dark. In parallel there are two paths, so current can still flow through bulb 2!'},
    parentNote:{zh:'每个灯泡的电阻按 6 欧姆计算。串联时两个灯泡平分 3 伏电压。并联时每个支路都有 3 伏，灯泡更亮。小光点表示电流方向和相对大小。',en:'Each bulb represents a 6 ohm resistor. In series the bulbs share 3 volts. In parallel each gets all 3 volts and shines brighter. Moving dots show the direction and relative size of the current.'},
    homeLab:{adultNeeded:false,title:{zh:'手指走迷宫',en:'Trace a path'},steps:{zh:'在纸上画出两种接法，遮住 1 号灯泡。手指还能从电池一头经过 2 号走到另一头吗？',en:'Draw both circuits on paper. Cover bulb 1. Can your finger still trace a path from one battery end through bulb 2 to the other end?'}},
    controls:[
      {key:'series',type:'button',value:true,label:{zh:'串联',en:'Series'}},
      {key:'parallel',type:'button',value:false,label:{zh:'并联',en:'Parallel'}},
      {key:'power',type:'button',value:true,label:{zh:'合上开关',en:'Close switch'},activeLabel:{zh:'断开开关',en:'Open switch'}},
      {key:'unscrew',type:'button',value:false,label:{zh:'拧松 1 号灯泡',en:'Unscrew bulb 1'},activeLabel:{zh:'拧紧 1 号灯泡',en:'Tighten bulb 1'}}
    ]
  },
  force_cart, falling_race, wedge_split, screw_jack, water_pressure,
  ice_steam, lens_focus, coil_crane, motor_dynamo, rail_brake
]
