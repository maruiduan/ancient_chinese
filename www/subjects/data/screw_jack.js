export default {
  id:'screw_jack',room:'mechanics',renderer:'solid',
  name:{zh:'螺旋升降机',en:'Screw lift'},
  question:{zh:'换成大轮，重物会升得更高，还是推起来更轻松？',
    en:'Does a bigger wheel lift the weight higher or make it easier to push?'},
  tryPrompt:{zh:'顺时针转红轮，再换小轮试试。',en:'Turn clockwise. Try the smaller wheel.'},
  answer:{zh:'大轮更省力！轮子带着中间的轴一起转。螺纹像绕着轴的小山路。每转一圈，重物就升高一个螺距，也就是相邻两道螺纹之间的距离。换成大轮，手走得更远，重物升高的距离不变。',en:'The big wheel needs less push! The wheel turns the axle. The screw’s ridge winds around it like a mountain path. Each turn lifts the weight by one pitch, the gap from one ridge top to the next. With the big wheel your hand travels farther for the same lift.'},
  parentNote:{zh:'轮轴带动单线螺杆，导杆让螺母和重物只能上下移动。右边的尺每格 1 cm，一圈升高一个螺距 p。忽略摩擦，匀速提升时，轮缘推力 F × 2πr = 100 N × p。轮半径 r 加倍，推力减半。螺距减半也省一半力，但升到 12 cm 要多转一倍。读数是理想提升力，停下时假设有制动。',en:'The wheel and axle turn a single-start screw. Guides keep the nut and weight from turning. Each revolution raises them by the pitch p. Scale marks are 1 cm apart. For a steady, frictionless lift, the tangential rim force satisfies F × 2πr = 100 N × p. Doubling radius r halves the force. Halving the pitch also halves the force but doubles the turns to lift 12 cm. The display gives ideal lifting force. A brake is assumed at rest.'},
  homeLab:{adultNeeded:true,title:{zh:'瓶盖的脚印',en:'A climbing cap'},
    steps:{zh:'请大人在空塑料瓶盖上画个点。慢慢拧开，看点转回来时，瓶盖是不是升高了？',en:'Ask an adult to mark a dot on an empty plastic bottle’s cap. Unscrew it slowly. Is the cap higher when the dot comes back around?'}},
  controls:[
    {key:'turn',type:'button',label:{zh:'转一圈',en:'One turn'}},
    {key:'auto',type:'button',value:false,label:{zh:'自动升降',en:'Run lift'},activeLabel:{zh:'暂停',en:'Pause'}},
    {key:'reset',type:'button',label:{zh:'回到底部',en:'To base'}},
    {key:'radius',type:'select',value:'16',label:{zh:'轮半径',en:'Radius'},
      options:{8:{zh:'小轮 8 cm',en:'8 cm'},16:{zh:'大轮 16 cm',en:'16 cm'}}},
    {key:'pitch',type:'select',value:'2',label:{zh:'螺距',en:'Pitch'},
      options:{1:{zh:'细纹 1 cm',en:'Fine 1 cm'},2:{zh:'粗纹 2 cm',en:'Coarse 2 cm'}}}
  ]
}
