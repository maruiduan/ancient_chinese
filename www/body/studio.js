import * as T from '../shared/three/three.module.js';
import { readRGBE } from '../subjects/scenes/rgbe.js';
import { paint } from './canvas.js';
import { clamp } from './body-core.js';
import { dispose, group, vec } from './model.js';

// Both renderers use this one orthographic camera, scene and set of hit targets.
export function studio(host) {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
  camera.position.z=30;
  camera.updateMatrixWorld();
  const key=new T.DirectionalLight(0xfff6ed,2.05), rim=new T.DirectionalLight(0xfffaf0,1.4);
  key.position.set(-5,8,6);
  rim.position.set(4,4,-5);
  key.castShadow=true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.bias=-.00025;
  key.shadow.normalBias=.015;
  Object.assign(key.shadow.camera,{left:-7,right:7,bottom:-6,top:6,near:.1,far:26});
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key,rim,new T.HemisphereLight(0xfffbf5,0xd3c7b6,1.21));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ray=new T.Raycaster(), targets=new Map();
  let canvas=host.querySelector('canvas'), renderer, ctx, software;
  let root, current, build, pointer, narrow, width, height, unit, frame, last, yaw, pitch;

  function request() { frame ||= requestAnimationFrame(draw); }
  function fallback() {
    if (ctx) return;
    pointer=null;
    const fresh=canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    canvas=fresh;
    canvas.dataset.renderer='2d';
    // Keep the painter off the GPU that couldn't supply (or lost) WebGL.
    ctx=canvas.getContext('2d',{willReadFrequently:true});
    renderer?.dispose();
    renderer=null;
    scene.environment?.dispose();
    scene.environment=null;
    if (current) mount(build);
  }
  try {
    const gl=new URLSearchParams(location.search).get('renderer')==='2d' ? null :
      canvas.getContext('webgl2',{alpha:true,antialias:true});
    if (!gl) fallback();
    else {
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      software=/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
      canvas.dataset.renderer='webgl';
      canvas.addEventListener('webglcontextlost',fallback,{once:true});
      renderer.shadowMap.enabled=!software;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.04;
      if (!software && gl.getExtension('EXT_color_buffer_float')) {
        fetch('../subjects/assets/env/studio_small_09_256.hdr').then(r=>r.arrayBuffer()).then(buffer=>{
          if (renderer) scene.environment=readRGBE(new Uint8Array(buffer));
          request();
        }).catch(()=>{}); // Direct lighting remains usable offline.
      }
    }
  } catch { fallback(); }

  function resize() {
    width=host.clientWidth;
    height=host.clientHeight;
    if (!width || !height || !current) return;
    if (narrow!==(width<710)) return mount(build);
    const [w,h]=current.size;
    // On a phone keep both the caption and meter entirely outside the model.
    const stacked=width<930 || width/height<2;
    const top=stacked ? host.querySelector('.caption').offsetTop+host.querySelector('.caption').offsetHeight+4 : 0;
    const meter=host.querySelector('.instruments');
    const bottom=stacked && !meter.hidden ? height-meter.offsetTop+2 : 0;
    unit=Math.min(width/w,(height-top-bottom)/h);
    const mid=(top-bottom)/2;
    Object.assign(camera,{left:-width/(2*unit),right:width/(2*unit),
      top:(height/2+mid)/unit,bottom:(-height/2+mid)/unit});
    camera.updateProjectionMatrix();
    const ratio=Math.min(devicePixelRatio,renderer && software ? 1 : 2);
    if (renderer) {
      if (renderer.getPixelRatio()!==ratio) renderer.setPixelRatio(ratio);
      renderer.setSize(width,height,false);
    } else if (canvas.width!==Math.round(width*ratio) || canvas.height!==Math.round(height*ratio)) {
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
    }
    request();
  }

  function mount(factory) {
    pointer=null;
    targets.clear();
    delete canvas.dataset.model;
    if (root) dispose(root);
    build=factory;
    if (!build) { root=current=null; return; }
    root=group(scene);
    narrow=host.clientWidth<710;
    current=build({root,narrow,canvas,reduced:reduced.matches,request,webgl:!!renderer,
      turn(y,x=0) { yaw=y; pitch=x; root.rotation.set(pitch,yaw,0,'YXZ'); request(); },
      watch:(part,handlers)=>targets.set(part,handlers)});
    // Avoid environment prefiltering and the PBR shader on CPU-only WebGL.
    if (software && renderer) root.traverse(part=>{
      const m=part.material;
      if (!m?.isMeshStandardMaterial) return;
      part.material=new T.MeshPhongMaterial({
        color:m.color, map:m.map, emissive:m.emissive, emissiveIntensity:m.emissiveIntensity,
        side:m.side, transparent:m.transparent, opacity:m.opacity, depthWrite:m.depthWrite,
        specular:m.metalness>.4?0xc8b590:0x303030, shininess:15/m.roughness,
      });
      m.dispose();
    });
    yaw=current.yaw??-.07;
    pitch=current.pitch??.13;
    last=0;
    resize();
    root.rotation.set(pitch,yaw,0,'YXZ');
    current.update(0);
    root.updateMatrixWorld();
  }
  function draw(now) {
    frame=0;
    if (!current || !unit || document.hidden) return;
    const elapsed=last ? (now-last)/1000 : 0;
    if (elapsed>0 && elapsed<1/(software || ctx ? 32 : 65)) return request();
    if (!current.update(Math.min(elapsed,.25))) last=0;
    else { last=now; request(); }
    root.updateMatrixWorld();
    if (renderer) {
      try { renderer.render(scene,camera); }
      catch { fallback(); }
    }
    if (ctx) paint(ctx,root,camera);
  }
  function locate(e) {
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
  }
  function pick() {
    for (const hit of ray.intersectObjects([...targets.keys()],true)) {
      let action, visible=true;
      for (let o=hit.object;o;o=o.parent) {
        if (!o.visible) visible=false;
        action ??= targets.get(o);
      }
      if (action && visible) return action;
    }
  }
  host.addEventListener('pointerdown',e=>{
    if (pointer || e.target!==canvas || !e.isPrimary || e.button!==0) return;
    locate(e);
    const action=pick();
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,action};
    canvas.setPointerCapture(e.pointerId);
    action?.start?.();
    request();
  });
  host.addEventListener('pointermove',e=>{
    if (!pointer) {
      if (e.target===canvas && e.pointerType==='mouse') {
        locate(e);
        canvas.toggleAttribute('data-target',!!pick());
      }
      return;
    }
    if (pointer.id!==e.pointerId) return;
    const dx=(e.clientX-pointer.x)/unit, dy=(pointer.y-e.clientY)/unit;
    if (Math.hypot(dx,dy)*unit>3) pointer.moved=true;
    if (!pointer.moved) return;
    if (pointer.action?.move) {
      // Project the drag onto the rotated rail or diaphragm axis.
      const axis=vec(1,0,0).applyQuaternion(root.quaternion);
      const horizontal=dx*axis.x/Math.max(.15,axis.x**2);
      pointer.action.move(horizontal,dy/Math.cos(pitch));
    } else {
      yaw=pointer.yaw+dx*.48;
      pitch=clamp(pointer.pitch-dy*.24,-.4,.68);
      root.rotation.set(pitch,yaw,0,'YXZ');
    }
    request();
  });
  function release(e) {
    if (pointer?.id!==e.pointerId) return;
    const {action,moved}=pointer;
    pointer=null;
    if (!moved && e.type==='pointerup') action?.tap?.();
    action?.end?.();
    request();
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) host.addEventListener(name,release);
  new ResizeObserver(resize).observe(host);
  document.addEventListener('visibilitychange',()=>{ last=0; request(); });
  reduced.addEventListener('change',()=>mount(build));
  return {mount,request};
}
