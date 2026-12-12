import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BossLibrary } from '../src/boss-models.js';
import { fitGuardian } from '../src/encounter-art.js';
import { soloPose, barTime } from '../src/solo-score.js';
import { cast, duration, modelPath } from './catalog.js';

export function nativeFigure(gltf){
  const root=gltf.scene,mixer=new T.AnimationMixer(root);
  const clips=new Map(gltf.animations.map(c=>[c.name,c]));
  const hands=['GripL','GripR'].map(n=>root.getObjectByName(n));
  root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
  let action,mode;
  return {root,hands,sample(id,u){
    const clip=clips.get(id);
    if(!clip)throw Error('Animação ausente '+id);
    if(mode!==id){
      if(action)action.stop();
      action=mixer.clipAction(clip);
      action.reset().setLoop(T.LoopOnce,1);
      action.clampWhenFinished=true;action.play();
      mode=id;
    }
    action.paused=false;
    mixer.setTime(Math.max(0,Math.min(1,u))*clip.duration);
  }};
}

// Kept isolated for the optional "Antes" comparison. These are the unmodified
// shipped characters, including the old procedural playing costume.
export function oldFigure(gltf,i){
  const {world,key}=cast[i];
  const actor=new BossLibrary(new Map([[key,gltf]])).create(world);
  fitGuardian(actor,new T.Vector3(80,0,80),true);
  actor.root.scale.setScalar(1/actor.model.scale.x);
  const hands=actor.instrument.arms.map(a=>a.hand);
  let mode;
  function sample(id,u){
    actor.instrument.stop();
    const part=id==='Attack'?(u<.49?'Windup':actor.definition.attack):
      id==='Solo'?'Idle':id==='Entrance'?'Spawn':id;
    const fraction=id==='Attack'?(u<.49?u/.49:(u-.49)/.51):u;
    const clip=actor.clips.get(part);
    if(!clip)throw Error('Clipe ausente na referência '+part);
    if(mode!==part){
      actor.reset();
      actor.transition(part,false,1,0);
      mode=part;
    }
    actor.current.paused=false;
    actor.mixer.setTime(fraction*clip.duration);
    if(id==='Solo')actor.instrument.perform(soloPose(world,Math.min(barTime(world)*4-.001,u*duration(id,i))),false);
  }
  return {root:actor.root,hands,sample};
}
export async function loadSculpture(i,side,data){
  const old=side==='old';
  const bytes=await data(modelPath(i,old));
  const asset=await new GLTFLoader().parseAsync(bytes,'');
  return old?oldFigure(asset,i):nativeFigure(asset);
}
