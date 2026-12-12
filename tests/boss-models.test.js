import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BossLibrary } from '../src/boss-models.js';
import { ArenaScene } from '../src/scene.js';
import { fitGuardian } from '../src/encounter-art.js';
import { resetGesture, animateEncounter } from '../src/encounter-motion.js';
import { SOLOS, barTime, soloPose } from '../src/solo-score.js';

const names = ['morthos', 'vulkar', 'nyxara', 'briarok', 'fulgra', 'nivor'];
const models = new Map(await Promise.all(names.map(async (name, i) => {
  const b = await readFile(new URL(`../public/guardian-review/${name}-manual-${name === 'morthos' ? 'v2' : 'v1'}.glb`, import.meta.url));
  return [name, await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')];
})));
const library = new BossLibrary(models);

test('each instrument follows the guardian rig and restores the original pose on interruption',()=>{
  const shapes=['bell','guitar','harp','tom','deck','keyboard'];
  for(const [i,world] of Object.keys(SOLOS).entries()) {
    const a=library.create(world),other=library.create(world);
    const player=new THREE.Vector3();
    fitGuardian(a,player,true);
    fitGuardian(other,player,false);
    const {root,bones,material}=a.instrument;
    const before=Object.values(bones).map(b=>b.quaternion.clone());
    assert(!root.parent);
    const piece=root.getObjectByName('solo-'+shapes[i]);
    assert(piece && piece.geometry.attributes.position.count>100);
    assert.equal(piece.geometry,other.instrument.root.getObjectByName(piece.name).geometry);
    assert.notEqual(material,other.instrument.material);
    for(let k=1;k<128;k++) {
      const pose=soloPose(world,k*barTime(world)/32);
      a.update(0,{solo:pose});
      a.root.updateMatrixWorld(true);
      assert.equal(root.parent,bones.torso);
      assert(piece.matrixWorld.elements.every(Number.isFinite));
      assert(!other.instrument.root.parent);
      for(const b of Object.values(bones)) assert(Math.abs(b.quaternion.length()-1)<.001);
      if(k%8===0) {
        const box=new THREE.Box3().setFromObject(root);
        const size=box.getSize(new THREE.Vector3());
        assert(size.x>1.3 && size.x<8 && size.z<7 && size.y>1 && size.y<7,world+' '+size.toArray());
      }
    }
    a.update(0);
    assert(!root.parent);
    for(const [j,b] of Object.values(bones).entries()) assert(b.quaternion.equals(before[j]),world+' '+b.name);
    const reduced=t=>{
      a.update(0,{solo:soloPose(world,t),reducedMotion:true});
      a.root.updateMatrixWorld(true);
      return piece.matrixWorld.toArray();
    };
    assert.deepEqual(reduced(.6),reduced(1.87));
    a.reset();
    assert(!root.parent);
    let released=0;
    material.addEventListener('dispose',()=>released++);
    a.dispose();other.dispose();
    assert.equal(released,1);
  }
});

test('every chase and duel model is taller than Spark, outlined and still bound to its rig',()=>{
  const spark=ArenaScene.prototype.makePlayer();
  const height=o=>new THREE.Box3().setFromObject(o,true).getSize(new THREE.Vector3()).y;
  const playerHeight=height(spark);
  for(const key of names) {
    const a=library.create(key),b=library.create(key),original=b.root.scale.y;
    fitGuardian(a,spark.position,false);
    const chase=height(a.root);
    assert.equal(b.root.scale.y,original);
    fitGuardian(b,spark.position,true);
    assert(chase>playerHeight*1.53,key);
    assert(height(b.root)>chase,key);
    const line=b.root.getObjectByName('guardian-ink');
    assert(line?.isSkinnedMesh,key);
    assert(line.skeleton.bones.length>1);
    b.model.traverse(o=>{if(o.isSkinnedMesh)assert.equal(o.skeleton,line.skeleton);});
    a.dispose();b.dispose();
  }
});

test('restoring the rig before each mixer step removes every additive flight gesture',()=>{
  for(const [i,key] of names.entries()) {
    const actor=library.create(key);
    const bones=[];
    actor.model.traverse(o=>{if(o.isBone)bones.push(o);});
    const bind=bones.map(o=>o.quaternion.clone());
    const kind=['bell','meteor','tide','roots','bolt','glacier'][i];
    const scene={at:(x,z)=>[x,z],reducedMotion:false};
    const slam={kind,jump:true,from:{x:2,z:2},to:{x:7,z:4},height:3,flight:.64};
    for(let k=0;k<80;k++) {
      animateEncounter(scene,actor.root,{x:2,z:2},{slam,timer:.32},1/60);
      assert(bones.some((o,j)=>!o.quaternion.equals(bind[j])),key);
      resetGesture(actor);
      assert(bones.every((o,j)=>o.quaternion.equals(bind[j])));
    }
    animateEncounter(scene,actor.root,{x:2,z:2},null,1/60);
    assert.deepEqual(actor.root.position.toArray(),[2,0,2]);
    actor.dispose();
  }
});
const advance = (actor, seconds, options = {}) => { for (let t = 0; t < seconds - 1e-7; t += 1 / 120) actor.update(Math.min(1 / 120, seconds - t), options); };

test('only the six bosses use Blender models; hero, enemies and miniboss stay procedural', () => {
  const factory = { bossModels: library, enemyModels: new Map(), mergeModel: ArenaScene.prototype.mergeModel };
  const player = ArenaScene.prototype.makePlayer.call(factory);
  assert(!player.userData.actor); assert(player.children.every(o => !o.isSkinnedMesh));
  for (const type of ['slime', 'ember', 'beetle', 'wisp', 'sentinel']) {
    const enemy = ArenaScene.prototype.makeEnemy.call(factory, type);
    assert(!enemy.userData.actor, type); assert(enemy.children.every(o => !o.isSkinnedMesh));
  }
  for (const [world, key] of [['ruins', 'morthos'], ['forge', 'vulkar'], ['abyss', 'nyxara'], ['garden', 'briarok'], ['storm', 'fulgra'], ['frost', 'nivor']]) {
    const boss = ArenaScene.prototype.makeEnemy.call(factory, 'boss', world);
    assert.equal(boss.userData.actor.key, key); boss.userData.actor.dispose();
  }
});

test('atlas and combat clones share geometry but have independent skeletons and transforms', () => {
  const a = library.create('ruins'), b = library.create('ruins');
  let ma, mb; a.model.traverse(o => { if (o.isSkinnedMesh) ma = o; }); b.model.traverse(o => { if (o.isSkinnedMesh) mb = o; });
  assert.equal(ma.geometry, mb.geometry); assert.notEqual(ma.skeleton, mb.skeleton);
  const pose = mb.skeleton.bones.map(b => b.quaternion.toArray());
  a.root.position.set(3, 0, 5); a.play('Enrage'); advance(a, .6);
  assert.deepEqual(mb.skeleton.bones.map(b => b.quaternion.toArray()), pose);
  assert.deepEqual(a.root.position.toArray(), [3, 0, 5]); a.dispose(); b.dispose();
});

test('all bosses fit the arena and release attacks at the existing warning expiry', () => {
  for (const key of names) for (const duration of [1.15, 1.35, 1.5, 1.7]) {
    const actor = library.create(key); actor.root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(actor.root, true);
    assert(bounds.max.y <= actor.definition.height + .001); assert(bounds.min.y >= -.025);
    actor.prepare(duration); assert.equal(actor.play('Hit', { priority: 60 }), false);
    advance(actor, duration); assert.equal(actor.current.getClip().name, actor.definition.attack);
    assert(Math.abs(actor.current.time / actor.current.getEffectiveTimeScale() - .125) <= 1 / 60); actor.dispose();
  }
});

test('pause holds the animation and a defeated boss plays its death outside the entity map', () => {
  const actor = library.create('forge'); actor.update(.1, { moving: true }); const time = actor.current.time;
  actor.update(0, { moving: true }); assert.equal(actor.current.time, time);
  const view = { objects: new Map([[7, actor.root]]), game: { boss: null }, retiredBoss: null };
  ArenaScene.prototype.animateBoss.call(view, { type: 'bossDefeated', id: 7 });
  assert.equal(view.objects.size, 0); assert.equal(view.retiredBoss, actor.root);
  advance(actor, actor.clips.get('Death').duration + .1); assert.equal(actor.current.getClip().name, 'Death'); assert(actor.current.paused); actor.dispose();
});
