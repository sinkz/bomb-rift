import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import { safeHouses, MIN_TELEGRAPH } from '../src/boss-mechanics.js';
import { PERFECT_WINDOW, FRENZIES, startFrenzy, pulseCells } from '../src/frenzy.js';

function arena(stage = 1, seed = 2, clear = true) {
  const g = new Game({random:seededRandom(seed), meta:{unlockedStage:18}});
  assert(g.start(stage)); g.enemies = []; g.pickups = [];
  g.spawnClock = Infinity; g.hazardClock = Infinity;
  if (clear) {
    for (let z = 1; z < g.height - 1; z++) g.grid[z].fill(0,1,g.width-1);
    Object.assign(g.player, { x:6, z:6 });
  }
  g.player.invincible = 0; g.drainEvents(); return g;
}
const tick = (g, duration) => {
  for (let i = 0; i < Math.round(duration * 20); i++) g.tick(.05);
};
const key = cell => [cell.x,cell.z].join(',');

test('each world rehearses a distinct pair of patterns, always bounded and telegraphed', () => {
  const shapes = new Set();
  for (const stage of [1,4,7,10,13,16]) {
    const g = arena(stage);
    const signature = [1,2].map(wave => pulseCells(g, wave).map(key));
    shapes.add(JSON.stringify(signature));
    for (const cells of signature) {
      assert(cells.length <= 25); assert.equal(new Set(cells).size, cells.length);
    }
  }
  assert.equal(shapes.size,6);
});

test('each stage grants an opening shield, accelerates dodges, then restores the normal rhythm before the finale', () => {
  for (let stage = 1; stage <= 18; stage++) {
    const g = arena(stage);
    const p = g.player;
    p.dashCooldown = 3; g.sigilCooldown = 5; g.elapsed = g.frenzyAt - .1;
    g.tick(.05); assert(!g.frenzy);
    g.tick(.06);
    assert(g.frenzy); assert.equal(g.frenzy.name,FRENZIES[g.biome.id].name);
    assert.equal(p.ward,1); assert.equal(p.dashCooldown,0); assert.equal(g.sigilCooldown,0);
    assert.equal(g.warnings.length,0);
    assert(g.dash()); g.tick(.3); assert.equal(p.dashCooldown, p.dashMax - .6);
    const t = g.frenzy.timer;
    g.pause(); g.tick(20); assert.equal(g.frenzy.timer,t); g.pause();
    g.openUpgrade(); g.tick(20); assert.equal(g.frenzy.timer,t); g.chooseSkill(g.offers[0].id);
    const waves = g.frenzy.waves;
    p.invincible = 100;
    tick(g,18);
    const events = g.drainEvents();
    assert.equal(events.filter(e => e.type === 'frenzyStart').length,1);
    assert.equal(events.filter(e => e.type === 'frenzyWave').length,waves);
    assert.equal(events.filter(e => e.type === 'frenzyEnd').length,1);
    assert(!g.frenzy); assert(!g.warnings.some(w => w.frenzy)); assert(!startFrenzy(g));
    assert(g.elapsed < 120 && g.phase === 'playing');
    p.dashCooldown = 1; g.tick(.5); assert.equal(p.dashCooldown,.5);
  }
});

test('telegraphed pulses leave a reachable shelter at ordinary speed and when snared', () => {
  for (let stage = 1; stage <= 18; stage++) for (let seed = 1; seed <= 10; seed++) {
    const g = arena(stage, seed, false);
    const p = g.player; p.invincible = 100; p.slow = seed % 2 ? 100 : 0;
    g.elapsed = g.frenzyAt;
    g.tick(.01);
    const waves = g.frenzy.waves;
    let marks = 0;
    for (let j = 0; j < 160 && g.frenzy; j++) {
      g.tick(.1);
      for (const e of g.drainEvents().filter(e => e.type === 'frenzyWave')) {
        marks++;
        assert(e.duration >= MIN_TELEGRAPH && e.cells.every(c => g.tile(c.x,c.z) === 0));
        assert(safeHouses(g,e.cells,e.duration).length > 0);
      }
    }
    assert.equal(marks,waves);
  }
});

test('a pulse rewards luring enemies, and crossing a live mark in its final 450ms only refunds once', () => {
  const g = arena();
  startFrenzy(g); tick(g,2.1);
  const w = g.warnings.find(w => w.frenzy); assert(w);
  const original = structuredClone(w.cells);
  const bait = {id:g.nextId++, type:'slime', x:6,z:5,hp:2,maxHp:2,cooldown:99};
  g.enemies = [bait];
  g.player.ward = 0;
  tick(g,1.3);
  assert(w.timer > 0 && w.timer <= PERFECT_WINDOW);
  g.player.facing = [1,0]; assert(g.dash());
  assert.equal(g.player.dashCooldown,0); assert.equal(g.player.ward,1); assert(w.perfect);
  assert.deepEqual(w.cells,original);
  g.player.facing = [-1,0]; assert(g.dash());
  assert(g.player.dashCooldown > 0);
  tick(g,.5);
  assert.equal(g.player.hp,100); assert.equal(g.player.ward,1);
  assert.equal(g.kills,1); assert(!g.enemies.includes(bait));
  assert.equal(g.drainEvents().filter(e => e.type === 'perfectDash').length,1);
});

test('too early, off the path, benign rites and immobility grant no perfect dodge', () => {
  for (const change of [{timer:.5},{cells:[{x:7,z:6}]},{damage:0},{effect:'snare'}]) {
    const g = arena();
    g.warnings.push({id:999,timer:.25,cells:[{x:6,z:6}], ...change});
    assert(g.dash());
    assert(g.player.dashCooldown > 0); assert(!g.player.ward);
  }
  const g = arena(); g.grid[7][6] = 1;
  g.warnings.push({id:999,timer:.25,cells:[{x:6,z:6}]});
  assert(!g.dash()); assert(!g.player.ward);
});

test('close attacks warn before dealing damage and recovery only adds bonus damage during its window', () => {
  const g = arena(3); g.phase = 'boss'; g.createBoss();
  const b = g.boss; g.hazardDirector = null;
  Object.assign(b, {x:6,z:5,entranceTimer:0,cooldown:0,attackCooldown:9});
  g.tick(.01);
  const mark = g.warnings.find(w => w.move === 'touch');
  assert(mark && mark.duration >= MIN_TELEGRAPH && mark.name);
  assert.equal(g.player.hp,100);
  g.move(1,0); tick(g,mark.duration+.05);
  assert.equal(g.player.hp,100); assert.equal(b.exposed,1);
  const hp = b.hp;
  g.damageEnemy(b,2); assert.equal(b.hp,hp-3);
  tick(g,1); assert.equal(b.exposed,0);
  g.damageEnemy(b,2); assert.equal(b.hp,hp-5);
});

test('a placed bomb breaks the charge lane or denies a blink and pays a stagger', () => {
  for (const [stage, move] of [[15,'arco'], [9,'salto']]) {
    const g = arena(stage); g.phase = 'boss'; g.createBoss(); g.hazardDirector = null;
    const b = g.boss;
    Object.assign(b,{x:2,z:6,phase:2,entranceTimer:0,attackCooldown:8,comboQueue:[move]});
    g.bossAttack();
    const w = g.warnings.at(-1); assert.equal(w.move,move);
    const block = w.landing || w.path[1];
    g.bombs.push({id:g.nextId++,...block,range:1,fuse:30,damage:2});
    tick(g,w.duration+.05);
    assert(b.stagger > 1.8);
    assert.notEqual(key(b),key(block)); assert.equal(g.player.hp,100);
    assert(g.drainEvents().some(e => e.type === 'bossStagger' && e.parry));
  }
});

test('the proximity sigil also works when a guardian approaches without an escort', () => {
  const g = arena(3); g.phase = 'boss'; g.createBoss(); g.hazardDirector = null;
  g.sigil = 'ferrao';
  const b = g.boss;
  Object.assign(b,{x:8,z:6,entranceTimer:0,cooldown:4});
  assert(g.useSigil());
  g.player.z = 1; g.tick(.01);
  assert.equal(g.bombs.length,1);
  b.x = 7; g.tick(.01);
  assert.equal(g.bombs.length,0);
  assert(b.hp < b.maxHp);
});

test('a champion alternates its close mark with its own biome and exposes itself after each strike', () => {
  for (const stage of [1,4,7,10,13,16]) {
    const g = arena(stage);
    g.spawnChampion(); g.spawnClock = Infinity; g.player.invincible = 100;
    g.champion.castCooldown = 0;
    g.tick(.01);
    const initial = g.warnings[0];
    assert.equal(initial.champion,g.champion.id);
    assert.equal(initial.name,'MARCA DO CAMPEÃO');
    const from = key(g.champion);
    tick(g,initial.duration+.05);
    assert.equal(key(g.champion),from); assert.equal(g.champion.exposed,1);
    tick(g, 5 - initial.duration);
    assert.equal(g.warnings.find(w => w.champion)?.name, FRENZIES[g.biome.id].name);
  }
});

test('a hunt never strands its champion behind unopened crates or sacrifices the relic cache', () => {
  for (const stage of [1,4,7,10,13,16]) for (let seed = 0; seed < 24; seed++) {
    const g = arena(stage, seed, false);
    const crateCount = () => g.grid.flat().filter(tile => tile === 2).length;
    assert.equal(g.cratesTotal, crateCount());
    g.spawnChampion();
    const e = g.champion;
    assert(Math.abs(g.player.x - e.x) + Math.abs(g.player.z - e.z) > 5);
    assert(g.reachableWithin(g.player, e, g.width * g.height));
    assert.equal(g.tile(g.cacheCell.x,g.cacheCell.z),2);
    assert.equal(g.cratesLeft,crateCount());
    assert.equal(g.cratesBroken,0);
  }
});

test('the final act announces its signature immediately without stealing stagger time or granting immunity', () => {
  for (const stage of [3,6,9,12,15,18]) {
    const g = arena(stage);
    g.phase = 'boss'; g.createBoss(); g.hazardDirector = null;
    const b = g.boss;
    Object.assign(b, {phase:2, hp:Math.floor(b.maxHp * .29), entranceTimer:0, stagger:4, riteCounter:1});
    g.tick(.05);
    assert.equal(b.phase,3);
    assert.equal(b.stagger,3.95);
    const signature = g.warnings.find(w => w.signature);
    assert(signature, g.biome.id);
    assert(signature.timer > b.stagger + MIN_TELEGRAPH);
    assert(g.anchors.length);
    assert(g.drainEvents().some(e => e.type === 'bossSignature'));
    const hp = b.hp;
    g.damageEnemy(b,2);
    assert.equal(b.hp,hp-3);
    g.damageEnemy(b,hp);
    assert.equal(g.phase,'intermission');
    assert.equal(g.warnings.length,0);
  }
});

test('a two-part signature only grants its long counter window after the second impact', () => {
  for (const stage of [6,15]) {
    const g = arena(stage);
    g.phase = 'boss'; g.createBoss(); g.hazardDirector = null;
    g.player.invincible = 100;
    const b = g.boss;
    Object.assign(b,{phase:3, entranceTimer:0, hp:Math.floor(b.maxHp*.29),attackCooldown:99});
    g.bossAttack();
    const strike = g.warnings[0]; assert(strike.signature);
    g.tick(strike.duration+.01);
    const reply = g.warnings[0]; assert(reply.followedUp && reply.signature);
    assert.equal(b.exposed,0);
    g.tick(reply.duration+.01);
    assert.equal(b.exposed,2);
    assert(b.recovery > g.player.fuse);
    const hp = b.hp; g.damageEnemy(b,2);
    assert.equal(b.hp,hp-4);
  }
});
