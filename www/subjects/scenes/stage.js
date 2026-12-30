import * as T from '/shared/three/three.module.js'
import { OrbitControls } from '/shared/three/addons/controls/OrbitControls.js'
import { loadGLB, prefetchGLB, releaseObject, setMaxAnisotropy } from '/shared/three-loader.js'
import { exhibitAsset as asset } from '../assets.js'
import { EffectComposer } from '/shared/three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from '/shared/three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from '/shared/three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from '/shared/three/addons/postprocessing/OutputPass.js'
import { readRGBE } from './rgbe.js'
import { bindDrag } from './drag.js'
import { framing } from './framing.js'
import { layoutLabels } from './labels.js'

let renderer, environment, software, hdr
async function panorama() {
  const response=await fetch('/subjects/assets/env/studio_small_09_256.hdr')
  if (!response.ok || !hdr) throw Error('HDR unavailable')
  const tex=readRGBE(new Uint8Array(await response.arrayBuffer()))
  const generator=new T.PMREMGenerator(renderer)
  try { return generator.fromEquirectangular(tex).texture }
  finally { generator.dispose(); tex.dispose() }
}

function studio(dark) {
  const scene=new T.Scene()
  const paper=document.createElement('canvas')
  paper.width=paper.height=512
  const ctx=paper.getContext('2d'), wash=ctx.createRadialGradient(256,230,0,256,230,300)
  wash.addColorStop(0,dark?'#1b2336':'#fffdf6')
  wash.addColorStop(1,dark?'#0a0e18':'#e8dfca')
  ctx.fillStyle=wash
  ctx.fillRect(0,0,512,512)
  scene.background=new T.CanvasTexture(paper)
  scene.background.colorSpace=T.SRGBColorSpace
  const key=new T.DirectionalLight(0xfff2db,1.72)
  key.position.set(-3,5,4)
  key.castShadow=true
  key.shadow.mapSize.setScalar(software?512:1024)
  Object.assign(key.shadow.camera,{left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:.1,far:14})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.009
  key.shadow.bias=-.00035
  const rim=new T.DirectionalLight(0xbcdcff,1.25)
  rim.position.set(2,3,-4)
  scene.add(key,rim,new T.HemisphereLight(0xffe0bc,0x8f7984,.85))
  return scene
}

function upgrade(root) {
  const glass={PrismGlassMat:[.96,1.526,.4],BorosilicateGlass:[.94,1.47,.022],
    AmberGlass:[.32,1.34,.18],BeakerLiquidMat:[.38,1.333,.52]}
  root.traverse(o=>{
    const m=o.material, params=glass[m?.name]
    if (/Walnut|Slate|LeverOak|LeverSteel|WeightCrimson|WeightEmerald|CircCopper|BatBlueMat|BatRedMat|Brass|Gunmetal|Cobalt|AmberGrip|HandleAmber|CoasterFelt|FlagCrimson|CeramicMat|CorkStopper/.test(m?.name) && !m.userData.graded) {
      m.color.convertSRGBToLinear()
      m.userData.graded=true
    }
    if(!params) return
    const [transmission,ior,thickness]=params
    o.material=new T.MeshPhysicalMaterial({name:m.name,color:transmission>.9?0xf2fbff:m.color,
      transmission,ior,thickness,roughness:.075,clearcoat:.32,envMapIntensity:.48,
      transparent:true,opacity:transmission>.9?.42:.88,depthWrite:false})
    o.castShadow=false
  })
}

export function openStage(createScene,host,id,next,state,progress,onChange) {
  if(!renderer) {
    renderer=new T.WebGLRenderer({antialias:true,alpha:true})
    const gl=renderer.getContext(), info=gl.getExtension('WEBGL_debug_renderer_info')
    software=/SwiftShader|llvmpipe|softpipe|software/i.test(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))
    hdr=!!gl.getExtension('EXT_color_buffer_float')
    renderer.outputColorSpace=T.SRGBColorSpace
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.08
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.transmissionResolutionScale=software?.4:.8
    setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy())
  }
  const canvas=renderer.domElement
  host.append(canvas)
  const camera=new T.PerspectiveCamera(36,1,.03,100)
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=true
  controls.enablePan=false
  controls.minPolarAngle=.24
  controls.maxPolarAngle=Math.PI/2-.055
  let root, scene, activeScene, composer, frame, observer, unbind, disposed=false
  let elapsed=0,last=0,width,height,frames=0,total=0
  let ratio=software?1:Math.min(devicePixelRatio,2), home, focusAmount, labels
  function reframe(reset=false) {
    const next=framing(activeScene,camera.aspect,camera.fov)
    focusAmount=activeScene.focus?.amount
    const orbit=next.orbit.clone()
    if(reset || !home) {
      // Drain pending inertia before restoring the canonical view.
      controls.enableDamping=false
      controls.update()
      controls.enableDamping=true
    } else {
      // Preserve manual orbit and relative zoom as the focal plane moves.
      orbit.theta+=controls.getAzimuthalAngle()-home.orbit.theta
      orbit.theta=T.MathUtils.euclideanModulo(orbit.theta+Math.PI,2*Math.PI)-Math.PI
      orbit.phi+=controls.getPolarAngle()-home.orbit.phi
      orbit.radius*=controls.getDistance()/home.orbit.radius
    }
    // Crossing a pole would reverse the azimuth before OrbitControls can clamp it.
    orbit.phi=T.MathUtils.clamp(orbit.phi,controls.minPolarAngle,controls.maxPolarAngle)
    home=next
    controls.target.copy(home.target)
    controls.minDistance=home.orbit.radius*.54
    controls.maxDistance=home.orbit.radius*2.3
    camera.position.setFromSpherical(orbit).add(controls.target)
    controls.update()
    camera.updateMatrixWorld()
  }
  function resolution() {
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
    composer?.setPixelRatio(ratio)
    composer?.setSize(width,height)
  }
  function resize() {
    labels?.measure()
    const {clientWidth:w,clientHeight:h}=host
    if(!w || !h || (width===w && height===h)) return
    width=w
    height=h
    resolution()
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    reframe(true)
  }
  function measureFrame(ms) {
    if(software || ms>120 || ratio<=.68) return
    total+=ms
    if(++frames<45) return
    if(total/frames>20) {ratio=Math.max(.68,ratio*.82); resolution()}
    frames=total=0
  }
  const readout=document.createElement('div'), hint=document.createElement('span')
  readout.className='readout'
  hint.className='hint'
  function animate(now) {
    if(last) measureFrame(now-last)
    const dt=last?T.MathUtils.clamp((now-last)/1000,0,.15):0
    last=now
    elapsed+=dt
    activeScene.update(dt,elapsed,state)
    if(state.angle!=null) canvas.dataset.angle=state.angle
    if(state.marbleX!=null) {
      canvas.dataset.marbleX=state.marbleX
      canvas.dataset.heights=state.heights.join(',')
    }
    if(state.reacting!=null) canvas.dataset.reacting=state.reacting
    const hud=activeScene.hud
    if(hud) {
      readout.classList.toggle("danger",!!hud.danger)
      if(readout.textContent!==hud.text) readout.textContent=hud.text
      if(hint.textContent!==hud.hint) hint.textContent=hud.hint
      if(hud.energy) hud.energy.forEach((value,i)=>meters[i].value=value)
    }
    if(focusAmount!==activeScene.focus?.amount) reframe()
    else controls.update()
    if(labels) {
      camera.updateMatrixWorld()
      labels.arrange(camera,width,height)
    }
    if(composer) composer.render(dt)
    else renderer.render(scene,camera)
    frame=requestAnimationFrame(animate)
  }
  const meters=[]
  const ready=loadGLB(asset(id),progress,{normalize:false}).then(async model=>{
    if(disposed) return releaseObject(model)
    root=model
    upgrade(root)
    environment ??= panorama().catch(reflections)
    activeScene=await createScene(id,root,state,onChange)
    const map=await environment
    if(disposed) return activeScene.dispose?.()
    if(activeScene.fov) camera.fov=activeScene.fov
    if(activeScene.polarRange) [controls.minPolarAngle,controls.maxPolarAngle]=activeScene.polarRange
    scene=studio(activeScene.boutique || activeScene.darkStage)
    scene.environment=map
    scene.environmentIntensity=activeScene.boutique?.16:.22
    finishes(root)
    scene.add(root)
    if(activeScene.boutique) {
      renderer.setPixelRatio(1)
      const target=new T.WebGLRenderTarget(64,64,{type:hdr?T.HalfFloatType:T.UnsignedByteType,
        samples:software?0:Math.min(4,renderer.capabilities.maxSamples)})
      composer=new EffectComposer(renderer,target)
      composer.addPass(new RenderPass(scene,camera))
      const bloom=new UnrealBloomPass(new T.Vector2(64,64),.28,.45,1.08)
      if(!hdr) for(const rt of [bloom.renderTargetBright,...bloom.renderTargetsHorizontal,...bloom.renderTargetsVertical])
        rt.texture.type=T.UnsignedByteType
      composer.addPass(bloom)
      composer.addPass(new OutputPass())
    }
    if(activeScene.getGrabbables) unbind=bindDrag({canvas,camera,controls,getGrabbables:activeScene.getGrabbables})
    observer=new ResizeObserver(resize)
    if(activeScene.hud) {
      const pill=document.createElement('div')
      pill.className='pill'
      pill.append(readout)
      if(activeScene.hud.energy) for(const name of ['PE','KE']) {
        const meter=document.createElement('meter')
        meter.setAttribute('aria-label',name)
        meters.push(meter)
        pill.append(meter)
      }
      host.append(pill)
      host.parentElement.querySelector('.camera').prepend(hint)
      labels=layoutLabels(root,pill,hint)
      if(labels) {
        observer.observe(pill)
        observer.observe(hint)
      }
    }
    observer.observe(host)
    resize()
    animate(performance.now())
    progress(1,{})
    if(next) prefetchGLB(asset(next))
  })
  return {ready,
    resetCamera() {
      if(!activeScene) return
      activeScene.resetView?.()
      reframe(true)
    },
    zoom(factor) {
      const delta=camera.position.clone().sub(controls.target)
      camera.position.copy(controls.target).addScaledVector(delta,factor)
      controls.update()
      camera.updateMatrixWorld()
    },
    action(key){activeScene?.action?.(key)},
    dispose(){
      hint.remove()
      disposed=true
      cancelAnimationFrame(frame)
      observer?.disconnect()
      unbind?.()
      controls.dispose()
      activeScene?.dispose?.()
      composer?.passes.forEach(pass=>pass.dispose())
      composer?.dispose()
      scene?.traverse(o=>o.shadow?.dispose())
      scene?.background?.dispose()
      releaseObject(root)
      renderer.renderLists.dispose()
      host.replaceChildren()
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
    if (!peel && !['803D23','BA713E','E79A4F','633621'].includes(m.name)) return
    if (o.geometry.attributes.uv) return
    const pos=o.geometry.attributes.position, uv=[]
    for (let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
      uv.push(peel ? .5+Math.atan2(y,x)/(2*Math.PI) : .5+x*.49, .5+z*.49)
    }
    o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if (m.map) return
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
