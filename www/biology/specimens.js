import { T, vec, group } from './shapes.js';
import { GLTFLoader } from '../shared/three/addons/loaders/GLTFLoader.js';

// Keep the decoded source immutable. Only one lab is mounted at a time. Each
// copy has its own material state for highlighting and the DNA crossfade.
const sources = new Map();
const loader = new GLTFLoader();
export async function loadSpecimen(name, span) {
  if (!sources.has(name)) {
    sources.set(name, loader.loadAsync(new URL('./assets/models/'+name+'.glb',import.meta.url).href)
      .then(({scene})=>{
        const bounds=new T.Box3().setFromObject(scene,true);
        const size=Math.max(...bounds.getSize(vec()).toArray());
        if (!size || !Number.isFinite(size)) throw new Error('Invalid specimen bounds');
        scene.position.sub(bounds.getCenter(vec()));
        return {scene,size};
      })
      .catch(error=>{sources.delete(name); throw error;}));
  }
  const {scene,size}=await sources.get(name);
  const holder=new T.Group(), fit=group(holder);
  const copy=scene.clone();
  fit.scale.setScalar(span/size);
  fit.add(copy);
  copy.traverse(o=>{
    if (!o.isMesh) return;
    const original=o.material;
    o.geometry=o.geometry.clone();
    o.material=original.clone();
    for (const [key,texture] of Object.entries(original))
      if (texture?.isTexture) o.material[key]=texture.clone();
    o.material.metalness=0;
    o.material.roughness=.67;
    o.material.envMapIntensity=.38;
    if (name==='dna') o.material.color.set(o.name==='Object_5'?0xb3a697:0xcdcdc9);
    if (name==='virus') o.material.color.set(virusColors[original.name]);
    if (name==='cell') {
      const part=cellColors[original.name];
      if (part) {
        o.material.color.set(part[0]);
        o.userData.id=part[1];
      }
      if (['CellMembrane','SmoothER','RoughER'].includes(original.name)) {
        o.material.transparent=true;
        o.material.opacity=original.name==='SmoothER'?.32:.48;
        o.material.depthWrite=false;
      }
    }
  });
  if (name==='cell') fit.rotation.set(.12,-Math.PI/2,0);
  return holder;
}

const virusColors={
  lambert1:0x888a83, lambert2:0xb24732, lambert3:0x736d60,
  lambert4:0xbf8133, lambert5:0x677574, lambert6:0xd9bc76,
};
// Match the cutaway's pigments to the illustrated organelle buttons.
const cellColors={
  CellMembrane:[0xbccbd2,'membrane'], Phospholipid:[0xebab7a,'membrane'], Aquaporin:[0x387a84,'membrane'],
  NuclearEnvelope:[0x9c76b9,'nucleus'], Nucleus:[0x6d318a,'nucleus'],
  RoughER:[0x376c78,'ribosome'], Ribosomes:[0xe2ad5c,'ribosome'],
  SmoothER:[0x6a9695], Golgi:[0x42694b], Mitochondria:[0xce5e2c,'mitochondria'],
  Vacuole:[0x66aaba], Lysosome:[0xa6727c], Centrioles:[0xb58d53],
};
