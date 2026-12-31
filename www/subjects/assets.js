// Keep menu thumbnails, foreground loads and idle prefetch on the same revision.
const revisions = {
  force_cart:'20261231b', falling_race:'20261231b', wedge_split:'20261231b', screw_jack:'20261231b', water_pressure:'20261231b',
  ice_steam:'20261231b', lens_focus:'20261231b', coil_crane:'20261231b', motor_dynamo:'20261231b', rail_brake:'20261231b',
  inclined_plane:'20261231a', buoyancy_tank:'20261231a', optical_prism:'20261231a', circuit_lab_v2:'20261231a',
  pulley_system:'20261230j', sound_waves:'20261230j', seed_sprout:'20261230j',
  magnet_field:'20261230h', gear_train:'20261230h', light_shadows:'20261230i',
  lever_balance:'20261230e', circuit_board:'20261230f',
  prism_rainbow:'20261230e', marble_coaster:'20261230e', chem_lab:'20261230e',
  pulley_hoist:'20261230f', flame_colors:'20261230e'
}
export function exhibitAsset(id, preview=false) {
  const path = preview ? 'previews/'+id+'.webp' : 'models/'+id+'.glb'
  const url = new URL('./assets/'+path,import.meta.url)
  if (revisions[id]) url.searchParams.set('v',revisions[id])
  return url.href
}
