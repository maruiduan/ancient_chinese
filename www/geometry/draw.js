import { TAU, add, sub, scale, dot, distance } from './geometry-core.js';

// X and Z are the two coordinates on the work surface. +Y is always up.
export function openStudio(T, canvas) {
  const context = canvas.getContext('webgl2', { antialias:true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias:true });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .88;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-5,5,5,-5,.1,120);
  const key = new T.DirectionalLight(0xffe8c9,2.05), fill = new T.DirectionalLight(0xe5efff,1.12);
  key.position.set(-6,11,-4);
  key.castShadow = true;
  const info = context.getExtension('WEBGL_debug_renderer_info');
  const gpu = context.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER);
  key.shadow.mapSize.setScalar(/swiftshader|llvmpipe|softpipe/i.test(gpu) ? 768 : 1536);
  Object.assign(key.shadow.camera,{ left:-9,right:9,top:9,bottom:-9,near:.1,far:35 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -.00024;
  key.shadow.normalBias = .009;
  fill.position.set(4,5,6);
  scene.add(key,fill,new T.HemisphereLight(0xfff7ef,0xe1af86,.84));
  scene.background = new T.Color('#fbf8f0');

  // Broad windows and strips for real grazing highlights on turned metal.
  if (context.getExtension('EXT_color_buffer_float')) {
    const data = new Uint16Array(128 * 64 * 4);
    for (let y=0; y<64; y++) for (let x=0; x<128; x++) {
      const window = y>35 && y<55 && (x%56<19);
      const strip = x%32<2 && y>12 && y<54;
      const power = strip ? 5 : window ? 2.8 : y<26 ? .22 : y<33 ? .045 : .31;
      data.set([power,power*.94,power*.83,1].map(T.DataUtils.toHalfFloat),4*(x+y*128));
    }
    const env = new T.DataTexture(data,128,64,T.RGBAFormat,T.HalfFloatType);
    env.mapping = T.EquirectangularReflectionMapping;
    env.needsUpdate = true;
    scene.environment = env;
  }
  function texture(w,h,paint) {
    const source = document.createElement('canvas');
    source.width = w;
    source.height = h;
    paint(source.getContext('2d'),w,h);
    const map = new T.CanvasTexture(source);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),4);
    return map;
  }
  const grain = texture(1024,512,(c,w,h) => {
    const pixels = c.createImageData(w,h);
    let seed = 7382;
    const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
    for (let y=0; y<h; y++) {
      const fibre = noise()*9;
      for (let x=0; x<w; x++) {
        const dx = TAU*x/w, dy = TAU*y/h;
        const knot = Math.exp(-(((x-288)/125)**2 + ((y-325)/43)**2));
        const v = dy*22 + 1.5*Math.sin(dx+dy*2) + .7*Math.sin(dx*3-dy) + 7*knot;
        const ring = Math.sin(v + .27*Math.sin(v*2)+.1*noise());
        const n = fibre + 16*noise() + 8*ring - 16*ring**14 + 6*Math.cos(dy*9) - 11*knot;
        pixels.data.set([235+n,229+n*1.24,222+n*1.4,255],(y*w+x)*4);
      }
    }
    c.putImageData(pixels,0,0);
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(.22,.43);
  const feather = texture(128,128,c => {
    const grad = c.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'#542b15');
    grad.addColorStop(.68,'#542b156e');
    grad.addColorStop(1,'#542b1500');
    c.fillStyle = grad;
    c.fillRect(0,0,128,128);
  });
  const ground = new T.Mesh(new T.PlaneGeometry(300,300),
    new T.MeshStandardMaterial({ color:0xfff4df,roughness:1 }));
  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;
  scene.add(ground);

  function mount() {
    ground.position.y = -.48;
    const materials = new Map();
    const root = group(scene);
    const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0,1,0),0);
    let width, height;
    function render(w,h,dpr,paint) {
      if (canvas.width !== Math.floor(w*dpr) || canvas.height !== Math.floor(h*dpr) ||
          renderer.getPixelRatio() !== dpr) renderer.setDrawingBufferSize(w,h,dpr);
      width = w;
      height = h;
      paint(w,h);
      renderer.render(scene,camera);
    }
    function view(w,h,elevation=1.03,yaw=.08,target=[0,0,0]) {
      const unit = Math.min(width/w,height/h);
      camera.right = width/(2*unit);
      camera.left = -camera.right;
      camera.top = height/(2*unit);
      camera.bottom = -camera.top;
      const eye = new T.Vector3(...target);
      camera.position.setFromSphericalCoords(45,Math.PI/2-elevation,yaw).add(eye);
      camera.lookAt(eye);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return unit;
    }
    function aim([x,y]) {
      ray.setFromCamera(new T.Vector2(x*2/width-1,1-y*2/height),camera);
      return ray;
    }
    function onTable(p,y=0) {
      plane.constant = -y;
      const hit = aim(p).ray.intersectPlane(plane,new T.Vector3());
      return hit && [hit.x,hit.z];
    }
    function project(point) {
      const p = new T.Vector3(...point).project(camera);
      return [(p.x+1)*width/2,(1-p.y)*height/2];
    }
    function clear(parent) {
      parent.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        if (o.userData.label) {
          o.material.map.dispose();
          o.material.dispose();
        }
      });
      parent.clear();
    }
    function dispose() {
      clear(root);
      root.removeFromParent();
      for (const mat of materials.values()) mat.dispose();
      renderer.renderLists.dispose();
    }

    function finish(color,kind='matte',opacity=1) {
      if (color.isMaterial) return color;
      const key = [color,kind,opacity].join('/');
      if (materials.has(key)) return materials.get(key);
      const basic = ['ink','glow','shade'].includes(kind);
      const opts = { color, transparent:opacity<1, opacity, depthWrite:opacity===1 };
      if (basic) {
        opts.toneMapped = false;
        if (kind==='glow') Object.assign(opts,{ depthTest:false,depthWrite:false });
        if (kind==='shade') opts.map = feather;
      } else {
        opts.roughness = .55;
        opts.envMapIntensity = kind==='brass' ? 1.15 : .68;
        if (kind==='wood') Object.assign(opts,{ map:grain,roughness:.46 });
        if (kind==='brass') Object.assign(opts,{ metalness:.83,roughness:.25 });
        if (kind==='lacquer') opts.roughness = .31;
        if (kind==='glass') Object.assign(opts,{ side:T.DoubleSide,roughness:.15,metalness:.2 });
      }
      const mat = basic ? new T.MeshBasicMaterial(opts) : new T.MeshStandardMaterial(opts);
      materials.set(key,mat);
      return mat;
    }
    const wood = color => finish(color,'wood');
    const brass = finish('#fbb955','brass'), bronze = finish('#ad6024','brass');
    function group(parent,x=0,y=0,z=0) {
      const obj = new T.Group();
      obj.position.set(x,y,z);
      parent.add(obj);
      return obj;
    }
    function mesh(parent,geo,material,x=0,y=0,z=0) {
      const obj = new T.Mesh(geo,finish(material));
      obj.position.set(x,y,z);
      obj.castShadow = obj.receiveShadow = !obj.material.transparent && !obj.material.isMeshBasicMaterial;
      parent.add(obj);
      return obj;
    }
    function box(parent,mat,w,h,d,x=0,y=0,z=0) {
      return mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
    }
    // Ruler divisions and radial scales are repeated boxes. Render the
    // entire scale as one mesh even when the wheel is in motion.
    function marks(parent,mat,divisions) {
      const ticks = new T.InstancedMesh(new T.BoxGeometry(),finish(mat),divisions.length);
      const matrix = new T.Matrix4();
      divisions.forEach(([w,h,d,x,y,z,angle=0],i) => {
        matrix.makeRotationY(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
        ticks.setMatrixAt(i,matrix);
      });
      parent.add(ticks);
    }
    function cylinder(parent,mat,x,y,z,r,h,bottom=r,n=32) {
      return mesh(parent,new T.CylinderGeometry(r,bottom,h,n),mat,x,y,z);
    }
    function ring(parent,mat,x,y,z,r,thick,n=48) {
      const obj = mesh(parent,new T.TorusGeometry(r,thick,10,n),mat,x,y,z);
      obj.rotation.x = Math.PI/2;
      return obj;
    }
    function rod(parent,mat,a,b,r) {
      const obj = cylinder(parent,mat,...scale(add(a,b),.5),r,distance(a,b),r,12);
      obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...sub(b,a)).normalize());
      return obj;
    }
    // A single draw call for a set of straight marks, even on a finely
    // sampled rim. Each cylinder runs exactly between its two endpoints.
    function rods(parent,mat,lines,r) {
      const batch = new T.InstancedMesh(new T.CylinderGeometry(r,r,1,12),mat,lines.length);
      const up = new T.Vector3(0,1,0), link = new T.Object3D();
      lines.forEach(([a,b],i) => {
        link.position.fromArray(scale(add(a,b),.5));
        link.scale.y = distance(a,b);
        link.quaternion.setFromUnitVectors(up,new T.Vector3(...sub(b,a)).normalize());
        link.updateMatrix();
        batch.setMatrixAt(i,link.matrix);
      });
      parent.add(batch);
      return batch;
    }
    function tube(parent,mat,points,r,closed=false) {
      const curve = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
      return mesh(parent,new T.TubeGeometry(curve,Math.max(16,points.length*3),r,10,closed),mat);
    }
    function outline(parent,mat,points,y,r) {
      for (const [i,[x,z]] of points.entries()) {
        const [u,v] = points.at(i-1);
        rod(parent,mat,[x,y,z],[u,y,v],r);
      }
    }
    // ExtrudeGeometry bevels grow outwards. Offset each convex edge inwards
    // first so adjoining blocks meet at their mathematical edges.
    function inset(points,amount) {
      const sign = Math.sign(T.ShapeUtils.area(points.map(p=>new T.Vector2(...p))));
      function normal(a,b) {
        const [x,z] = sub(b,a);
        return scale([-z,x],sign/distance(a,b));
      }
      return points.map((p,i) => {
        const a = normal(points.at(i-1),p), b = normal(p,points[(i+1)%points.length]);
        return add(p,scale(add(a,b),amount/(1+dot(a,b))));
      });
    }
    function slab(parent,mat,points,h,y=0,bevel=.035,gap=.006) {
      const r = Math.min(h*.45,bevel);
      const shape = points instanceof T.Shape ? points : new T.Shape(
        inset(points,r+gap).map(([x,z])=>new T.Vector2(x,-z)));
      const geo = new T.ExtrudeGeometry(shape,{ depth:h-2*r,bevelEnabled:r>0,
        bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:6 });
      geo.rotateX(-Math.PI/2);
      return mesh(parent,geo,mat,0,y+r,0);
    }
    function panel(parent,mat,width,depth,y,h,r=.25,bevel=.055) {
      const a = width/2-bevel, b = depth/2-bevel;
      const path = new T.Shape();
      path.moveTo(-a+r,-b);
      path.lineTo(a-r,-b);
      path.quadraticCurveTo(a,-b,a,-b+r);
      path.lineTo(a,b-r);
      path.quadraticCurveTo(a,b,a-r,b);
      path.lineTo(-a+r,b);
      path.quadraticCurveTo(-a,b,-a,b-r);
      path.lineTo(-a,-b+r);
      path.quadraticCurveTo(-a,-b,-a+r,-b);
      return slab(parent,mat,path,h,y,bevel);
    }
    function screw(parent,x,y,z,r=.075) {
      const head = cylinder(parent,brass,x,y,z,r,.035,r*1.12,20);
      box(head,bronze,r*1.5,.007,r*.21,0,.018,0).rotation.y = x*1.2+.4;
      return head;
    }
    function shade(parent,x,y,z,w,d,opacity=.35) {
      const obj = mesh(parent,new T.PlaneGeometry(w,d),finish('#ffffff','shade',opacity),x,y,z);
      obj.rotation.x = -Math.PI/2;
      return obj;
    }
    // Typeset short measurements directly on the surface or facing the eye.
    function stamp(parent,text,x,y,z,size,color='#4b2b16',upright=false,bg='') {
      const w = Math.ceil(42*String(text).length+44);
      const map = texture(w,96,c => {
        if (bg) {
          c.fillStyle = bg;
          c.beginPath();
          c.roundRect(0,0,w,96,25);
          c.fill();
        }
        c.fillStyle = color;
        c.font = 'bold 65px Georgia, serif';
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.fillText(text,w/2,51,w-5);
      });
      const mat = new T.MeshBasicMaterial({ map,transparent:true,depthWrite:false,toneMapped:false });
      const label = mesh(parent,new T.PlaneGeometry(w/96*size,size),mat,x,y,z);
      if (upright) label.quaternion.copy(camera.quaternion);
      else label.rotation.x = -Math.PI/2;
      label.userData.label = true;
      label.renderOrder = 5;
      return label;
    }
    function board(parent,w,d,surface=wood('#bc7843')) {
      shade(parent,.17,-.473,.1,w*1.39,d*1.41,.37);
      panel(parent,wood('#693622'),w-.12,d-.12,-.47,.21,.31,.065);
      panel(parent,bronze,w-.05,d-.05,-.30,.06,.33,.016);
      panel(parent,wood('#98532b'),w,d,-.26,.22,.35,.075);
      panel(parent,brass,w-.31,d-.31,-.09,.06,.26,.02);
      panel(parent,surface,w-.39,d-.39,-.074,.074,.23,.026);
      for (const x of [-1,1]) for (const z of [-1,1]) screw(parent,x*(w/2-.35),0,z*(d/2-.35),.088);
    }
    return { T, root, camera, ground, view, render, dispose, clear, aim, onTable, project,
      group, mesh, box, marks, cylinder, ring, rod, rods, tube, outline, slab, inset, panel, board,
      screw, shade, stamp, finish, wood, brass, bronze };
  }
  // Three installs new resource listeners when it rebuilds the GL context.
  // Release the previous bindings on loss, even between lab mounts. The CPU
  // geometry and texture data remain available for the first restored frame.
  function releaseShared() {
    for (const texture of [grain,feather,scene.environment]) texture?.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
    key.shadow.dispose();
  }
  canvas.addEventListener('webglcontextlost',releaseShared);
  function dispose() {
    canvas.removeEventListener('webglcontextlost',releaseShared);
    releaseShared();
    renderer.dispose();
  }
  return { mount, canvas, lost:() => context.isContextLost(), dispose };
}
