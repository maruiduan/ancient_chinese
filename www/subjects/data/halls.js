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

// Shortcuts below the experiments follow the numbered groups on the homepage.
export const BRANCHES = [
  { zh: '天文与航天', en: 'Astronomy & Space', icon: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM5 12c-13 12 26-2 14-4',
    links: [{id:'astro',zh:'星空天文',en:'Astronomy'}, {id:'astrophysics',zh:'天体物理',en:'Astrophysics'}] },
  { zh: '物理与工程', en: 'Physics & Engineering', icon: 'M3 20V9m18 11V9M2 14h20M3 10q9-13 18 0M7 6v8m5-10v10m5-8v8',
    links: [{id:'engineering',zh:'机械与桥梁',en:'Machines & Bridges'}] },
  { zh: '数学', en: 'Mathematics', icon: 'M3 20 13 3l8 17H3Zm3-5h5v5M16 8l-3 2',
    links: [{id:'math',zh:'数学实验',en:'Math Labs'}, {id:'geometry',zh:'几何图形',en:'Geometry'}] },
  { zh: '计算机科学', en: 'Computer Science', icon: 'M3 4h18v13H3zM8 21h8m-4-4v4M7 8l3 2-3 2m6 0h3',
    links: [{id:'cs',zh:'计算机原理',en:'Computing'}, {id:'ai',zh:'AI 专题',en:'AI'}] },
  { zh: '化学', en: 'Chemistry', icon: 'M8 3h8M10 3v7L4 20q-1 1 1 1h14q2 0 1-1l-6-10V3M8 14h8',
    links: [{id:'chemistry',zh:'分子与化学',en:'Molecules & Chemistry'}] },
  { zh: '生命科学', en: 'Life Sciences', icon: 'M5 18Q1 5 21 3q-1 20-16 15ZM3 21l12-12',
    links: [{id:'biology',zh:'生物学',en:'Biology'}, {id:'body',zh:'人体与感官',en:'Human Body & Senses'}] },
  { zh: '地球科学', en: 'Earth Science', icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
    links: [{id:'earth',zh:'地质与气象',en:'Earth & Weather'}] },
  { zh: '历史与社会', en: 'History & Society', icon: 'M2 8l10-5 10 5v1H2zM5 11v7m7-7v7m7-7v7M2 21h20',
    links: [{id:'history',zh:'历史长河',en:'River of Time'}, {id:'civics',zh:'社会与规则',en:'Civics'}] },
  { zh: '语文与人文', en: 'Chinese & Humanities', icon: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    links: [{id:'guwen',zh:'古文',en:'Classical Chinese'}, {id:'hanzi',zh:'汉字探源',en:'Chinese Characters'}] },
  { zh: '英语', en: 'English', icon: 'M4 21 12 3l8 18M7 15h10',
    links: [{id:'phonics',zh:'自然拼读',en:'Phonics'}, {id:'en',zh:'英语跟读',en:'English Reading'}] },
]

export const HALLS = [
  { id: 'physics', zh: '基础物理', en: 'Basic Physics', available: true, rooms: ROOMS, exhibits: PHYSICS },
  { id: 'chemistry', zh: '化学反应', en: 'Chemical Reactions', available: true, rooms: CHEMISTRY_ROOMS, exhibits: CHEMISTRY_EXHIBITS },
  { id: 'biology', zh: '植物生长', en: 'Plant Growth', available: true, rooms: BIOLOGY_ROOMS, exhibits: BIOLOGY_EXHIBITS },
]
