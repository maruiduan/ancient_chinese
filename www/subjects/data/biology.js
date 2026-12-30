export const BIOLOGY_ROOMS = [
  {id:'plants',zh:'植物',en:'Plants'}
]

export const BIOLOGY_EXHIBITS = [
  {
    id:'seed_sprout',room:'plants',
    name:{zh:'种子发芽与光合作用',en:'Seed sprouting & photosynthesis'},
    question:{zh:'豆子先长根，还是先长叶？叶子为什么喜欢阳光？',en:'Which comes first, roots or leaves? Why do leaves need light?'},
    tryPrompt:{zh:'点延时播放，看豆子醒来。等叶子展开，关掉太阳灯，再打开！',en:'Play the time-lapse. When the leaves open, turn the lamp off and on.'},
    answer:{zh:'豆子喝到水，先伸出小白根。绿叶用阳光的能量，把水和空气里的二氧化碳做成糖，还会放出氧气。这就叫光合作用！',en:'A wet bean grows a little white root first. Green leaves use light to make sugar from water and carbon dioxide in the air. They let out oxygen too. That’s photosynthesis!'},
    parentNote:{zh:'发芽需要水、氧气和适宜的温度。豆子先靠子叶里存的食物生长，黑暗中也能发芽。这里的天数是示意，调水和光会重算这段生长过程。气泡代表肉眼看不见的氧气。',en:'Beans need water, oxygen and warmth to sprout. Stored food in the seed leaves lets them start in the dark. Days are illustrative. Changing water or light replays those conditions from day one. Bubbles stand for invisible oxygen gas.'},
    homeLab:{adultNeeded:true,title:{zh:'窗边的豆子',en:'A bean by the window'},steps:{zh:'和大人把一粒豆子放在透明杯里的湿纸巾上。保持纸巾湿润，每天画下小根和小芽。',en:'With an adult, put a bean on a damp paper towel in a clear cup. Keep it damp. Draw the root and shoot each day.'}},
    controls:[
      {key:'day',type:'range',min:1,max:14,value:1,unit:{zh:' 天',en:' d'},label:{zh:'天数',en:'Day'}},
      {key:'sunlight',type:'range',min:0,max:100,value:80,unit:'%',label:{zh:'阳光',en:'Light'}},
      {key:'water',type:'range',min:0,max:100,value:80,unit:'%',label:{zh:'水分',en:'Water'}},
      {key:'play',type:'button',value:false,label:{zh:'延时播放',en:'Play time-lapse'},activeLabel:{zh:'暂停',en:'Pause'}},
      {key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}
    ]
  }
]
