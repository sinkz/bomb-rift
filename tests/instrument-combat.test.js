import test from 'node:test';
import assert from 'node:assert/strict';
import { Game,seededRandom } from '../src/game.js';
import { TECHNIQUES, instrumentPattern, strikeInstrument, pursue } from '../src/instrument-combat.js';
import { safeHouses,MIN_TELEGRAPH } from '../src/boss-mechanics.js';
import { leapCounter } from '../src/impact-moves.js';

const stages=[2,5,8,11,14,17];
const point=({x,z})=>({x,z});
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
function duel(n,seed=8) {
  const g=new Game({random:seededRandom(seed),meta:{unlockedStage:18}});
  g.start(n);
  g.enemies=[];g.pickups=[];g.frenzy=null;
  g.hazardClock=g.spawnClock=Infinity;
  g.grid.forEach((row,z)=>{if(z && z<g.height-1) row.fill(0,1,g.width-1);});
  g.cacheCell={x:1,z:1};g.grid[1][1]=2;
  g.spawnBoss();g.drainEvents();
  Object.assign(g.boss,{x:6,z:5,cooldown:0,attackIndex:1,attackCooldown:2,entranceTimer:0});
  Object.assign(g.player,{x:8,z:5,ward:0,invincible:0});
  return g;
}
function tick(g,seconds) {
  for(let i=0;i<Math.ceil(seconds*60);i++)g.tick(1/60);
}
test('six physical instruments reserve different footprints with a walkable dodge and snapshotted heading',()=>{
  const shapes=new Set();
  for (const n of stages) {
    const g=duel(n), b=g.boss;
    const start=point(b), p=point(g.player);
    tick(g,1/60);
    const w=g.warnings.find(m=>m.strike);
    assert(w,g.biome.id);
    assert.equal(w.name,TECHNIQUES[g.biome.id].name);
    assert(w.duration>=MIN_TELEGRAPH);
    assert(safeHouses(g,w.cells,w.timer).length);
    assert(w.cells.some(c=>!distance(c,p)));
    const mask=structuredClone(w.cells);
    shapes.add(mask.map(c=>c.x+','+c.z).sort().join(';'));
    const safe=safeHouses(g,w.cells,w.timer).find(c=>distance(c,b)>1);
    const hp=g.player.hp;
    Object.assign(g.player,point(safe));
    tick(g,w.timer-.06);
    assert.deepEqual(w.strike.target,p);
    assert.deepEqual(w.cells,mask);
    assert.deepEqual(point(b),start);
    assert.equal(g.player.hp,hp);
    tick(g,.1);
    assert.equal(g.player.hp,hp);
    assert(b.exposed>0);
    assert.equal(g.drainEvents().filter(e=>e.type==='instrumentHit').length,1);
    const h=duel(n),hp0=h.player.hp;
    tick(h,1/60);
    const hit=h.warnings.find(x=>x.strike);
    tick(h,hit.timer-.04);
    assert.equal(h.player.hp,hp0);
    tick(h,.12);
    assert.equal(h.player.hp,hp0-hit.damage);
  }
  assert.equal(shapes.size,6);
});

test('retreat triggers one chase leap, not a homing hit, and a planted bomb reflects it',()=>{
  for (const n of stages) for (const parry of [true,false]) {
    const g=duel(n), b=g.boss,p=g.player;
    Object.assign(b,{x:3,cooldown:.46});
    Object.assign(p,{x:6,facing:[1,0]});
    tick(g,.09);
    assert(g.dash());p.invincible=0;
    tick(g,.43);
    const w=g.warnings.find(w=>w.pursuit);
    assert(w?.slam?.jump,g.biome.id);
    const lock=point(p);
    assert.deepEqual(w.slam.to,lock);
    assert(w.slam.flight<w.duration && w.duration>=1.4);
    if (parry) {
      p.fuse=2.7;
      assert(g.plantBomb());
      assert.equal(leapCounter(g,w),'armed');
    }
    const hp=p.hp;
    assert(g.move(0,-1));
    tick(g,.32);
    assert(g.move(0,-1));
    assert.deepEqual(w.slam.to,lock);
    tick(g,w.timer+.06);
    assert.equal(p.hp,hp);
    assert(b.pursuitCooldown>0);
    assert.equal(!!b.stagger,parry);
    if (parry) {
      assert.equal(p.dashCooldown,0);
      assert(!g.flames.some(f=>f.move==='pursuit'));
    } else assert.deepEqual(point(b),lock);
  }
});

test('a pursuit never targets the void, a sealed cache or a live bomb',()=>{
  for (const n of stages) {
    const g=duel(n), b=g.boss;
    Object.assign(b,{x:2,chase:{far:4,run:3}});
    g.fallen.add(5*g.width+7);g.grid[5][7]=1;
    g.cacheCell={x:8,z:4};g.grid[4][8]=2;
    g.bombs=[{x:8,z:5,fuse:3}];
    assert(pursue(g,b));
    const w=g.warnings.at(-1);
    assert(g.walkable(w.slam.to.x,w.slam.to.z));
    assert(!w.cracks.some(c=>g.isVoid(c.x,c.z)||!distance(c,g.cacheCell)));
    assert(w.cells.every(c=>!g.isVoid(c.x,c.z)&&distance(c,g.cacheCell)));
  }
});

test('all instruments break only forecast inner masonry and wood, without altering the loot balance',()=>{
  for (const n of stages) for (const dx of [-1,1]) for(const tile of [1,2]) {
    const g=duel(n), b=g.boss, wall={x:b.x+dx,z:b.z};
    g.grid[wall.z][wall.x]=tile;
    g.grid[4][wall.x]=1;
    g.grid[6][wall.x]=2;g.cacheCell={x:wall.x,z:6};
    g.grid[5][b.x+dx*2]=1;g.fallen.add(5*g.width+b.x+dx*2);
    const before=structuredClone(g.grid), xp=g.player.xp,looted=g.cratesBroken;
    assert(strikeInstrument(g,b,{wall}));
    const w=g.warnings.at(-1);
    assert(w.breach && w.strike && w.cracks.some(c=>!distance(c,wall)));
    tick(g,w.duration-.033);
    assert.deepEqual(g.grid,before);
    tick(g,.1);
    for (const c of w.cracks) before[c.z][c.x]=0;
    assert.deepEqual(g.grid,before);
    assert.equal(g.tile(wall.x,wall.z),0);
    assert.equal(g.tile(wall.x,6),2);
    assert.equal(g.tile(b.x+2*dx,5),1);
    assert.equal(g.player.xp,xp);
    assert.equal(g.cratesBroken,looted);
    const rubble=g.drainEvents().find(e=>e.type==='barriersBroken');
    assert(rubble.cells.some(c=>c.tile===tile && !distance(c,wall)));
  }
});

test('the marked attack never extends through stone in the direction of the instrument',()=>{
  for (const n of stages) {
    const g=duel(n);
    g.grid[5][7]=1;
    const pattern=instrumentPattern(g,g.boss,g.player);
    assert(!pattern.cells.some(c=>c.x>=8 && c.z===5),g.biome.id);
  }
});

test('breaking an anchor or forcing a retreat cancels a swing and all of its wall damage',()=>{
  for (const n of stages) for(const flee of [false,true]) {
    const g=duel(n);
    g.grid[4][8]=1;
    assert(strikeInstrument(g,g.boss));
    if (flee) g.damageEnemy(g.boss,10000);
    else {
      g.anchors=[{x:3,z:3,hp:1,life:8,id:999}];
      g.applyFlame({cells:[{x:3,z:3}],damage:2,hit:new Set(),enemy:false});
    }
    tick(g,1.63);
    assert.equal(g.tile(8,4),1);
    assert(!g.drainEvents().some(e=>e.type==='instrumentHit'));
    if (flee) {
      assert.equal(g.phase,'transition');assert.equal(g.transition.kind,'flee');
      assert(g.transition.timer>1);
      tick(g,1.75);
      assert.equal(g.result.outcome,'routed');assert.equal(g.boss,null);
    }
  }
});
