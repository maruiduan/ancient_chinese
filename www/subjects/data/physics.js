export const PHYSICS = [
  {
    id: "prism_rainbow",
    name: {"zh": "三棱镜与彩虹", "en": "Prism rainbow"},
    question: {"zh": "为什么一道白光能变成彩虹？", "en": "Why does white light make a rainbow?"},
    tryPrompt: {"zh": "左右拖棱镜，沿弧线拖手电。彩虹能落到屏上吗？", "en": "Drag the prism sideways and slide the lamp. Can you land the rainbow on the screen?"},
    answer: {"zh": "白光里藏着好多颜色。穿过三棱镜时，不同颜色拐弯的大小不同，就排成了彩虹。", "en": "White light carries many colours. Each bends a little differently in the prism, spreading into a rainbow."},
    parentNote: {"zh": "普通玻璃在可见光范围内通常让紫光比红光偏折更多。七条光线代表连续光谱。", "en": "In ordinary glass violet usually bends more than red. Seven beams stand for a continuous spectrum."},
    homeLab: {"title": {"zh": "泡泡上的彩虹", "en": "Bubble colours"}, "steps": {"zh": "请大人吹肥皂泡，找找流动的颜色。这里是薄膜反光叠加的魔术。", "en": "Ask an adult to blow bubbles. Find the moving colours. Here light reflected from a thin film overlaps."}, "adultNeeded": true},
    room: "optics",
    icon: "🌈",
    controls: [{key:'sweet',type:'button',label:{zh:'最佳彩虹角',en:'Sweet spot'}}],
    historyLink:{id:'newton'}
  },
  {
    id:'marble_coaster',room:'mechanics',icon:'🎢',
    name:{zh:'弹珠过山车',en:'Marble coaster'},
    question:{zh:'弹珠能翻过比起点高的山吗？',en:'Can the marble climb higher than its start?'},
    tryPrompt:{zh:'上下拖金色把手，点弹珠放球。试试把中间的山升高。',en:'Drag the gold handles up or down. Tap the marble to release it, then try a taller middle hill.'},
    answer:{zh:'下坡时，高处存的势能变成动能。爬坡又要花掉动能，起点太低就会滑回来。',en:'Going down turns stored energy into motion. Climbing spends it again. Start too low and the marble rolls back.'},
    parentNote:{zh:'动能包括平动和转动。轨道接触会损耗能量，比较各山顶的高度和速度。',en:'Kinetic energy includes translation and spin. Track contacts dissipate energy. Compare speeds at the crests.'},
    homeLab:{adultNeeded:true,title:{zh:'纸板山谷',en:'Cardboard valley'},steps:{zh:'和大人把纸板弯成谷，用网球试试不同的起点。',en:'With an adult, bend cardboard into a valley. Roll a tennis ball from different heights.'}},
    controls:[{key:'release',type:'button',label:{zh:'放球',en:'Release'}},{key:'ready',type:'button',label:{zh:'放回起点',en:'Return to start'}}]
  },
  {
    id:'lever_balance',room:'mechanics',icon:'⚖️',
    name:{zh:'杠杆原理',en:'Lever & Balance'},
    question:{zh:'为什么小朋友能撬起大石头？',en:'How can a kid lift a giant boulder?'},
    tryPrompt:{zh:'左右拖重物或金色支点。能让两边一样高吗？',en:'Slide the weights or the gold pivot. Can you get both ends level?'},
    answer:{zh:'把支点放在大石头旁边。你在长长的另一头轻轻一压，就能把石头撬起来！',en:'Put the pivot close to the rock. Push down at the far end. The long arm gives your push more turning power!'},
    parentNote:{zh:'平衡时，两边的力矩相等，F₁ × L₁ = F₂ × L₂。多个砝码的力矩要相加。这里忽略杆重，用千克数乘离支点的格数比较两边，重力加速度和每格长度相同。',en:'Balance means equal turning moments, F₁ × L₁ = F₂ × L₂. Add the moments on each side. We ignore beam weight and compare kg × divisions since gravity and division length are common factors.'},
    homeLab:{adultNeeded:true,title:{zh:'尺子跷跷板',en:'Ruler seesaw'},steps:{zh:'和大人把尺子架在橡皮上。一边放两枚硬币，另一边放一枚一样的硬币。移动它找平衡。',en:'With an adult, balance a ruler on an eraser. Put two coins on one side. Slide one matching coin along the other side until it balances.'}},
    controls:[{key:'balance',type:'button',label:{zh:'一键平衡',en:'Auto-balance'}},{key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}]
  },
  {
    id:'circuit_board',room:'circuits',icon:'💡',
    name:{zh:'趣味电路板',en:'Circuit Board'},
    question:{zh:'为什么拧掉一盏灯，有时两间屋都黑了？',en:'Why does removing one bulb sometimes turn both lights off?'},
    tryPrompt:{zh:'点一下开关，试着把灯泡拖走。点它装回去，再拖到金色小柱上试试！',en:'Tap the switch. Drag a bulb away, then tap it to put it back. Try dragging it to a gold post!'},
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
    id:'pulley_hoist',room:'mechanics',icon:'🪝',
    name:{zh:'滑轮省力机',en:'Pulley Hoist'},
    question:{zh:'只用一半的力，也能吊起箱子吗？',en:'Can you lift the box with half the pull?'},
    tryPrompt:{zh:'往下拉金色圆环。换个滑轮，再把箱子升高一米。',en:'Pull the gold ring down. Switch pulleys and lift the box one metre again.'},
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
    id:'buoyancy_tank',room:'mechanics',icon:'⛵',
    name:{zh:'浮沉实验室',en:'Sink or Float Lab'},
    question:{zh:'同一块黏土，怎样才能浮起来？',en:'Can you make the same lump of clay float?'},
    tryPrompt:{zh:'把小物拖进水里，或点它的名字。试试把黏土捏成船，再加盐。',en:'Drag an object into the tank or tap its name. Make a clay boat, then add salt.'},
    answer:{zh:'黏土球沉下去。捏成小船，里面装着空气，就能推开更多的水。水往上托，船就浮起来啦！',en:'A clay ball sinks. A hollow boat holds air and can push more water aside. The water pushes up and the boat floats!'},
    parentNote:{zh:'阿基米德原理：浮力 F_b = ρ_water · V_sub · g，等于排开水的重量。船和球的黏土一样重，船的平均密度更低。盐水密度更大，漂浮时只需排开更少的水。模型忽略进水，用近似体积计算。',en:'Archimedes’ principle gives buoyancy F_b = ρ_water · V_sub · g, the weight of displaced water. The boat has the same mass but lower average density. In denser salt water it displaces less volume. The model approximates volumes and keeps water out of the boat.'},
    homeLab:{adultNeeded:true,title:{zh:'小船挑战',en:'Boat challenge'},steps:{zh:'和大人用一盆浅水试试防水橡皮泥球和小船。玩好倒掉水。',en:'With an adult, try a waterproof modelling clay ball and boat in shallow water. Empty the bowl afterwards.'}},
    controls:[
      ['cork','软木塞','Cork'],['wood','木块','Wood'],['apple','苹果','Apple'],['ice','冰块','Ice'],
      ['clay','黏土','Clay'],['nut','螺母','Nut'],['boat','把黏土捏成小船','Shape clay into boat',false],
      ['salt','加盐变成死海','Add salt',false],['tray','放回托盘','Return to tray']
    ].map(([key,zh,en,value])=>({key,type:'button',label:{zh,en},value,
      activeLabel:({boat:{zh:'捏回黏土球',en:'Roll clay into a ball'},salt:{zh:'换回淡水',en:'Use fresh water'}})[key]}))
  }
]
