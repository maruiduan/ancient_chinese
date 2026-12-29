export function findNode(root,name) {
  let found = root.getObjectByName(name)
  if (!found) root.traverse(node => {
    if (!found && node.name.toLowerCase().startsWith(name.toLowerCase())) found = node
  })
  return found
}
