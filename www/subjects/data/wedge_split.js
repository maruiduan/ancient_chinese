export default {
  id:'wedge_split', room:'mechanics', renderer:'solid',
  name:{zh:'楔子撑开木块', en:'The spreading wedge'},
  question:{zh:'撑开一样大的缝，长楔子和短楔子，哪个压起来更轻松？',
    en:'Which wedge takes less effort to open the same gap?'},
  tryPrompt:{zh:'点“压到底”，换个楔子比一比。', en:'Tap Push. Swap wedges and compare.'},
  answer:{zh:'楔子像两个背靠背的斜坡。往下一压，两边的木块就分开了。长楔子更尖，压下去的路是两倍，手上只要用一半的力！',
    en:'A wedge is like two ramps back to back. Push down and the blocks slide apart. The long wedge is pointier. Push it twice as far with just half the force!'},
  parentNote:{zh:'换楔子时，木块间的缝保持不变。缝宽 60 毫米时，每根弹簧压缩 30 毫米，往回推的力是 12 牛顿。长楔子压下 120 毫米，此时要用 6 牛顿。短的压下 60 毫米，此时要用 12 牛顿。模型假设缓慢移动，忽略楔子的重量和摩擦。两次存进弹簧的能量相同。',
    en:'Swapping wedges keeps the gap fixed. At a gap of 60 mm, each spring is compressed 30 mm and pushes back with 12 newtons. The long wedge travels 120 mm and needs 6 N at that point. The short one travels 60 mm and needs 12 N. We assume slow motion and ignore wedge weight and friction. Both store the same energy in the springs.'},
  homeLab:{adultNeeded:false, title:{zh:'纸楔子',en:'A paper wedge'},
    steps:{zh:'把一张纸对角折成三角形。平放在桌上，把尖角慢慢推到两块橡皮之间。橡皮往哪边走？',
      en:'Fold a square of paper diagonally. Keep it flat and slide the point between two erasers. Which way do they move?'}},
  controls:[
    {key:'long', type:'button', value:true, label:{zh:'长楔子',en:'Long'}},
    {key:'short', type:'button', value:false, label:{zh:'短楔子',en:'Short'}},
    {key:'press', type:'button', label:{zh:'压到底',en:'Push'}},
    {key:'lift', type:'button', label:{zh:'提起来',en:'Lift'}},
    {key:'gap', type:'range', min:0, max:60, value:20, unit:' mm', label:{zh:'缝宽',en:'Gap'}}
  ]
}
