export default {
  id:'lens_focus', room:'optics', renderer:'flat',
  name:{zh:'凸透镜成像',en:'Focus a lens'},
  question:{zh:'为什么白屏上的火箭头朝下？',en:'Why is the rocket upside down on the screen?'},
  tryPrompt:{zh:'挪动火箭，再拖白屏找清晰的像。',en:'Move the rocket. Slide the screen into focus.'},
  answer:{
    zh:'跟着红线看，火箭尖发出的光穿过凸透镜，往下聚到一起。蓝线从火箭尾出发，却往上聚到一起。把白屏移到两对光线各自聚拢的地方，倒着的火箭就清楚了！',
    en:'Follow the red rays from the nose. After the lens, they meet down low. The blue rays from the tail meet up high. Slide the screen to where each pair meets for a sharp upside-down rocket!'
  },
  parentNote:{
    zh:'这里用焦距 100 毫米的理想薄透镜。物距 u 和像距 v 都从透镜量起，1/u + 1/v = 1/f。物距大于焦距才有实像。把火箭从 300 毫米移到 150 毫米，清晰的倒像会从原物的一半变成两倍大。图案和白屏展开给你看，竖向放大示意，距离取到毫米。',
    en:'This ideal thin lens has a focal length f of 100 mm. Measure object distance u and image distance v from the lens. Then 1/u + 1/v = 1/f. A real image forms only when u exceeds f. Move the rocket from 300 to 150 mm and refocus to go from half to twice life size. The panels face us for clarity, the vertical scale is enlarged and distances are rounded to millimetres.'
  },
  homeLab:{adultNeeded:true,
    title:{zh:'纸上的大字',en:'A letter on paper'},
    steps:{
      zh:'在暗房间里请大人用手机显示一个亮白的大字，用放大镜把它投到白纸上，慢慢移动纸找倒像。放大镜要远离阳光。',
      en:'In a dim room, ask an adult to show a big white letter on a phone. Project it onto paper with a magnifying glass and slide the paper slowly. Keep the lens out of sunlight.'
    }
  },
  controls:[
    {key:'object',type:'range',label:{zh:'火箭距离',en:'Rocket'},min:150,max:300,value:180,unit:' mm'},
    {key:'screen',type:'range',label:{zh:'白屏距离',en:'Screen'},min:120,max:300,value:225,unit:' mm'},
    {key:'moveRocket',type:'button',label:{zh:'换个距离',en:'Move rocket'}},
    {key:'focus',type:'button',label:{zh:'自动对焦',en:'Focus'}},
    {key:'rays',type:'button',value:true,label:{zh:'光路',en:'Rays'}}
  ]
}
