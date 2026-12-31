export default {
  id:'ice_steam', room:'heat', renderer:'flat',
  name:{zh:'冰、水和水蒸气',en:'Ice, water & steam'},
  question:{zh:'明明在加热，温度计怎么停了？',en:'Why does the thermometer stop climbing even with the heat on?'},
  tryPrompt:{zh:'向右拖金色滑块，看冰怎么变。',en:'Slide the gold knob right. Watch the ice.'},
  answer:{
    zh:'冰在融化时，吸收的热量帮冰变成水，温度停在 0 °C。冰全化了，水才会变暖。水沸腾时也会停一停，直到全变成水蒸气！',
    en:'While ice melts, heat helps it turn to water. The temperature stays at 0 °C. Once the ice is gone, the water warms up. At boiling point it pauses again until all the water turns to gas!'
  },
  parentNote:{
    zh:'这里让 100 克纯水保持在一个标准大气压下。滑块表示从 −20 °C 的冰开始，样品净吸收的热量。融化约需 33.4 千焦，沸腾时全部汽化约需 225.6 千焦。反过来，凝结和结冰会放热。忽略散热、表面蒸发和容器吸热。水蒸气本身看不见，彩色小球用来表示水分子。体积和分子运动未按比例画。',
    en:'We keep 100 g of pure water at one atmosphere. The knob tracks net heat added since the ice was at −20 °C. Melting takes about 33.4 kJ. Turning all the boiling water to gas takes about 225.6 kJ. Condensing and freezing release that heat. We ignore heat losses, surface evaporation and the vessel’s heat capacity. Water vapour is invisible. The coloured balls represent water molecules. Volumes and molecular motion are schematic.'
  },
  homeLab:{
    adultNeeded:true,
    title:{zh:'杯里的冰',en:'Ice in a cup'},
    steps:{zh:'和大人把小冰块放在透明塑料杯里。每隔几分钟看看，冰变小了，杯底多了什么？',en:'With an adult, put ice cubes in a clear plastic cup. Look every few minutes. As the ice shrinks, what collects at the bottom?'}
  },
  controls:[
    {key:'heat',type:'button',value:false,label:{zh:'加热',en:'Heat'},activeLabel:{zh:'暂停加热',en:'Pause heat'}},
    {key:'cool',type:'button',value:false,label:{zh:'冷却',en:'Cool'},activeLabel:{zh:'暂停冷却',en:'Pause cooling'}},
    {key:'molecules',type:'button',value:false,label:{zh:'看分子',en:'Molecules'}},
    {key:'reset',type:'button',label:{zh:'重来',en:'Reset'}}
  ]
}
