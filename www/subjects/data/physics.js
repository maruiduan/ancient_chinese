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
  }
]
