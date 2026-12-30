import * as THREE from '../shared/three/three.module.js';
import { random, radial, sparkle } from './draw.js';

let renderer;
export function display() {
  if (renderer === undefined) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-describedby','hint result');
    const options = { antialias:true, alpha:false };
    // Probe first. Three logs an error if asked to make a renderer with no GL.
    try {
      const context = canvas.getContext('webgl2',options) || canvas.getContext('webgl',options);
      renderer = context?.getContextAttributes?.() ? new THREE.WebGLRenderer({ canvas,context }) : null;
    } catch {
      renderer = null;
    }
  }
  return renderer?.domElement ?? null;
}

// World coordinates use ten units per frame height. The fixed line of sight
// also lets the transit camera measure the same projected area as the model.
export function createView(build) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5,5,5,-5,.1,160);
  camera.position.z = 45;
  scene.background = sky();
  scene.add(new THREE.HemisphereLight(0xd9eaff,0x8492bd,1.22));
  for (const [color,power,x,y,z] of [[0xffefcf,2.65,-5,6,4],[0x73bcff,3,4,2,-4],[0xffcb8b,.6,3,-2,2]]) {
    const light = new THREE.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const paint = build(scene);
  return {
    resize(w,h,dpr) {
      renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
      camera.right = 5*w/h;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
    },
    render(w,h) {
      paint(w,h);
      renderer.render(scene,camera);
    },
    dispose() {
      const assets = new Set([scene.background]);
      scene.traverse(object => {
        if (object.geometry && !object.isSprite) assets.add(object.geometry);
        if (object.material) {
          assets.add(object.material);
          if (object.material.map) assets.add(object.material.map);
        }
      });
      for (const asset of assets) asset.dispose();
      renderer.renderLists.dispose();
    },
  };
}

export function texture(width,height,draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'),width,height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function sky() {
  return texture(1280,960,(c,w,h) => {
    const rand = random(673);
    c.fillStyle = '#060c1e';
    c.fillRect(0,0,w,h);
    for (let i=0;i<200;i++) {
      const x = rand()*w, y = (1-x/w)*h*.8 + (rand()-.5)*410;
      const r = 30+rand()*240;
      c.fillStyle = radial(c,x,y,r,i%3 ? '#264c8e16' : '#764f9515','#18397000');
      c.fillRect(x-r,y-r,2*r,2*r);
    }
    for (let i=0;i<2400;i++) {
      const x = rand()*w, y = rand()*h, size = .4+rand()**4*2;
      const tint = i%6 ? '#c2e2ff' : '#ffdda6';
      c.globalAlpha = .36 + .62*rand();
      if (size > 2.25) {
        c.fillStyle = radial(c,x,y,9,tint+'64',tint+'00');
        c.fillRect(x-9,y-9,18,18);
        sparkle(c,x,y,4,tint);
      } else {
        c.fillStyle = tint;
        c.fillRect(x,y,size,size);
      }
    }
  });
}

export function put(parent,object,x=0,y=0,z=0) {
  parent.add(object);
  object.position.set(x,y,z);
  return object;
}
export const group = (parent,...p) => put(parent,new THREE.Group(),...p);
export const finish = (color,metalness=.28,roughness=.34,extra={}) =>
  new THREE.MeshStandardMaterial({color,metalness,roughness,...extra});
export const luminous = color => new THREE.MeshBasicMaterial({color});
export const mesh = (parent,geometry,mat,...p) => put(parent,new THREE.Mesh(geometry,mat),...p);
export const orb = (parent,r,mat,...p) => mesh(parent,new THREE.SphereGeometry(r,64,40),mat,...p);
export const box = (parent,w,h,d,mat,...p) => mesh(parent,new THREE.BoxGeometry(w,h,d),mat,...p);
export const drum = (parent,top,base,h,mat,x=0,y=0,z=0,n=32) =>
  mesh(parent,new THREE.CylinderGeometry(top,base,h,n),mat,x,y,z);
export function strut(parent,a,b,r,mat) {
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const rod = drum(parent,r,r,v.length(),mat,...a,8);
  rod.position.addScaledVector(v,.5);
  rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
  return rod;
}

export function glow(parent,color,size,...p) {
  const map = texture(128,128,c => {
    c.fillStyle = radial(c,64,64,64,'#fff','#ffffff9c','#ffffff30','#ffffff09','#ffffff00');
    c.fillRect(0,0,128,128);
  });
  const sprite = put(parent,new THREE.Sprite(new THREE.SpriteMaterial({
    color,map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  })),...p);
  sprite.scale.setScalar(size);
  return sprite;
}

// A luminous rim that follows the surface even on the curved local horizon.
export function atmosphere(parent,r,color,power=4) {
  return orb(parent,r,new THREE.ShaderMaterial({
    uniforms:{ color:{value:new THREE.Color(color)}, power:{value:power} },
    vertexShader:`varying float facing;
      void main() {
        facing = normalize(normalMatrix * normal).z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`varying float facing;
      uniform vec3 color;
      uniform float power;
      void main() {
        gl_FragColor = vec4(color, pow(1. - clamp(facing, 0., 1.), power));
        #include <colorspace_fragment>
      }`,
    blending:THREE.AdditiveBlending, transparent:true,depthWrite:false,
  }));
}

export function line3(parent,points,color,opacity=1,dashed=false) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
  const style = {color,opacity,transparent:true,depthWrite:false};
  const mat = dashed ? new THREE.LineDashedMaterial({...style,dashSize:.12,gapSize:.09}) :
    new THREE.LineBasicMaterial(style);
  const line = put(parent,new THREE.Line(geometry,mat));
  if (dashed) line.computeLineDistances();
  return line;
}

// Shared dynamic trail buffers. The core is a thin ribbon so its width is
// independent of platform-specific GL line width support.
export function trail(parent,count) {
  const points = new THREE.BufferGeometry(), strip = new THREE.BufferGeometry();
  for (const [geometry,n] of [[points,count],[strip,2*count]]) {
    for (const name of ['position','color'])
      geometry.setAttribute(name,new THREE.BufferAttribute(new Float32Array(n*3),3));
  }
  const indices = [];
  for (let i=0;i<count-1;i++) {
    const k = i*2;
    indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  strip.setIndex(indices);
  const options = {vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  mesh(parent,strip,new THREE.MeshBasicMaterial({...options,side:THREE.DoubleSide})).frustumCulled = false;
  const map = texture(32,32,c => {
    c.fillStyle = radial(c,16,16,16,'white','#ffffff50','#ffffff00');
    c.fillRect(0,0,32,32);
  });
  const dust = put(parent,new THREE.Points(points,new THREE.PointsMaterial({
    ...options,map,opacity:.32,sizeAttenuation:false,
  })));
  dust.frustumCulled = false;
  const tint = new THREE.Color();
  return (samples,width=.045) => {
    dust.material.size = .22*renderer.domElement.height/10;
    const n = Math.min(samples.length,count);
    for (let i=0;i<n;i++) {
      const [x,y,z,color] = samples[i];
      const [a,b] = samples[i-1] || samples[1] || samples[0];
      const k = width/(Math.hypot(x-a,y-b) || 1)*.5*(i ? 1 : -1);
      tint.set(color);
      strip.attributes.position.setXYZ(i*2,x+(b-y)*k,y+(x-a)*k,z);
      strip.attributes.position.setXYZ(i*2+1,x-(b-y)*k,y-(x-a)*k,z);
      points.attributes.position.setXYZ(i,x,y,z);
      strip.attributes.color.setXYZ(i*2,tint.r,tint.g,tint.b);
      strip.attributes.color.setXYZ(i*2+1,tint.r,tint.g,tint.b);
      points.attributes.color.setXYZ(i,tint.r,tint.g,tint.b);
    }
    strip.setDrawRange(0,Math.max(0,n-1)*6);
    points.setDrawRange(0,n);
    for (const g of [strip,points]) {
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    }
  };
}
