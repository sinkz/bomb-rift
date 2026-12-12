// Verify the actual exports with GLTFLoader and AnimationMixer in Node,
// independently from the browser. Run after lab/export-three.mjs.
import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { nativeFigure } from '../actors.js';
import { makeFigure } from '../three/index.js';
import { cast,takes,duration,modelPath,hasInstrument,frameCount } from '../catalog.js';

function isActive(o){
  for(let n=o;n;n=n.parent)if(!n.visible||!n.scale.lengthSq())return false;
  return true;
}
let count=0;
for(const side of ['cpp','js'])for(const {key,index} of cast){
  const original=side==='js'?makeFigure(index):null;
  const path=original?'shots/cpp26/three/'+key+'.glb':modelPath(index);
  const file=await readFile(path);
  assert.equal(file.readUInt32LE(0),0x46546c67);
  assert.equal(file.readUInt32LE(8),file.length);
  const asset=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  assert.deepEqual(asset.animations.map(c=>c.name),takes.map(t=>t.id));
  const model=nativeFigure(asset);
  const compare=original?.bind.map(({joint})=>{
    const copy=model.root.getObjectByName(joint.name);
    assert(copy,'Missing exported pivot '+joint.name);
    return {joint,copy};
  });
  let error=0;
  for(const id of ['Solo','Idle','Strike','Attack','Stagger','Entrance','Death','Walk','Hurt','Escape','Solo']){
    const length=duration(id,index),n=frameCount(id,index);
    const track=asset.animations.find(c=>c.name===id);
    assert(Math.abs(track.duration-length)<1e-5);
    for(const u of [0,.284,.572,1,.314,.04,.625,.715,0].map(v=>Math.round(v*n)/n)){
      count++;
      model.sample(id,u);
      model.root.updateMatrixWorld(true);
      for(const hand of model.hands){
        assert(hand);
        assert.equal(isActive(hand),hasInstrument(id),key+' · '+id);
      }
      const wand=model.root.getObjectByName('HandL');
      if(wand)assert.equal(isActive(wand),!hasInstrument(id),key+' · '+id);
      if(!original)continue;
      original.sample(id,u);original.root.updateMatrixWorld(true);
      for(const {joint,copy} of compare){
        const name=key+'/'+id+' '+u+' '+joint.name;
        assert.equal(isActive(joint),isActive(copy),'visibility '+name);
        if(!isActive(joint))continue;
        const diff=Math.max(...joint.matrixWorld.elements.map((v,i)=>Math.abs(v-copy.matrixWorld.elements[i])));
        assert(diff<.00015,'transform '+name+' '+diff);
        error=Math.max(error,diff);
      }
    }
  }
  console.log(side,key,original?'largest matrix deviation '+error.toFixed(7):'GLB replayed');
}
console.log(count,'exported poses replayed');
