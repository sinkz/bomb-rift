import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ArenaScene } from '../src/scene.js';
import { animateEnemy } from '../src/arena-monsters.js';
import { retireChampion, fallChampion } from '../src/encounter-motion.js';
import { contactBurst } from '../src/horde-spells.js';
import { SpellFX } from '../src/spell-fx.js';
import { animateSpark } from '../src/arena-actors.js';
import { equipSpark } from '../src/spark-gear.js';
import { dyeCloth } from '../src/cloth-dye.js';
import { Game, seededRandom } from '../src/game.js';
import { GEAR, OUTFITS } from '../src/legacy.js';
import { WORLDS } from '../src/campaign.js';

const player=()=>ArenaScene.prototype.makePlayer();
const colors=root=>{
  const list=[];
  root.traverse(o=>{
    if (o.isMesh) list.push(o.material.uuid,o.material.color?.getHex(),o.material.emissive?.getHex());
  });
  return list;
};

test('all five outfits change the suit without altering the face, eyes, antenna, scarf or gloves',()=>{
  const root=player();
  const {pose}=root.userData;
  const protectedMeshes=[pose.head,pose.eyes,pose.antenna,pose.knot,...pose.hands];
  const before=protectedMeshes.map(colors);
  for(const o of OUTFITS) {
    equipSpark(root,{outfit:o.id});
    assert.equal(pose.suit.color.getHexString(),o.color.slice(1));
    assert.deepEqual(protectedMeshes.map(colors),before);
  }
});

test('real boot, pack and buckle meshes follow each of the nine loadout choices',()=>{
  const root=player();
  for (const item of GEAR) {
    equipSpark(root,{outfit:'polar',equipment:{[item.slot]:item.id}});
    const parts=root.userData.pose.gear[item.slot];
    assert(parts.some(o=>o.visible && o.children.length>0));
    for (const part of parts) assert.equal(part.visible,part.name===item.id);
    assert.equal(root.userData.pose.suit.color.getHexString(),'5baccf');
  }
});

test('the sprite mask protects orange face pixels as well as highlights, shadows and alpha',()=>{
  for(const [sheet,count] of [['portrait',1],['walk',8],['activities',8],['life',6]]) {
    for(let i=0;i<count;i++) {
      const width=48,height=64, data=new Uint8ClampedArray(width*height*4);
      for(let j=0;j<data.length;j+=4) data.set([218,125,52,209],j);
      const nose=data.slice(0,width*height*2);
      data.set([255,255,255,255],data.length-16);
      data.set([218,125,52,0],data.length-12);
      data.set([17,11,32,175],data.length-8);
      const before=data.slice();
      dyeCloth({data,width,height},sheet,i,'jade');
      assert.deepEqual(data.slice(0,nose.length),nose);
      assert.deepEqual(data.slice(-16,-4),before.slice(-16,-4));
      assert.notDeepEqual(data,before,sheet+i);
      for(let j=3;j<data.length;j+=4) assert.equal(data[j],before[j]);
    }
  }
});

test('champions tower over Spark and repeated casting poses do not accumulate offsets',()=>{
  const factory={enemyModels:new Map(),mergeModel:ArenaScene.prototype.mergeModel};
  const height=o=>new THREE.Box3().setFromObject(o,true).getSize(new THREE.Vector3()).y;
  const spark=height(player());
  const shapes=new Set();
  for(const world of WORLDS) {
    const e={id:6,type:'sentinel',champion:true,intent:'cast',castTimer:.35};
    const model=ArenaScene.prototype.makeEnemy.call(factory,e.type,world.id);
    const arm=model.getObjectByName('step-a');
    animateEnemy(model,e,false,1,.02,false);
    const pose=arm.position.clone();
    for(let i=0;i<90;i++) animateEnemy(model,e,false,1,.02,false);
    assert(arm.position.equals(pose));
    e.intent='hunt';
    animateEnemy(model,e,false,1,.02,true);
    assert(height(model)>1.42*spark,world.id);
    shapes.add(model.children.reduce((n,o)=>n+o.geometry.attributes.position.count,0));
  }
  assert(shapes.size>4);
});

test('damage and shield reactions recoil visually without displacing the tile, and can be reduced',()=>{
  const hero=player(),g=new Game();
  g.start(1);
  const p={x:g.player.x,z:g.player.z};
  const {body,eyes,suit}=hero.userData.pose;
  const action={kind:'hurt',age:.14,duration:.41,dx:-3,dz:0};
  animateSpark(hero,g,action,1,.04,false);
  assert(body.position.x<-.12 && eyes.scale.y<.5 && suit.emissive.r>.48);
  animateSpark(hero,g,{...action,kind:'blocked'},1,.04,false);
  assert(body.position.x<0 && suit.emissive.b>.48);
  animateSpark(hero,g,action,1,.04,true);
  assert.equal(Math.abs(body.position.x),0);
  assert.equal(eyes.scale.y,1);
  assert.equal(suit.emissive.getHex(),0);
  assert.deepEqual({x:g.player.x,z:g.player.z},p);
});

test('delayed attacks remember where they came from after their caster moves or dies',()=>{
  for (const ward of [0,1]) {
    const g=new Game({random:seededRandom(8)});
    g.start(); g.enemies=[]; g.drainEvents(); g.spawnClock=99;
    const caster=g.spawnEnemy('wisp');
    const source={x:caster.x,z:caster.z,tipo:'wisp'};
    g.castAtPlayer(caster);
    g.enemies=[];caster.x=0;
    Object.assign(g.player,{ward,invincible:0});
    g.tick(1.31);
    const hit=g.drainEvents().find(e=>e.type===(ward?'blocked':'hurt'));
    assert.deepEqual(hit.de,source);
    assert.equal(g.player.hp,g.player.maxHp-(ward?0:25));
  }
});

test('a personal bomb and its later echo point back at the same ignition tile',()=>{
  const g=new Game();
  g.start();g.enemies=[];g.drainEvents();
  g.player.invincible=0;g.equipRelic('echo');
  g.plantBomb();g.player.x=2;
  g.explode(g.bombs[0]);
  g.player.invincible=0;
  g.tick(.86);
  const hits=g.drainEvents().filter(e=>e.type==='hurt');
  assert.equal(hits.length,2);
  for(const e of hits) assert.deepEqual(e.de,{x:1,z:1,tipo:'bomba'});
});

test('after a hunt the champion parts separate with their lights and are released together',()=>{
  const factory={enemyModels:new Map(),mergeModel:ArenaScene.prototype.mergeModel};
  for(const world of WORLDS) {
    const model=ArenaScene.prototype.makeEnemy.call(factory,'sentinel',world.id);
    const arm=model.getObjectByName('step-a'),glow=model.getObjectByName('step-a-glow');
    const scene={objects:new Map([[7,model]]),at:(x,z)=>[x,z]};
    new THREE.Group().add(model);
    retireChampion(scene,{id:7,x:2,z:3});
    assert(!scene.objects.has(7));
    if (glow) assert.equal(glow.parent,arm.parent);
    const before=arm.parent.position.x;
    fallChampion(scene,.62);
    assert(arm.parent.position.x>before && model.parent);
    fallChampion(scene,.8);
    assert.equal(model.parent,null);
    assert.equal(scene.fallenChampion,null);
  }
});

test('even the densest rim bursts fit the two spell batches and leave nothing on a fresh map',()=>{
  const fx=new SpellFX(new THREE.Scene());
  const cells=Array.from({length:260},(_,n)=>({x:n%21,z:Math.floor(n/21),edge:n%3}));
  for (const biome of WORLDS) for (const reducedMotion of [false,true]) {
    const scene={time:1,game:{width:21,height:17,biome,enemies:[],warnings:[],player:{}},quality:true,reducedMotion};
    for(let i=0;i<22;i++) fx.handle(scene,{type:'rimFall',cells});
    fx.frame(scene,.34);
    assert(fx.active.length<=20);
    const batches=fx.field.group.children;
    assert.equal(batches.length,2);
    assert.equal(batches.some(b=>b.count),!reducedMotion);
    for(const b of batches) {
      assert(b.count<=b.instanceMatrix.count);
      assert(b.instanceMatrix.array.every(Number.isFinite));
    }
    fx.handle(scene,{type:'arena'});
    assert(!fx.active.length && !batches.some(b=>b.count || b.visible));
  }
});

test('close attacks animate only the contact enemy, with separate bursts and reduced motion',()=>{
  const factory={enemyModels:new Map(),mergeModel:ArenaScene.prototype.mergeModel};
  const fx=new SpellFX(new THREE.Scene());
  for(const type of ['slime','ember','beetle','mimic']) {
    const e={id:1,type,x:2,z:3,awake:true}, model=ArenaScene.prototype.makeEnemy.call(factory,type);
    const game={width:9,height:9,enemies:[e],player:{},warnings:[],biome:WORLDS[0]};
    const scene={time:0,game,objects:new Map([[1,model]])};
    const event={type:'hurt',x:2,z:3,de:{x:1,z:3,tipo:type}};
    fx.handle(scene,{...event,x:4});
    assert(!model.userData.strike);
    fx.handle(scene,event);
    assert(model.userData.strike>0);
    animateEnemy(model,e,false,.12,.12,false);
    if (type==='mimic') assert.equal(model.getObjectByName('tongue').visible,false);
    for(const mesh of model.children) assert(mesh.position.toArray().every(Number.isFinite));
    animateEnemy(model,e,false,.13,.01,true);
    assert.equal(model.userData.strike,0);
    scene.reducedMotion=true;
    fx.handle(scene,{...event,type:'blocked'});
    assert.equal(model.userData.strike,0);
    fx.field.begin(game);
    contactBurst(fx.field,type,e.x,e.z,.14);
    assert(fx.field.bars.count || fx.field.gems.count);
    fx.field.begin(game);
    contactBurst(fx.field,type,e.x,e.z,.59);
    assert.equal(fx.field.bars.count+fx.field.gems.count,0);
  }
});
