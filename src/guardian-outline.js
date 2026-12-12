import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const silhouettes=new WeakMap();
const materials=new WeakMap();

// The sculptures use a shared bind pose split into many painted chunks.
// Inflate by a welded normal, not each flat face's normal. This prevents
// gaps at the hard edges without changing the artist's original shading.
function outlineGeometry(parts, thickness) {
  const key=parts[0].geometry;
  if (silhouettes.has(key)) return silhouettes.get(key);
  const geo=mergeGeometries(parts.map(part=>part.geometry),false);
  if (!geo) return null;
  const {normal,position}=geo.attributes;
  const groups=new Map(), byIndex=[];
  for(let i=0;i<position.count;i++) {
    const name=Math.round(position.getX(i)*1e4)+'/'+Math.round(position.getY(i)*1e4)+'/'+Math.round(position.getZ(i)*1e4);
    let sum=groups.get(name);
    if (!sum) groups.set(name,(sum=new THREE.Vector3()));
    sum.x+=normal.getX(i); sum.y+=normal.getY(i); sum.z+=normal.getZ(i);
    byIndex.push(sum);
  }
  for(const v of groups.values()) v.normalize().multiplyScalar(thickness);
  for(let i=0;i<position.count;i++) {
    const offset=byIndex[i];
    position.setXYZ(i,position.getX(i)+offset.x,position.getY(i)+offset.y,position.getZ(i)+offset.z);
  }
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  silhouettes.set(key,geo);
  return geo;
}

export function outlineGuardian(actor,hero,windowCut,thickness=.039) {
  const parts=[];
  actor.model.traverse(o=>{ if (o.isSkinnedMesh) parts.push(o); });
  const ref=parts[0];
  if (!ref) return;
  // SkeletonUtils makes one wrapper per material, even when their joint
  // objects and bind matrices match. Validate the actual rig before pooling.
  const sharedRig=part=>part.parent===ref.parent && part.matrix.equals(ref.matrix) &&
    part.bindMatrix.equals(ref.bindMatrix) && part.skeleton.bones.length===ref.skeleton.bones.length &&
    part.skeleton.bones.every((joint,i)=>joint===ref.skeleton.bones[i] &&
      part.skeleton.boneInverses[i].equals(ref.skeleton.boneInverses[i]));
  if (!parts.every(sharedRig)) return;
  const geometry=outlineGeometry(parts,thickness);
  if (!geometry) return;
  for(const part of parts) if (part!==ref) part.bind(ref.skeleton,ref.bindMatrix);
  if (!materials.has(hero)) {
    const ink=new THREE.MeshBasicMaterial({color:0x080921,side:THREE.BackSide,fog:false});
    ink.customProgramCacheKey=()=>'rift-guardian-keyline';
    ink.onBeforeCompile=shader=>windowCut(shader,hero,true);
    materials.set(hero,ink);
  }
  const line=new THREE.SkinnedMesh(geometry,materials.get(hero));
  line.name='guardian-ink';
  line.position.copy(ref.position);
  line.quaternion.copy(ref.quaternion);
  line.scale.copy(ref.scale);
  line.bind(ref.skeleton,ref.bindMatrix);
  line.frustumCulled=false;
  ref.parent.add(line);
}
