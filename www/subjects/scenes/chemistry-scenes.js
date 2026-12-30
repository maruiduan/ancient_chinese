import { chemLab } from './boutique-chemistry.js'
import { flameColors } from './flame.js'
import { findNode } from './nodes.js'

const scenes = {chem_lab:chemLab, flame_colors:flameColors}

export function chemistryScene(id,root,state,onChange) {
  return scenes[id](root,name=>findNode(root,name),state,onChange)
}
