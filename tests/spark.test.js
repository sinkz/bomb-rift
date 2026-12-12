import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArenaScene } from '../src/scene.js';
import { animateSpark } from '../src/arena-actors.js';
import { installSpark } from '../src/spark-model.js';
import { equipSpark } from '../src/spark-gear.js';
import { CRESTS, ownsCrest, wearCrest } from '../src/crests.js';
import { OUTFITS, GEAR, SLOTS, normalizeMeta, startingStats } from '../src/legacy.js';
import { Game, seededRandom } from '../src/game.js';
import { createPractice } from '../src/practice.js';

const source=await readFile(new URL('../src/assets/cast/spark.glb',import.meta.url));
const heroAsset=await new GLTFLoader().parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'');
const hero=()=>ArenaScene.prototype.makePlayer.call({heroAsset});
const paints=m=>{
  const out=new Map();
  m.traverse(o=>{if(o.isSkinnedMesh && o.material.name) out.set(o.material.name,o.material.color.getHexString());});
  return out;
};

test('native Spark preserves a stable camera target and the shield when it replaces the fallback mid-run',()=>{
  const h=ArenaScene.prototype.makePlayer();
  const old=h.userData.pose, point=h.position;
  h.position.set(3.5,0,-2);
  const player={outfit:'rose',equipment:{boots:'wind-boots'}};
  equipSpark(h,player);
  installSpark(h,heroAsset);
  const p=h.userData.pose;
  assert(p.native);
  assert.equal(h.position,point);
  assert.deepEqual(point.toArray(),[3.5,0,-2]);
  assert.equal(p.shield,old.shield);
  assert.equal(p.ring,old.ring);
  assert.equal(p.suit.color.getHexString(),'d875a1');
  assert.equal(p.gear.boots.find(item=>item.visible).name,'wind-boots');
  assert.equal(Object.keys(p.tracks).length,9);
  assert.notEqual(p.headBase,p.head.quaternion);
});

test('five fabric palettes never reach the visor, eyes, metal or the second copy of the rig',()=>{
  const a=hero(),b=hero(),pa=a.userData.pose,pb=b.userData.pose;
  assert.notEqual(pa.eyes,pb.eyes);
  assert.notEqual(pa.suit,pb.suit);
  const initial=paints(pa.model);
  assert(initial.size>=4);
  const suitJoints=new Set();
  pa.model.traverse(m=>{
    if (m.material!==pa.suit) return;
    const bones=m.skeleton.bones,joint=m.geometry.attributes.skinIndex;
    for(let i=0;i<joint.count;i++) suitJoints.add(bones[joint.getX(i)].name);
  });
  assert(suitJoints.has('Jacket'));
  for(const name of suitJoints) assert.match(name,/^(Jacket|Sleeve[LR]|Leg[LR]|Boot[LR])$/);
  for(const outfit of OUTFITS) {
    equipSpark(a,{outfit:outfit.id});
    const actual=paints(pa.model);
    assert.equal(actual.get('Velvet'),outfit.color.slice(1));
    actual.set('Velvet',initial.get('Velvet'));
    assert.deepEqual(actual,initial);
    assert.deepEqual(paints(pb.model),initial);
  }
});

test('the GPU sees only the active helmet and equipment even if the fitting room changes all 15 accessories',()=>{
  const a=hero(),b=hero();
  const base=b.userData.pose;
  const visible=pose=>{
    const result=new Set();
    let visible=0,total=0;
    pose.model.traverse(m=>{
      if(!m.isSkinnedMesh)return;
      const {index,attributes,drawRange}=m.geometry;
      total+=index.count/3;
      visible+=drawRange.count/3;
      for(let i=0;i<drawRange.count;i+=3) result.add(m.skeleton.bones[attributes.skinIndex.getX(index.getX(i))].name);
    });
    assert(visible<total*.82);
    assert(visible>30000);
    return {result,visible,total};
  };
  const baseline=visible(base).visible;
  const p=a.userData.pose;
  for(const c of CRESTS){
    const equipment=Object.fromEntries(Object.keys(SLOTS).map(s=>[s,GEAR.filter(g=>g.slot===s)[c.index%3].id]));
    equipSpark(a,{outfit:'jade',crest:c.id,equipment});
    const selected=visible(p).result;
    for(const group of Object.values(p.gear))for(const part of group)for(const joint of part.joints)
      assert.equal(selected.has(joint.name),Object.values(equipment).includes(part.name));
    for(const [i,joint] of p.crests.entries()) assert.equal(selected.has(joint.name),i+1===c.index);
    assert.equal(visible(base).visible,baseline);
  }
});

test('the nine motions respond to actual game actions, reset cleanly and respect reduced motion',()=>{
  const g=new Game({random:seededRandom(4)});g.start(1);
  const root=hero(),p=root.userData.pose;
  g.player.moveCooldown=.15;
  animateSpark(root,g,null,.31,.15,false);
  assert.equal(p.action,'Run');
  g.player.moveCooldown=0;
  for(const [kind,clip] of Object.entries({dash:'Dash',blocked:'Block',hurt:'Hurt',skill:'Cheer',bomb:'Plant',salute:'Salute'})){
    const action={kind,age:.13,duration:.34};
    animateSpark(root,g,action,1.1,.1,false);
    assert.equal(p.action,clip);
    assert(p.tracks[clip].time>0);
    const q=p.head.quaternion.clone();
    p.head.rotation.x+=.19;
    animateSpark(root,g,action,1.1,0,false);
    assert(Math.abs(p.head.quaternion.dot(q)-1)<.00001);
    animateSpark(root,g,action,1.1,1/60,true);
    assert.equal(p.action,'Idle');
  }
  g.phase='dead';
  animateSpark(root,g,null,2,.4,false);
  assert.equal(p.action,'Death');
  g.phase='playing';
  animateSpark(root,g,null,2,.11,false);
  assert.equal(p.action,'Idle');
  assert.equal(p.fall,0);
});

test('a duel awards its own crest once and older saves can equip every earned badge at no cost',()=>{
  assert.equal(new Set(CRESTS.map(c=>c.id)).size,7);
  for (const c of CRESTS.slice(1)){
    const meta=normalizeMeta({unlockedStage:c.stage,bestStage:c.stage-1,crest:c.id});
    assert.equal(meta.crest,'classic');
    assert(!wearCrest(meta,c.id));
    const main=new Game({meta,random:seededRandom(471)});
    assert(main.start(c.stage));
    main.clearStage('slain');
    assert(main.claimResult());
    assert.equal(main.result.newCrest,c.id);
    assert(!main.claimResult());
    const before=structuredClone(main.meta);
    assert(ownsCrest(main.meta,c.id));
    assert(wearCrest(main.meta,c.id));
    assert.deepEqual(main.meta,{...before,crest:c.id});
    assert.equal(startingStats(main.meta).crest,c.id);
    assert.equal(normalizeMeta(main.meta).crest,c.id);
    assert.equal(normalizeMeta({unlockedStage:c.stage+1,crest:c.id}).crest,c.id);
    const replay=new Game({meta:main.meta,random:seededRandom(472)});
    assert(replay.start(c.stage));
    replay.clearStage('slain');
    replay.claimResult();
    assert.equal(replay.result.newCrest,undefined);
    const practice=createPractice(new Game(),c.stage);
    practice.clearStage('slain');
    assert(!practice.claimResult());
    assert(!ownsCrest(practice.meta,c.id));
  }
  assert.equal(normalizeMeta({bestStage:18,crest:'invented'}).crest,'classic');
});
