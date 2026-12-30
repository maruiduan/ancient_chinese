export const CHEMISTRY_ROOMS = [
  {id:'reactions',zh:'化学反应',en:'Reactions'},
]
const text = (zh,en) => ({zh,en})
const button = (key,label) => ({key,label,type:'button'})
const lab = (adultNeeded,title,steps) => ({adultNeeded,title,steps})

export const FLAME_SALTS = {
  Na:text('氯化钠 NaCl','Sodium chloride NaCl'),
  Cu:text('硫酸铜 CuSO₄','Copper sulfate CuSO₄'),
  K:text('氯化钾 KCl','Potassium chloride KCl'),
  Sr:text('氯化锶 SrCl₂','Strontium chloride SrCl₂'),
  Ba:text('氯化钡 BaCl₂','Barium chloride BaCl₂'),
  Li:text('氯化锂 LiCl','Lithium chloride LiCl')
}
const saltNames = Object.values(FLAME_SALTS)

export const CHEMISTRY_EXHIBITS = [
  {
    id:'chem_lab', room:'reactions',icon:'⚗',
    name:text('化学实验台','Chemistry lab'),
    tagline:text('两种物质，二十四种发现','Two ingredients, twenty-four discoveries'),
    question:text('气泡是从哪里来的？','Where do the bubbles come from?'),
    tryPrompt:text('拖试剂瓶到烧杯，或点选两种物质。先试醋和小苏打。','Drag bottles to the beaker or tap two ingredients. Try vinegar and baking soda.'),
    answer:text('醋里的酸和小苏打反应，生成二氧化碳。气体聚成小泡，跑到液面上。','Acid in vinegar reacts with baking soda to form carbon dioxide. The gas gathers into bubbles and escapes.'),
    parentNote:text('分子视图突出变化的部分，有些旁观离子未画出。泡沫为放大示意，颜色和速度会变化，酸碱指示剂的色调随浓度变化。','Models highlight changing groups and may omit spectator ions. Foam is exaggerated. Timing and colours are illustrative. Indicator shades depend on concentration.'),
    homeLab:lab(false,text('纸上连连看','Match on paper'),text('只在屏幕上混合。在纸上画出你发现的三对搭档。','Mix only on screen. Draw three pairs you discovered on paper.')),
    controls:[button('clear',text('清空烧杯','Clear beaker')),button('molecules',text('🔬 放大看分子','🔬 Molecular view'))]
  },
  {
    id:'flame_colors',room:'reactions',icon:'🕯',
    name:text('彩色火焰与蜡烛','Flame colours & candle'),
    tagline:text('烟花的颜色，蜡烛的呼吸','Firework colours and a breathing candle'),
    question:text('烟花怎么变色？罩住蜡烛会怎样？','What colours fireworks? What happens under the jar?'),
    tryPrompt:text('只在屏幕上试！拖金属环蘸盐，再移进火焰，或点盐名。把玻璃罩拉下来。','Screen only! Dip the loop in a salt and move it into the flame, or tap a salt. Pull the jar down.'),
    answer:text('不同的盐让火焰发出不同颜色的光，烟花也用这个办法。蜡烛需要氧气，罩里氧气不够了，火就灭了。','Different salts make the flame glow in different colours. Fireworks use this trick too. A candle needs oxygen. When too little is left under the jar, it goes out.'),
    parentNote:text('实验室模拟，颜色为示意。六种盐依次为'+saltNames.map(s=>s.zh).join('、')+'。受热后，原子或离子的电子跃迁到高能级，回落时发出特定颜色的光。蜡蒸气充分燃烧时，蜡 + O₂ → CO₂ + H₂O（示意）。罩内气体冷却、水蒸气凝结等使气压降低，外面的大气把水压进去。水升高的比例不能直接量出氧气含量。','Lab simulation with illustrative colours. The six salts in order are '+saltNames.map(s=>s.en).join(', ')+'. Heat excites electrons in atoms or ions. They emit characteristic light as they fall to lower energy levels. Complete combustion of wax vapour gives wax + O₂ → CO₂ + H₂O (schematic). Cooling and condensation help lower the pressure inside. Outside air pushes water in. The rise does not directly measure the oxygen fraction.'),
    homeLab:lab(false,text('画烟花','Draw fireworks'),text('只用彩笔，把屏幕上的六种焰色画成烟花。','Use crayons only. Draw fireworks in the six colours you saw.')),
    controls:[
      button('Na',text('食盐 · 黄','Salt · Gold')),button('Cu',text('铜盐 · 绿','Copper · Green')),
      button('K',text('钾盐 · 紫','Potassium · Violet')),button('Sr',text('锶盐 · 红','Strontium · Red')),
      button('Ba',text('钡盐 · 黄绿','Barium · Lime')),button('Li',text('锂盐 · 玫红','Lithium · Pink')),
      {...button('cover',text('盖上玻璃罩','Cover candle')),value:false,activeLabel:text('提起玻璃罩','Lift jar')},
      button('clean',text('洗净金属环','Clean loop'))
    ]
  }
]
