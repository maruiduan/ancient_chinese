import * as T from '/shared/three/three.module.js'
import { OrbitControls } from '/shared/three/addons/controls/OrbitControls.js'
import { loadGLB, prefetchGLB, releaseObject, setMaxAnisotropy } from '/shared/three-loader.js'
import { exhibitAsset as asset } from '../assets.js'

let renderer

function studio(dark, detailed) {
  const scene = new T.Scene()
  if (dark) scene.background = new T.Color(0x11172c)
  else if (detailed) {
    // Include the paper backdrop in the rendered frame, including antialiased edges.
    const paper=document.createElement('canvas')
    paper.width=paper.height=256
    const ctx=paper.getContext('2d')
    const wash=ctx.createRadialGradient(128,90,0,128,90,210)
    wash.addColorStop(0,'#fffdf6')
    wash.addColorStop(1,'#e8dfca')
    ctx.fillStyle=wash
    ctx.fillRect(0,0,256,256)
    scene.background=new T.CanvasTexture(paper)
    scene.background.colorSpace=T.SRGBColorSpace
  }
  scene.add(new T.HemisphereLight(0xfff9ed, 0xb4a7a2, detailed ? .84 : dark ? 1.1 : 2))
  const key = new T.DirectionalLight(0xffedd6, detailed ? 1.9 : dark ? 1.6 : 2.5)
  key.position.set(-3,5,4)
  const rim = new T.DirectionalLight(0xbcdcff, detailed ? 1.35 : 2)
  rim.position.set(2,3,-4)
  scene.add(key,rim)
  return scene
}

export function openStage(createScene, host, id, next, state, progress, onChange) {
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
    const dt = last ? T.MathUtils.clamp((now-last)/1000,0,.075) : 0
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
    activeScene = createScene(id,root,state,onChange)
    scene = studio(activeScene.darkStage,activeScene.studio)
    if (activeScene.studio) {
      scene.environment = reflections()
      scene.environmentIntensity = .24
      finishes(root)
    }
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
      if (scene?.background?.isTexture) scene.background.dispose()
      releaseObject(root)
      renderer.renderLists.dispose()
      canvas.remove()
    }
  }
}

// A small HDR studio panorama. Bright strip lights and a dark horizon give
// polished steel and glass readable reflections even while orbiting.
let studioMap
function reflections() {
  if (studioMap) return studioMap
  const w=256, h=128, pixels=new Uint16Array(w*h*4)
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const u=i/w, v=j/h
    let power = v>.52 ? .14+v*.42 : v>.39 ? .023 : .28
    if ((v>.65 && v<.79 && u<.8) ||
        (v>.37 && v<.7 && (Math.abs(u-.18)<.023 || Math.abs(u-.84)<.035 || Math.abs(u-.48)<.012))) power=5
    const rgb = v>.49 ? [.78,.91,1] : [1,.74,.54]
    pixels.set([...rgb.map(x=>T.DataUtils.toHalfFloat(x*power)),T.DataUtils.toHalfFloat(1)],(j*w+i)*4)
  }
  studioMap = new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
  studioMap.mapping = T.EquirectangularReflectionMapping
  studioMap.needsUpdate = true
  return studioMap
}

// Generate the grain and citrus pores once per exhibit, without image requests.
function finishes(root) {
  let seed=100
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  root.traverse(o=>{
    if (!o.isMesh) return
    const m=o.material
    const peel=m.name==='FFB600'
    if (!peel && m.name!=='803D23') return
    if (o.geometry.attributes.uv) return
    const pos=o.geometry.attributes.position, uv=[]
    for (let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
      uv.push(peel ? .5+Math.atan2(y,x)/(2*Math.PI) : .5+x*.49, .5+z*.49)
    }
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const size=peel ? 128 : 512, data=new Uint8Array(size*size*4)
    for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
      let value
      if (peel) {
        value=random()<.075 ? 52 : 211+random()*44
      } else {
        const drift=1.7*Math.sin(j*.7)+1.2*Math.sin(i*.007+j*.19)
        const grain=j+4*Math.sin(i*.019+j*.042)+2*Math.sin(i*.04-j*.03)
        value=151+35*Math.sin(grain*.51+drift)+19*Math.sin(grain*2.4)+random()*38
      }
      const k=4*(j*size+i)
      data[k]=data[k+1]=data[k+2]=value
      data[k+3]=255
    }
    const texture=new T.DataTexture(data,size,size)
    texture.magFilter=T.LinearFilter
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.generateMipmaps=true
    texture.needsUpdate=true
    m.map=m.bumpMap=texture
    m.bumpScale=peel ? .032 : .0007
    if (!peel) {
      texture.colorSpace=T.SRGBColorSpace
      m.roughness=.78
    }
  })
}
