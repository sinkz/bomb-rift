import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, SKILLS, seededRandom } from '../src/game.js';
import { SYNERGIES, synergyFor, skillById, oathEffect, masteryProgress } from '../src/skills.js';
import { skillPreview } from '../src/skill-art.js';
import { captureRun, scoreReport } from '../shared/scoring.js';
import { validateRun } from '../server/validation.js';

function arena(seed = 24) {
  const g = new Game({ random:seededRandom(seed) });
  g.start(); g.enemies = []; g.pickups = []; g.spawnClock = Infinity;
  for (let z = 1; z < g.height - 1; z++) g.grid[z].fill(0, 1, g.width - 1);
  Object.assign(g.player, { x:4, z:4, invincible:0, facing:[1,0] });
  g.drainEvents(); return g;
}
function pick(g, ...ids) {
  for (const id of ids) {
    assert(g.openUpgrade());
    g.offers = [skillById(id)];
    assert(g.chooseSkill(id));
  }
}
function target(g, x, z, hp = 25) {
  const enemy = { id:g.nextId++, type:'slime', x, z, hp, maxHp:hp, cooldown:999 };
  g.enemies.push(enemy); return enemy;
}

test('each card previews one unique partner, activates once and resets with the stage', () => {
  assert.deepEqual(SYNERGIES.flatMap(s => s.skills).sort(), SKILLS.map(s => s.id).sort());
  for (const pair of SYNERGIES) for (const id of pair.skills) {
    const other = pair.skills.find(key => key !== id), g = arena();
    g.player.hp = 20;
    assert.equal(synergyFor(g,id), null);
    pick(g, other);
    assert.equal(synergyFor(g,id), pair);
    pick(g, id, id);
    assert.deepEqual(g.synergies, [pair.id]);
    assert.equal(synergyFor(g,id), null);
    const events = g.drainEvents().filter(e => e.type === 'synergy');
    assert.equal(events.length, 1);
    assert.equal(events[0].name, pair.name);
    assert.equal(events[0].desc, pair.desc);
    g.start();
    assert.deepEqual(g.synergies, []);
  }
});

test('opening hand has damage and an emergency answer, then offers a partner without dropping the oath', () => {
  for (let seed = 0; seed < 100; seed++) {
    const g = arena(seed);
    g.player.hp = 15;
    g.openUpgrade();
    assert(g.offers.some(s => ['power','range','chain','afterglow','shrapnel','fuse','capacity'].includes(s.id)));
    assert(g.offers.some(s => ['ward','heal','health'].includes(s.id)));
    assert(g.chooseSkill(g.offers[0].id));
    g.openUpgrade();
    assert(g.offers.some(s => synergyFor(g,s.id)));
    assert(g.chooseSkill(g.offers[0].id));
    assert(g.oath);
    g.openUpgrade();
    assert.equal(g.offers[0].id, g.oath);
    assert.equal(new Set(g.offers.map(o => o.id)).size, 3);
  }
});

test('oath previews show the actual threshold, the cost of a different pick, and effective healing', () => {
  const g = arena();
  g.player.hp = 94; pick(g, 'chain');
  g.openUpgrade();
  assert.equal(oathEffect(g,'chain'),'swear');
  assert.match(masteryProgress(g,'chain'), /2\/4/);
  assert.match(masteryProgress(g,'power'), /1\/4/);
  assert.equal(oathEffect(g,'heal'),'skip');
  assert.match(masteryProgress(g,'heal'), /SEM JURAMENTO/);
  assert.match(skillPreview(g,'heal'), /<strong>100<\/strong>/);
  assert(g.chooseSkill('chain'));
  assert.match(masteryProgress(g,'chain'), /2\/4/);
  g.openUpgrade();
  assert.equal(oathEffect(g,'chain'),'keep');
  assert.equal(oathEffect(g,'heal'),'break');
  assert.match(masteryProgress(g,'power'), /ROMPE O JURAMENTO/);
  assert.match(masteryProgress(g,'heal'), /ROMPE O JURAMENTO/);
  g.offers = [skillById('heal')]; g.chooseSkill('heal');
  g.openUpgrade();
  assert.equal(oathEffect(g,'chain'),null);
  assert.match(masteryProgress(g,'chain'), /3\/5/);
  assert(!masteryProgress(g,'power').includes('ROMPE'));
});

test('level two earns a free redraw, only the oath persists, and exhausted hands cost nothing', () => {
  const g = arena();
  g.addPickup(4,4,'crystal',12); g.tick(.01);
  assert.equal(g.level, 2); assert.equal(g.rerollCost, 0);
  const first = g.offers;
  assert(g.reroll()); assert.equal(g.crystals,12); assert.equal(g.rerollCost,6);
  assert(g.offers.every(card => !first.includes(card)));
  assert(g.chooseSkill(g.offers[0].id));
  pick(g,'power');
  g.openUpgrade();
  const second = g.offers;
  assert(g.reroll()); assert.equal(g.crystals,6); assert.equal(g.offers[0].id,'power');
  assert(g.offers.slice(1).every(card => !second.includes(card)));
  assert.equal(g.stats.choices,2);
  for (const skill of SKILLS) if (skill.mastery) g.skillLevels[skill.id] = 5;
  g.rollOffers(); assert.deepEqual(g.offers.map(s => s.id), ['heal']);
  assert(!g.canReroll); assert(!g.reroll()); assert.equal(g.crystals,6);
});

test('long shots reward distance and only chained detonations gain the cascade bonus', () => {
  const g = arena();
  pick(g, 'power','range','capacity','fuse');
  const close = target(g,4,5), far = target(g,4,7), chain = target(g,6,5);
  g.plantBomb(); g.player.x += 2; g.plantBomb();
  g.player.z += 6; g.explode(g.bombs[0]);
  assert.equal(close.hp,22); assert.equal(far.hp,20); assert.equal(chain.hp,19);
  assert.equal(g.stats.chainExplosions,1);
});

test('comet refunds once per dash while wind petals only hit landing diagonals', () => {
  const g = arena();
  pick(g,'dash','afterglow','speed','shrapnel');
  const first = target(g,5,4), second = target(g,7,4), petal = target(g,8,5), safe = target(g,7,5);
  assert(g.dash());
  assert.equal(first.hp,22); assert.equal(second.hp,22); assert.equal(petal.hp,22); assert.equal(safe.hp,25);
  assert.equal(g.player.dashCooldown,g.player.dashMax-1);
});

test('shield conversion, low-health drain and crystal cooldown refunds stay bounded', () => {
  const g = arena();
  pick(g,'ward','health','vampire','heal','magnet','alchemy');
  g.player.hp = 30; g.hurt(1000); assert.equal(g.player.hp,45);
  g.damageEnemy(target(g,8,4),100); assert.equal(g.player.hp,52);
  g.player.hp = 80; g.damageEnemy(target(g,8,4),100); assert.equal(g.player.hp,82);
  g.player.dashCooldown = .2; g.sigilCooldown = 2;
  g.addPickup(4,4,'crystal',3); g.collect();
  assert.equal(g.player.dashCooldown,0); assert.equal(g.sigilCooldown,1.5);
});

test('polar lightning freezes the secondary target, and sworn chain, frost and comet work at four', () => {
  const g = arena();
  g.equipRelic('frost');
  assert.equal(skillPreview(g,'frost').match(/2[,.]5/g)?.length,2);
  pick(g, 'chain','chain','chain');
  assert.match(skillPreview(g,'chain'), /<strong>5<\/strong>/);
  pick(g, 'chain','frost');
  for (let i = 0; i < 6; i++) target(g, 4+i,4);
  g.applyFlame({cells:[{x:4,z:4}],friendly:true,damage:2,hit:new Set()});
  assert.equal(g.enemies[0].hp,23);
  assert(g.enemies.slice(1).every(e => e.hp === 19 && e.frozen === 1));
  const f = arena(); pick(f, ...Array(4).fill('frost'));
  const chilled = target(f,4,5); f.damageEnemy(chilled,1);
  assert.equal(chilled.frozen,2);
  const a = arena(); pick(a, ...Array(3).fill('afterglow'));
  assert.match(skillPreview(a,'afterglow'), /<strong>8<\/strong>/);
  pick(a,'afterglow');
  const side = target(a,7,5); a.dash();
  assert.equal(side.hp,17);
});

test('the server accepts one completed oath at four, rejects invented early masteries, and keeps classic scores', () => {
  const g = arena();
  pick(g, ...Array(4).fill('power'));
  g.die();
  const run = captureRun(g), now = Date.now(), session = { stage:1, started_at:now-10000, expires_at:now+10000 };
  const check = report => validateRun(report, session, now);
  assert.equal(run.oath, 'power');
  assert.equal(check(run).oath,'power');
  assert.equal(scoreReport(run).total, scoreReport(check(run)).total);
  assert.throws(() => check({...run, oath:undefined}), /invalid_build/);
  assert.throws(() => check({...run, oath:'range'}), /invalid_build/);
  assert.throws(() => check({...run, skills:{power:4,range:4}, metrics:{...run.metrics, choices:8}, masteries:['power','range']}), /invalid_build/);
  const old = {...run, skills:{power:5}, metrics:{...run.metrics, choices:5}};
  delete old.oath; assert.deepEqual(check(old), old);
});
