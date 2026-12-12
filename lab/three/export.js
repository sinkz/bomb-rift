import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { duration,takes } from '../catalog.js';
import { makeFigure } from './index.js';

const transforms=['position','quaternion','scale'];
function poseVector(node,key){
  return !node.visible&&key==='scale'?[0,0,0]:node[key].toArray();
}

// Bake a fresh copy. The live subject can keep its pose and timeline, and
// the downloaded GLB has no dependency on this page, on Three.js or on JS.
export async function exportThree(index){
  const rig=makeFigure(index);
  const tracks=rig.bind.flatMap(({joint})=>transforms.map(key=>({
    key,joint,rest:poseVector(joint,key)
  })));
  const clips=takes.map(({id})=>{
    const length=duration(id,index);
    const steps=id==='Solo'?64*Math.ceil(length*60/64):Math.ceil(length*36);
    const times=Float32Array.from({length:steps+1},(_,k)=>k/steps*length);
    const curves=tracks.map(track=>({...track,samples:[],changed:false}));
    for(let k=0;k<=steps;k++){
      rig.sample(id,k/steps);
      for(const curve of curves){
        const {key,joint,rest,samples}=curve;
        let data=poseVector(joint,key);
        if(key==='quaternion'&&k>0){
          const dot=data.reduce((v,x,i)=>v+x*samples[samples.length-4+i],0);
          if(dot<0)data=data.map(n=>-n);
        }
        if(!curve.changed&&data.some((v,i)=>Math.abs(rest[i]-v)>1e-7))curve.changed=true;
        samples.push(...data);
      }
    }
    const keys=curves.filter(c=>c.changed).map(({joint,key,samples})=>{
      const Track=key==='quaternion'?QuaternionKeyframeTrack:VectorKeyframeTrack;
      return new Track(joint.name+'.'+key,times,samples).optimize();
    });
    return new AnimationClip(id,length,keys);
  });
  rig.sample('Idle',0);
  for(const {joint} of rig.bind){
    if(!joint.visible)joint.scale.setScalar(0);
    joint.visible=true;
  }
  rig.root.updateMatrixWorld(true);
  return new GLTFExporter().parseAsync(rig.root,{binary:true,trs:true,animations:clips});
}
