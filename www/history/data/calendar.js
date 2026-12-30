import { TURNING_POINTS, CARD_MAP } from './catalogue.js'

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
