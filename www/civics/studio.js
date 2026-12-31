import * as T from '/shared/three/three.module.js'
// Other halls may have cached the old version which needs an inline import map.
import { OrbitControls } from '/shared/three/addons/controls/OrbitControls.js?v=fbbc9eb6f89f'
import { canvasRenderer } from './canvas.js'

export const clamp = t => Math.max(0, Math.min(1, t))
export const smooth = t => clamp(t)**2 * (3 - 2*clamp(t))
export const spring = t => t <= 0 ? 0 : 1 - Math.exp(-7*t)*(Math.cos(11*t) + .636*Math.sin(11*t))

function webglRenderer(canvas, context) {
  const gl = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const debug = context.getExtension('WEBGL_debug_renderer_info')
  const software = /SwiftShader|llvmpipe|softpipe|software/i.test(context.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER))
  gl.setPixelRatio(software ? 1 : Math.min(2, devicePixelRatio))
  gl.outputColorSpace = T.SRGBColorSpace
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const key = new T.DirectionalLight(0xffefdc, 2.16)
  key.position.set(-7, 11, 6)
  key.castShadow = true
  key.shadow.mapSize.setScalar(software ? 640 : 1536)
  key.shadow.normalBias = .014
  key.shadow.bias = -.00028
  Object.assign(key.shadow.camera, { left: -7.8, right: 7.8, top: 7.8, bottom: -7.8, near: .1, far: 31 })
  key.shadow.camera.updateProjectionMatrix()
  const rim = new T.DirectionalLight(0xd0e8ff, 1.24)
  rim.position.set(3, 4, -6)
  scene.add(key, rim, new T.HemisphereLight(0xfffcf0, 0xe4c3be, 1.68))

  // Batch the many individual pieces by mould and finish. The source graph
  // remains intact for gestures, animation and the software renderer.
  const batches = new Map()
  function render(root, camera) {
    for (const batch of batches.values()) batch.parts.length = 0
    root.traverseVisible(mesh => {
      if (!mesh.isMesh) return
      const key = mesh.geometry.id + mesh.material.name
      if (!batches.has(key)) batches.set(key, { parts: [] })
      batches.get(key).parts.push(mesh)
    })
    for (const batch of batches.values()) {
      const { parts } = batch
      let { instances } = batch
      if (!parts.length) {
        instances.visible = false
        continue
      }
      if (!instances || instances.instanceMatrix.count < parts.length) {
        if (instances) {
          scene.remove(instances)
          instances.dispose()
          instances.material.dispose()
        }
        const source = parts[0].material
        const material = software && source.name === 'clay' ? new T.MeshLambertMaterial() : source.clone()
        material.color.set(0xffffff)
        if (material.name === 'lit') {
          material.emissive.set(0)
          material.color.multiplyScalar(1.5)
        }
        instances = batch.instances = new T.InstancedMesh(parts[0].geometry, material, T.MathUtils.ceilPowerOfTwo(parts.length))
        instances.frustumCulled = false
        // Draw large overlapping discs (grass, beach, water, plinth) last,
        // so fragments hidden by the town can skip lighting entirely.
        instances.renderOrder = parts[0].geometry.parameters.radialSegments >= 48 ? 1 : 0
        instances.castShadow = instances.receiveShadow = !material.transparent
        instances.instanceMatrix.setUsage(T.DynamicDrawUsage)
        scene.add(instances)
      }
      instances.visible = true
      instances.count = parts.length
      for (let i = 0; i<parts.length; i++) {
        instances.setMatrixAt(i, parts[i].matrixWorld)
        instances.setColorAt(i, parts[i].material.color)
      }
      instances.instanceMatrix.needsUpdate = instances.instanceColor.needsUpdate = true
    }
    gl.render(scene, camera)
  }

  return { render, software, size: (w, h) => gl.setSize(w, h, false), dispose: () => {
    for (const { instances } of batches.values()) {
      instances?.dispose()
      instances?.material?.dispose()
    }
    key.shadow.dispose()
    gl.dispose()
  } }
}

export function studio(host, onTap) {
  const preference = new URLSearchParams(location.search).get('renderer')
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 90)
  const ray = new T.Raycaster()
  let canvas, controls, renderer, world, root, down, start = 0, last = 0, elapsed = 0
  let width, height, visible = true, slowFrames = 0, dragging = false

  function resetView() {
    if (!world || !width) return
    const portrait = width/height < 1.08
    const { center } = world.view
    const { span, elevation, yaw } = portrait && world.view.portrait ? world.view.portrait : world.view
    const top = portrait ? 58 : 24
    const bottom = world.view.tray && width < 600 && matchMedia('(max-width:620px)').matches ? 112 : 42
    const units = Math.max(span[0]/width, (span[1]+(portrait ? 1.1 : 0))/(height-top-bottom))
    const offset = (top-bottom)*.5
    camera.left = -width*units/2
    camera.right = -camera.left
    camera.top = (height/2+offset)*units
    camera.bottom = (-height/2+offset)*units
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    controls.target.set(0, center, 0)
    camera.position.setFromSphericalCoords(25, Math.PI/2-elevation-(portrait && !world.view.portrait ? .14 : 0), yaw).add(controls.target)
    camera.zoom = 1
    camera.updateProjectionMatrix()
    controls.update()
    camera.updateMatrixWorld()
  }

  function resize() {
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    renderer.size(width, height)
    resetView()
  }

  function pick(event) {
    if (!root) return
    const bounds = canvas.getBoundingClientRect()
    ray.setFromCamera({ x: 2*(event.clientX-bounds.left)/width-1, y: 1-2*(event.clientY-bounds.top)/height }, camera)
    const meshes = []
    root.traverseVisible(m => { if (m.isMesh) meshes.push(m) })
    for (const hit of ray.intersectObjects(meshes, false)) {
      for (let node = hit.object; node; node = node.parent) {
        if (node.userData.tap) return node.userData.tap
      }
    }
  }

  function bind(target) {
    host.prepend(canvas)
    controls = new OrbitControls(camera, canvas)
    controls.enableDamping = true
    controls.dampingFactor = .115
    controls.enablePan = false
    controls.minPolarAngle = .20
    controls.maxPolarAngle = 1.37
    controls.minZoom = .75
    controls.maxZoom = 2.6
    controls.rotateSpeed = .66
    controls.zoomSpeed = .88
    controls.addEventListener('start', () => { dragging = true })
    controls.addEventListener('end', () => { dragging = false })
    canvas.addEventListener('pointerdown', e => {
      down = e.isPrimary && e.button === 0 ? { id : e.pointerId, x : e.clientX, y : e.clientY } : null
    })
    const moved = e => Math.hypot(e.clientX-down.x, e.clientY-down.y) > (e.pointerType === 'touch' ? 12 : 6)
    canvas.addEventListener('pointermove', e => {
      if (down && moved(e)) down = null
      if (!e.buttons && e.pointerType === 'mouse') canvas.classList.toggle('target', !!pick(e))
    })
    canvas.addEventListener('pointercancel', () => { down = null })
    canvas.addEventListener('pointerup', e => {
      const tap = down && down.id === e.pointerId && !moved(e)
      down = null
      const key = tap && pick(e)
      if (key) {
        const pulse = document.createElement('i')
        pulse.className = 'pulse'
        pulse.style.setProperty('--x', e.offsetX+'px')
        pulse.style.setProperty('--y', e.offsetY+'px')
        host.append(pulse)
        pulse.addEventListener('animationend', () => pulse.remove(), { once: true })
        onTap(key)
      }
    })
    if (target) {
      controls.target.copy(target)
      controls.update()
      if (width && height) renderer.size(width, height)
    } else resize()
  }
  function fallback() {
    const target = controls?.target.clone()
    const label = canvas.getAttribute('aria-label')
    canvas.removeEventListener('webglcontextlost', fallback)
    controls?.dispose()
    renderer?.dispose()
    canvas.remove()
    down = null
    dragging = false
    canvas = document.createElement('canvas')
    canvas.dataset.renderer = '2d'
    if (label) canvas.setAttribute('aria-label', label)
    renderer = canvasRenderer(canvas)
    bind(target)
  }
  canvas = document.createElement('canvas')
  try {
    const context = preference !== '2d' && canvas.getContext('webgl2', {antialias: true, alpha: true})
    if (context) {
      renderer = webglRenderer(canvas, context)
      canvas.dataset.renderer = 'webgl'
      canvas.addEventListener('webglcontextlost', fallback, {once: true})
      bind()
    } else fallback()
  } catch { fallback() }

  function animate(now) {
    requestAnimationFrame(animate)
    if (!world || !visible || document.hidden || !width) { last = 0; return }
    if (canvas.dataset.renderer === '2d' && now-last < 32) return
    // Some CPU WebGL drivers accept the context but take half a second to
    // draw each frame. Keep the same scene and camera on the faster 2D path.
    if (renderer.software && preference !== 'webgl') {
      if (last) slowFrames = Math.max(0, slowFrames + (now-last>160 ? 1 : -.75))
      if (slowFrames >= 4 && !dragging) fallback()
    }
    const dt = last ? Math.min(.2, (now-last)/1000) : 0
    last = now
    elapsed += dt
    world.update(dt, elapsed, Math.max(0, (now-start)/1000))
    controls.update()
    root.updateMatrixWorld()
    camera.updateMatrixWorld()
    if (canvas.dataset.renderer === '2d') renderer.render(root, camera)
    else {
      try { renderer.render(root, camera) } catch {
        fallback()
        renderer.render(root, camera)
      }
    }
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }).observe(host)
  requestAnimationFrame(animate)
  function sync(action) {
    start = performance.now()
    world.sync?.(action)
  }
  return {
    show(build, state) {
      root = new T.Group()
      world = build(root, state)
      elapsed = 0
      last = 0
      sync('start')
      resetView()
    },
    resetView, sync,
  }
}
