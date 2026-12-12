import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ENEMY_NAMES } from '../src/campaign.js';
import { bakeHorde } from '../src/horde-palette.js';
import { HordeBatch, hordePose } from '../src/horde-model.js';

const load=async key=>{
  const file=await readFile(new URL('../src/assets/cast/'+key+'.glb',import.meta.url));
  return new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
};

test('all eight colour batches retain their GLB vertices and exact joint poses at the authored keys',async()=>{
  const keys=Object.keys(ENEMY_NAMES).filter(k=>k!=='sentinel');
  assert.equal(keys.length,8);
  for (const key of keys) {
    const gltf=await load(key), rig=bakeHorde(gltf);
    const data=rig.texture.image;
    const parts=[];
    gltf.scene.traverse(o=>{if(o.isSkinnedMesh) parts.push(o);});
    const {skeleton,bindMatrix}=parts[0];
    const expected=['Idle','Walk','Cast','Strike','Hurt'];
    if (key==='mimic') expected.push('Disguise');
    assert.deepEqual(Object.keys(rig.clips),expected);
    const attributes=rig.geometry.attributes;
    let at=0;
    for (const part of parts) {
      const a=part.geometry.attributes;
      for (let i=0;i<a.position.count;i+=1,at++) {
        assert.equal(attributes.joint.getX(at),a.skinIndex.getX(i));
        for(const id of ['position','normal','color']) for (const axis of ['getX','getY','getZ'])
          assert.equal(attributes[id][axis](at),a[id][axis](i),key+' '+id);
      }
    }
    assert.equal(at,attributes.position.count);
    assert.equal(rig.geometry.index.count,parts.reduce((n,o)=>n+o.geometry.index.count,0));
    const mixer=new T.AnimationMixer(gltf.scene), matrix=new T.Matrix4();
    for (const clip of gltf.animations) {
      const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1);
      action.clampWhenFinished=true;
      action.play();
      const {base,steps}=rig.clips[clip.name];
      for(let i=0;i<=steps;i++) {
        action.time=i/steps*clip.duration;
        mixer.update(0);
        gltf.scene.updateMatrixWorld(true);
        for (const [j,joint] of skeleton.bones.entries()) {
          const m=matrix.multiplyMatrices(joint.matrixWorld,skeleton.boneInverses[j]).multiply(bindMatrix);
          const start=((base+i)*data.width+j*3)*4;
          for (let col=0;col<4;col++) for (let row=0;row<3;row++)
            assert.ok(Math.abs(data.data[start+row*4+col]-m.elements[col*4+row])<.00001,key+' '+clip.name+' frame '+i+' '+joint.name);
        }
      }
      action.stop();
    }
  }
});

test('a disguised mimic wakes, bites and flinches independently of the other chests',()=>{
  const e={type:'mimic',id:1,awake:false}, local={};
  const phase=()=>hordePose(local,e,false,.05,false);
  assert.equal(phase().clip,'Disguise');
  e.awake=true;
  assert.equal(phase().clip,'Strike');
  e.hitFlash=.13;
  assert.equal(phase().clip,'Hurt');
  assert.ok(local.light>0);
  e.frozen=1;
  assert.equal(phase().light,-.95);
  e.hitFlash=e.frozen=0;
  for(let i=0;i<10;i++) phase();
  assert.equal(local.clip,'Idle');
  assert.equal(hordePose({},e,true,.1,true).phase,0);
});

test('retained cast intent cannot replay a spell, and the pause freezes the strike',()=>{
  const e={type:'weaver',id:3,intent:'cast'}, local={};
  hordePose(local,e,true,.05,false,{duration:1.8,timer:.9});
  assert.equal(local.clip,'Cast');
  assert.equal(local.phase,.5);
  hordePose(local,e,true,.05,false);
  assert.equal(local.clip,'Strike');
  const strike=local.phase;
  hordePose(local,e,true,0,false);
  assert.equal(local.phase,strike);
  hordePose(local,e,false,.5,false);
  assert.notEqual(local.clip,'Cast');
  assert.equal(hordePose({},{type:'oracle',mending:.55,id:3},false,.1,false).phase,.5);
  assert.equal(hordePose({},{type:'ember',windup:.8,id:3},false,.1,false).phase,0);
});

test('instance buffers grow without dropping the front row and clear when the level changes',async()=>{
  const rig=bakeHorde(await load('slime'));
  const batch=new HordeBatch('slime',rig,2), group=new T.Group();
  const shape=new T.Object3D();
  group.add(batch.mesh);
  batch.begin();
  for (let i=0;i<43;i++) {
    shape.position.set(i,0,-i);
    batch.place({clip:'Walk',phase:i/43,light:0},shape);
  }
  batch.end();
  assert.equal(group.children.length,1);
  assert.equal(batch.mesh.count,43);
  assert.ok(batch.mesh.visible);
  const sample=new T.Matrix4();
  for(let i=0;i<43;i++) {
    batch.mesh.getMatrixAt(i,sample);
    assert.equal(sample.elements[12],i);
    assert.equal(batch.poses.getX(i),rig.clips.Walk.base+Math.floor(rig.clips.Walk.steps*i/43));
  }
  const book=new HordeBatch('slime',rig,1,true);
  book.preview({},{type:'slime',id:1},false,.05,false);
  assert.notEqual(batch.poses,book.poses);
  assert.equal(batch.mesh.count,43);
  batch.begin(); batch.end();
  assert.equal(batch.mesh.visible,false);
  assert.equal(book.mesh.visible,true);
});
