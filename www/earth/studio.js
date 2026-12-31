import { T, clamp, group, workbench } from './craft.js';
import { readRGBE } from '../subjects/scenes/rgbe.js';

export function studio(canvas, availabilityChanged) {
  let gl, renderer;
  try {
    gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if (!gl) return null;
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  } catch {
    return null;
  }
  const scene = new T.Scene();
  const ray = new T.Raycaster();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,80);
  camera.position.z=25;
  camera.updateMatrixWorld();
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const software=/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  renderer.shadowMap.enabled=!software;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1;
  const sun = new T.DirectionalLight(0xfff4e4,2.21);
  sun.position.set(-5,9,5);
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(1024);
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-5,near:.1,far:25});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.015;
  sun.shadow.bias=-.00035;
  const rim = new T.DirectionalLight(0xffeed2,1.6);
  rim.position.set(4,5,-5);
  scene.add(sun,rim,new T.HemisphereLight(0xfaffff,0xd6c9b5,1.38));

  const bench = group(scene);
  workbench(bench);
  const caption=canvas.parentElement.querySelector('#hint');
  let framedSpan, current, pointer, width, height, unit, last=0;
  let yaw=0, tilt=0, dirty=true, running=true;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function invalidate() { dirty=true; }
  reduced.addEventListener('change',invalidate);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    running=false;
    pointer=null;
    availabilityChanged();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    running=true;
    availabilityChanged();
  });
  // The studio environment requires a costly cubemap prefilter. With
  // software rendering use the sun, rim and hemisphere lights directly.
  if (!software && gl.getExtension('EXT_color_buffer_float')) {
    fetch('../subjects/assets/env/studio_small_09_256.hdr')
      .then(r=>r.arrayBuffer())
      .then(bytes=>{
        scene.environment=readRGBE(new Uint8Array(bytes));
        invalidate();
      }).catch(()=>{}); // Direct lighting also works offline without the HDR.
  }

  function frameView() {
    const mobile=width<740;
    // Face the cut sections squarely so plate gestures, rock layers and
    // roof displacements line up. Rain needs a view over the watershed.
    const pitch=(current?.overhead ? (mobile ? .36 : .255) : .16)+tilt;
    bench.rotation.set(pitch,yaw,0);
    const stretch=mobile && current?.overhead ? 1.14 : 1;
    bench.scale.y=stretch;
    framedSpan=current?.span;
    // Project the frontmost corner of the base and the feet. Tilting a
    // turned bench brings one corner much lower than in the initial view.
    const x=Math.abs(Math.sin(yaw)), z=Math.cos(yaw);
    const below=(depth,h)=>depth*Math.sin(pitch)+h*stretch*Math.cos(pitch);
    const rest=mobile ? 2.07 : 1.65;
    const drop=Math.max(rest,below(5.46*x+2.17*z,.72),below(4.57*x+1.52*z+.42,.9));
    // A turn can lift an off-center plume above the usual framing.
    const peak=current?.peak?.clone().multiply(bench.scale).applyEuler(bench.rotation).y ?? 0;
    const span=Math.max((framedSpan ?? 7.15)*stretch+(mobile ? .35 : 0)-rest,peak)+drop;
    const bottom=mobile ? (current?.footroom ?? 68) : 62;
    // Keep the caption clear of the model. Beside it on a wide bench,
    // above it on a narrow one. Never let zoom change that choice.
    const left=caption.offsetLeft+caption.offsetWidth+20;
    const reach=current?.reach ?? 5.4;
    const beside=(width-left)/(reach+6.16);
    const top=caption.offsetTop+caption.offsetHeight+10;
    const sideBySide=!mobile && beside>(height-top-bottom)/7.15;
    const headroom=sideBySide ? 9 : top;
    unit=Math.min(width/12.02,(height-headroom-bottom)/span,sideBySide ? beside : Infinity);
    const center=sideBySide ? Math.max(width/2,left+reach*unit) : width/2;
    // The rain labels can flank the landscape only when both margins fit.
    canvas.parentElement.toggleAttribute('data-space', !mobile && width-center-unit*5.37>width*.03+158);
    const blank=height-bottom-headroom-span*unit;
    const offset=height-bottom-blank*.42-unit*drop;
    Object.assign(camera,{left:-center/unit,right:(width-center)/unit,top:offset/unit,bottom:(offset-height)/unit});
    camera.updateProjectionMatrix();
    invalidate();
  }
  function resize() {
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width,height,false);
    frameView();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(caption);
  resize();

  canvas.addEventListener('pointerdown',e=>{
    if (!running || !current || !e.isPrimary || e.button!==0) return;
    const bounds=canvas.getBoundingClientRect();
    const x=e.clientX, y=e.clientY;
    bench.updateMatrixWorld();
    ray.setFromCamera({x:2*(x-bounds.left)/bounds.width-1,y:1-2*(y-bounds.top)/bounds.height},camera);
    let [hit]=ray.intersectObjects(current.targets,false);
    // Extra touch area around thin parts must never occlude a visible surface.
    if (!hit && current.fallbackTargets) [hit]=ray.intersectObjects(current.fallbackTargets,false);
    // Keep the picked part and scale for the entire gesture, even if the
    // experiment moves the part or changes the framing underneath a finger.
    pointer={id:e.pointerId,x,y,unit,yaw,tilt,drag:hit && current.grab(hit.object,hit.point)};
    canvas.setPointerCapture(e.pointerId);
    invalidate();
  });
  canvas.addEventListener('pointermove',e=>{
    if (pointer?.id!==e.pointerId) return;
    const dx=(e.clientX-pointer.x)/pointer.unit, dy=(pointer.y-e.clientY)/pointer.unit;
    if (!pointer.moved && Math.hypot(dx,dy)*pointer.unit<4) return;
    pointer.moved=true;
    if (pointer.drag) pointer.drag.move?.(dx,dy);
    else {
      yaw=clamp(pointer.yaw+dx*.16,-.58,.58);
      tilt=clamp(pointer.tilt-dy*.12,-.14,.2);
      frameView();
    }
    invalidate();
  });
  function release(e) {
    if (pointer?.id!==e.pointerId) return;
    if (pointer.drag && !pointer.moved && e.type==='pointerup') pointer.drag.tap?.();
    pointer.drag?.end?.(e.type!=='pointerup');
    pointer=null;
    invalidate();
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,release);
  for (const event of ['click','input']) document.addEventListener(event,invalidate,true);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!current || !running || document.hidden || !width || !height ||
        (!dirty && !current.moving(reduced.matches))) {
      last=now;
      return;
    }
    const delta=Math.max(0,now-last)*.001;
    if (!dirty && delta<1/(software ? 25 : 62)) return;
    dirty=false;
    last=now;
    current.update(Math.min(software ? .32 : .12,delta),reduced.matches);
    if (current.span!==framedSpan) frameView();
    renderer.render(scene,camera);
    if (!canvas.dataset.renderer) canvas.dataset.renderer='webgl';
  }
  requestAnimationFrame(frame);
  return {
    refresh:invalidate,
    get available() { return running; },
    show(station) {
      if (current) current.root.removeFromParent();
      pointer?.drag?.end?.(true);
      pointer=null;
      current=station;
      if (!current) return;
      bench.add(current.root);
      yaw=station.overhead ? -.21 : 0;
      tilt=0;
      last=performance.now();
      resize();
    },
  };
}
