import { PHYSICS } from './physics.js'
import { CHEMISTRY_ROOMS, CHEMISTRY_EXHIBITS } from './chemistry.js'
import { BIOLOGY_ROOMS, BIOLOGY_EXHIBITS } from './biology.js'

export const ROOMS = [
  {id:'optics',zh:'光学',en:'Optics'},
  {id:'mechanics',zh:'力学',en:'Mechanics'},
  { id: 'circuits', zh: '电磁', en: 'Electricity & Magnetism' },
  { id: 'waves', zh: '声波', en: 'Sound & Waves' },
]

export const BRANCHES = [
  { zh: '数学', en: 'Maths', icon: 'M3 20 13 3l8 17H3Zm3-5h5v5M16 8l-3 2' },
  { zh: '地球', en: 'Earth', icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z' },
  { zh: '工程', en: 'Engineering', icon: 'M3 20V9m18 11V9M2 14h20M3 10q9-13 18 0M7 6v8m5-10v10m5-8v8' },
]

export const HALLS = [
  { id: 'physics', zh: '物理馆', en: 'Physics Hall', available: true, rooms: ROOMS, exhibits: PHYSICS },
  { id: 'chemistry', zh: '化学馆', en: 'Chemistry Hall', available: true, rooms: CHEMISTRY_ROOMS, exhibits: CHEMISTRY_EXHIBITS },
  { id: 'biology', zh: '生物馆', en: 'Biology Hall', available: true, rooms: BIOLOGY_ROOMS, exhibits: BIOLOGY_EXHIBITS },
]
