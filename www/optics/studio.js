import { T, v, clear } from './model.js'
import { clamp, rad } from './optics-core.js'
import { canvasRenderer } from './canvas.js'

export class Studio {
  constructor(host) {
    this.host = host
    this.root = new T.Group()
    this.jobs = new Map()
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)')
    this.request = this.request.bind(this)
    this.instrument = host.querySelector('canvas')
    this.observer = new ResizeObserver(()=>this.resize())
    this.observer.observe(host)
  }
  // A direct link to the mirror plan needs neither WebGL nor a camera.
  openInstrument() {
    this.ray = new T.Raycaster()
    this.ortho = new T.OrthographicCamera(-1,1,1,-1,.05,80)
    this.perspective = new T.PerspectiveCamera(45,1,.05,80)
    this.scene = new T.Scene()
    this.scene.add(this.root)
    const key = new T.DirectionalLight(0xffeed8,2.14)
    key.position.set(-5,9,5)
    key.castShadow = true
    Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:28})
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.bias = -.00026
    key.shadow.normalBias = .013
    const rim = new T.DirectionalLight(0xfff8e9,1.44)
    rim.position.set(4,5,-6)
    const floor = new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({color:0x532c0f,opacity:.085}))
    floor.rotation.x = -Math.PI/2
    floor.position.y = -.625
    floor.receiveShadow = true
    this.scene.add(key,rim,new T.HemisphereLight(0xfffcf5,0xffdac7,1.55),floor)
    try {
      const ctx = new URLSearchParams(location.search).get('renderer') !== '2d' &&
        this.instrument.getContext('webgl2',{antialias:true,alpha:true})
      if (!ctx) this.fallback()
      else {
        const gl = this.gl = new T.WebGLRenderer({canvas:this.instrument,context:ctx,alpha:true,antialias:true})
        const debug = ctx.getExtension('WEBGL_debug_renderer_info')
        const software = /swiftshader|llvmpipe|softpipe|software/i.test(ctx.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? ctx.RENDERER))
        gl.setPixelRatio(software ? 1 : Math.min(2,devicePixelRatio))
        gl.shadowMap.enabled = true
        gl.shadowMap.type = T.PCFSoftShadowMap
        key.shadow.mapSize.setScalar(software ? 768 : 1536)
        this.instrument.dataset.renderer = 'webgl'
        this.instrument.addEventListener('webglcontextlost',e=>{
          e.preventDefault()
          this.fallback()
        },{once:true})
        this.bind(this.instrument)
      }
    } catch {
      this.fallback()
    }
  }

  get canvas() { return this.host.firstElementChild }
  fallback() {
    this.gl?.dispose()
    this.gl = null
    const fresh = this.instrument.cloneNode(false)
    this.instrument.replaceWith(fresh)
    this.instrument = fresh
    fresh.dataset.renderer = '2d'
    this.software = canvasRenderer(fresh)
    this.bind(fresh)
    if (this.canvas === fresh) {
      this.active = null
      this.resize()
    }
  }
  resize() {
    if (!this.world) return
    const width = this.host.clientWidth, height = this.host.clientHeight
    if (!width || !height) return
    if (this.width === width && this.height === height && this.sized === this.canvas) return
    this.width = width
    this.height = height
    this.sized = this.canvas
    if (this.world?.draw) {
      const ratio = Math.min(3,Math.max(2,devicePixelRatio))
      this.canvas.width = this.width*ratio
      this.canvas.height = this.height*ratio
    } else if (this.gl) this.gl.setSize(this.width,this.height,false)
    else this.software.size(this.width,this.height)
    this.request()
  }
  frame() {
    const {width,height,center,yaw=0,pitch=0,distance=20,perspective=false} = this.world.view()
    const unit = this.unit = Math.max(width/this.width,height/this.height)
    if (this.world.draw) return
    const camera = this.camera = perspective ? this.perspective : this.ortho
    if (perspective) {
      camera.fov = 2*Math.atan(unit*this.height/(2*distance))/rad
      camera.aspect = this.width/this.height
    } else {
      camera.right = this.width*unit/2
      camera.top = this.height*unit/2
      camera.left = -camera.right
      camera.bottom = -camera.top
    }
    const target = v(...center)
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(target)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.root.updateMatrixWorld()
  }
  project(point) {
    const {x,y} = v(...point).project(this.camera)
    return [(1+x)*this.width/2,(1-y)*this.height/2]
  }
  bind(canvas) {
    const pointer = e => {
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX-rect.left, y = e.clientY-rect.top
      this.frame()
      const p = {x,y,dx:x-(this.active?.x ?? x),dy:y-(this.active?.y ?? y)}
      if (this.world.draw) {
        p.point = [(x-this.width/2)*this.unit,(y-this.height/2)*this.unit]
        return p
      }
      this.ray.setFromCamera({x:2*x/this.width-1,y:1-2*y/this.height},this.camera)
      const onTable = height => this.ray.ray.intersectPlane(new T.Plane(v(0,1,0),-height),v())
      return {...p,onTable}
    }
    canvas.addEventListener('pointerdown',e=>{
      if (!this.world || this.active || e.button || !e.isPrimary) return
      const p = pointer(e)
      let actions = this.world.pick?.(p.point) ?? this.world.orbit
      if (!actions && !this.world.draw) {
        const objects = []
        this.root.traverseVisible(o=>{ if (o.userData.drag) objects.push(o) })
        const hit = this.ray.intersectObjects(objects,true)[0]
        let node = hit?.object
        while (node && !node.userData.drag) node = node.parent
        actions = node?.userData.drag
      }
      if (!actions) return
      this.active = {id:e.pointerId,actions,x:p.x,y:p.y}
      canvas.setPointerCapture(e.pointerId)
      actions.start?.(p)
    })
    canvas.addEventListener('pointermove',e=>{
      if (e.pointerId !== this.active?.id) return
      const p = pointer(e)
      if (Math.hypot(p.dx,p.dy)>4) this.active.moved = true
      if (this.active.moved) this.active.actions.move?.(p)
    })
    const end = e => {
      if (e.pointerId !== this.active?.id) return
      const {actions,moved} = this.active
      this.active = null
      if (!moved && e.type === 'pointerup') actions.tap?.(pointer(e))
      actions.end?.()
    }
    for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,end)
  }
  show(build,ui,state) {
    this.active = null
    this.jobs.clear()
    clearTimeout(this.timer)
    clear(this.root)
    this.world = build(ui,state)
    // Keep the optical plan on its own canvas. A WebGL context cannot
    // change to 2D and rebuilding it on every station change is expensive.
    if (!this.world.draw && !this.scene) this.openInstrument()
    if (this.world.draw && !this.pen) {
      const board = document.createElement('canvas')
      board.dataset.renderer = '2d'
      this.pen = board.getContext('2d')
      this.bind(board)
    }
    const next = this.world.draw ? this.pen.canvas : this.instrument
    if (this.canvas !== next) this.host.replaceChildren(next)
    this.resize()
    this.sync()
  }
  sync() {
    this.world.sync()
    this.request()
  }
  animate(name,ms,step) {
    const start = performance.now()
    this.jobs.set(name,now=>{
      const t = this.reduced.matches ? 1 : clamp((now-start)/ms,0,1)
      if (t === 1) this.jobs.delete(name)
      step(t,t*t*(3-2*t))
    })
    this.request()
  }
  request() {
    this.pending ||= requestAnimationFrame(now=>{
      this.pending = 0
      if (!this.world || !this.width || !this.height) return
      for (const job of this.jobs.values()) job(now)
      if (this.world.tick && !this.reduced.matches) {
        this.world.tick(now)
        clearTimeout(this.timer)
        this.timer = setTimeout(this.request,65)
      }
      this.frame()
      if (this.world.draw) {
        const {width,height} = this.canvas
        const scale = width/this.width/this.unit
        this.pen.resetTransform()
        this.pen.clearRect(0,0,width,height)
        this.pen.setTransform(scale,0,0,scale,width/2,height/2)
        this.world.draw(this.pen)
        if (this.jobs.size) this.request()
        return
      }
      this.world.prepare?.(this.camera)
      if (this.gl) {
        try { this.gl.render(this.scene,this.camera) }
        catch { this.fallback() }
      } else this.software.render(this.root,this.camera)
      if (this.jobs.size) this.request()
    })
  }
}
