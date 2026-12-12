import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Group, Vector3 } from 'three';
import { Game, seededRandom } from '../src/game.js';
import { createPractice } from '../src/practice.js';
import { BossLibrary, rivalKeyFor } from '../src/boss-models.js';
import { fitGuardian } from '../src/encounter-art.js';
import { CHAMPIONS, CHAMPION_KEYS } from '../src/champions.js';
import { SOLOS } from '../src/solo-score.js';
import { encounterCast, encounterSignal } from '../src/battle-signals.js';
import { TelegraphField } from '../src/telegraph-fx.js';
import { safeHouses } from '../src/boss-mechanics.js';

const worlds=Object.keys(CHAMPIONS);
const same=(p,q)=>p.x===q.x && p.z===q.z;
const advance=(g,until)=>{
  for(let i=0;i<420;i++){
    if(until())return;
    g.tick(1/60);
  }
  assert.fail('No cue for '+g.biome.id+' / '+g.phase);
};
function hunt(index,echo=true) {
  const main=new Game({random:seededRandom(47),campaignMode:true});
  const g=createPractice(main,1+3*index,false,false,echo);
  assert.equal(g.echoPractice,echo);
  assert(g.walkable(g.player.x,g.player.z));
  assert.equal(g.grid.flat().filter(t=>t===2).length,g.cratesLeft);
  advance(g,()=>!!g.champion);
  return g;
}

test('six different native champion rigs have nine clips each and locked contacts on long and short tells',async()=>{
  for (const world of worlds) {
    const key=rivalKeyFor(world,true);
    assert.equal(key,CHAMPION_KEYS[world]);
    const bytes=await readFile(new URL('../src/assets/cast/'+key+'.glb',import.meta.url));
    const model=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    assert.equal(model.animations.length,9);
    const actor=new BossLibrary(new Map([[key,model]])).create(key);
    fitGuardian(actor,new Vector3(),true);
    assert(actor.native && actor.champion);
    assert(actor.arenaScale*actor.floorHeight>2.7 && actor.arenaScale*actor.floorHeight<3.29);
    for(const [name,duration] of [['Leap',1.94],['Echo',1.125],['Attack',1.62]]) {
      actor.prepare(duration,false,false,name);
      for (const progress of [0,.27,.67,.98]) {
        actor.update(.05,{casting:true,castTimer:duration*(1-progress)});
        assert.equal(actor.current.getClip().name,name);
        assert(Math.abs(actor.current.time-progress*.88)<1e-5);
      }
      actor.impact();
      assert(Math.abs(actor.current.time-.88)<1e-5);
    }
    actor.dispose();
  }
});

test('six three-beat replies never track an escape or turn rubble into surprise damage',()=>{
  const shapes=new Set();
  for (const [i,id] of worlds.entries()) {
    const g=hunt(i);
    advance(g,()=>!!encounterCast(g));
    const first=encounterCast(g);
    const start=first.target;
    assert(first.slam.jump && first.reply.cells.length);
    assert(first.reply.cells.every(p=>!first.cells.some(q=>same(p,q))));
    assert.equal(encounterSignal(g).act,'Golpe 1/2');
    shapes.add(first.reply.cells.map(p=>[p.x-start.x,p.z-start.z].join(',')).sort().join(';'));
    const walls=first.cracks.filter(c=>c.tile===1);
    const refuge=safeHouses(g,first.cells,first.duration)[0];
    Object.assign(g.player,{x:refuge.x,z:refuge.z});
    advance(g,()=>!g.warnings.includes(first));
    const second=encounterCast(g);
    assert(second.response && second.slam && !second.slam.jump);
    assert.equal(second.gesture,'Echo');
    assert.equal(second.name,CHAMPIONS[id].echo);
    assert.deepEqual(second.target,start);
    assert.deepEqual(second.slam.to,start);
    assert.equal(second.duration,180/SOLOS[id].bpm);
    assert.equal(second.timer,second.duration);
    assert.equal(encounterSignal(g).act,'Eco 2/2');
    assert(second.cells.every(p=>first.reply.cells.some(q=>same(p,q))));
    for(const c of walls){
      assert.equal(g.tile(c.x,c.z),0);
      assert(!second.cells.some(p=>same(p,c)));
    }
    assert(safeHouses(g,second.cells,second.duration).length);
    const initial=second.timer;
    g.pause();g.tick(1/60);
    assert.equal(initial,second.timer);
    g.pause();
    assert.equal(g.phase,'boss');
    advance(g,()=>!g.warnings.includes(second));
    assert(g.champion.recovery>1 && g.champion.exposed>0);
    assert.equal(g.drainEvents().filter(e=>e.type==='slamLanded').length,2);
  }
  assert.equal(shapes.size,6);
});

test('a bomb on the landing cancels both attacks and preserves every pillar',()=>{
  for(const i of worlds.keys()){
    const g=hunt(i);
    advance(g,()=>encounterCast(g)?.timer<.69);
    const w=encounterCast(g);
    assert(w.reply);
    assert(g.plantBomb());
    assert.equal(encounterSignal(g).leap,'armed');
    advance(g,()=>!g.warnings.includes(w));
    assert(g.champion.stagger>1.95);
    assert.equal(encounterCast(g),null);
    assert(!g.drainEvents().some(e=>e.type==='warning' && e.response));
    for(const c of w.cracks)assert.equal(g.tile(c.x,c.z),c.tile);
  }
});

test('the second strike can be returned with a real dash and never detonates after a kill',()=>{
  for(const i of worlds.keys()) {
    const g=hunt(i);
    advance(g,()=>encounterCast(g)?.response && encounterCast(g).timer<.41);
    const reply=encounterCast(g);
    const tile=reply.cells.find(p=>g.walkable(p.x,p.z) && g.walkable(p.x+1,p.z));
    assert(tile);
    Object.assign(g.player,{...tile,facing:[1,0]});
    assert(g.dash());
    assert(reply.perfect);
    assert.equal(encounterSignal(g).hint,'Eco devolvido');
    assert.equal(g.player.dashCooldown,0);
    assert.equal(g.player.ward,1);
    advance(g,()=>!g.warnings.includes(reply));
    assert(g.champion.stagger>1.9);
    assert(!g.flames.some(f=>f.name===reply.name));
    const retry=hunt(i);
    advance(retry,()=>!!encounterCast(retry)?.response);
    retry.damageEnemy(retry.champion,999);
    assert(!retry.finale && !retry.warnings.length && !retry.flames.length);
    assert.equal(retry.phase,'intermission');
  }
});

test('crossing half life schedules an echo without changing the warning in flight',()=>{
  const g=hunt(0,false);
  advance(g,()=>!!encounterCast(g));
  const opening=encounterCast(g);
  const snapshot=structuredClone(opening);
  g.damageEnemy(g.champion,Math.ceil(g.champion.maxHp/2));
  assert.deepEqual(opening,snapshot);
  assert(g.champion.echoReady);
  advance(g,()=>encounterCast(g)?.reply);
  assert(!g.champion.echoReady);
  assert(encounterCast(g).slam.jump);
});

test('future echo glyphs cannot mask live danger or offer a premature dash',()=>{
  const g=hunt(2);
  advance(g,()=>!!encounterCast(g)?.reply);
  const w=encounterCast(g),preview=w.reply.cells[0];
  const field=new TelegraphField(new Group());
  const scene={game:g,at:(x,z)=>[x,z],reducedMotion:true};
  const key=preview.z*g.width+preview.x;
  field.update(scene);
  assert.equal(field.cells.get(key).mark,w.reply);
  assert.equal(field.cells.get(key).perfect,false);
  const live={timer:.3,duration:1,cells:[preview],damage:12};
  g.warnings.push(live);
  field.update(scene);
  assert.equal(field.cells.get(key).mark,live);
  assert(!field.cells.get(key).overlap);
});
