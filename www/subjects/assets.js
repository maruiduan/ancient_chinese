// Keep menu thumbnails, foreground loads and idle prefetch on the same revision.
const revisions = {
  lever_balance:'20261230a', circuit_board:'20261230a',
  prism_rainbow:'20261230c', marble_coaster:'20261230c', chem_lab:'20261230c',
  pulley_hoist:'20261230d', buoyancy_tank:'20261230d', flame_colors:'20261230d'
}
export function exhibitAsset(id, preview=false) {
  const path = preview ? 'previews/'+id+'.webp' : 'models/'+id+'.glb'
  const url = new URL('./assets/'+path,import.meta.url)
  if (revisions[id]) url.searchParams.set('v',revisions[id])
  return url.href
}
