export function findNode(root,name) {
  let found = root.getObjectByName(name)
  if (!found) root.traverse(node => {
    if (!found && node.name.toLowerCase().startsWith(name.toLowerCase())) found = node
  })
  return found
}

// Trim the empty side margins while keeping the brass studs on the border.
// Leave the actual fulcrum rail and circuit posts in world units.
export function narrowBoard(node,factor) {
  const plinth=node('BoardPlinth')
  plinth.scale.x=node('BoardMat').scale.x=factor
  for(const part of plinth.parent.children) if(part.name.startsWith('Stud_')) part.position.x*=factor
}
