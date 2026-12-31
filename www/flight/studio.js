import { T, vec, newPalette, tau } from './model.js'
import { releaseObject } from '../shared/three-loader.js?v=20ecaabb3d6a'
import { readRGBE } from '../subjects/scenes/rgbe.js'
import { drawDiagram } from './canvas.js'

export function frameCamera(camera, { w, h, y, pitch, yaw }, width, height) {
  const scale = Math.min(width / w, (height - (width < 550 ? 77 : 98)) / h)
  const xSpan = width / (2 * scale), ySpan = height / (2 * scale)
  const target = vec(0, y + 7 / scale, 0)
  Object.assign(camera, { left:-xSpan, right:xSpan, top:ySpan, bottom:-ySpan })
  camera.position.setFromSphericalCoords(22, Math.PI / 2 - pitch, yaw).add(target)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

// The number is well above the water. Give both it and the glowing ring
// a finger-sized target, measured in CSS pixels on the actual camera.
export function hitsBuoy({ face, mark }, camera, width, height, x, y) {
  const scale = width / (camera.right - camera.left)
  function near(object, radius) {
    const p = object.getWorldPosition(vec()).project(camera)
    return Math.hypot((x - .5 - p.x / 2) * width, (y - .5 + p.y / 2) * height) <=
      Math.max(23, radius * scale + 12)
  }
  return near(face, .30) || near(mark, .66)
}

export function studio(host, gesture, invalidate) {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80)
  const scene = new T.Scene()
  const key = new T.DirectionalLight(0xffefda, 2.32)
  key.position.set(-6, 10, 6)
  key.castShadow = true
  key.shadow.mapSize.setScalar(1536)
  key.shadow.normalBias = .016
  key.shadow.bias = -.00025
  Object.assign(key.shadow.camera, { left:-7, right:7, top:8, bottom:-7, near:.1, far:30 })
  key.shadow.camera.updateProjectionMatrix()
  const rim = new T.DirectionalLight(0xfff6e2, 1.55)
  rim.position.set(3, 6, -4)
  scene.add(key, rim, new T.HemisphereLight(0xfffbf4, 0xecc5ac, 1.42))

  let canvas = host.querySelector('canvas'), gl, ctx, software, station, build, exhibit, root
  let width, height, portrait, active, burst
  const ray = new T.Raycaster(), sea = new T.Plane(vec(0, 1, 0), 0)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  function fallback() {
    if (ctx) return
    const replacement = canvas.cloneNode(false)
    canvas.replaceWith(replacement)
    canvas = replacement
    canvas.dataset.renderer = '2d'
    ctx = canvas.getContext('2d', { willReadFrequently:true })
    gl?.dispose()
    gl = null
    scene.environment?.dispose()
    scene.environment = null
    if (root) releaseObject(root)
    if (build) resize()
  }
  try {
    const context = new URLSearchParams(location.search).get('renderer') === '2d' ? null :
      canvas.getContext('webgl2', { alpha:true, antialias:true })
    if (!context) fallback()
    else {
      const ext = context.getExtension('WEBGL_debug_renderer_info')
      software = /swiftshader|llvmpipe|software/i.test(context.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER))
      gl = new T.WebGLRenderer({ canvas, context, alpha:true, antialias:true })
      canvas.dataset.renderer = 'webgl'
      gl.shadowMap.enabled = !software
      gl.shadowMap.type = T.PCFSoftShadowMap
      gl.toneMapping = T.ACESFilmicToneMapping
      gl.toneMappingExposure = 1.04
      canvas.addEventListener('webglcontextlost', fallback, { once:true })
      // Avoid prefiltering an HDR cubemap on the CPU in software WebGL.
      if (!software && context.getExtension('EXT_color_buffer_float')) {
        fetch('../subjects/assets/env/studio_small_09_256.hdr').then(r => r.arrayBuffer()).then(data => {
          if (gl) { scene.environment = readRGBE(new Uint8Array(data)); invalidate() }
        }).catch(() => {}) // Keep direct lighting on devices without HDR.
      }
    }
  } catch { fallback() }

  function resize() {
    invalidate()
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height || !build) return
    const dpr = Math.min(devicePixelRatio, software ? 1 : 2)
    if (ctx) {
      // A late ResizeObserver notification can follow the first frame of
      // a station. Assigning even the same width or height erases that frame.
      const w = Math.floor(width * dpr), h = Math.floor(height * dpr)
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      return
    }
    const tall = width / height < 1.1
    if (!exhibit || tall !== portrait) {
      if (root) releaseObject(root)
      newPalette()
      root = new T.Group()
      portrait = tall
      exhibit = build(root, portrait)
      scene.add(root)
    }
    frameCamera(camera, exhibit.view, width, height)
    gl.setPixelRatio(dpr)
    gl.setSize(width, height, false)
  }

  // A captured pointer keeps operating the same mechanism outside its silhouette.
  // Intersect the actual basin plane so a tap can steer to a world position.
  function event(e, phase) {
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height
    let water, buoy
    if (gl && station === 'boat' && phase === 'end') {
      buoy = exhibit.marks.findIndex(mark => hitsBuoy(mark, camera, rect.width, rect.height, x, y))
      ray.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, camera)
      const p = ray.ray.intersectPlane(sea, vec())
      if (p) water = [p.x, -p.z]
    } else if (station === 'boat' && phase === 'end') {
      const unit = Math.min(width / 10.8, (height - 96) / 8.2)
      water = [(x - .5) * width / unit, ((.5 - y) * height + 6) / unit]
    }
    const dx = x - active.x, dy = y - active.y
    const distance = Math.hypot(dx * rect.width, dy * rect.height)
    gesture({ phase, x, y, dx, dy, distance, water, buoy })
  }
  host.addEventListener('pointerdown', e => {
    if (active || e.target !== canvas || e.button !== 0) return
    const r = canvas.getBoundingClientRect()
    active = { id:e.pointerId, x:(e.clientX - r.left) / r.width, y:(e.clientY - r.top) / r.height }
    canvas.setPointerCapture(e.pointerId)
    event(e, 'start')
  })
  host.addEventListener('pointermove', e => {
    if (e.pointerId === active?.id) event(e, 'move')
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    host.addEventListener(name, e => {
      if (e.pointerId !== active?.id) return
      event(e, name === 'pointerup' ? 'end' : 'cancel')
      active = null
    })
  }
  new ResizeObserver(resize).observe(host)

  // A brief shower of paper confetti also works in the software view.
  function celebrate() {
    if (reduced.matches) return
    burst = document.createElement('canvas')
    burst.className = 'confetti'
    burst.setAttribute('aria-hidden', 'true')
    burst.width = width
    burst.height = height
    host.append(burst)
    const layer = burst, c = layer.getContext('2d'), start = performance.now()
    function draw(now) {
      const t = (now - start) / 1350
      if (t > 1 || layer !== burst) return layer.remove()
      c.clearRect(0, 0, width, height)
      c.globalAlpha = Math.min(1, 3 - 3 * t)
      for (let i = 0; i < 54; i++) {
        c.save()
        const angle = i * 2.4, radius = (1 - (1 - t) ** 3) * (.21 + i % 7 * .045)
        c.translate(width * (.5 + radius * Math.cos(angle)), height * (.42 + radius * Math.sin(angle) + t * (t - .46)))
        c.rotate(t * tau * (i % 3 + 1))
        c.fillStyle = ['#df7041', '#1c9185', '#e6ae31', '#4582b1'][i % 4]
        c.fillRect(-4, -2, 9, 5)
        c.restore()
      }
      requestAnimationFrame(draw)
    }
    requestAnimationFrame(draw)
  }
  return {
    celebrate,
    mount(id, factory, label) {
      station = id
      build = factory
      active = exhibit = burst = null
      canvas.setAttribute('aria-label', label)
      resize()
    },
    draw(state, time, dt, valve) {
      if (ctx) drawDiagram(ctx, width, height, station, state, time, valve)
      else {
        exhibit.update(state, time, dt, valve)
        gl.render(scene, camera)
      }
    },
  }
}
