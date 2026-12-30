import { lever } from "./lever.js"
import { circuit } from "./circuit.js"
import { prism,coaster } from './boutique-physics.js'
import { pulley } from './pulley.js'
import { tank } from './tank.js'
import { magnet } from './magnet.js'
import { gears } from './gears.js'
import { shadows } from './shadows.js'
import { findNode } from './nodes.js'

const scenes = {prism_rainbow:prism, marble_coaster:coaster, lever_balance:lever, circuit_board:circuit, pulley_hoist:pulley, buoyancy_tank:tank,
  magnet_field:magnet, gear_train:gears, light_shadows:shadows}

export function physicsScene(id,root,state,onChange) {
  return scenes[id](root,name=>findNode(root,name),state,onChange)
}
