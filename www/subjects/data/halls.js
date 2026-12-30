import { PHYSICS } from './physics.js'
import { CHEMISTRY_ROOMS, CHEMISTRY_EXHIBITS } from './chemistry.js'

export const ROOMS = [
  {id:'optics',zh:'光学',en:'Optics'},
  {id:'mechanics',zh:'力学',en:'Mechanics'},
  {id:'circuits',zh:'电路',en:'Circuits'},
]

export const BRANCHES = [
  { icon: 'π', zh: '数学', en: 'Maths' },
  { icon: '🌱', zh: '生命', en: 'Life' },
  { icon: '🌏', zh: '地球', en: 'Earth' },
  { icon: '⚙', zh: '工程', en: 'Engineering' },
]

export const HALLS = [
  { id: 'physics', zh: '物理馆', en: 'Physics Hall', available: true, rooms: ROOMS, exhibits: PHYSICS },
  { id: 'chemistry', zh: '化学馆', en: 'Chemistry Hall', available: true, rooms: CHEMISTRY_ROOMS, exhibits: CHEMISTRY_EXHIBITS },
]
