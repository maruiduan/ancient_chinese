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
};

export const explanations = {
  cannon: [
    ['炮弹一直在下落。横着飞得够快，地面也恰好弯下去，炮弹就能绕地飞。引力指向地心，所以相同时间扫过的面积相等。这里从高 15.8 km 的山顶发射，忽略空气和地球自转，地球略缩小。',
      'At circular speed, Earth curves away as fast as the projectile falls. Gravity points to the centre, so the orbit sweeps out equal areas in equal times. We launch at 15.8 km, ignore air and Earth’s spin, and draw Earth slightly smaller.'],
    ['卫星在近地点加速，能抬高另一端的远地点。试试从 7.9 调到 9.6 km/s，看看轨道哪一端变得最高。',
      'A short forward burn at the low point raises the opposite side of a satellite orbit. Compare 7.9 and 9.6 km/s. Which end moves out?'],
  ],
  mars: [
    ['霍曼转移让飞船沿椭圆走半圈，约用 259 天。这时火星也走了约 136°。所以起飞时火星要领先约 44°，两者才能同时到达。',
      'A Hohmann transfer takes about 259 days to trace half an ellipse. Mars travels about 136° in that time, so it needs a head start of about 44° to meet the probe.'],
    ['任务组用这个窗口节省燃料。这里把行星轨道看作圆，飞进火星约 58 万公里的引力影响球就算交会。要留在火星旁还得减速。',
      'Mission planners save fuel by choosing a launch window. Here the orbits are circular. Entering the 577,000 km sphere of influence counts as an encounter. Staying at Mars takes another burn.'],
  ],
  stars: [
    ['引力向内压，热气体和辐射的压力向外撑。大质量恒星更亮，燃料用得更快。聚变到铁便不能再供能。图中拉长了晚期，8 和 20 个太阳质量是模型分界。',
      'Pressure from hot gas and radiation balances gravity. Massive stars shine brighter and burn fuel faster. Fusion stops yielding energy at iron. Late stages are stretched and the 8 and 20 solar mass cutoffs are approximate.'],
    ['一个星团的恒星几乎同时诞生。找出还在核心燃烧氢的最大质量，就能估出星团年龄。试比较太阳和 8 倍太阳质量的主序寿命。',
      'Stars in a cluster form together. The most massive star still fusing hydrogen in its core gives astronomers a clock for the whole cluster. Compare the lifetimes at 1 and 8 solar masses.'],
  ],
  lens: [
    ['光沿弯曲时空中的零测地线前进。瞄准距离 b 小于 2.598 rₛ 时，光被捕获。悬停在半径 r 处的钟，每过远方的 1 秒只走 √(1 − rₛ/r) 秒。',
      'Light follows null geodesics in curved spacetime. Rays from far away with b below 2.598 rₛ are captured. A clock hovering at r ticks √(1 − rₛ/r) seconds per second at infinity.'],
    ['事件视界望远镜利用黑洞旁弯曲的光研究黑洞阴影。地球引力也会影响时间，导航卫星必须校正钟速，才能算准位置。',
      'The Event Horizon Telescope uses bent light to study a black hole’s shadow. Even Earth changes clock rates. Navigation satellites correct for relativity to keep your position accurate.'],
  ],
  moon: [
    ['平时总有半个月球被太阳照亮。月相取决于我们看见其中多少。月球轨道倾斜约 5°，多数朔望都错过影子。图中固定交点方向，放大了天体和影锥。',
      'Normally the Sun lights half the Moon. The part we see makes the phase. A 5° tilt keeps most new and full moons out of eclipse. Here the node line is fixed and bodies and shadows are enlarged.'],
    ['预报日食要算出月影落到哪里。本影里能看到日全食，半影里只能看到日偏食。月全食时，地球大气折射来的红光照亮月面。',
      'Eclipse maps track the Moon’s shadow. The umbra gives totality and the penumbra a partial eclipse. During a lunar eclipse Earth’s atmosphere bends red sunlight onto the Moon.'],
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
