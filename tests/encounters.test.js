import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import { CHAMPIONS } from '../src/champions.js';
import { breakBarriers, canBreak, leapCounter } from '../src/impact-moves.js';
import { encounterSignal, rivalBeacon } from '../src/battle-signals.js';
import { safeHouses } from '../src/boss-mechanics.js';
import { flightPose } from '../src/encounter-motion.js';
import { crackRim, settleRim } from '../src/fracture.js';

const duels=[3,6,9,12,15,18];
const vaults=['toque','fornalha','fenda','raizes','circuito','lancas'];
const point=({x,z})=>({x,z});
const key=({x,z})=>x+','+z;
function start(stage,seed=16,clear=true) {
  const g=new Game({random:seededRandom(seed),meta:{unlockedStage:18}});
  assert(g.start(stage));
  g.spawnClock=g.hazardClock=Infinity;
  g.enemies=[]; g.pickups=[];
  if (clear) {
    for (let z=1;z<g.height-1;z++) g.grid[z].fill(0,1,g.width-1);
    Object.assign(g.player,{x:7,z:6});
    g.grid[3][3]=2;
    g.cratesTotal=1;
  }
  g.player.ward=g.player.invincible=0;
  g.drainEvents();
  return g;
}
function finale(n) {
  const g=start(n);
  if (g.stage.miniboss) g.spawnChampion();
  else {g.phase='boss'; g.createBoss(); g.hazardDirector=null;}
  Object.assign(g.finale,{x:4,z:6,entranceTimer:0,cooldown:90,attackCooldown:90,castCooldown:90});
  g.drainEvents();
  return g;
}
function jump(g) {
  if (g.champion) {
    g.champion.attackIndex=2;
    g.castAtPlayer(g.champion);
  } else {
    g.boss.comboQueue=[vaults[g.stage.worldIndex]];
    g.bossAttack();
  }
  const w=g.warnings.at(-1);
  assert(w.slam?.jump, g.biome.id);
  assert(w.cells.some(c=>key(c)===key(w.landing)));
  assert(safeHouses(g,w.cells,w.duration).length);
  return w;
}
const tick=(g,seconds)=>{for(let i=0;i<Math.ceil(seconds*60);i++)g.tick(1/60);};

test('six different opening marks teach the shape of the next leap without moving the champion',()=>{
  const shapes=new Set();
  for (const duel of duels) {
    const g=finale(duel-2),c=g.champion,from=point(c);
    g.castAtPlayer(c);
    const w=g.warnings[0];
    assert.equal(w.slam.jump,false);
    assert.equal(encounterSignal(g).action,CHAMPIONS[g.biome.id].strike);
    assert(safeHouses(g,w.cells,w.duration).length);
    shapes.add(w.cells.map(key).sort().join(';'));
    tick(g,w.duration+.01);
    assert.deepEqual(point(c),from);
    const next=jump(g);
    assert.deepEqual(next.cells,w.cells);
  }
  assert.equal(shapes.size,6);
});

test('each of the 18 rivals takes off, crests, then commits to the announced tile',()=>{
  const kinds=new Set();
  for(let n=1;n<=18;n++) {
    const g=finale(n),c=g.finale,from=point(c);
    const w=jump(g);
    kinds.add(w.slam.kind);
    const pose=u=>flightPose({...w,timer:w.slam.flight*(1-u)});
    assert.deepEqual(point(pose(0)),from);
    assert(pose(.5).lift>1);
    assert.equal(pose(1).lift,0);
    assert.deepEqual(point(pose(1)),w.landing);
    Object.assign(g.player,{x:2,z:2});
    tick(g,w.duration-.12);
    assert.deepEqual(point(c),from);
    tick(g,.15);
    assert.deepEqual(point(c),w.landing);
    assert(c.exposed && c.recovery>1);
    assert.equal(g.player.hp,g.player.maxHp);
    assert.equal(g.drainEvents().filter(e=>e.type==='slamLanded').length,1);
  }
  assert.equal(kinds.size,6);
});

test('planting a live counter stops the hit and the cracks, restores dash and creates a two second vulnerability',()=>{
  for (const n of [1,3,4,6,7,9,10,12,13,15,16,18]) {
    const g=finale(n), caster=g.finale;
    g.grid[7][8]=1;
    const w=jump(g);
    Object.assign(g.player,w.landing);
    assert.equal(leapCounter(g,w),'ready');
    assert(g.plantBomb());
    assert.equal(encounterSignal(g).mode,'counter');
    g.player.dashCooldown=4;
    tick(g,w.duration+.025);
    assert(caster.stagger>1.9 && caster.stagger<=2);
    assert.equal(g.player.dashCooldown,0);
    assert.equal(g.player.hp,g.player.maxHp);
    assert.equal(g.bombs.length,1);
    assert.notEqual(key(caster),key(g.player));
    assert.equal(g.grid[7][8],1);
    assert.equal(w.cells.length,0);
    const before=caster.hp;
    g.damageEnemy(caster,4);
    assert.equal(caster.hp,before-6);
    const events=g.drainEvents();
    assert(events.some(e=>e.type==='bossStagger' && e.parry));
    assert(!events.some(e=>e.type==='enemyExplosion'));
  }
});

test('the hint accounts for a short fuse, a full belt, chain ignition and late planting',()=>{
  const g=finale(3),w=jump(g);
  g.player.fuse=1;
  assert.equal(leapCounter(g,w),'wait');
  g.player.capacity=0;
  assert.equal(leapCounter(g,w),'full');
  g.player.capacity=2;
  tick(g,1);
  assert.equal(leapCounter(g,w),'ready');
  g.plantBomb();
  assert.equal(leapCounter(g,w),'armed');
  g.player.x++;
  g.player.fuse=.28; g.plantBomb();
  assert.equal(leapCounter(g,w),'short');
  assert.equal(encounterSignal(g).hint,'Pavio curto!');
  Object.assign(g.player,{x:3,z:2});
  tick(g,1);
  assert.equal(g.bombs.length,0);
  assert(!g.finale.stagger);
  assert(g.drainEvents().some(e=>e.type==='enemyExplosion'));
});

test('the plant prompt predicts the actual tick when a shortened fuse ties the landing or outlasts it by one frame',()=>{
  for (const [stage,wait,base,ranks,canCounter] of [[1,3,2.4,2,false],[16,9,2.1,4,true]]) {
    const g=finale(stage),w=jump(g);
    for(let i=0;i<wait;i++) g.tick(1/60);
    Object.assign(g.player,w.landing,{fuse:base});
    for(let i=0;i<ranks;i++) g.player.fuse*=.88;
    const tip=leapCounter(g,w);
    assert(g.plantBomb());
    const armed=leapCounter(g,w);
    Object.assign(g.player,{x:2,z:2});
    tick(g,2.2);
    const hit=g.drainEvents().find(e=>e.type==='slamLanded');
    assert.equal(hit.parry,canCounter);
    assert.equal(tip,hit.parry?'ready':'wait');
    assert.equal(armed,hit.parry?'armed':'short');
  }
});

test('only forecast barriers shatter, without scoring for the player or enlarging the blast',()=>{
  const g=finale(3);
  g.grid[6][9]=1;
  g.grid[6][10]=1;
  g.grid[5][9]=2;
  g.cratesTotal++;
  const w=jump(g);
  assert(w.cracks.some(c=>c.x===9 && c.z===6));
  assert(w.cracks.some(c=>c.x===9 && c.z===5));
  assert.equal(g.grid[6][9],1);
  Object.assign(g.player,{x:3,z:2});
  tick(g,w.duration+.08);
  assert.equal(g.grid[6][10],1);
  assert.equal(g.grid[6][9],0);
  assert.equal(g.grid[5][9],0);
  assert.equal(g.cratesBroken,0);
  assert.equal(g.cratesLeft,1);
  assert.equal(g.pickups.length,0);
  assert(!g.flames.some(f=>f.cells.some(c=>c.x===9 && c.z===6)));
});

test('destruction never reopens a fallen tile, the boundary, or the guaranteed cache',()=>{
  const g=finale(18);
  g.grid[2][2]=1;g.fallen.add(2*g.width+2);
  const list=[{x:2,z:2},{x:0,z:3},{x:-5,z:4},g.cacheCell,{x:g.width,z:g.height}];
  for(const c of list) assert(!canBreak(g,c.x,c.z));
  assert.deepEqual(breakBarriers(g,list),[]);
  assert(g.isVoid(2,2));
  assert.equal(g.tile(3,3),2);
});

test('the announced arrival is reserved through the escort, even with the player and a bomb on the dais',()=>{
  for(const n of duels) {
    const g=start(n);
    Object.assign(g.player,g.bossSeat);
    g.player.x--;g.plantBomb();g.player.x++;
    g.spawnBoss();
    tick(g,6);
    const events=g.drainEvents();
    const arrival=events.find(e=>e.type==='bossEntrance');
    assert(arrival);
    for (const event of events.filter(e=>['bossEntrance','bossEntranceBeat','boss'].includes(e.type))) {
      assert.equal(event.line,g.biome.grudgeLine);
    }
    assert.notEqual(key(arrival),key(g.player));
    assert.notEqual(key(arrival),key(g.bombs[0]));
    assert(!g.enemies.some(e=>key(e)===key(g.boss)));
    assert.deepEqual(point(arrival),point(g.boss));
    assert.equal(g.entranceSeat,null);
  }
});

test('fractures wait, then recheck the player, hazards, items, warnings and bombs before falling',()=>{
  const g=finale(18);
  crackRim(g,2);
  const {duration,cells}=g.fracture;
  assert(duration>=1.2 && cells.length>20);
  const interior=cells.filter(c=>c.edge===1 && g.walkable(c.x,c.z));
  const [player,bomb,item,warning,enemy]=interior;
  settleRim(g,1.2);
  assert.equal(g.fallen.size,0);
  Object.assign(g.player,bomb);g.plantBomb();
  Object.assign(g.player,player);
  g.addPickup(item.x,item.z);
  g.warnings.push({cells:[warning],damage:0});
  g.enemies.push(enemy);
  settleRim(g,.2);
  for(const p of [player,bomb,item,warning,enemy,g.cacheCell,g.boss]) assert(!g.isVoid(p.x,p.z));
  assert(g.fallen.size>0);
  assert.equal(g.fracture,null);
});

// Return the component of every traversable square, including islands the
// player cannot reach yet. Removing a ledge must not split any component.
function components(g,cratesOpen) {
  const ids=new Map();
  for(let z=1;z<g.height-1;z++) for(let x=1;x<g.width-1;x++) {
    const root=z*g.width+x;
    if (ids.has(root)) continue;
    const queue=[[x,z]];
    for(const [u,v] of queue) {
      const k=v*g.width+u, tile=g.tile(u,v);
      if (ids.has(k) || tile===1 || tile===2 && !cratesOpen) continue;
      ids.set(k,root);
      queue.push([u+1,v],[u-1,v],[u,v+1],[u,v-1]);
    }
  }
  return ids;
}

test('both duel fractures preserve connectivity and crate counts across all worlds and 144 maps',()=>{
  for(const n of duels) for(let seed=0;seed<24;seed++) {
    const g=start(n,seed,false);
    g.phase='boss';g.createBoss();g.hazardDirector=null;
    const before=point(g.player),w=g.width,h=g.height;
    const paths=[components(g,false),components(g,true)];
    let total=0;
    for(const phase of [2,3]) {
      crackRim(g,phase);settleRim(g,2);
      assert(g.fallen.size>total);
      total=g.fallen.size;
      for (const [kind,original] of paths.entries()) {
        const after=components(g,!!kind),remaining=new Map();
        for (const [k,root] of original) {
          if (g.fallen.has(k)) continue;
          assert(after.has(k));
          if (remaining.has(root)) assert.equal(after.get(k),remaining.get(root),'lost path on stage '+n+', seed '+seed);
          else remaining.set(root,after.get(k));
        }
      }
      assert.equal(g.cratesLeft,g.grid.flat().filter(t=>t===2).length);
      assert.equal(g.width,w);assert.equal(g.height,h);
      assert.deepEqual(point(g.player),before);
      for (const k of g.fallen) assert.equal(g.tile(k%w,Math.floor(k/w)),1);
    }
  }
});

test('hunts and chases keep their whole island',()=>{
  for(const n of duels) for(const stage of [n-1,n-2]) {
    const g=finale(stage);
    crackRim(g,2);settleRim(g,3);
    assert.equal(g.fracture,null);
    assert.equal(g.fallen.size,0);
  }
});

test('the rival arrow follows the direction to an unseen boss inside phone and desktop safe areas',()=>{
  for (const [w,h] of [[320,568],[740,360],[1366,768]]) {
    const pad={left:10,right:10,top:68,bottom:98};
    const center={x:w/2,y:(pad.top+h-pad.bottom)/2};
    assert.equal(rivalBeacon(center,w,h,pad),null);
    for (const [dx,dy] of [[-1,0],[0,-1],[1,-1],[1,1],[0,1]]) {
      const arrow=rivalBeacon({x:center.x+dx*w,y:center.y+dy*h},w,h,pad);
      assert(arrow.x>pad.left+20 && arrow.x<w-pad.right-20);
      assert(arrow.y>pad.top+20 && arrow.y<h-pad.bottom-20);
      assert.equal(arrow.angle,Math.atan2(dy*h,dx*w));
    }
  }
});

test('a live parry rebounds into the bomb cross, even after a ring or a diagonal jump',()=>{
  for(let n=1;n<=18;n++) {
    const g=finale(n),c=g.finale,w=jump(g);
    Object.assign(g.player,w.landing,{dashCooldown:0});
    w.timer=.4;
    assert.equal(encounterSignal(g).hint,'Bomba no alvo');
    assert(g.plantBomb());
    const bomb=g.bombs[0];
    Object.assign(g.player,{x:3,z:2});
    tick(g,.5);
    assert.equal(Math.abs(c.x-bomb.x)+Math.abs(c.z-bomb.z),1);
    assert(g.blastCells(bomb).some(tile=>key(tile)===key(c)));
    assert(g.walkable(c.x,c.z));
    const hp=c.hp;
    tick(g,bomb.fuse+.05);
    assert(c.hp<hp);
    assert(g.drainEvents().some(e=>e.type==='enemyHit' && e.id===c.id && e.damage>=Math.ceil(bomb.damage*1.5)));
  }
});

test('each guardian teaches its leap first on an open floor, then rotates moves',()=>{
  for(const n of duels) {
    for(const stage of [n-1,n]) {
      const g=finale(stage);
      const opener=g.bossAttack();
      assert.equal(opener.id,vaults[g.stage.worldIndex]);
      assert(g.warnings.at(-1).slam.jump);
      const duration=g.warnings.at(-1).duration;
      assert(duration>=1.3);
      tick(g,duration+.02);
      const next=g.bossAttack();
      assert.notEqual(next.id,opener.id);
    }
  }
});

test('a wounded champion adds a leap to its regular pulse and leaves the same reaction window',()=>{
  for(const n of duels) {
    const g=finale(n-2),c=g.champion;
    c.attackIndex=1;
    g.castAtPlayer(c);
    const w=g.warnings[0];
    assert(!w.slam);
    g.warnings=[]; c.attackIndex=1;
    c.hp=Math.floor(c.maxHp/2);
    g.castAtPlayer(c);
    const jump=g.warnings[0];
    assert(jump.slam.jump);
    assert.equal(jump.duration,w.duration);
    assert.deepEqual(jump.cells,w.cells);
    assert.equal(jump.name,w.name);
  }
});
