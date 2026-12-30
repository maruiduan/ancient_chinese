import { prism,coaster } from './boutique-physics.js'
import { pulley } from './pulley.js'
import { tank } from './tank.js'
import { findNode } from './nodes.js'

const scenes = {prism_rainbow:prism, marble_coaster:coaster, pulley_hoist:pulley, buoyancy_tank:tank}

export function physicsScene(id,root,state,onChange) {
  return scenes[id](root,name=>findNode(root,name),state,onChange)
}
