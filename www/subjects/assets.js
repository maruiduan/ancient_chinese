// Keep menu thumbnails, foreground loads and idle prefetch on the same revision.
const revisions = {
  lever_balance:'20261230a', circuit_board:'20261230a',
  prism_rainbow:'20261230c', marble_coaster:'20261230c', chem_lab:'20261230c',
  newtons_cradle: '20261230a', eye_lens_focus: '20261230a',
  density_rainbow: '20261230b', lemon_battery: '20261230a'
}
export function exhibitAsset(id, preview=false) {
  if (id === 'newton_cradle') id = 'newtons_cradle'
  const path = preview ? 'previews/'+id+'.webp' : 'models/'+id+'.glb'
  const url = new URL('./assets/'+path,import.meta.url)
  if (revisions[id]) url.searchParams.set('v',revisions[id])
  return url.href
}
