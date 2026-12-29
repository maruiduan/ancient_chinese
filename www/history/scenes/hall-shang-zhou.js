import { displayScan } from './stage.js'

export async function buildExhibit(exhibitId, ctx) {
  if (exhibitId === 'tripod_ding') return displayScan(await ctx.loadGLB('./assets/models/ding.glb'), 6.5, 0.45)
  if (exhibitId === 'bo_bell') return displayScan(await ctx.loadGLB('./assets/models/bo_bell.glb'), 7, 0.28)
  if (exhibitId === 'oracle_bone') return displayScan(await ctx.loadGLB('./assets/models/oracle_bone.glb'), 7)
  if (exhibitId === 'bronze_ding') return displayScan(await ctx.loadGLB('./assets/models/shang_fangyi.glb'), 2.2)
  throw new RangeError(exhibitId)
}
