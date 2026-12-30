export const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;

export function initialLanguage() {
  const lang = new URL(location.href).searchParams.get('lang');
  if (lang === 'en' || lang === 'zh') return lang;
  try { return localStorage.getItem('lucca-lang') === 'en' ? 'en' : 'zh'; }
  catch { return 'zh'; }
}

export function translate(lang) {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  for (const el of document.querySelectorAll('[data-en],[data-en-label]')) {
    const key = el.dataset.enLabel ? 'ariaLabel' : el.tagName === 'META' ? 'content' : 'textContent';
    el.dataset.zh ??= el[key];
    el[key] = t(el.dataset.zh, el.dataset.enLabel || el.dataset.en);
  }
  document.querySelector('#reset').title = t('重新开始', 'Reset');
  document.querySelector('#home').href = t('/', '/?lang=en');
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  try { localStorage.setItem('lucca-lang', lang); } catch { /* The URL also carries the language. */ }
}

export const titles = {
  orbits: ['轨道与火星', 'Orbits & Mars'],
  stars: ['恒星的一生', 'Life of a star'],
  'black-hole': ['光与时间', 'Light & time'],
  'eclipses-seasons': ['日月食与四季', 'Eclipses & seasons'],
  'cosmic-scale': ['光速旅行', 'Light travel'],
  rocket: ['多级火箭', 'Rocket launch'],
  slingshot: ['引力弹弓', 'Gravity assist'],
  exoplanet: ['凌日搜寻', 'Transit hunter'],
};

export const narration = {
  rocket: ['火箭把热气往后喷，自己嗖地往前飞！甩掉空油箱，轻轻的火箭就能飞得更快啦。',
    'Whoosh! A rocket pushes hot gas backwards to fly forwards, then drops its empty tanks to go even faster.'],
  slingshot: ['行星也在跑！从它身后绕过去，飞船就能借一点点它的力气，加速冲出去。',
    'The planet is racing around the Sun too! Swing behind it and your spaceship borrows a little of its speed.'],
  exoplanet: ['星星眨眼啦！一颗行星从星星前面经过，挡住一点光，望远镜就能找到它。',
    'Did that star just wink? When a planet slips in front, our telescope spots a tiny dip in starlight.'],
};

export const explanations = {
  rocket: [
    ['火箭靠喷气加速，燃料越烧越少，丢掉空箭体后更轻。起飞后偏离竖直方向，重力让航迹弯曲，上面级再调平。地表附近，第一宇宙速度约为 7.9 km/s，第二宇宙速度约为 11.2 km/s。越高，所需速度越低。',
      'Thrust accelerates the shrinking mass. After a small pitch from vertical, gravity bends the path and the upper stages steer towards level flight. Near Earth’s surface, circular speed is 7.9 km/s and escape speed is 11.2 km/s. Both fall with altitude.'],
    ['卫星入轨要横着飞，让轨道最低点高于地面。逃逸需要总机械能不小于零。这里忽略空气和自转，放大了火箭与近地高度，滑行时加快时间。',
      'A satellite needs enough sideways speed to keep its lowest point above ground. Escape needs nonnegative orbital energy. We ignore air and Earth’s spin, enlarge the rocket and low altitudes, and speed up coasting.'],
  ],
  slingshot: [
    ['行星也绕着太阳跑。从后方掠过，探测器获得一点行星的轨道能量，从前方掠过则交还一些。速度和 Δv 都相对太阳测量，Δv 显示从出发到现在的速率变化。',
      'A trailing pass takes a little orbital energy from a moving planet. A leading pass gives some back. Speed is measured relative to the Sun. Δv shows the change in speed since launch.'],
    ['旅行者号借行星引力飞向远方。这里用圆轨道，近景跟随目标，太阳和远处行星是缩距示意。双星模式下试试 21 km/s、10°，先飞过木星，再去土星！',
      'Voyager used flybys to travel farther. The close view follows the target on its circular orbit. Distant worlds and the Sun are shown as references. Select Both and try 21 km/s at 10° to visit Jupiter and then Saturn.'],
  ],
  exoplanet: [
    ['行星从恒星前经过，亮度就会下降。完全进入星盘时，遮光比例约为两者半径比的平方。这里用半径和质量都是太阳 40% 的恒星，假设星盘均匀发光。倾角为零时正好侧看轨道。',
      'A planet crossing a star hides some light. Fully inside the disc, it blocks the square of the planet-to-star radius ratio. This model uses a uniformly bright star with 40% of the Sun’s mass and radius. Zero tilt is edge-on.'],
    ['望远镜用重复的变暗测出公转周期。试试把轨道倾斜，让影子错过恒星。镜头会拉近凌日，曲线纵轴随遮光量放大，望远镜移到一旁展示。',
      'Telescopes measure the orbital period from repeating dips. Tilt the orbit to miss the star. The camera zooms in at conjunction, the graph scales to the dip, and the telescope is shown off to one side.'],
  ],
  cannon: [
    ['横着飞得够快，地面恰好随炮弹一起弯下去。引力指向地心。每格飞行时间相同，扫过的面积也相等，这就是开普勒第二定律。这里从高 15.8 km 的山顶发射，忽略空气和地球自转，地球略缩小。',
      'At circular speed, Earth curves away as fast as the projectile falls. Gravity points to the centre. Each sector takes the same time and covers the same area. That’s Kepler’s second law. We launch at 15.8 km, ignore air and Earth’s spin, and draw Earth slightly smaller.'],
    ['卫星在近地点加速，能抬高另一端的远地点。试试从 7.9 调到 9.6 km/s，看看轨道哪一端变得最高。',
      'A short forward burn at the low point raises the opposite side of a satellite orbit. Compare 7.9 and 9.6 km/s. Which end moves out?'],
  ],
  mars: [
    ['拖火星到金圈，试试加速 2.94 km/s。霍曼转移从地球轨道（1 AU）到火星轨道（1.524 AU），沿椭圆走半圈，约用 259 天。火星也走了约 136°，所以起飞时它要领先约 44°。',
      'Drag Mars to the gold ring and try a 2.94 km/s burn. A Hohmann transfer from Earth’s orbit (1 AU) to Mars’s (1.524 AU) takes about 259 days to trace half an ellipse. Mars travels about 136° in that time, so it needs a head start of about 44°.'],
    ['任务组用这个窗口节省燃料。这里把行星轨道看作圆，飞进火星约 58 万公里的引力影响球就算交会。要留在火星旁还得减速。',
      'Mission planners save fuel by choosing a launch window. Here the orbits are circular. Entering the 577,000 km sphere of influence counts as an encounter. Staying at Mars takes another burn.'],
  ],
  stars: [
    ['引力向内压，热气体和辐射的压力向外撑。大质量恒星更亮，燃料用得更快。聚变到铁便不能再供能。图中半径按对数缩放，聚变层厚度仅作示意。晚期拉长了，8 和 20 个太阳质量是模型分界。',
      'Pressure from hot gas and radiation balances gravity. Massive stars shine brighter and burn fuel faster. Fusion stops yielding energy at iron. The radius uses a log scale and shell widths are illustrative. Late stages are stretched. The 8 and 20 solar mass cutoffs are approximate.'],
    ['一个星团的恒星几乎同时诞生。找出还在核心燃烧氢的最大质量，就能估出星团年龄。试比较太阳和 8 倍太阳质量的主序寿命。',
      'Stars in a cluster form together. The most massive star still fusing hydrogen in its core gives astronomers a clock for the whole cluster. Compare the lifetimes at 1 and 8 solar masses.'],
  ],
  lens: [
    ['光沿弯曲时空中的零测地线前进。金圈是事件视界，半径为 rₛ。虚线圈是光子球。瞄准距离 b 小于 2.598 rₛ 时，光被捕获，图中画成橙红色。悬停在半径 r 处的钟，每过远方的 1 秒只走 √(1 − rₛ/r) 秒。',
      'Light follows null geodesics in curved spacetime. The gold circle marks the horizon at rₛ and the dashed ring marks the photon sphere. Incoming rays with b below 2.598 rₛ are captured, shown in coral. A clock hovering at r ticks √(1 − rₛ/r) seconds per second at infinity.'],
    ['事件视界望远镜利用黑洞旁弯曲的光研究黑洞阴影。地球引力也会影响时间，导航卫星必须校正钟速，才能算准位置。',
      'The Event Horizon Telescope uses bent light to study a black hole’s shadow. Even Earth changes clock rates. Navigation satellites correct for relativity to keep your position accurate.'],
  ],
  moon: [
    ['平时总有半个月球被太阳照亮。月相取决于我们看见其中多少。月球轨道倾斜约 5°，多数朔望都错过影子。图中固定交点方向，放大了天体和影锥。',
      'Normally the Sun lights half the Moon. The part we see makes the phase. A 5° tilt keeps most new and full moons out of eclipse. Here the node line is fixed and bodies and shadows are enlarged.'],
    ['预报日食要算出月影落到哪里。深色的本影里能看到日全食，浅色的半影里只能看到日偏食。月全食时，地球大气折射来的红光照亮月面。',
      'Eclipse maps track the Moon’s shadow. The dark umbra gives totality and the lighter penumbra a partial eclipse. During a lunar eclipse Earth’s atmosphere bends red sunlight onto the Moon.'],
  ],
  seasons: [
    ['北半球夏天，太阳升得更高，白昼更长。同一束光在地面占的面积是 A₀ / sin α。地球反而在 1 月最近、7 月最远。把倾角调到 0° 看看。',
      'In northern summer the Sun climbs higher and days last longer. A beam covers A₀ / sin α on level ground. Earth is closest in January and farthest in July. Try zero tilt.'],
    ['太阳能工程师用太阳高度角选择面板倾角。这里算北纬 40° 正午水平面每平方米收到的功率，忽略云和大气吸收。',
      'Solar engineers use the Sun’s altitude to tilt panels. The reading is noon power per square metre on level ground at 40° N, before atmospheric absorption or clouds.'],
  ],
  scale: [
    ['刻度每加 1，距离就乘 10。光在真空中每秒走约 299,792 千米。光年是光走一年的距离。可观测宇宙的直径用今天的距离量，空间本身也在膨胀。',
      'Each step of the scale multiplies distance by ten. Light travels 299,792 km each second in vacuum. A light-year is a distance. The observable diameter uses present distances in expanding space.'],
    ['地球向月球发射激光，量出反射回来的时间，乘以光速再除以 2，就能测出地月距离。这里发的是单程光。',
      'Lunar laser ranging measures the round trip to a reflector on the Moon. Multiply the time by light speed and divide by two to get the distance. The pulse here travels one way.'],
  ],
};
