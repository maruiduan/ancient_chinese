import { PHYSICS } from './physics.js'
import { CHEMISTRY_ROOMS, CHEMISTRY_EXHIBITS } from './chemistry.js'

export const ROOMS = [
  { id: 'forces', zh: '力与运动', en: 'Forces & motion' },
  { id: 'light', zh: '光的魔术', en: 'Magic of light' },
  { id: 'sound', zh: '声音的秘密', en: 'Secrets of sound' },
  { id: 'em', zh: '电与磁', en: 'Electricity & magnets' },
  { id: 'heat_fluid', zh: '热与水气', en: 'Heat & fluids' },
  { id: 'wonders', zh: '怪现象彩蛋屋', en: 'Wonder room' },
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
