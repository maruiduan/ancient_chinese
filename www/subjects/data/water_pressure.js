export default {
  id:'water_pressure', room:'mechanics', renderer:'flat',
  name:{zh:'水压与水柱',en:'Water pressure & jets'},
  question:{zh:'小孔滑到最低，水喷得最快，也最远吗？',en:'The lowest hole shoots water fastest. Does it go farthest?'},
  tryPrompt:{zh:'点水箱选孔高，哪里喷得最远？',en:'Tap the tank. Which height sprays farthest?'},
  answer:{
    zh:'孔越深，上面压着的水越多，水就喷得越快。可是孔太低，水一下子就落地了。试试把孔移到水面和池底的正中间！',
    en:'Deeper down, more water presses from above, so the jet starts faster. But too low down, the water hits the tray almost at once. Try halfway between the surface and the bottom!'
  },
  parentNote:{
    zh:'黄钮上的探头与小孔等高，测的是水比空气多出的压强。水深 h 每增加 10 厘米，水压约增加 0.98 千帕。水箱自动补水。忽略阻力和水头损失时，水平喷速为 √(2gh)，落到接水盘的时间为 √(2y/g)，y 是孔离盘面的高度。虚线标出当前水位下的最远轨迹。',
    en:'The yellow probe measures gauge pressure in the tank at the height of the outlet. Each extra 10 cm of depth h adds about 0.98 kPa. We keep the tank topped up. Ignoring drag and flow losses, water exits horizontally at √(2gh) and falls for √(2y/g), where y is the outlet height above the tray. The dashed guide shows the longest jet for this water level.'
  },
  homeLab:{
    adultNeeded:true,
    title:{zh:'瓶子里的小喷泉',en:'A bottle fountain'},
    steps:{
      zh:'请大人在空塑料瓶侧面靠下处开一个小孔。把瓶放在盆里，堵住孔加水。松手后，随着水面下降，水喷得更近还是更远？',
      en:'Ask an adult to make a small hole low on the side of an empty plastic bottle. Stand it in a basin, cover the hole and add water. Uncover it. As the water level falls, does the jet reach as far?'
    }
  },
  controls:[
    {key:'height',type:'range',min:10,max:90,value:75,unit:' cm',label:{zh:'小孔高度',en:'Hole height'}},
    {key:'water',type:'range',min:20,max:100,value:100,unit:' cm',label:{zh:'水面高度',en:'Water level'}},
    {key:'gate',type:'button',value:true,label:{zh:'打开小孔',en:'Open jet'},activeLabel:{zh:'关上小孔',en:'Close jet'}},
    {key:'guide',type:'button',value:false,label:{zh:'画出最远水柱',en:'Longest jet'},activeLabel:{zh:'收起虚线',en:'Hide guide'}}
  ]
}
