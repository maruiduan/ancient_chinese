export default {
  id:'force_cart', room:'mechanics', renderer:'flat',
  name:{zh:'雪橇与惯性',en:'A sled on ice'},
  question:{zh:'手松开了，雪橇为什么还能往前滑？',en:'Why does the sled keep moving after a push?'},
  tryPrompt:{zh:'横拖雪橇，松手就推一秒。',en:'Drag sideways. Release for a one-second push.'},
  answer:{
    zh:'不用一直推！没有摩擦和空气阻力，推完它会一直直直地滑下去，一点也不变慢。这就是惯性。点开摩擦力，看它怎样慢下来。',
    en:'After the push, the sled keeps sliding straight at the same speed if there’s no friction or air drag. That’s inertia. Turn on friction to see it slow down.'
  },
  parentNote:{
    zh:'牛顿运动定律。合力为零时，速度不变。同样的合力，质量加倍，加速度就减半。手推雪橇，雪橇也用同样大的力反推手。试试关掉摩擦，从静止用 2 牛顿推 1 秒，比较两种质量的末速度。这里忽略空气阻力，滑动摩擦力和最大静摩擦力都按每千克 1 牛顿估算。画面跟着雪橇移动，拖动时暂停选力，加减载会重新起步。',
    en:'Newton’s laws of motion. With zero net force, velocity stays constant. At the same net force, doubling the mass halves the acceleration. The sled pushes back equally hard on your hand. From rest without friction, push with 2 N for one second and compare final speeds. We ignore air drag and model both sliding friction and the static limit as 1 N per kg. The camera follows the sled. Dragging pauses time to set the push. Changing the load restarts the trial.'
  },
  homeLab:{
    adultNeeded:false,
    title:{zh:'冰壶小比赛',en:'Tabletop curling'},
    steps:{
      zh:'把一本薄书放在桌上，轻轻推一下。再铺上毛巾试试。哪次更快停下？',
      en:'Gently slide a thin book across the table. Try again on a towel. When does it stop sooner?'
    }
  },
  controls:[
    {key:'strength',type:'range',min:1,max:4,value:2,unit:' N',label:{zh:'推力大小',en:'Push'}},
    {key:'left',type:'button',label:{zh:'← 向左推',en:'← Push left'}},
    {key:'right',type:'button',label:{zh:'向右推 →',en:'Push right →'}},
    {key:'reset',type:'button',label:{zh:'回起点',en:'Restart'}},
    {key:'load',type:'button',value:false,label:{zh:'加重到 2 kg',en:'Load to 2 kg'},activeLabel:{zh:'减到 1 kg',en:'Unload to 1 kg'}},
    {key:'friction',type:'button',value:false,label:{zh:'摩擦力',en:'Friction'}}
  ]
}
