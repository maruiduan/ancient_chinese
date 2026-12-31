import { T, vec } from './model.js';

// Load only the current station. Its working mechanism is always available,
// including while the specimen downloads or when a device loses WebGL.
const files = {
  heart: './assets/models/heart.glb',
  eye: './assets/models/eye.glb',
  lungs: './assets/models/lungs.glb',
};
const pending = new Map();

export function loadSpecimen(id) {
  if (!Object.hasOwn(files,id)) return null;
  if (!pending.has(id)) {
    pending.set(id, import('../shared/three/addons/loaders/GLTFLoader.js')
      .then(({GLTFLoader})=>new GLTFLoader().loadAsync(new URL(files[id],import.meta.url).href))
      .then(asset=>prepare(asset,id))
      .catch(()=>{ pending.delete(id); return null; }));
  }
  return pending.get(id);
}

// Leave the great vessels anchored as the ventricles shorten and twist.
// The amplitude is illustrative, not a measure of ejection fraction.
function systole(position) {
  const contracted=position.clone();
  for (let i=0;i<contracted.count;i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    const squeeze=1-T.MathUtils.smoothstep(y,-2.6,1.1);
    const twist=.1*squeeze, c=Math.cos(twist), s=Math.sin(twist);
    contracted.setXYZ(i,(x*c-z*s)*(1-.105*squeeze),y+.28*squeeze,
      (z*c+x*s)*(1-.085*squeeze));
  }
  return contracted;
}

// The lung asset has a skeleton. Sample the ends of its normal inhalation
// into a single morph target so the ring and the automatic cycle can both
// drive its pose without a running animation mixer.
function lungPoses({scene,animations},mesh,geometry,center,scale) {
  const mixer=new T.AnimationMixer(scene);
  const breath=T.AnimationClip.findByName(animations,'good');
  mixer.clipAction(breath).play();
  function sample(time) {
    mixer.setTime(time);
    scene.updateMatrixWorld(true);
    const attr=geometry.getAttribute('position').clone(), p=vec();
    for (let i=0;i<attr.count;i++) {
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).sub(center).multiplyScalar(scale);
      attr.setXYZ(i,p.x,p.y,p.z);
    }
    return attr;
  }
  geometry.setAttribute('position',sample(0));
  geometry.morphTargetsRelative=false;
  geometry.morphAttributes={position:[sample(breath.duration*.5)]};
  geometry.deleteAttribute('skinIndex');
  geometry.deleteAttribute('skinWeight');
  geometry.computeVertexNormals();
  mesh.material.metalness=.02;
}

function prepare(asset,id) {
  const {scene}=asset;
  if (id==='eye') scene.rotation.y=-Math.PI/2;
  scene.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(scene,true);
  const center=bounds.getCenter(vec());
  const scale=5.6/Math.max(...bounds.getSize(vec()).toArray());
  if (!Number.isFinite(scale)) throw new Error('Empty specimen');
  const model=new T.Group();
  scene.traverse(node=>{
    if (!node.isMesh) return;
    const geometry=node.geometry.clone();
    if (id==='lungs') lungPoses(asset,node,geometry,center,scale);
    else {
      geometry.applyMatrix4(node.matrixWorld)
        .translate(-center.x,-center.y,-center.z).scale(scale,scale,scale);
      if (id==='heart') geometry.morphAttributes.position=[systole(geometry.getAttribute('position'))];
    }
    geometry.computeBoundingSphere();
    model.add(new T.Mesh(geometry,node.material));
  });
  return model;
}
