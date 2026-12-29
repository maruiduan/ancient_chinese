import * as T from '/shared/three/three.module.js'
import { OrbitControls } from '/shared/three/addons/controls/OrbitControls.js'
import { loadGLB, prefetchGLB, releaseObject, setMaxAnisotropy } from '/shared/three-loader.js'
import { physicsScene } from './physics-scenes.js'

const asset = id => new URL('../assets/models/' + id + '.glb', import.meta.url).href
let renderer

function studio(dark) {
  const scene = new T.Scene()
  if (dark) scene.background = new T.Color(0x11172c)
  scene.add(new T.HemisphereLight(0xfff9ed, 0xb4a7a2, dark ? 1.1 : 2))
  const key = new T.DirectionalLight(0xffedd6, dark ? 1.6 : 2.5)
  key.position.set(-3,5,4)
  const rim = new T.DirectionalLight(0xbcdcff, 2)
  rim.position.set(2,3,-4)
  scene.add(key,rim)
  return scene
}

export function openStage(host, id, next, state, progress) {
  if (!renderer) {
    renderer = new T.WebGLRenderer({antialias:true, alpha:true})
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.toneMapping = T.ACESFilmicToneMapping
    setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy())
  }
  const canvas = renderer.domElement
  host.append(canvas)
  const camera = new T.PerspectiveCamera(36,1,.03,100)
  const controls = new OrbitControls(camera,canvas)
  controls.enableDamping = true
  controls.enablePan = false
  let root, scene, activeScene, frame, observer, disposed = false
  let elapsed = 0, last = 0
  function resetCamera() {
    if (!activeScene) return
    const {view:[width,height,y,x=.24,elevation=.38]} = activeScene
    // Flush pending drag inertia before placing the camera.
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    controls.target.set(0,y,0)
    const distance = Math.max(height,width/camera.aspect) / (2*Math.tan(Math.PI/10))
    controls.minDistance = distance * .34
    controls.maxDistance = distance * 3
    camera.position.set(x,elevation,1).setLength(distance).add(controls.target)
    controls.update()
  }
  let width, height
  function resize() {
    const {clientWidth:w,clientHeight:h} = host
    if (!w || !h || (width === w && height === h)) return
    width = w
    height = h
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    resetCamera()
  }
  function animate(now) {
    const dt = last ? Math.min(.075,(now-last)/1000) : 0
    last = now
    elapsed += dt
    activeScene.update(dt,elapsed,state)
    controls.update()
    renderer.render(scene,camera)
    frame = requestAnimationFrame(animate)
  }
  const ready = loadGLB(asset(id),progress,{normalize:false}).then(model => {
    if (disposed) return releaseObject(model)
    root = model
    activeScene = physicsScene(id,root,state)
    scene = studio(activeScene.darkStage)
    scene.add(root)
    observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    animate(performance.now())
    progress(1,{})
    prefetchGLB(asset(next))
  })
  return {
    ready, resetCamera,
    action(key) { activeScene?.action?.(key) },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer?.disconnect()
      controls.dispose()
      activeScene?.dispose?.()
      releaseObject(root)
      renderer.renderLists.dispose()
      canvas.remove()
    }
  }
}
