import * as THREE from '../shared/three/three.module.js';
export { THREE };

export function texture(paint, w = 256, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function wood(base, grain) {
  const map = texture((c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = grain;
    for (let i = 0; i < 200; i++) {
      c.globalAlpha = .075 + .21 * Math.sin(i * 104) ** 4;
      c.lineWidth = 1 + i % 3;
      c.beginPath();
      for (let x = 0; x <= w; x += 4) {
        c.lineTo(x, i * h / 200 + 4 * Math.sin(x / 46 + i / 20) + 1.7 * Math.cos(i * .5 + x / 23));
      }
      c.stroke();
    }
  }, 512, 256);
  return material(0xffffff, { map });
}

export const material = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: .58, ...options });

// Project the bevel strips onto a smaller box with rounded corners. The
// flat faces keep their normals so adjacent blocks read as separate pieces.
export function bevel(w, h, d, radius = .05) {
  const geo = new THREE.BoxGeometry(w, h, d, 6, 6, 6);
  const { position, normal } = geo.attributes;
  const limit = new THREE.Vector3(w, h, d).multiplyScalar(.5).addScalar(-radius);
  const min = limit.clone().negate(), p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    for (const k of ['x', 'y', 'z']) {
      if (Math.abs(p[k]) > 1e-6) {
        const ratio = Math.abs(p[k]) / (limit[k] + radius);
        p[k] = Math.sign(p[k]) * (limit[k] + 1.5 * (ratio - 1 / 3) * radius);
      }
    }
    q.copy(p).clamp(min, limit);
    p.sub(q).normalize();
    normal.setXYZ(i, p.x, p.y, p.z);
    q.addScaledVector(p, radius);
    position.setXYZ(i, q.x, q.y, q.z);
  }
  return geo;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function box(parent, mat, w, h, d, x, y, z, r = .04) {
  return mesh(parent, bevel(w, h, d, r), mat, x, y, z);
}

export function studio(stage) {
  const renderer = new THREE.WebGLRenderer({ canvas: stage.canvas, antialias: true, alpha: true });
  // Three restores its own GL state first. An idle exhibit needs a fresh frame.
  stage.canvas.addEventListener('webglcontextrestored', stage.invalidate);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 120);
  const key = new THREE.DirectionalLight(0xfff4db, 2.15);
  key.position.set(-4, 10, 6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { top: 9, bottom: -9, left: -9, right: 9, far: 35 });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = .024;
  key.shadow.bias = -.00025;
  key.shadow.radius = 3;
  const rim = new THREE.DirectionalLight(0xffedca, 1.7);
  rim.position.set(5, 6, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xfffcf4, 0xf3d9bc, 1.55));

  // A pair of studio windows reflected in the turned brass.
  const environment = texture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    for (const [stop, color] of [[0, '#fffcf2'], [.45, '#e2cfaf'], [.5, '#483123'], [1, '#c3a585']]) {
      g.addColorStop(stop, color);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(48, 12, 34, 65);
    ctx.fillRect(191, 16, 20, 60);
  }, 256, 128);
  environment.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = environment;
  const ground = mesh(scene, new THREE.PlaneGeometry(100, 100),
    new THREE.ShadowMaterial({ color: 0x6c492a, opacity: .085 }));
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;

  const shade = texture((ctx, w) => {
    const radius = w / 2;
    const g = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    g.addColorStop(0, '#492910');
    g.addColorStop(.48, '#4929109a');
    g.addColorStop(1, '#49291000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  }, 128);
  function contact(x, width, depth, opacity) {
    const mat = new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity });
    const patch = mesh(scene, new THREE.PlaneGeometry(width, depth), mat, x, .005, 0);
    patch.rotation.x = -Math.PI / 2;
    patch.castShadow = patch.receiveShadow = false;
    return patch;
  }
  function frame(width, height) {
    const aspect = stage.width / stage.height;
    const h = Math.max(height, width / aspect) / 2;
    Object.assign(camera, { left: -h * aspect, right: h * aspect, top: h, bottom: -h });
    camera.updateProjectionMatrix();
  }
  stage.resize = () => {
    renderer.setPixelRatio(Math.min(2, stage.dpr));
    renderer.setSize(stage.width, stage.height, false);
  };
  stage.cleanup = () => {
    stage.canvas.removeEventListener('webglcontextrestored', stage.invalidate);
    const assets = new Set([environment, shade, key.shadow]);
    scene.traverse(obj => {
      if (obj.geometry) assets.add(obj.geometry);
      if (obj.material) {
        assets.add(obj.material);
        if (obj.material.map) assets.add(obj.material.map);
      }
      if (obj.isInstancedMesh) assets.add(obj);
    });
    assets.forEach(asset => asset.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };
  return { scene, camera, frame, contact, draw: () => renderer.render(scene, camera) };
}
