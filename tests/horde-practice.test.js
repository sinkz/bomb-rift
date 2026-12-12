import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import { createHordePractice, recordPractice, practiceMenu } from '../src/practice.js';
import { fieldBook } from '../src/field-book.js';
import { offerRank } from '../src/skills.js';
import { draftMarkup } from '../src/draft.js';
import { EN } from '../src/i18n-catalog.js';

const members=fieldBook.filter(e=>e.family===0).map(e=>e.type);
const campaign=()=>new Game({campaignMode:true,random:seededRandom(401)});

test('eight frenzy rehearsals start in their own inhabited biomes and use actual skill ranks',()=>{
  const main=campaign(), worlds=new Set();
  assert.equal(createHordePractice(main,'boss'),null);
  assert.equal(createHordePractice(main,'constructor'),null);
  for (const type of members) {
    const g=createHordePractice(main,type);
    assert.ok(g.practice && g.frenzyPractice===type && !g.expedition);
    assert.equal(g.phase,'upgrade');
    assert.equal(g.cratesLeft,g.grid.flat().filter(t=>t===2).length);
    const cells=new Set([g.player.x+','+g.player.z]);
    for(const e of g.enemies){
      assert.ok(g.biome.enemies.includes(e.type));
      assert.ok(g.walkable(e.x,e.z));
      assert.ok(!cells.has(e.x+','+e.z));
      cells.add(e.x+','+e.z);
    }
    worlds.add(g.biome.id);
    assert.equal(g.enemies[0].type,type);
    assert.deepEqual(g.offers.map(s=>offerRank(g,s)),[1,2,3]);
    assert.match(draftMarkup(g),/Sobreviva aos pulsos/);
    assert.equal(g.reroll(),false);
    const hand=g.offers.map(s=>s.id);
    for(let i=0;i<145;i++)g.tick(1/60);
    assert.equal(g.totalTime,0);
    assert.ok(g.chooseSkill(hand[2]));
    assert.deepEqual(g.masteries,[hand[2]]);
    g.tick(1/60);
    assert.ok(g.openUpgrade());
    assert.equal(g.canReroll,true);
    assert.match(draftMarkup(g),/Sortear novamente/);
    assert.deepEqual(createHordePractice(main,type).offers.map(s=>s.id),hand);
  }
  assert.equal(worlds.size,6);
});

test('a completed exercise awards no stage, life, crest, score or loot and retries have the same formation',()=>{
  const main=campaign();
  main.start(1);
  const before=JSON.stringify(main);
  const g=createHordePractice(main,'oracle');
  const formation=structuredClone(g.enemies);
  g.chooseSkill(g.offers[0].id);
  const events=[];
  for(let i=0;i<1200 && (g.active || g.phase==='upgrade');i++) {
    if(g.phase==='upgrade')g.chooseSkill(g.offers[0].id);
    g.tick(1/60);
    for(const event of g.drainEvents()){
      events.push(event);
      recordPractice(g,event);
    }
  }
  assert.equal(g.phase,'intermission');
  assert.equal(g.result,null);
  assert.equal(g.claimResult(),false);
  assert.equal(g.nextRound(),false);
  assert.equal(g.finale,null);
  assert.ok(g.practiceLog.hits>0);
  assert.ok(events.some(e=>e.type==='enemyMend'));
  const types=events.map(e=>e.type);
  assert.ok(!types.includes('stageCleared'));
  assert.equal(types.filter(t=>t==='rehearsalComplete').length,1);
  const plan=events.find(e=>e.type==='frenzyStart');
  assert.equal(plan.waves,5);
  assert.equal(types.filter(t=>t==='frenzyWave').length,plan.waves);
  assert.match(practiceMenu(g),/Acertos dos pulsos/);
  assert.match(practiceMenu(g),/Voltar ao bestiário/);
  assert.deepEqual(createHordePractice(main,'oracle').enemies,formation);
  assert.equal(JSON.stringify(main),before);
  for(const text of ['Treinar Frenesi','Acertos dos pulsos','Voltar ao bestiário'])assert.ok(EN[text]);
});

test('a loss closes the rehearsal without ever reaching the guardian introduction',()=>{
  const g=createHordePractice(campaign(),'ember');
  g.chooseSkill(g.offers[2].id);
  for(let i=0;i<1200 && g.active;i++) {
    g.tick(1/60);
    g.drainEvents().forEach(event=>recordPractice(g,event));
  }
  assert.equal(g.phase,'dead');
  assert.equal(g.finale,null);
  assert.match(practiceMenu(g),/Último golpe/);
  assert.equal(g.claimResult(),false);
});
