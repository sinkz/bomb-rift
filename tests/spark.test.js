import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArenaScene } from '../src/scene.js';
import { animateSpark } from '../src/arena-actors.js';
import { installSpark } from '../src/spark-model.js';
import { CampRig } from '../src/camp-model.js';
import { CampRoutine } from '../src/camp-routine.js';
import { dressEcho } from '../src/story/echo-paint.js';
import { Group, Vector3 } from 'three';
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

const campHero=()=>{
  const model=hero(), scene=new Group();
  scene.add(model);
  const rig=new CampRig(model,scene);
  const sample=(pose,age,reduced=false,dt=0)=>{
    rig.sample({pose,age,duration:6.2,dt,walking:false,time:age,reduced});
    scene.updateMatrixWorld(true);
  };
  return {model,rig,pose:model.userData.pose,sample};
};
const point=joint=>joint.getWorldPosition(new Vector3());

test('the spectral wash and prop animation never leak into another visitor or the campaign',()=>{
  const battle=hero(), visitor=campHero(), sister=campHero();
  const before=paints(battle);
  const paint=dressEcho(visitor.model);
  const paintSister=dressEcho(sister.model,true);
  paint({tint:'#125687',scarf:'#ee4d2e'},.2);
  paintSister({tint:'#12ffff',scarf:'#aaaa43'},3.6);
  for (const model of [battle.userData.pose.model,heroAsset.scene]) {
    model.traverse(p=>{if (p.isSkinnedMesh) assert.equal(p.geometry.attributes.wash,undefined);});
  }
  const surface=m=>m.pose.model.getObjectsByProperty('isSkinnedMesh',true).find(p=>p.visible);
  const a=surface(visitor), b=surface(sister);
  assert.ok(a.material.isShaderMaterial && b.material.isShaderMaterial);
  assert.equal(a.material.uniforms.tint.value.getHexString(),'125687');
  assert.equal(b.material.uniforms.ribbon.value.getHexString(),'aaaa43');
  assert.equal(a.geometry.attributes.wash,b.geometry.attributes.wash);
  assert.notEqual(a.geometry.index,b.geometry.index);
  assert.equal(a.geometry.attributes.wash.count,a.geometry.attributes.position.count);
  const {rig,pose,sample}=visitor;
  assert.notEqual(rig.props.page,sister.rig.props.page);
  assert.equal(rig.props.page.children[0].geometry,sister.rig.props.page.children[0].geometry);
  for(const activity of ['warm','signal','flowers','smith']){
    sample(activity,.8,true);
    const hand=point(pose.hands[0]),helmet=point(pose.head);
    for(let i=0;i<20;i++)sample(activity,.8,true);
    assert.ok(hand.distanceTo(point(pose.hands[0]))<.00001);
    assert.ok(helmet.distanceTo(point(pose.head))<.00001);
  }
  for(let t=.5;t<3.3;t+=.05) {
    sample('smith',t);
    assert.equal(rig.props.mallet.visible,true);
    assert.ok(point(pose.hands[0]).distanceTo(point(rig.props.mallet))<.101);
  }
  sample('read',1.8);
  assert.equal(rig.props.mallet.visible,false);
  assert.equal(sister.rig.props.book.visible,false);
  assert.deepEqual(paints(battle),before);
});

test('the refuge dresses an independent instance of the battle model and its overlays never accumulate',()=>{
  const battle=hero(), {model,rig,pose,sample}=campHero();
  const loadout={core:'azure-core',boots:'wind-boots',charm:'salvager'};
  const meta={outfit:'rose',crest:CRESTS[4].id,loadout};
  rig.dress(meta);
  sample('birds',2.6,true);
  assert.ok(pose.native && !pose.ring.visible);
  assert.equal(pose.crest,meta.crest);
  assert.equal(pose.suit.color.getHexString(),'d875a1');
  for (const [slot,id] of Object.entries(loadout)) assert.equal(pose.gear[slot].find(g=>g.visible).name,id);
  assert.notEqual(pose.model,battle.userData.pose.model);
  assert.notEqual(pose.suit.color.getHexString(),battle.userData.pose.suit.color.getHexString());
  const snapshot=()=>[pose.head,pose.eyes,pose.antenna,...pose.hands,...pose.boots].map(j=>j.matrixWorld.toArray());
  const before=snapshot();
  for(let i=0;i<10;i++) sample('birds',2.6,true);
  assert.deepEqual(snapshot(),before);
  sample('sleep',2,true);
  assert.ok(pose.eyes.scale.y<.18);
  sample('read',2,true);
  assert.ok(pose.eyes.scale.y>.98);
  sample('birds',2.6,true);
  assert.deepEqual(snapshot(),before);
  assert.equal(model.userData.outfit,'rose');
});

test('the watering handle follows the animated glove and the bird lands clear of the helmet',()=>{
  const {rig,pose,sample}=campHero(), {can,tip,book,bird,drops,flowers}=rig.props;
  rig.dress(normalizeMeta({}));
  rig.yaw=-.16;
  for(let t=1.5;t<4.7;t+=.075) {
    sample('water',t);
    assert.ok(can.visible && drops.visible && !bird.visible && !book.visible);
    assert.ok(point(pose.hands[1]).distanceTo(point(can))<.00001);
    assert.ok(tip.y>.15 && tip.y<.46 && tip.x>.75);
    if (t>3) assert.ok(flowers.children.every(bud=>bud.scale.x>.98));
    sample('birds',t);
    assert.ok(!can.visible && !drops.visible && bird.visible);
    assert.ok(point(pose.hands[1]).distanceTo(point(bird))<.23);
    assert.ok(point(bird).distanceTo(point(pose.head))>.63);
  }
  sample('read',2);
  assert.ok(book.visible);
  for(const hand of pose.hands) assert.ok(point(book).distanceTo(point(hand))<.4);
  sample('idle',2);
  assert.ok(rig.props.objects.every(o=>!o.visible));
});

test('the garden path can reverse, pause, repeat and skip to a still frame with reduced motion',()=>{
  const routine=new CampRoutine();
  routine.invite('water');
  let state=routine.advance(.4,false);
  assert.ok(state.walking && state.x<60 && state.x>48);
  const oldX=state.x;
  routine.invite('read');
  assert.equal(routine.advance(0,false).x,oldX);
  state=routine.advance(.75,false);
  assert.equal(state.x,60);
  assert.equal(state.pose,'read');
  for (const pose of ['birds','read','sleep','cheer']) {
    routine.next();
    const still=routine.advance(0,true);
    assert.equal(still.walking,false);
    assert.equal(still.pose,pose);
    assert.deepEqual(routine.advance(0,true),still);
  }
  routine.invite('water');
  assert.equal(routine.advance(.1,true).x,48);
  const seen=new Set();
  for(let i=0;i<1000;i++) {
    const frame=routine.advance(.05,false);
    seen.add(frame.pose);
    assert.ok(frame.distance<.05 && frame.x>=48 && frame.x<=60);
  }
  for(const pose of ['walk','welcome','water','birds','read','sleep','idle']) assert.ok(seen.has(pose),pose);
});

test('switching activities releases the previous prop before starting another gesture',()=>{
  const routine=new CampRoutine();
  routine.invite('water');
  routine.advance(2,false);
  const pouring=routine.advance(2,false);
  routine.next();
  const release=routine.advance(.05,false);
  assert.equal(release.pose,'water');
  assert.ok(Math.abs(release.age-pouring.age-.05)<1e-6);
  assert.ok(release.duration-release.age>1);
  const end=routine.advance(.55,false);
  assert.equal(end.pose,'water');
  assert.ok(end.duration-end.age<.1);
  const next=routine.advance(.05,false);
  assert.equal(next.pose,'birds');
  assert.equal(next.age,0);
  assert.equal(next.distance,0);
});
