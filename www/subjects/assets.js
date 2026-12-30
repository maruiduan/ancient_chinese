// Keep menu thumbnails, foreground loads and idle prefetch on the same revision.
const revisions = {
  magnet_field:'20261230h', gear_train:'20261230h', light_shadows:'20261230h',
  lever_balance:'20261230e', circuit_board:'20261230f',
  prism_rainbow:'20261230e', marble_coaster:'20261230e', chem_lab:'20261230e',
  pulley_hoist:'20261230f', buoyancy_tank:'20261230e', flame_colors:'20261230e'
}
export function exhibitAsset(id, preview=false) {
  const path = preview ? 'previews/'+id+'.webp' : 'models/'+id+'.glb'
  const url = new URL('./assets/'+path,import.meta.url)
  if (revisions[id]) url.searchParams.set('v',revisions[id])
  return url.href
}
