export default {
  id:'rail_brake', room:'mechanics', renderer:'flat',
  name:{zh:'火车进站',en:'Stopping a train'},
  question:{zh:'车速变成两倍，刹车距离也变成两倍吗？',en:'Does a train at twice the speed need twice the distance to brake?'},
  tryPrompt:{zh:'拖站牌猜停在哪，再点火车刹车。',en:'Drag the stop sign. Tap the train.'},
  answer:{
    zh:'刹车一样用力，车速变成两倍，停下来要走四倍远！选重刹试试，慢车走 50 米，快车走 200 米。哪次要更早刹车？',
    en:'With the same braking force, twice the speed takes four times the distance! Try firm braking. The slower train takes 50 metres and the faster one takes 200. Which one needs to brake earlier?'
  },
  parentNote:{
    zh:'把平直轨道上的列车看作匀减速运动。初速为 10 或 20 米/秒，轻刹每秒减速 0.5 米/秒，重刹每秒减速 1 米/秒。刹车距离 d = v²/(2a)，a 是减速度大小。动画快放 5 倍，尺上从 0 米开始量。真实列车还要考虑反应时间、制动建立时间和轮轨黏着条件。',
    en:'This model uses a level track, a starting speed of 10 or 20 m/s and constant deceleration of 0.5 (gentle) or 1 m/s² (firm). Braking distance is v²/(2a), where a is the magnitude of deceleration. Playback runs at five times normal speed. The ruler starts where braking begins. Real stops also depend on reaction time, brake build-up and wheel–rail adhesion.'
  },
  homeLab:{
    adultNeeded:false,
    title:{zh:'玩具车停车线',en:'Toy car stop line'},
    steps:{zh:'在地毯上放一张小纸片。轻推玩具车，猜它会不会滑过纸片。推快一点再试。',en:'Put a scrap of paper on a rug. Gently roll a toy car towards it. Will it roll past the paper? Try a faster push.'}
  },
  controls:[
    {key:'target',type:'range',min:0,max:400,value:100,unit:' m',label:{zh:'站牌',en:'Stop sign'}},
    {key:'slow',type:'button',value:true,label:{zh:'时速 36 千米',en:'36 km/h'}},
    {key:'fast',type:'button',value:false,label:{zh:'时速 72 千米',en:'72 km/h'}},
    {key:'gentle',type:'button',value:false,label:{zh:'轻刹',en:'Gentle'}},
    {key:'firm',type:'button',value:true,label:{zh:'重刹',en:'Firm'}},
    {key:'run',type:'button',value:false,label:{zh:'刹车',en:'Brake'},activeLabel:{zh:'暂停',en:'Pause'}}
  ]
}
