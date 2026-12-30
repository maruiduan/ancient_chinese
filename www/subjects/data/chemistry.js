export const CHEMISTRY_ROOMS = [
  {id:'reactions',zh:'化学反应',en:'Reactions'},
  {id:'mixtures',zh:'混合物',en:'Mixtures'}
]
const text = (zh,en) => ({zh,en})
const range = (key,label,min,max,value,unit='') => ({key,label,type:'range',min,max,value,unit})
const button = (key,label) => ({key,label,type:'button'})
const select = (key,label,options) => ({key,label,type:'select',options,value:Object.keys(options)[0]})
const lab = (adultNeeded,title,steps) => ({adultNeeded,title,steps})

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
    id:'density_rainbow', room:'mixtures', icon:'🌈',
    name:text('密度彩虹塔','Density rainbow tower'),
    tagline:text('一座有五层的彩色小楼','Five colourful floors'),
    question:text('葡萄和软木塞会停在同一层吗？','Will a grape and a cork stop on the same floor?'),
    tryPrompt:text('等颜色分清，拖动葡萄或软木塞。谁能一路沉到底？','Let the colours clear. Drag the grape or cork. Which one goes all the way down?'),
    answer:text('同样满的一杯，越重，密度就越大。这里从下往上是蜂蜜、洗洁精、水、油和酒精。小物遇到比自己密度大的液体就能浮住，螺母却一路沉到底。','For equal cups, the heavier liquid is denser. From bottom to top we have honey, dish soap, water, oil and alcohol. A denser liquid can hold an object up. The metal nut sinks through them all.'),
    parentNote:text('模型选定了各物体的平均密度。空心积木里的空气会影响浮沉。有些液体会互溶，轻放形成的分层只能维持一段时间。','The model assumes particular average densities. Air trapped in a brick affects floating. Some liquids mix over time, so carefully poured layers can be temporary.'),
    homeLab:lab(true,text('两层小塔','Two floors'),text('和大人往一杯水里滴几滴食用油，看看哪一层在上面。只用水和食用油。','With an adult, add a few drops of cooking oil to water. Which layer is on top? Use only water and cooking oil.')),
    controls:[select('object',text('投入小物','Drop object'),{grape:text('葡萄','Grape'),lego:text('乐高积木','Plastic brick'),cork:text('软木塞','Cork'),bolt:text('小螺母','Metal nut')}),range('settle',text('静置分层','Layer clarity'),0,100,100,'%')]
  },
  {
    id:'lemon_battery', room:'reactions', icon:'🍋',
    name:text('柠檬发电站','Lemon battery'),
    tagline:text('酸酸的果汁，亮亮的小灯','Sour juice, bright light'),
    question:text('多接几个柠檬，小灯会怎样？','What happens to the light when you add more lemons?'),
    tryPrompt:text('左右拖柠檬，从一个加到四个。沿着铜线追一追黄色小点。','Drag sideways from one lemon to four. Follow the yellow dots along the wires.'),
    answer:text('锌片放出电子，电子沿着导线跑向铜片。酸酸的柠檬汁里有会移动的带电小粒子，帮电流绕一圈。柠檬电池串起来，电压加起来，模型里的灯更亮了！','Zinc gives up electrons. They travel through the wire towards copper. Charged bits move in the sour juice to complete the circuit. Link the lemon cells in a row and their voltages add up. Our model light gets brighter!'),
    parentNote:text('含柠檬酸的果汁是电解质。锌被氧化，铜表面发生还原反应。真实电池的内阻和 LED 的开启电压会影响能否点亮。','Juice containing citric acid is the electrolyte. Zinc oxidises and reduction occurs at the copper surface. Internal resistance and the LED voltage threshold can keep a real LED dark.'),
    homeLab:lab(false,text('手指走电路','Trace the circuit'),text('在纸上画两个柠檬和一盏灯，用线连成圈。用手指沿线走一圈。','Draw two lemons and a light. Join them in a loop and trace it with your finger.')),
    controls:[range('lemons',text('串联柠檬数','Lemons in series'),1,4,2,'')]
  },
]
