import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { arenaFinish } from '../encounter-art.js';
import { readRig } from '../boss-models.js';

// Centers and framing in the guardian's Recital coordinates. The pitch reveals
// the keyboard, drum heads and record grooves from above.
const framing={
  bell:   {center:[0,1.39,1.68],  width:3.58,height:2.29,pitch:.054,yaw:.09, rim:0xcf8fff},
  guitar: {center:[0,1.85,1.08],  width:6.18,height:3.84,pitch:.06, yaw:-.05, rim:0xff823e},
  harp:   {center:[.06,1.65,1.4], width:3.18,height:3.31,pitch:.04, yaw:-.12, rim:0x53fff6},
  drum:   {center:[0,.64,2.45],   width:3.08,height:2.22,pitch:.42, yaw:.19,  rim:0xa2ff69},
  disc:   {center:[0,.73,2.43],   width:4.38,height:2.75,pitch:.88, yaw:-.1,  rim:0xff82ed},
  organ:  {center:[0,1.98,1.16],  width:6.18,height:5.18,pitch:.38, yaw:-.12, rim:0x83d5ff},
};
export const INSTRUMENTS=Object.keys(framing);
const assets=new Map(),miniatures=new Map();
export function loadInstrument(id) {
  if (!assets.has(id)) {
    const url=new URL(`../assets/recital/${id}.glb`,import.meta.url);
    const request=readRig(new GLTFLoader(),url.href,AbortSignal.timeout(6000)).catch(()=>{
      assets.delete(id); // The chapter can be replayed after reconnecting.
      return null;
    });
    assets.set(id,request);
  }
  return assets.get(id);
}

// Place the two hands' instruments closer together when the guardian isn't
// between them. Parent mounts keep the authored joint curves intact.
function mount(model,names,x,y=0,z=0,scale=1,yaw=0) {
  const socket=new T.Group();
  socket.position.set(x,y,z);
  socket.scale.setScalar(scale);
  socket.rotation.y=yaw;
  model.getObjectByName('Recital').add(socket);
  for (const name of names) socket.add(model.getObjectByName(name));
}

export function recital(id,asset) {
  const view=framing[id],root=new T.Group(),model=clone(asset.scene);
  model.position.set(...view.center).negate();
  root.add(model);
  for (const s of [-1,1]) {
    const side=s<0?'L':'R';
    if (id==='bell') mount(model,['Bell'+side],-s*.655);
    if (id==='drum') mount(model,['BloomTom'+side],-s*.56);
    if (id==='guitar') mount(model,['Amp'+side],s*1.23,s<0?2.16:.18,.70,.392);
    if (id==='organ') {
      // Fold both complete banks in toward the space normally occupied by
      // Nivor. The stands follow the pipes and terminate below the manuals.
      const bank=[0,1,2,3].map(i=>'Resonator'+side+i);
      mount(model,['Stand'+side,...bank],-s*.71,0,1.41,1,s*.525);
    }
  }
  model.traverse(part=>{
    if (!part.isSkinnedMesh) return;
    // The arena meshes share a bind pose at the origin. Keep animated metal,
    // the two harmonic lights and the moving clappers in a single shot.
    part.frustumCulled=false;
    part.material=part.material.clone();
    arenaFinish(part.material,null,view.rim);
  });
  const mixer=new T.AnimationMixer(model);
  const solo=asset.animations.find(clip=>clip.name==='Solo');
  mixer.clipAction(solo).play();
  const pose=beat=>mixer.setTime(beat*solo.duration/16);
  pose(0);
  return {root,model,view,pose};
}

// Zero carries six small, distant silhouettes. Bake a pose once per instrument
// so the fight can share the original vertex colours without six live rigs.
const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.23});
const glow=new T.MeshBasicMaterial({vertexColors:true});
export function miniature(id,asset) {
  const {root,view,pose}=recital(id,asset);
  pose(1.18);
  root.rotation.set(view.pitch,view.yaw,0);
  root.scale.setScalar(1.83/Math.max(view.width,view.height));
  root.updateMatrixWorld(true);
  const buckets=[[],[]],v=new T.Vector3(),c=new T.Color();
  root.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    const {geometry:g,skeleton,material}=mesh;
    const transforms=skeleton.bones.map((bone,i)=>bone.matrixWorld.clone()
      .multiply(skeleton.boneInverses[i]).multiply(mesh.bindMatrix));
    const normals=transforms.map(m=>new T.Matrix3().getNormalMatrix(m));
    const {position,normal,color,skinIndex}=g.attributes;
    const geo=new T.BufferGeometry().setIndex(g.index);
    for (const name of ['position','normal','color']) geo.setAttribute(name,
      new T.BufferAttribute(new Float32Array(position.count*3),3));
    const attrs=geo.attributes;
    for (let i=0;i<position.count;i++) {
      const joint=skinIndex.getX(i); // C++ rigid parts, one joint per vertex.
      v.fromBufferAttribute(position,i).applyMatrix4(transforms[joint]).toArray(attrs.position.array,i*3);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(normals[joint]).toArray(attrs.normal.array,i*3);
      c.fromBufferAttribute(color,i).add(material.emissive).toArray(attrs.color.array,i*3);
    }
    buckets[material.emissive.getHex()?1:0].push(geo);
  });
  const piece=new T.Group();
  buckets.forEach((parts,i)=>{
    if (parts.length) piece.add(new T.Mesh(mergeGeometries(parts),i?glow:metal));
  });
  return piece;
}

async function orbitModel(id) {
  if (!miniatures.has(id)) {
    const asset=await loadInstrument(id);
    if (!asset) return null;
    if (!miniatures.has(id)) miniatures.set(id,miniature(id,asset));
  }
  return miniatures.get(id);
}

// Give the six small sculptures time to load while Zero is speaking.
export function prepareOrbit() {
  for (const id of INSTRUMENTS) orbitModel(id);
}
export function orbitInstrument(id) {
  const piece=new T.Group();
  orbitModel(id).then(model=>{if(model)piece.add(model.clone());});
  return piece;
}
