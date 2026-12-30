import * as THREE from './three/three.module.js'

const models = new Map()
let maxAnisotropy = 1

export function setMaxAnisotropy(value) {
  maxAnisotropy = value
}

function resolveURL(url, baseUrl) {
  const base = globalThis.document?.baseURI || import.meta.url
  return new URL(url, baseUrl ? new URL(baseUrl, base) : base).href
}

// Procedural exhibits only use resource disposal. Keep the decoder (and
// its WebAssembly initialization) off pages that never request a GLB.
async function loadModel(key, progress) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('./three/addons/loaders/GLTFLoader.js'),
    import('./three/addons/libs/meshopt_decoder.module.js'),
  ])
  MeshoptDecoder.ready?.catch?.(() => {})
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(key, progress)
}

// Cache the unmodified scene so normalized and raw callers share a request.
function requestModel(key, report) {
  if (!models.has(key)) {
    const pending = loadModel(key, (event) => {
      if (!report) return
      const total = event.total || 0
      const loaded = event.loaded || 0
      const ratio = total > 0 ? Math.min(0.92, (loaded / total) * 0.92) : Math.min(0.85, loaded / 900000)
      report(ratio, { loaded, total })
    }).then(({ scene, animations }) => ({ scene, animations })).catch((error) => {
      models.delete(key)
      throw error
    })
    models.set(key, pending)
  }
  return models.get(key)
}

function cloneScene(scene) {
  const copy = scene.clone(true)
  const materials = new Map()
  const textures = new Map()
  function cloneMaterial(source) {
    if (materials.has(source)) return materials.get(source)
    const mat = source.clone()
    for (const [slot, map] of Object.entries(mat)) {
      if (!map?.isTexture) continue
      if (!textures.has(map)) textures.set(map, map.clone())
      mat[slot] = textures.get(map)
      mat[slot].anisotropy = maxAnisotropy
    }
    materials.set(source, mat)
    return mat
  }

  const skins = []
  copy.traverse((node) => {
    if (node.isSkinnedMesh) skins.push(node)
    if (node.isMesh) node.castShadow = node.receiveShadow = true
    if (node.geometry && !node.isSprite) node.geometry = node.geometry.clone()
    if (node.material) {
      node.material = Array.isArray(node.material)
        ? node.material.map(cloneMaterial)
        : cloneMaterial(node.material)
    }
  })
  // SkinnedMesh.copy keeps the original skeleton and bone references.
  if (skins.length) {
    const bones = new Map()
    function indexBones(source, target) {
      if (source.isBone) bones.set(source, target)
      source.children.forEach((child, i) => indexBones(child, target.children[i]))
    }
    indexBones(scene, copy)
    for (const mesh of skins) {
      const { bones: joints, boneInverses } = mesh.skeleton
      mesh.skeleton = new THREE.Skeleton(joints.map(bone => bones.get(bone)), boneInverses.map(m => m.clone()))
    }
  }
  return copy
}

export async function loadGLBAsset(url, report, options = {}) {
  const { baseUrl, normalize = true } = options
  const key = resolveURL(url, baseUrl)
  const cached = models.has(key)
  const model = await requestModel(key, report)
  if (cached) report?.(0.9, { cached: true })

  const scene = cloneScene(model.scene)
  const animations = model.animations.map(clip => clip.clone())
  if (!normalize) return { root: scene, animations }

  // Keep the outer group free for exhibit transforms.
  const root = new THREE.Group()
  const normalized = new THREE.Group()
  const bounds = model.bounds ??= new THREE.Box3().setFromObject(scene, true)
  const center = bounds.getCenter(new THREE.Vector3())
  if (!bounds.isEmpty()) center.y = bounds.min.y
  const scale = 1 / (Math.max(...bounds.getSize(new THREE.Vector3()).toArray()) || 1)
  normalized.position.copy(center).multiplyScalar(-scale)
  normalized.scale.setScalar(scale)
  normalized.add(scene)
  root.add(normalized)
  return { root, animations }
}

export async function loadGLB(url, report, options = {}) {
  return (await loadGLBAsset(url, report, options)).root
}

export function prefetchGLB(url, options = {}) {
  const run = async () => {
    try {
      await requestModel(resolveURL(url, options.baseUrl))
    } catch {
      // A foreground request can retry a failed prefetch.
    }
  }
  if (globalThis.requestIdleCallback) globalThis.requestIdleCallback(run)
  else setTimeout(run, 300)
}

export function releaseObject(root) {
  if (!root) return
  root.removeFromParent()
  const resources = new Set()
  root.traverse((node) => {
    if (node.isInstancedMesh) resources.add(node)
    if (node.isSkinnedMesh) resources.add(node.skeleton)
    if (node.geometry && !node.isSprite) resources.add(node.geometry)
    for (const mat of [].concat(node.material || [])) {
      resources.add(mat)
      for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value)
    }
  })
  for (const resource of resources) resource.dispose()
}
