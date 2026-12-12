import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WORLDS } from '../src/campaign.js';
import { barTime } from '../src/solo-score.js';
import { BossLibrary, bossKeyFor } from '../src/boss-models.js';
import { fitGuardian, ARENA_HEIGHT } from '../src/encounter-art.js';
import { animateEncounter, poseEvent } from '../src/encounter-motion.js';

const close=(actual,wanted)=>assert(Math.abs(actual-wanted)<.0001,actual+' vs '+wanted);
const clip=actor=>actor.current.getClip().name;
function stage(actor, visible) {
  actor.root.updateMatrixWorld(true);
  const bone=name=>actor.model.getObjectByName(name);
  assert.equal(bone('Recital').scale.x>.99,visible);
  for(const key of ['GripL','GripR']) {
    const scale=Math.cbrt(bone(key).matrixWorld.determinant());
    assert(Number.isFinite(scale));
    assert.equal(scale>.18,visible,actor.key+' '+key);
  }
}

for (const {id} of WORLDS) test(id+' uses the ten native clips without duplicate arms or clock drift', async()=>{
  const key=bossKeyFor(id);
  const bytes=await readFile(new URL('../lab/models/'+key+'.glb',import.meta.url));
  const data=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  assert.match(data.asset.generator,/C\+\+26/);
  assert.equal(data.animations.length,10);
  const lib=new BossLibrary(new Map([[key,data]])), actor=lib.create(id);
  assert(actor.native);
  fitGuardian(actor,new Vector3(),true);
  assert(!actor.instrument);
  close(actor.floorHeight*actor.arenaScale,ARENA_HEIGHT[key]);
  close(actor.clips.get('Solo').duration,barTime(id)*4);
  close(actor.clips.get('Escape').duration,3.2);
  assert(actor.play('Spawn'));
  assert.equal(clip(actor),'Entrance');
  actor.update(1.28,{moving:true});
  assert.equal(clip(actor),'Walk');
  stage(actor,false);
  actor.prepare(1.5,false,true);
  actor.update(.013,{casting:true,castTimer:.6});
  assert.equal(clip(actor),'Strike');
  close(actor.current.time,.6);
  stage(actor,true);
  actor.update(0,{casting:true,castTimer:.6});
  close(actor.current.time,.6);
  actor.impact();
  close(actor.current.time,1);
  actor.update(.31);
  close(actor.current.time,1.31);
  actor.update(.34);
  assert.equal(clip(actor),'Idle');
  stage(actor,false);
  for(const time of [.01,.4,1.38,barTime(id)*3.22]) {
    actor.update(.016,{solo:{time},casting:true});
    assert.equal(clip(actor),'Solo');
    close(actor.current.time,time);
    stage(actor,true);
  }
  actor.stagger(2);
  actor.update(.02,{exposed:true});
  assert.equal(clip(actor),'Stagger');
  stage(actor,false);
  actor.update(.2,{escape:.4});
  assert.equal(clip(actor),'Escape');
  close(actor.current.time,1.28);
  actor.update(.08,{escape:1});
  assert(actor.model.getObjectByName('Origin').scale.x<.05);
  actor.reset();
  assert.equal(clip(actor),'Idle');
  close(actor.model.getObjectByName('Origin').scale.x,1);
  stage(actor,false);
  actor.play('Death',{priority:100,hold:true});
  actor.update(3);
  assert.equal(clip(actor),'Death');
  assert(!actor.play('Hit'));
  actor.dispose();
  assert.equal(actor.surfaces.size,0);
});

test('a routed guardian keeps its airborne pose and then touches the portal without a hit',()=>{
  const obj={userData:{airborne:true},position:new Vector3(8,3,5),
    rotation:new Vector3(.2,5.9,0),scale:new Vector3(1,1,1)};
  const entity={x:1,z:2},gate={kind:'flee',duration:3.2,timer:3.2};
  const scene={at:(x,z)=>[x,z],game:{transition:gate},objects:new Map([[15,obj]])};
  poseEvent(scene,{id:15,type:'bossFlee'});
  const apply=()=>{
    obj.position.set(1,0,2);
    obj.rotation.set(0,0,0);
    animateEncounter(scene,obj,entity,null,1/60);
    return obj.position.toArray();
  };
  assert.deepEqual(apply(),[8,3,5]);
  gate.timer-=.23;
  const [x,y]=apply();
  assert(x>1 && x<8 && y>0 && y<3);
  gate.timer-=.26;
  assert.deepEqual(apply(),[1,0,2]);
  assert(!obj.userData.returning);
  assert.deepEqual(entity,{x:1,z:2});
});
