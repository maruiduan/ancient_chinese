export * from './catalogue.js'
export { DISCIPLINES, DISCIPLINE_MAP } from './disciplines.js'
export { WHICH_FIRST_PAIRS, SORT_CHALLENGES, QUIZ_QUESTIONS } from './games.js'
export { yearsAgoToCalendar, COSMIC_CALENDAR_EVENTS } from './calendar.js'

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
