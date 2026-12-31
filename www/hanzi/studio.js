import { OrbitControls } from '/shared/three/addons/controls/OrbitControls.js';
import { T, group, dispose, ball, clamp, tau, v } from './model.js';
import { paint } from './canvas.js';

// A bright upper diffuser, two strip lights and a warm reflecting worktop.
function lightBox() {
  const w=128,h=64,bytes=new Uint8Array(w*h*4);
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const lamp=y>21 && y<55 && (x%37<5 || y>47);
    const light=lamp ? 255 : y>32 ? 107 : y<25 ? 75 : 18;
    bytes.set([light,light*.93,light*(y<32?.74:.94),255],4*(y*w+x));
  }
  const map=new T.DataTexture(bytes,w,h);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}

export class Studio {
  constructor(host) {
    this.host=host;
    this.canvas=host.querySelector('canvas');
    this.root=new T.Group();
    this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-4,4,3,-3,.1,80);
    this.ray=new T.Raycaster();
    this.jobs=new Map();
    this.targets=new Map();
    this.draw=this.draw.bind(this);
    this.request=this.request.bind(this);
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
    this.scene.add(this.root);
    this.start();
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(host);
    this.view();
    document.querySelector('#reset').onclick=()=>this.home();
    document.fonts.ready.then(this.request);
  }

  start() {
    if (new URLSearchParams(location.search).get('renderer')==='2d') return this.fallback();
    try {
      const canvas=this.canvas;
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
      if (!context) return this.fallback();
      this.gl=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
      this.gl.shadowMap.enabled=true;
      this.gl.toneMapping=T.ACESFilmicToneMapping;
      this.gl.toneMappingExposure=1.025;
      this.gl.shadowMap.type=T.PCFSoftShadowMap;
      const info=context.getExtension('WEBGL_debug_renderer_info');
      this.software=/swiftshader|llvmpipe|software/i.test(context.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER));
      const key=new T.DirectionalLight(0xffefdc,1.9);
      key.position.set(-5,9,6);
      key.castShadow=true;
      key.shadow.mapSize.setScalar(this.software?768:1536);
      Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:24});
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.bias=-.0003;
      key.shadow.normalBias=.013;
      key.shadow.radius=2.5;
      const rim=new T.DirectionalLight(0xfff4e0,1.21);
      rim.position.set(3,5,-5);
      this.scene.add(key,rim,new T.HemisphereLight(0xfffbf2,0xe9bcab,1.03));
      if (context.getExtension('EXT_color_buffer_float')) {
        this.scene.environment=lightBox();
      }
      this.floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({color:0x643813,opacity:.23}));
      this.floor.rotation.x=-Math.PI/2;
      this.floor.position.y=-.55;
      this.floor.receiveShadow=true;
      this.scene.add(this.floor);
      canvas.dataset.renderer='webgl';
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();
        if (canvas===this.canvas) this.fallback();
      });
      this.bind();
    } catch {
      this.fallback();
    }
  }

  fallback() {
    // A canvas that acquired WebGL can't be reused for Canvas2D. Preserve
    // the scene, pointer targets, current camera and any pending animation.
    this.orbit?.dispose();
    this.gl?.dispose();
    this.gl=null;
    const fresh=this.canvas.cloneNode(false);
    this.canvas.replaceWith(fresh);
    this.canvas=fresh;
    fresh.dataset.renderer='2d';
    this.ctx=fresh.getContext('2d');
    this.bind();
    if (this.framing) this.home();
  }

  bind() {
    const canvas=this.canvas, orbit=new OrbitControls(this.camera,canvas);
    this.orbit=orbit;
    orbit.enablePan=orbit.enableZoom=false;
    orbit.minPolarAngle=.04;
    orbit.maxPolarAngle=1.52;
    orbit.rotateSpeed=.62;
    orbit.addEventListener('change',this.request);
    let active;
    const updateRay=e=>{
      const rect=canvas.getBoundingClientRect();
      this.root.updateMatrixWorld();
      this.camera.updateMatrixWorld();
      this.ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},this.camera);
    };
    const event=e=>{
      const {x,y,origin,object,hit}=active;
      const plane=new T.Plane().setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(v()),origin);
      const point=this.ray.ray.intersectPlane(plane,v());
      return {
        dx:(e.clientX-x)*this.unit,dy:(y-e.clientY)*this.unit,
        delta:point.clone().sub(origin),point,object,hit,pressure:e.pressure,
        // Intersect the actual writing surface even when the brush covers it.
        on:surface=>this.ray.intersectObject(surface,true)[0],
      };
    };
    canvas.addEventListener('pointerdown',e=>{
      if (active || e.button!==0) return;
      updateRay(e);
      const hit=this.ray.intersectObjects([...this.targets.keys()],true).find(({object})=>{
        for (let o=object;o;o=o.parent) if (!o.visible) return false;
        return true;
      });
      if (!hit) return;
      let object=hit.object;
      while (!this.targets.has(object)) object=object.parent;
      const actions=this.targets.get(object);
      active={id:e.pointerId,object,actions,hit,origin:hit.point,x:e.clientX,y:e.clientY};
      e.stopImmediatePropagation();
      canvas.setPointerCapture(e.pointerId);
      orbit.enabled=false;
      actions.start?.(event(e));
      this.request();
    },true);
    canvas.addEventListener('pointermove',e=>{
      if (active?.id!==e.pointerId) return;
      updateRay(e);
      const p=event(e);
      if (Math.hypot(p.dx,p.dy)>.06) active.moved=true;
      active.actions.move?.(p);
      this.request();
    });
    const end=e=>{
      if (active?.id!==e.pointerId) return;
      updateRay(e);
      const p=event(e), {actions,moved}=active;
      active=null;
      orbit.enabled=true;
      if (e.type==='pointerup' && (!moved || !actions.move)) actions.tap?.(p);
      actions.end?.(p,!!moved,e.type!=='pointerup');
      this.request();
    };
    for (const name of ['pointercancel','lostpointercapture','pointerup']) canvas.addEventListener(name,end);
  }

  watch(o,actions) {
    this.targets.set(o,typeof actions==='function'?{tap:actions}:actions);
    return o;
  }
  clear() {
    this.jobs.clear();
    this.targets.clear();
    for (const child of [...this.root.children]) dispose(child);
    this.request();
  }
  view(w=7.2,h=6.35,y=1.55,pitch=.32,yaw=-.17,rotate=true) {
    this.framing={w,h,y,pitch,yaw,rotate};
    this.home();
  }
  // Tracing and sliding need a stable plane. A miss outside the surface
  // must not turn the sheet or tip a line of letters away from the reader.
  flat(w,h,y,pitch=0) {
    this.view(w,h,y,pitch,0,false);
  }
  home() {
    const {pitch,yaw,y,rotate}=this.framing;
    this.orbit.enableRotate=rotate;
    this.orbit.maxPolarAngle=rotate ? 1.52 : Math.PI/2;
    document.querySelector('#reset').hidden=!rotate;
    if (this.floor) this.floor.visible=rotate || pitch<.5;
    this.orbit.target.set(0,y,0);
    this.camera.position.setFromSphericalCoords(18,Math.PI/2-pitch,yaw).add(this.orbit.target);
    this.orbit.update();
    this.resize();
  }
  resize() {
    const w=this.host.clientWidth,h=this.host.clientHeight;
    if (!w||!h) return;
    const ratio=Math.min(devicePixelRatio,this.software?1.25:2);
    const unit=this.unit=Math.max(this.framing.w/w,this.framing.h/h);
    Object.assign(this.camera,{left:-w*unit/2,right:w*unit/2,top:h*unit/2,bottom:-h*unit/2});
    this.camera.updateProjectionMatrix();
    if (this.gl) {
      this.gl.setPixelRatio(ratio);
      this.gl.setSize(w,h,false);
    } else {
      this.canvas.width=w*ratio;
      this.canvas.height=h*ratio;
    }
    this.request();
  }
  request() {
    this.frame ||= requestAnimationFrame(this.draw);
  }
  tween(ms,step,done,key=Symbol()) {
    const start=performance.now();
    this.jobs.set(key,now=>{
      const t=clamp((now-start)/(this.reduced.matches?Math.min(ms,90):ms));
      if (t===1) this.jobs.delete(key);
      step(t);
      if (t===1) done?.();
    });
    this.request();
  }
  burst(parent,x,y,z,mat='gold') {
    const dust=group(parent,x,y,z);
    const bits=Array.from({length:13},(_,i)=>ball(dust,i%3?mat:'ivory',0,0,0,.028+i%4*.013));
    this.tween(540,t=>bits.forEach((bit,i)=>{
      const a=tau*i/bits.length,r=t*(.5+i%3*.37);
      bit.position.set(r*Math.sin(a),r*Math.cos(a)+t*(1-1.6*t),t*.52);
      bit.scale.setScalar((1-t)*(.03+i%4*.016));
    }),()=>dispose(dust));
  }
  draw(now) {
    this.frame=0;
    for (const job of [...this.jobs.values()]) job(now);
    if (this.gl) {
      try { this.gl.render(this.scene,this.camera); }
      catch { this.fallback(); }
    } else {
      this.camera.updateMatrixWorld();
      this.root.updateMatrixWorld();
      paint(this.ctx,this.root,this.camera);
    }
    if (this.jobs.size) this.request();
  }
}
