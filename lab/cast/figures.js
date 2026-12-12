import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { binary } from '../assets.js';
import { nativeFigure } from '../actors.js';
import { installSpark } from '../../src/spark-model.js';
import { equipSpark } from '../../src/spark-gear.js';
import { outlineGuardian } from '../../src/guardian-outline.js';
import { enamel } from '../../src/spark-finish.js';
import { arenaFinish } from '../../src/encounter-art.js';
import { GEAR, SLOTS } from '../../src/legacy.js';
import cpp from '../frames/cpp.json';
import minis from '../frames/minis.json';
import hero from '../frames/hero.json';
import horde from '../frames/horde.json';

const bounds={hero,horde,minis,cpp};
const cache=new Map();
const distant=new T.Vector3(99,98,90);
export const equipment=n=>Object.fromEntries(Object.keys(SLOTS)
  .map(slot=>[slot,GEAR.filter(o=>o.slot===slot)[n].id]));

function pilot(gltf) {
  const root=new T.Group(),body=new T.Group();
  root.add(body);
  root.userData.pose={body};
  installSpark(root,gltf);
  const {tracks,mixer}=root.userData.pose;
  return { root,
    dress(crest,outfit='ember',suit=0) {
      equipSpark(root,{crest,outfit,equipment:equipment(suit)});
    },
    sample(id,u) {
      for (const [name,take] of Object.entries(tracks)) {
        take.enabled=name===id;
        if (take.enabled) {
          take.time=u*take.getClip().duration;
          take.setEffectiveWeight(1);
        }
      }
      mixer.update(0);
    }
  };
}

async function read(item) {
  const bytes=await binary(item.path);
  const gltf=await new GLTFLoader().parseAsync(bytes,'');
  const figure=item.kind==='hero'?pilot(gltf):nativeFigure(gltf);
  if (item.kind!=='hero') {
    const small=item.kind==='horde';
    figure.root.traverse(o=>{
      if (!o.isSkinnedMesh) return;
      if (small) {
        enamel(o.material);
        o.material.metalness=Math.min(.38,o.material.metalness);
      } else arenaFinish(o.material,distant,item.color);
    });
    outlineGuardian({model:figure.root},distant,()=>{},small?.006:item.kind==='minis'?.022:.024);
  }
  figure.root.traverse(o=>{if(o.isMesh)o.castShadow=o.name!=='guardian-ink';});
  figure.frames=bounds[item.kind][item.id];
  figure.clips=Object.fromEntries(gltf.animations.map(c=>[c.name,c.duration]));
  figure.bytes=bytes;
  return figure;
}
export function load(item) {
  if (!cache.has(item.id)) cache.set(item.id,read(item).catch(err=>{
    cache.delete(item.id);
    throw err;
  }));
  return cache.get(item.id);
}
