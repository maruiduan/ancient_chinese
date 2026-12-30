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
    id: "newton_cradle",
    name: {"zh": "牛顿摆", "en": "Newton’s cradle"},
    question: {"zh": "为什么撞进去几颗，另一头就弹起几颗？", "en": "Why do as many balls swing out as swing in?"},
    tryPrompt: {"zh": "拉开左边一颗球，再拉三颗，数数右边。", "en": "Drag one ball out, then three. Count on the right."},
    answer: {"zh": "小球一碰，就把运动传给了邻居。球一样重，又很有弹性，另一头就会弹起差不多同样多的球。", "en": "Each ball passes a push to its neighbour. The balls weigh the same and bounce well, so about as many swing out as swing in."},
    parentNote: {"zh": "碰撞时动量守恒，动能近似守恒。真实的摆会把一点能量变成声音和热，摆幅越来越小。", "en": "Momentum is conserved during impact and kinetic energy nearly so. Sound and heat take a little energy from each swing."},
    homeLab: {"title": {"zh": "传球接力", "en": "Pass the push"}, "steps": {"zh": "把两个同样大的软球挨着放。轻轻滚来第三个球，看看谁先跑远。", "en": "Put two matching soft balls together. Roll a third into them gently. Which goes farthest?"}, "adultNeeded": false},
    room: "mechanics",
    icon: "⚙️",
    controls: [
      {"key": "ballsCount", "label": {"zh": "拉起几颗", "en": "Ball count"}, "type": "range", "min": 1, "max": 3, "value": 1, "unit": ""},
      {"key": "release", "label": {"zh": "松手", "en": "Release"}, "type": "button"},
    ],
    historyLink: {"id": "newton"},
  },
  {
    id: "eye_lens_focus",
    name: {"zh": "透镜与眼睛", "en": "Eye lens & glasses"},
    question: {"zh": "眼镜怎么把模糊的小光斑变清楚？", "en": "How do glasses turn a fuzzy patch into a sharp dot?"},
    tryPrompt: {"zh": "选近视或远视，再点晶状体戴上眼镜。金色光线在哪里碰头？", "en": "Try each blurry view, then tap the lens to add glasses. Where do the golden rays meet?"},
    answer: {"zh": "眼睛里有一颗软软的晶状体，帮光线在眼底的视网膜上碰头。近视时光线太早碰头，远视时又太晚。合适的眼镜让它们刚好在视网膜上碰头！", "en": "A soft lens helps light meet on the retina at the back of your eye. The rays can meet too soon or too late. The right glasses bring them together right on the retina!"},
    parentNote: {"zh": "角膜也参与聚焦。这里固定眼睛的调节状态，视网膜后方的光线是延长线。", "en": "The cornea also focuses light. This model holds accommodation fixed. Rays behind the retina show where light would meet."},
    homeLab: {"title": {"zh": "远近找一找", "en": "Near and far"}, "steps": {"zh": "伸出大拇指，先看指纹，再看远处的书架。看清书架时，拇指还清楚吗？", "en": "Look at the lines on your thumb, then at a bookshelf across the room. Is your thumb still sharp?"}, "adultNeeded": false},
    room: "optics",
    icon: "👓",
    controls: [
      {"key": "vision", "label": {"zh": "眼睛状态", "en": "Vision"}, "type": "select", "options": {"normal": {"zh": "正常视力", "en": "Clear vision"}, "near": {"zh": "近视眼", "en": "Nearsighted"}, "far": {"zh": "远视眼", "en": "Farsighted"}}, "value": "normal"},
      {"key": "glasses", "label": {"zh": "戴上矫正眼镜", "en": "Wear glasses"}, "type": "toggle", "value": false},
    ],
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
  }
]
