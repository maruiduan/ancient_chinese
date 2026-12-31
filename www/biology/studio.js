import { T, group, dispose, tau } from './shapes.js';
import { paintCanvas } from './canvas.js';
import { readRGBE } from '../subjects/scenes/rgbe.js';

export function studio(host, onLayout) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.1,80);
  camera.position.z = 30;
  camera.updateMatrixWorld();
  const key = new T.DirectionalLight(0xfff2dd,2.05);
  key.position.set(-5,8,5);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.bias = -.0003;
  key.shadow.normalBias = .012;
  Object.assign(key.shadow.camera,{ left:-6,right:6,bottom:-6,top:6,near:.1,far:24 });
  key.shadow.camera.updateProjectionMatrix();
  const rim = new T.DirectionalLight(0xfff0d4,2);
  rim.position.set(3,4,-5);
  scene.add(key,rim,new T.HemisphereLight(0xfff8ec,0xccac98,1.3));
  let canvas=host.querySelector('canvas'), renderer, ctx, software=false;
  let width=0, height=0, dpr, unit, portrait, current, root, pointer;
  let yaw=0, pitch=0, target=0, velocity=0, tilt=0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // With reduced motion there is no idle clock. Invalidate only on a user
  // gesture, a changed view or the arrival of the studio environment.
  let dirty=true;
  function invalidate() { dirty=true; }
  for (const name of ['click','input','pointerup','pointercancel'])
    host.parentElement.addEventListener(name,invalidate,true);
  reduced.addEventListener('change',invalidate);

  // A station is fully interactive before its optional GLB arrives. Never
  // attach a late model to a new station or feed GLB meshes to paintCanvas.
  let restore;
  async function specimen(sketch,name,span,ready) {
    if (!renderer) return;
    const owner=root;
    let model;
    try {
      const {loadSpecimen}=await import('./specimens.js');
      if (root!==owner || !renderer) return;
      model=await loadSpecimen(name,span);
    } catch { return; }
    if (root!==owner || !renderer) { dispose(model); return; }
    sketch.parent.add(model);
    sketch.visible=false;
    canvas.dataset.model=name;
    ready?.(model);
    restore=()=>{
      sketch.visible=true;
      dispose(model);
      ready?.(null);
      delete canvas.dataset.model;
    };
    invalidate();
  }
  function fallback() {
    if (ctx) return;
    restore?.();
    restore=null;
    const next=canvas.cloneNode(false);
    canvas.replaceWith(next);
    canvas=next;
    canvas.dataset.renderer='2d';
    ctx=canvas.getContext('2d');
    renderer?.dispose();
    renderer=null;
    scene.environment?.dispose();
    scene.environment=null;
    if (current) resize();
  }
  try {
    const gl = new URLSearchParams(location.search).get('renderer') === '2d' ? null :
      canvas.getContext('webgl2',{ alpha:true,antialias:true });
    if (!gl) fallback();
    else {
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      software=/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
      renderer=new T.WebGLRenderer({ canvas,context:gl,alpha:true,antialias:true });
      renderer.shadowMap.enabled=!software;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.08;
      canvas.dataset.renderer='webgl';
      canvas.addEventListener('webglcontextlost',fallback,{once:true});
      if (!software && gl.getExtension('EXT_color_buffer_float')) {
        fetch('../subjects/assets/env/studio_small_09_256.hdr').then(r=>r.arrayBuffer()).then(buffer=>{
          if (renderer) scene.environment=readRGBE(new Uint8Array(buffer));
          invalidate();
        }).catch(()=>{}); // Direct studio lights also work without the reflection map.
      }
    }
  } catch { fallback(); }

  function resize() {
    invalidate();
    width=host.clientWidth; height=host.clientHeight;
    const narrow=width/height<1.32;
    if (portrait!==undefined && portrait!==narrow) {
      portrait=narrow;
      if (current) onLayout();
      return;
    }
    portrait=narrow;
    if (!current) return;
    const [w,h]=current.size;
    unit=Math.min(width/w,height/h);
    const x=width/(2*unit), y=height/(2*unit);
    Object.assign(camera,{left:-x,right:x,bottom:-y,top:y});
    camera.updateProjectionMatrix();
    dpr=Math.min(devicePixelRatio,renderer && software ? 1 : 2);
    if (renderer) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(width,height,false);
    } else {
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
    }
  }

  const line=host.querySelector('#locator path'), tip=host.querySelector('#locator circle');
  let marker;
  function locatePart(point,id) {
    marker=null;
    if (!point) { line.removeAttribute('d'); return; }
    const p=point.clone().applyQuaternion(root.quaternion);
    const x=Math.round(width/2+unit*p.x), y=Math.round(height/2-unit*p.y);
    // Keep the line clear of both the title and the model controls.
    const left=width<680?18:36, top=width<680?80:114;
    if (x<left+16 || (x<230&&y<top)) { line.removeAttribute('d'); return; }
    marker={x,y,id};
    const elbow=Math.max(left+8,x-Math.abs(y-top)*.74);
    const path='M'+left+' '+top+'H'+elbow.toFixed(1)+'L'+x+' '+y;
    if (line.getAttribute('d')===path) return;
    line.setAttribute('d',path);
    tip.setAttribute('cx',x);
    tip.setAttribute('cy',y);
  }

  const caster=new T.Raycaster();
  function locate(e) {
    const rect=canvas.getBoundingClientRect();
    const x=e.clientX-rect.left-width/2, y=height/2-e.clientY+rect.top;
    caster.setFromCamera({ x:x*2/width, y:y*2/height },camera);
    return { x:x/unit, y:y/unit };
  }
  function pick(point) {
    // A rotated specimen can put another mesh in front of the marked part.
    // The visible dot should still select the part named by its caption.
    if (marker && Math.hypot(point.x*unit+width/2-marker.x,height/2-point.y*unit-marker.y)<=8)
      return marker.id;
    const objects=[];
    root.traverseVisible(o=>{ if (o.isMesh||o.isSprite) objects.push(o); });
    for (const hit of caster.intersectObjects(objects,false)) {
      for (let o=hit.object;o;o=o.parent) {
        if (o.userData.id) return o.userData.id;
      }
    }
  }
  host.addEventListener('pointerdown',e=>{
    if (e.target!==canvas || !e.isPrimary || e.button!==0) return;
    const start=locate(e), id=pick(start);
    pointer={ start,id,number:e.pointerId,yaw,pitch,drag:current.grab?.(id,start) };
    velocity=0;
    target=yaw;
    canvas.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove',e=>{
    if (!pointer) {
      if (e.target===canvas && e.pointerType==='mouse') {
        canvas.dataset.cursor=pick(locate(e))?'point':'';
      }
      return;
    }
    if (e.pointerId!==pointer.number) return;
    const p=locate(e), dx=p.x-pointer.start.x, dy=p.y-pointer.start.y;
    if (Math.hypot(dx,dy)*unit>5) pointer.moved=true;
    if (!pointer.moved) return;
    if (pointer.drag) pointer.drag.move(p);
    else if (!current.fixed) {
      const next=pointer.yaw+dx*.6;
      velocity=T.MathUtils.clamp((next-target)*6,-3,3);
      target=next;
      tilt=T.MathUtils.clamp(pointer.pitch-dy*.24,-.14,.52);
    }
  });
  function release(e) {
    if (pointer?.number!==e.pointerId) return;
    const {id,moved,drag}=pointer;
    pointer=null;
    if (e.type!=='pointerup') drag?.cancel();
    else if (moved) drag?.drop(locate(e));
    else if (id) current.tap?.(id);
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) host.addEventListener(name,release);

  function front() {
    velocity=tilt=0;
    target=Math.round(yaw/tau)*tau;
  }
  let last=0, time=0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!current || document.hidden || !width || (reduced.matches && !dirty && !pointer)) return;
    // Whole-cell specimens have no idle animation. Avoid redrawing a
    // stationary model every frame on a child's phone.
    if (!dirty && !pointer && current.idle &&
        Math.abs(velocity)+Math.abs(yaw-target)+Math.abs(pitch-tilt)<.0001) return;
    const elapsed=(now-last)/1000;
    if (!dirty && elapsed<1/(software || ctx ? 32 : 65)) return;
    dirty=false;
    last=now;
    const dt=Math.min(.5,elapsed);
    if (!pointer && !reduced.matches) {
      target+=velocity*dt;
      velocity*=Math.exp(-6*dt);
    }
    const follow=reduced.matches?1:1-Math.exp(-dt*(pointer?40:12));
    yaw+=(target-yaw)*follow;
    pitch+=(tilt-pitch)*follow;
    root.rotation.set((current.pitch??.16)+pitch,yaw,0);
    if (!reduced.matches) time+=dt;
    current.update?.(dt,time,reduced.matches);
    if (renderer) {
      try { renderer.render(scene,camera); }
      catch { fallback(); }
    }
    if (ctx) paintCanvas(ctx,scene,width,height,unit,dpr);
  }
  resize();
  new ResizeObserver(resize).observe(host);
  requestAnimationFrame(frame);
  return {
    mount(build) {
      pointer=null;
      restore=null;
      locatePart(null);
      delete canvas.dataset.model;
      if (root) dispose(root);
      if (!build) { root=current=null; return; }
      yaw=pitch=target=tilt=velocity=0;
      root=group(scene);
      current=build({ root,portrait,front,specimen,locatePart });
      host.toggleAttribute('data-fixed',!!current.fixed);
      resize();
      framePose();
    },
    label(text) { canvas.setAttribute('aria-label',text); },
  };
  function framePose() {
    root.rotation.x=current.pitch??.16;
    current.update?.(0,time,reduced.matches);
    root.updateMatrixWorld();
  }
}
