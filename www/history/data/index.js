import { TURNING_POINTS, CARD_MAP } from './catalogue.js'
export * from './catalogue.js'
export { DISCIPLINES, DISCIPLINE_MAP } from './disciplines.js'
export { WHICH_FIRST_PAIRS, SORT_CHALLENGES, QUIZ_QUESTIONS } from './games.js'

const universeAge = 13.8e9
const yearMs = 365 * 24 * 60 * 60 * 1000
const pad = (n, size = 2) => String(n).padStart(size, '0')

/** 将138亿年线性压缩为一个平年，按 UTC 拆分毫秒，月份从 1 开始。 */
export function yearsAgoToCalendar(yearsAgo) {
  if (!Number.isFinite(yearsAgo)) throw new RangeError('距今年数应为有限数')
  const clamped = Math.min(universeAge, Math.max(0, yearsAgo))
  const elapsed = Math.min(yearMs - 1, Math.floor((universeAge - clamped) / universeAge * yearMs))
  const instant = new Date(elapsed) // 1970 年是平年，纪元起点为 1 月 1 日零时 UTC。
  const month = instant.getUTCMonth() + 1
  const day = instant.getUTCDate()
  const hour = instant.getUTCHours()
  const minute = instant.getUTCMinutes()
  const second = instant.getUTCSeconds()
  const millisecond = instant.getUTCMilliseconds()
  const time = [hour, minute, second].map(n => pad(n)).join(':') + '.' + pad(millisecond, 3)
  return { month, day, hour, minute, second, millisecond, time, label: month + '月' + day + '日 ' + time }
}

export const COSMIC_CALENDAR_EVENTS = [
  ...TURNING_POINTS,
  ...['cmb', 'great_oxidation', 'land_colonization', 'diplodocus', 'dino_impact', 'lucy', 'sapiens',
    'qin_emperor', 'apollo_space'].map(id => CARD_MAP[id]),
  { id: 'today', name: '今天', yearsAgo: 0 },
].sort((a, b) => b.yearsAgo - a.yearsAgo).map(({ id, title, name, yearsAgo }) =>
  ({ id, title: title ?? name, yearsAgo, ...yearsAgoToCalendar(yearsAgo) }))

function moment(year, topic) {
  const date = (year < 0 ? '公元前 ' : '公元 ') + Math.abs(year) + ' 年'
  return { id: (year < 0 ? 'bce_' : 'ce_') + Math.abs(year), year, yearsAgo: 2026 - year, title: date + '：' + topic }
}

export const MOMENT_PRESETS = [
  moment(-44, '凯撒遇刺 · 西汉汉元帝'),
  moment(-221, '秦始皇统一中国'),
  moment(-500, '轴心时代 · 孔子与雅典'),
  moment(750, '盛唐 · 阿拉伯黄金时代'),
  moment(1050, '北宋科技高峰 · 欧洲中世纪'),
  moment(1500, '明朝 · 文艺复兴与大航海'),
  moment(1687, '清康熙 · 牛顿《原理》'),
  moment(1969, '阿波罗登月'),
]
