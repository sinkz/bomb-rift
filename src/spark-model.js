import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { outlineGuardian } from './guardian-outline.js';
import { enamel } from './spark-finish.js';
import { equipSpark } from './spark-gear.js';
import { CRESTS } from './crests.js';
import { GEAR, SLOTS } from './legacy.js';

const actions={dash:'Dash',bomb:'Plant',hurt:'Hurt',blocked:'Block',skill:'Cheer',salute:'Salute'};
const inkKey=new THREE.Vector3();
const ink=(shader)=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
  'outgoingLight=vec3(.012,.005,.026);\n#include <opaque_fragment>');};

export async function loadSpark(url) {
  const asset=await new GLTFLoader().loadAsync(url);
  const names=new Set(asset.animations.map(clip=>clip.name));
  for(const name of ['Idle','Run','Death',...Object.values(actions)])
    if(!names.has(name)) throw Error('Missing Spark pose '+name);
  return asset;
}

// Do not submit the triangles of all fifteen wearable items for every
// frame. Each outfit owns only its selection index. The GLB vertex buffers,
// including the outline, remain shared with the other copy in the closet.
function dressIndex(model) {
  const refresh=[];
  model.traverse(part=>{
    if(!part.isSkinnedMesh) return;
    const source=part.geometry;
    const all=source.index.array, joint=source.attributes.skinIndex;
    const bones=part.skeleton.bones;
    const geo=new THREE.BufferGeometry();
    for(const [name,data] of Object.entries(source.attributes)) geo.setAttribute(name,data);
    const visible=new all.constructor(all.length);
    const index=new THREE.BufferAttribute(visible,1).setUsage(THREE.DynamicDrawUsage);
    geo.setIndex(index);
    part.geometry=geo;
    refresh.push(()=>{
      let n=0;
      for(let i=0;i<all.length;i+=3) {
        // Every triangle is rigidly weighted to one joint by the forge.
        if(!bones[joint.getX(all[i])].scale.x) continue;
        visible[n++]=all[i]; visible[n++]=all[i+1]; visible[n++]=all[i+2];
      }
      geo.setDrawRange(0,n);
      index.clearUpdateRanges();
      index.addUpdateRange(0,n);
      index.needsUpdate=true;
    });
  });
  return ()=>{for(const update of refresh) update();};
}

// Keep the outer object and its position stable. The occlusion shaders,
// tracking UI, shield and halo refer to it even during a cold asset load.
export function installSpark(root,asset) {
  const previous=root.userData.pose;
  if(previous.native) return;
  const {body,ring,shield}=previous;
  const model=clone(asset.scene);
  const find=name=>model.getObjectByName(name);
  const head=find('Helmet'), eyes=find('Gaze'), antenna=find('Antenna');
  const boots=[find('BootL'),find('BootR')],hands=[find('GloveL'),find('GloveR')];
  const gear={};
  for(const slot of Object.keys(SLOTS)) {
    gear[slot]=GEAR.filter(g=>g.slot===slot).map(({id},i)=>{
      const names=slot==='core'?['Pack'+i]:slot==='charm'?['Charm'+i]:['Sole'+i+'L','Sole'+i+'R'];
      return {name:id,joints:names.map(find)};
    });
  }
  let suit;
  model.traverse(part=>{
    if (!part.isSkinnedMesh) return;
    part.frustumCulled=false;
    part.castShadow=part.receiveShadow=true;
    const material=part.material=enamel(part.material.clone());
    material.fog=false;
    material.metalness=Math.min(.4,material.metalness);
    if (material.name==='Velvet') suit=material;
  });
  if (!suit) throw Error('Missing Spark cloth');
  // One outline draw across all skin materials. Never give the head or
  // gloves the jacket colour, including in the turntable and hurt states.
  outlineGuardian({model},inkKey,ink,.0076);
  const mixer=new THREE.AnimationMixer(model);
  const tracks={};
  for (const clip of asset.animations) {
    const take=mixer.clipAction(clip);
    take.paused=true;
    take.setLoop(THREE.LoopOnce,1);
    take.clampWhenFinished=true;
    take.setEffectiveWeight(0).play();
    tracks[clip.name]=take;
  }
  const crests=CRESTS.slice(1).map(c=>find('Crest'+c.index));
  const sockets=Object.values(gear).flatMap(parts=>parts.flatMap(p=>p.joints));
  if([...crests,...sockets].some(j=>!j)) throw Error('Missing Spark wardrobe mounts');
  body.clear();
  body.add(model);
  body.position.set(0,0,0);
  body.rotation.set(0,0,0);
  body.scale.setScalar(1);
  const pose=root.userData.pose={native:true,body,model,ring,shield,gear,eyes,antenna,head,hands,boots,crests,
    mixer,tracks,suit,dress:dressIndex(model),speed:0,gait:0,fall:0,headBase:head.quaternion.clone()};
  const outfit=root.userData.outfit || 'ember';
  delete root.userData.outfit;
  equipSpark(root,{outfit,equipment:previous.loadout});
  sampleSpark(pose,0,null,0,false);
}

export function sampleSpark(pose,time,action,dt,dead) {
  const {tracks,head,headBase}=pose;
  // The fitting-room tilt is applied after sampling and must not accumulate
  // when identical poses are requested with the game frozen.
  head.quaternion.copy(headBase);
  pose.fall=dead ? Math.min(1,pose.fall+dt/.84) : 0;
  const phase=dead ? pose.fall : action ? Math.min(1,action.age/action.duration) : 1;
  const gesture=dead?'Death':action && actions[action.kind];
  const gain=dead ? Math.min(1,phase*5) : gesture ? Math.min(1,phase*9,(1-phase)*5) : 0;
  const weights={Idle:(1-pose.speed)*(1-gain),Run:pose.speed*(1-gain)};
  if(gesture) weights[gesture]=gain;
  for(const [name,take] of Object.entries(tracks)) {
    const weight=weights[name] || 0;
    take.enabled=weight>0;
    if (!weight) continue;
    const length=take.getClip().duration;
    take.time=name==='Idle'?time%length:name==='Run'?(pose.gait/(2*Math.PI)%1)*length:phase*length;
    take.setEffectiveWeight(weight);
  }
  pose.mixer.update(0);
  headBase.copy(head.quaternion);
  pose.action=gesture && gain>.5 ? gesture : pose.speed>.5 ? 'Run' : 'Idle';
}
