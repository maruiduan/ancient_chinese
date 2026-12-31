export default {
  id:'motor_dynamo', room:'circuits', renderer:'solid',
  name:{zh:'电动机与发电机',en:'Motor & generator'},
  question:{zh:'轮子能点亮灯，电池也能带动同一个轮子吗？',en:'If the wheel lights a bulb, can a battery spin the same wheel?'},
  tryPrompt:{zh:'转动红把手点亮灯，再接上电池。',en:'Crank the red handle. Then connect the battery.'},
  answer:{zh:'能！线圈有时正对磁铁，有时侧对磁铁。穿过线圈的磁力线一会儿多，一会儿少，电路里就有了电流，灯亮了。换上电池，磁铁会推着通电的线圈转。把电池掉个头，轮子也会反着转！',en:'Yes! Turning the coil changes how much of the magnetic field passes through it. Current flows and lights the bulb. With a battery, the magnets push the wires carrying current and the wheel spins. Flip the battery to spin it the other way!'},
  parentNote:{zh:'试试装灯和取灯后各拨一次。发电时，感应电流的磁效应阻碍转动，轮子慢得更快，机械能转为电能，最后变成光和热。取下灯仍有电压，电路断开就没有电流。电动时，换向器适时改变线圈中的电流方向，让转矩持续同向。这里用绕有多圈导线的直流电机的平均模型，感应电动势正比于转速，忽略电感，灯丝电阻取常数。表针显示两端的电压。',en:'Flick once with and once without the bulb. With a load, induced current opposes the turn. The wheel slows faster as mechanical energy becomes electricity, then light and heat. An open circuit still has voltage but no current. As a motor, the commutator switches coil current to keep torque in one direction. This averaged DC model uses induced voltage proportional to speed, negligible inductance and a constant filament resistance. The needle reads terminal voltage.'},
  homeLab:{
    adultNeeded:true,
    title:{zh:'手摇手电筒',en:'A hand-crank torch'},
    steps:{zh:'和大人一起摇一摇手摇手电筒。停下后，灯还亮吗？有些手电筒里有电池或电容，能存下能量。',en:'With an adult, try a hand-crank flashlight. Does it stay on when you stop? Some store energy in a battery or capacitor.'}
  },
  controls:[
    {key:'generator',type:'button',value:true,label:{zh:'手摇发电',en:'Generator'}},
    {key:'motor',type:'button',value:false,label:{zh:'接上电池',en:'Motor'}},
    {key:'flick',type:'button',label:{zh:'拨一下',en:'Flick wheel'}},
    {key:'unplug',type:'button',value:false,label:{zh:'取下灯泡',en:'Remove bulb'},activeLabel:{zh:'装上灯泡',en:'Fit bulb'}},
    {key:'flip',type:'button',label:{zh:'电池掉头',en:'Flip cell'}},
    {key:'reset',type:'button',label:{zh:'重置',en:'Reset'}}
  ]
}
