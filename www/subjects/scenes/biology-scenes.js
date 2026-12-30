import { seedSprout } from './seed-sprout.js'
import { findNode } from './nodes.js'

const scenes = {seed_sprout:seedSprout}

export function biologyScene(id,root,state,onChange) {
  return scenes[id](root,name=>findNode(root,name),state,onChange)
}
