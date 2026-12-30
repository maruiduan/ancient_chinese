import { center, distance, mix, rotate, roundSolid, segments, solidFaces, sub, tiltX } from './geometry-core.js';
import { line, path, red } from './draw.js';

const card = ['#e3ad56', '#94bcad', '#e09470', '#f2ce88', '#87a9bd', '#69a594'];
const outline = '#302923';
const light = [-4,6,3];

// Both renderers orbit the same model. Fit a sphere before rotating so the
// paper doesn't slide or zoom under the pointer as a corner turns past us.
function project(s, section, w, h) {
  const curved = roundSolid(s.kind), fold = s.slice ? 1 : s.fold;
  const start = curved ? (s.kind === 'cone' ? Math.atan(.5) : 0) : Math.PI/2;
  const yaw = -.66 * fold + s.yaw, pitch = mix(.49, start, (1-fold)**3) + s.pitch;
  const faces = solidFaces(s.kind, fold, s.net);
  const plane = section?.plane || [];
  const vertices = [...faces.flat(), ...plane];
  const pivot = [0,1,2].map(i => {
    const coords = vertices.map(p => p[i]);
    return (Math.min(...coords) + Math.max(...coords)) / 2;
  });
  const radius = Math.max(...vertices.map(p => distance(p, pivot)));
  const unit = (Math.min(w,h)/2 - 18) / radius;
  function view(point) {
    const [x,y,z] = sub(point,pivot);
    const [u,v] = rotate([x,z], -yaw);
    const [a,b,c] = tiltX([u,y,v], pitch);
    // Keep all axes on the same scale for the light-facing surface normals.
    return [w/2 + a*unit, h/2 - b*unit, c*unit];
  }
  const panels = faces.map((face, i) => {
    const points = face.map(view), edges = [];
    const side = curved && i < segments;
    if (side) {
      // Draw just the rim and the seam, never the tessellation diagonals.
      edges.push([points[0],points[1]]);
      if (points.length === 4) edges.push([points[2],points[3]]);
      if (i === 0) edges.push([points[0],points.at(-1)]);
      if (i === segments - 1) edges.push([points[1],points[2]]);
    } else {
      points.forEach((p,k) => edges.push([p,points[(k+1)%points.length]]));
    }
    return { points, edges, fill: side ? '#80b6a5' : card[i % card.length] };
  });
  return { panels, plane: plane.map(view), cut: section?.points.map(view) || [] };
}

// Approximate the key light in 2D too, particularly on the round sides.
function paperTint([a,b,c], fill) {
  const [u,v,w] = sub(b,a), [i,j,k] = sub(c,a);
  const x = v*k-w*j, y = w*i-u*k, z = u*j-v*i;
  // The canvas y axis points down. Light whichever side faces the viewer.
  const facing = Math.sign(z) * (x*light[0] - y*light[1] + z*light[2]);
  const brightness = .78 + .32 * Math.max(0, facing / (Math.hypot(x,y,z) * Math.hypot(...light)));
  const rgb = [1,3,5].map(n => Math.round(parseInt(fill.slice(n,n+2),16) * brightness));
  return 'rgb(' + rgb.join(',') + ')';
}

function flat(c, { panels, plane, cut }) {
  for (const panel of panels) panel.depth = center(panel.points)[2];
  panels.sort((a,b) => a.depth - b.depth);
  for (const { points, fill, edges } of panels) {
    const tint = paperTint(points,fill);
    path(c, points, tint, tint, .8);
    for (const [a,b] of edges) line(c,a,b,outline,1.8);
  }
  path(c,plane,'#cd422f40',red,1.5);
  path(c,cut,'#fff6dfbb',red,3);
}

// Reuse one dynamic mesh per material. Thin quads keep the crease width
// constant on high-DPI displays, including devices limited to 1px GL lines.
function renderer(THREE, gl) {
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1);
  const key = new THREE.DirectionalLight(0xffeed6, 2.3);
  const fillLight = new THREE.PointLight(0xfff4e5);
  key.castShadow = true;
  key.shadow.bias = -.0006;
  scene.add(key, key.target, fillLight, new THREE.HemisphereLight(0xfff8e9, 0xe6ddd3, 1.75));

  const layers = [];
  function layer(material, capacity) {
    const geometry = new THREE.BufferGeometry();
    function attribute(name) {
      const buffer = new THREE.BufferAttribute(new Float32Array(capacity*3), 3);
      buffer.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, buffer);
      return buffer;
    }
    const positions = attribute('position');
    const colors = material.vertexColors ? attribute('color') : null;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = !!material.isMeshStandardMaterial;
    mesh.frustumCulled = false;
    mesh.renderOrder = layers.length;
    scene.add(mesh);

    let index = 0;
    const color = new THREE.Color();
    function vertex(p, offset = 0) {
      positions.setXYZ(index, p[0], -p[1], p[2]+offset);
      colors?.setXYZ(index, color.r, color.g, color.b);
      index++;
    }
    function stroke(a,b,width) {
      const dx = b[0]-a[0], dy = b[1]-a[1];
      const ratio = width / (2 * Math.max(.01, Math.hypot(dx,dy)));
      const edge = (p,k) => [p[0]-dy*ratio*k, p[1]+dx*ratio*k, p[2]];
      for (const p of [edge(a,1),edge(a,-1),edge(b,1),edge(b,1),edge(a,-1),edge(b,-1)]) vertex(p,1);
    }
    const batch = {
      fill(points, tint) {
        if (colors) color.set(tint);
        for (let i=2; i<points.length; i++) {
          vertex(points[0]);
          vertex(points[i-1]);
          vertex(points[i]);
        }
      },
      stroke,
      border(points, width) {
        points.forEach((p,i) => stroke(p,points[(i+1)%points.length],width));
      },
      flush() {
        geometry.setDrawRange(0,index);
        positions.needsUpdate = true;
        if (colors) colors.needsUpdate = true;
        index = 0;
      },
      dispose() {
        geometry.dispose();
        material.dispose();
      },
    };
    layers.push(batch);
    return batch;
  }
  // At most two caps and one strip of quads, with four rim edges per segment.
  const body = layer(new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, flatShading: true, roughness: .85,
  }), segments*12);
  const ink = layer(new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, color: outline, depthWrite: false,
  }), (segments*4+2)*6);
  function overlay(color, opacity, depthTest, capacity) {
    return layer(new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide, color, transparent: true, opacity,
      depthTest, depthWrite: false, forceSinglePass: true,
    }), capacity);
  }
  // The back of the plane disappears behind the solid. Show the actual
  // section through the paper so its full outline remains easy to trace.
  const planeFill = overlay('#e6462e', .32, true, 6);
  const planeEdge = overlay('#be3927', .8, true, 24);
  const cutFill = overlay('#ffdac3', .8, false, segments*6);
  const cutEdge = overlay('#a32d20', 1, false, segments*12);
  return {
    draw({ panels, plane, cut }, w, h, dpr) {
      if (w !== camera.right || h !== -camera.bottom || gl.getPixelRatio() !== dpr) {
        gl.setPixelRatio(dpr);
        gl.setSize(w,h,false);
        camera.position.z = Math.max(w,h);
        Object.assign(camera,{ right:w, bottom:-h, far:camera.position.z*2 });
        camera.updateProjectionMatrix();
        const r = Math.min(w,h)/2;
        key.target.position.set(w/2,-h/2,0);
        key.position.set(...light).normalize().multiplyScalar(2*r).add(key.target.position);
        // Keep the close fill equally bright when the canvas changes size.
        fillLight.position.set(.7*r,.5*r,1.8*r).add(key.target.position);
        fillLight.intensity = 3*r*r;
        Object.assign(key.shadow.camera, { left:-r, right:r, top:r, bottom:-r, far:4*r });
        key.shadow.camera.updateProjectionMatrix();
      }
      for (const { points, fill, edges } of panels) {
        body.fill(points,fill);
        for (const [a,b] of edges) ink.stroke(a,b,2);
      }
      planeFill.fill(plane);
      planeEdge.border(plane,1.8);
      cutFill.fill(cut);
      cutEdge.border(cut,3.2);
      for (const part of layers) part.flush();
      gl.render(scene,camera);
    },
    dispose() {
      for (const part of layers) part.dispose();
      key.shadow.dispose();
      gl.dispose();
      if (!gl.getContext().isContextLost()) gl.forceContextLoss();
    },
  };
}

export async function studio(stage, s, getSection) {
  const { signal } = stage;
  const paintFlat = (c,w,h) => flat(c,project(s,getSection(),w,h));
  // The paper model stays interactive while the optional module loads.
  stage.paint = paintFlat;
  if (new URLSearchParams(location.search).get('renderer') === '2d') {
    stage.canvas.dataset.renderer = '2d';
    return;
  }

  function fallback() {
    if (signal.aborted) return;
    // A canvas that returned a WebGL context can never supply a 2D one.
    stage.gl = false;
    stage.paint = paintFlat;
    stage.replaceCanvas().dataset.renderer = '2d';
    stage.drawNow();
    stage.cleanup?.();
    stage.cleanup = null;
  }

  try {
    const THREE = await import('../shared/three/three.module.js');
    if (signal.aborted) return;
    const canvas = stage.replaceCanvas();
    const context = canvas.getContext('webgl2', { alpha:true, antialias:true });
    if (!context) return fallback();
    const gl = new THREE.WebGLRenderer({ canvas, context, antialias:true, alpha:true });
    const webgl = renderer(THREE, gl);
    canvas.addEventListener('webglcontextlost', fallback, { signal });
    stage.cleanup = () => {
      canvas.removeEventListener('webglcontextlost', fallback);
      webgl.dispose();
    };
    stage.gl = true;
    canvas.dataset.renderer = 'webgl';
    stage.paint = (_,w,h,dpr) => {
      const frame = project(s,getSection(),w,h);
      try { webgl.draw(frame,w,h,dpr); } catch { fallback(); }
    };
    stage.drawNow();
  } catch {
    fallback();
  }
}
