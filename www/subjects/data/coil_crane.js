export default {
  id:'coil_crane',room:'circuits',renderer:'solid',
  name:{zh:'电磁起重机',en:'Magnetic crane'},
  question:{zh:'不用钩子，怎么吊起货箱，又让它松开？',en:'Can you lift a crate and let it go without a hook?'},
  tryPrompt:{zh:'点红开关，向上拖线圈。',en:'Tap the red switch. Drag the coil up.'},
  answer:{zh:'通电的线圈让铁芯变成磁铁，能吸住箱顶的铁板！关掉电流，箱子就落下来。只绕八圈，还吊得动吗？',en:'Current in the coil makes the iron core a magnet. It grips the iron lid! Switch off the current and the box drops. Will just eight turns of wire still work?'},
  parentNote:{
    zh:'电流不变时，多绕几圈可以增强磁场。圈数不变时，加大电流也可以。两极贴近铁板时，最大吸力要超过箱重才起吊。N 是力的单位牛顿。按理想软铁磁路估算，每个极面 64 mm²，接触时各留 0.1 mm 间隙。忽略漏磁、剩磁和起吊加速，落下用慢动作。去掉铁芯，通电线圈仍有磁场，但不足以吊起箱子。',
    en:'Try more turns at fixed current, then more current at fixed turns. Both strengthen the field here. To lift, the maximum pull at contact must exceed the weight. N stands for newtons. We model ideal soft iron, two 64 mm² pole faces and a 0.1 mm gap at each face at contact. We neglect leakage, residual magnetism and lift acceleration. Falls are slowed down. The coil alone still has a field, too weak for this load.'
  },
  homeLab:{adultNeeded:false,title:{zh:'数一数线圈',en:'Count the turns'},steps:{
    zh:'把毛线绕在纸筒上，先绕八圈，再绕十六圈。哪次用的线长？不用接电。',
    en:'Wrap yarn around a cardboard tube eight times, then sixteen. Which needs more yarn? No electricity needed.'
  }},
  controls:[
    {key:'power',type:'button',value:false,label:{zh:'通电',en:'Power on'},activeLabel:{zh:'断电',en:'Power off'}},
    {key:'lift',type:'button',value:false,label:{zh:'提起',en:'Lift'},activeLabel:{zh:'放下',en:'Lower'}},
    {key:'iron',type:'button',value:true,label:{zh:'装铁芯',en:'Fit core'},activeLabel:{zh:'取出铁芯',en:'Remove core'}},
    {key:'amps',type:'range',min:1,max:5,value:3,unit:' A',label:{zh:'设定电流',en:'Set current'}},
    {key:'turns',type:'range',min:8,max:16,value:12,unit:{zh:' 圈',en:' turns'},label:{zh:'线圈',en:'Coil'}}
  ]
}
