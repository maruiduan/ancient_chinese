import { PHYSICS } from './physics.js'
import { CHEMISTRY_ROOMS, CHEMISTRY_EXHIBITS } from './chemistry.js'
import { BIOLOGY_ROOMS, BIOLOGY_EXHIBITS } from './biology.js'

export const ROOMS = [
  {id:'optics',zh:'光学',en:'Optics'},
  {id:'mechanics',zh:'力学',en:'Mechanics'},
  { id: 'circuits', zh: '电磁', en: 'Electricity & Magnetism' },
  { id: 'waves', zh: '声波', en: 'Sound & Waves' },
  { id: 'heat', zh: '热与物态', en: 'Heat & Matter' },
]

export const BRANCHES = [
  { id: 'math', zh: '数学实验', en: 'Math', icon: 'M3 20 13 3l8 17H3Zm3-5h5v5M16 8l-3 2' },
  { id: 'earth', zh: '地质与气象', en: 'Earth', icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z' },
  { id: 'engineering', zh: '机械与桥梁', en: 'Engineering', icon: 'M3 20V9m18 11V9M2 14h20M3 10q9-13 18 0M7 6v8m5-10v10m5-8v8' },
]

export const HALLS = [
  { id: 'physics', zh: '基础物理', en: 'Basic Physics', available: true, rooms: ROOMS, exhibits: PHYSICS },
  { id: 'chemistry', zh: '化学反应', en: 'Chemical Reactions', available: true, rooms: CHEMISTRY_ROOMS, exhibits: CHEMISTRY_EXHIBITS },
  { id: 'biology', zh: '植物生长', en: 'Plant Growth', available: true, rooms: BIOLOGY_ROOMS, exhibits: BIOLOGY_EXHIBITS },
]
