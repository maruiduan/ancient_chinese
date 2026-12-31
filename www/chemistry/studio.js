// The old unversioned URL can still serve a bare "three" import from cache.
import { OrbitControls } from '../shared/three/addons/controls/OrbitControls.js?v=fbbc9eb6f89f';
import { readRGBE } from '../subjects/scenes/rgbe.js';
import { T, group, dispose, vec } from './model.js';
import { paint } from './canvas.js';

export function studio(host) {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,10000);
  camera.position.z=5000;
  camera.updateMatrixWorld();
  const sun=new T.DirectionalLight(0xffefdb,2.23);
  sun.position.set(-4,7,5);
  const rim=new T.DirectionalLight(0xffefd5,1.85);
  rim.position.set(3,4,-5);
  const sky=new T.HemisphereLight(0xfffcf8,0xe5b99c,1.2);
  scene.add(sun,rim,sky);

  let canvas=host.querySelector('canvas'),renderer,ctx,software=false;
  // Swap the surface for flat diagrams without discarding the WebGL context.
  const sheet=document.createElement('canvas');
  const pen=sheet.getContext('2d');
  sheet.dataset.renderer='2d';
  let surface=canvas;
  let width,height,root,current,pointer,frame,last=0,elapsed=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ray=new T.Raycaster();
  // Orbit just the specimen, keeping the tray and every touch target fixed.
  const eye=new T.OrthographicCamera();
  eye.position.z=10;
  const orbit=new OrbitControls(eye,host);
  orbit.enableZoom=orbit.enablePan=false;
  orbit.rotateSpeed=.84;
  orbit.addEventListener('change',request);

  function fallback() {
    if (ctx) return;
    const next=canvas.cloneNode(false);
    if (surface===canvas) surface=next;
    canvas.replaceWith(next);
    canvas=next;
    // Keep the fallback in software even on browsers offering accelerated
    // Canvas through a slow emulated GPU.
    ctx=canvas.getContext('2d',{willReadFrequently:true});
    canvas.dataset.renderer='2d';
    renderer?.dispose();
    renderer=null;
    scene.environment?.dispose();
    scene.environment=null;
    resize();
  }
  try {
    const gl=new URLSearchParams(location.search).get('renderer')==='2d'?null:
      canvas.getContext('webgl2',{alpha:true,antialias:true});
    if (!gl) fallback();
    else {
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      software=/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER));
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=.96;
      canvas.dataset.renderer='webgl';
      canvas.addEventListener('webglcontextlost',fallback,{once:true});
      // Prefiltering a floating-point environment on the CPU can stall the
      // entire page. Software WebGL uses the direct studio lights instead.
      if (!software && gl.getExtension('EXT_color_buffer_float')) {
        fetch('../subjects/assets/env/studio_small_09_256.hdr').then(r=>r.arrayBuffer()).then(buffer=>{
          if (renderer) scene.environment=readRGBE(new Uint8Array(buffer));
          request();
        }).catch(()=>{}); // Direct lighting also works offline without the HDR map.
      } else {
        sky.intensity=2.35;
        sky.groundColor.setHex(0xffead8);
        const fill=new T.DirectionalLight(0xfffaef,.68);
        fill.position.set(4,-3,3);
        scene.add(fill);
      }
    }
  } catch { fallback(); }

  function request() {
    if (!frame && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function resize() {
    width=host.clientWidth; height=host.clientHeight;
    if (!width || !height) return;
    const dpr=Math.min(devicePixelRatio,surface===canvas && renderer && software?1:2);
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
    camera.updateProjectionMatrix();
    if (surface===canvas && renderer) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width,height,false);
    } else {
      surface.width=Math.round(width*dpr);
      surface.height=Math.round(height*dpr);
    }
    current?.layout(width,height);
    request();
  }

  // Logical coordinates in CSS pixels, relative to the upper left corner.
  function place(obj,x,y,scale=1,pitch=0,z=0) {
    obj.position.set(x-width/2,height/2-y,z);
    obj.scale.setScalar(scale);
    obj.rotation.x=pitch;
  }
  function screen(obj) {
    const v=obj.getWorldPosition(vec());
    return {x:v.x+width/2,y:height/2-v.y};
  }
  function locate(e) {
    const rect=host.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  function pick(p) {
    if (!current) return; // A shared link can still be loading its module.
    if (current.pick) return current.pick(p);
    root.updateMatrixWorld();
    ray.setFromCamera({x:2*p.x/width-1,y:1-2*p.y/height},camera);
    for (const hit of ray.intersectObject(root)) {
      let id,visible=true;
      for (let o=hit.object;o;o=o.parent) {
        if (!o.visible) {visible=false;break}
        id??=o.userData.pick;
      }
      if (visible && id) return id;
    }
  }
  // The canvas and its props use Pointer Events. Suppress native fling
  // handling here so it cannot swallow a quick tap on Reset after a spin.
  host.addEventListener('touchstart',e=>{
    if (e.cancelable && (e.target===surface || e.target.closest('#targets'))) e.preventDefault();
  },{passive:false});
  host.addEventListener('pointerdown',e=>{
    const button=e.target.closest('#targets button');
    if (e.target!==surface && !button || pointer || !e.isPrimary || e.button!==0) {
      e.stopPropagation();
      return;
    }
    const p=locate(e), id=button?.value??pick(p);
    if (!id) return;
    e.stopImmediatePropagation();
    host.setPointerCapture(e.pointerId);
    pointer={id,start:p,number:e.pointerId};
    current.start?.(id,p);
    request();
  },true);
  host.addEventListener('pointermove',e=>{
    const p=locate(e);
    if (!pointer) {
      if (e.target===surface && e.pointerType==='mouse' && !e.buttons) surface.toggleAttribute('data-point',!!pick(p));
      return;
    }
    if (e.pointerId!==pointer.number) return;
    const {start,id}=pointer, dx=p.x-start.x, dy=p.y-start.y;
    if (Math.hypot(dx,dy)>5) pointer.moved=true;
    if (pointer.moved) current.drag?.(id,p,dx,dy);
    request();
  });
  function release(e) {
    if (e.pointerId!==pointer?.number) return;
    const {id,moved}=pointer;
    pointer=null;
    current.end?.(id,locate(e),!!moved,e.type!=='pointerup');
    request();
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) host.addEventListener(name,release);
  function draw(now) {
    frame=0;
    if (!current || !width || !height || document.hidden) return;
    const dt=last?Math.min(.08,(now-last)/1000):0; last=now;
    if (!reduced.matches) elapsed+=dt;
    if (current.turn) current.turn.quaternion.copy(eye.quaternion).invert();
    const active=current.update?.(dt,elapsed,reduced.matches);
    if (current.draw) {
      pen.save();
      pen.setTransform(sheet.width/width,0,0,sheet.height/height,0,0);
      pen.clearRect(0,0,width,height);
      pen.lineCap=pen.lineJoin='round';
      current.draw(pen,width,height);
      pen.restore();
    } else {
      if (renderer) {
        try { renderer.render(scene,camera); }
        catch { fallback(); }
      }
      if (ctx) paint(ctx,root,width,height);
    }
    if (active) request();
  }
  new ResizeObserver(resize).observe(host);
  reduced.addEventListener('change',request);
  document.addEventListener('visibilitychange',()=>{
    last=0;
    if (document.hidden) { cancelAnimationFrame(frame); frame=0; }
    else request();
  });
  function home() {
    eye.position.set(0,0,10);
    orbit.update();
    request();
  }
  return function mount(create,label) {
    pointer=null;
    if (root) dispose(root);
    root=group(scene);
    home();
    last=0;
    current=create({root,place,screen,request,home});
    const next=current.draw?sheet:canvas;
    if (surface!==next) surface.replaceWith(next);
    surface=next;
    surface.removeAttribute('data-point');
    surface.setAttribute('aria-label',label);
    orbit.enabled=!!current.turn;
    resize();
  };
}
