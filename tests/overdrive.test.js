import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import {
  normalizeMeta, rankInfo, nextReward, rewardsReady, claimRankGift, RANK_REWARDS, GEAR,
  buyTalent, branchComplete, sigilRecharge, resetTalents, useSigil, startingStats,
} from '../src/legacy.js';
import { SELOS } from '../src/sigils.js';
import { encounterSignal, encounterCast, stageClock } from '../src/battle-signals.js';
import { FRENZIES, PERFECT_WINDOW } from '../src/frenzy.js';
import { SYNERGIES, skillById } from '../src/skills.js';
import { gearDeltas } from '../src/refuge.js';
import { draftMarkup } from '../src/draft.js';
import { GlobalRanking } from '../src/global-ranking.js';
import { setLocale, t } from '../src/i18n.js';

test('static hosts keep the run local without sending profiles or scores', async () => {
  const ranking = new GlobalRanking(), called = [];
  ranking.request = async path => { called.push(path); return {available:false}; };
  await ranking.init();
  ranking.begin(1);
  const row = {report:{kind:'campaign'}};
  ranking.finish(row);
  await row.global.promise;
  assert.equal(row.global.status,'local');
  assert.deepEqual(called,['config']);
});

test('rank chests are retroactive, sequential and offer exactly one permanent choice', () => {
  const old = normalizeMeta({legacyXp:169,shards:23,scrap:9,power:1,talents:{dash:1}});
  assert.equal(rankInfo(old.legacyXp).level,2);
  assert.equal(rewardsReady(old),true);
  assert.equal(nextReward(old).rank,2);
  const original = structuredClone(old);
  for (const [rank,choice] of [[3,0],[2,2],[2,NaN],[2,'0'],[-1,0]]) {
    assert.equal(claimRankGift(old,rank,choice),false);
    assert.deepEqual(old,original);
  }
  assert(claimRankGift(old,2,1));
  assert.deepEqual([old.shards,old.scrap,old.cores],[23,15,1]);
  assert.equal(rewardsReady(old),false);
  const saved = normalizeMeta(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(saved,old);
  assert.equal(claimRankGift(saved,2,0),false);
  assert.equal(claimRankGift(saved,3,0),false);
  saved.legacyXp++;
  assert(claimRankGift(saved,3,0));
  assert.equal(saved.shards,34);
  assert.equal(saved.talents.dash,1);
  assert.equal(saved.power,1);
});

test('rank 50 exhausts the nine rewards without duplicating payouts after reload', () => {
  const meta = normalizeMeta({legacyXp:1e6,rankGifts:['2',17,5,5,null]});
  assert.deepEqual(meta.rankGifts,[5]);
  for (const {rank} of RANK_REWARDS) {
    if (rank === 5) continue;
    assert.equal(nextReward(meta).rank,rank);
    assert(claimRankGift(meta,rank,0));
  }
  assert.equal(meta.rankGifts.length,9);
  assert(!rewardsReady(meta));
  assert.equal(nextReward(normalizeMeta(meta)),undefined);
  assert(!claimRankGift(meta,50,1));
});

test('one point in each talent reduces only the two matching sigil cooldowns', () => {
  const m = normalizeMeta({legacyXp:170,shards:999,scrap:999,cores:99});
  for(const id of ['power','reach']) assert(buyTalent(m,id));
  assert(useSigil(m,'estouro'));
  assert.equal(startingStats(m).sigilRecharge,12);
  assert(!branchComplete(m,'demolition'));
  assert(!branchComplete(m,'unknown'));
  assert(buyTalent(m,'stock'));
  assert(branchComplete(m,'demolition'));
  for (const seal of SELOS) {
    assert.equal(sigilRecharge(m,seal), seal.ramo==='demolition' ? seal.recarga*8/10 : seal.recarga);
  }
  const game = new Game({meta:m,random:seededRandom(27)});
  assert(game.start()); assert(game.plantBomb()); assert(game.useSigil());
  assert.equal(game.sigilCooldown,9.6);
  assert(resetTalents(m));
  assert.equal(m.sigil,'estouro');
  assert.equal(startingStats(m).sigilRecharge,12);
  assert.equal(game.sigilCooldown,9.6);
});

function encounter(champion = false) {
  const finale = { id:50, phase:2, stagger:0 };
  return { finale, champion:champion ? finale : null, player:{x:1,z:1,dashCooldown:0}, warnings:[],
    stage:{kind:champion ? 'hunt':'duel',name:'Portão'}, biome:{title:'Sentinela'} };
}

test('boss bar and ground seal choose the same imminent damaging mark over a harmless rite', () => {
  const g = encounter();
  const rite = {bossId:50,timer:.1,duration:1,damage:0};
  const hit = {bossId:50,timer:1,duration:2,name:'Investida',damage:10,cells:[{x:1,z:1}]};
  g.warnings.push({bossId:51,timer:.01,duration:2,damage:7},rite,{...hit,timer:2},hit);
  assert.equal(encounterCast(g),hit);
  assert.equal(encounterSignal(g).mode,'cast');
  hit.timer = PERFECT_WINDOW;
  assert.equal(encounterSignal(g).mode,'dodge');
  hit.effect = 'snare';
  assert.equal(encounterSignal(g).mode,'cast');
  delete hit.effect;
  g.player.z = 3;
  assert.equal(encounterSignal(g).mode,'cast');
  g.player.z = 2;
  assert.equal(encounterSignal(g).mode,'dodge');
  g.player.dashCooldown = .1;
  assert.equal(encounterSignal(g).mode,'cast');
  g.player.dashCooldown = 0; hit.perfect = true;
  assert.equal(encounterSignal(g).mode,'cast');
  g.finale.stagger = 1.8;
  const signal = encounterSignal(g);
  assert.equal(signal.mode,'open');
  assert.equal(signal.hint,'+50% de dano');
  assert.equal(signal.cast,hit);
  g.finale.stagger = 0; g.warnings = [rite];
  assert.equal(encounterSignal(g).mode,'rite');
  g.warnings = []; Object.assign(g.finale,{recovery:.8,exposed:2});
  assert.equal(encounterSignal(g).hint,'+2 de dano');
});

test('stage clock warns before frenzy and switches to the right target afterwards', () => {
  const g = {...encounter(true), elapsed:48, frenzyAt:54};
  assert.equal(stageClock(g).title,'CAMPEÃO EM');
  g.elapsed = 49.1;
  assert.equal(stageClock(g).remaining,5);
  assert.equal(stageClock(g).mode,'alert');
  g.frenzy = {...FRENZIES.ruins,timer:1.2,duration:12};
  assert.equal(stageClock(g).mode,'frenzy');
  assert.equal(stageClock(g).remaining,2);
  assert.equal(stageClock(g).duration,12);
  g.warnings = [{bossId:50,duration:1,timer:.1}];
  assert.equal(encounterCast(g),null);
  g.warnings.push({champion:50,duration:1,timer:.1,cells:[{x:2,z:1}],name:'Golpe curto'});
  assert.equal(encounterSignal(g).action,'Golpe curto');
  g.finale = null; g.frenzy = null; g.frenzyPlayed = true; g.stage.kind='chase';
  assert.equal(encounterSignal(g),null);
  assert.equal(stageClock(g).title,'GUARDIÃO EM');
  g.phase = 'transition'; g.transition = { kind:'flee' };
  assert.equal(stageClock(g).detail,'Guardião em fuga');
  assert.equal(stageClock(g).mode,'cinematic');
  g.phase = 'intermission';
  assert.equal(stageClock(g).mode,'cinematic');
  assert.equal(stageClock(g).detail,'Fase concluída');
});

test('loadout comparison includes lost bonuses and does not purchase or equip anything', () => {
  const m = normalizeMeta({ gear:['azure-core'], loadout:{core:'azure-core'} });
  const snapshot = structuredClone(m);
  const compare = id => Object.fromEntries(gearDeltas(m, GEAR.find(item => item.id === id)).map(d => [d.stat,d.tone]));
  assert.deepEqual(compare('azure-core'), {});
  assert.deepEqual(compare('twin-core'), {damage:'loss',range:'gain',capacity:'gain',fuse:'neutral'});
  assert.deepEqual(compare('wind-boots'), {step:'gain',dashMax:'gain'});
  assert.deepEqual(m,snapshot);
});

test('skill draft shows the free draw, partner effect, oath and consumable alternative', () => {
  const game = new Game({random:seededRandom(44)});
  assert(game.start());
  game.phase = 'upgrade'; game.level = 2;
  game.offers = ['range','capacity','heal'].map(skillById);
  assert.match(draftMarkup(game),/Grátis/);
  game.stats.choices = 1; game.skillLevels.power = 1;
  const markup = draftMarkup(game);
  assert.match(markup,/A quem você jura/);
  assert.match(markup,/Combina com/);
  assert.match(markup,/Sol distante/);
  assert.match(markup,/SEM JURAMENTO/);
});

test('frenzies, all eight pairs and timing prompts have stable English text', () => {
  setLocale('en');
  try {
    for (const s of [...Object.values(FRENZIES),...SYNERGIES]) {
      for (const value of [s.name,s.desc].filter(Boolean)) {
        assert.notEqual(t(value),value);
        assert.equal(t(t(value)),t(value));
      }
    }
    assert.equal(t('Frenesi em 3s'),'Frenzy in 3s');
    assert.equal(t('Pulso 2 / 5'),'Pulse 2 / 5');
    assert.equal(t('Baú de ranque 25'),'Rank 25 chest');
    assert.equal(t('Esquive agora'),'Dash now');
    assert.equal(t('AGORA!'),'NOW!');
    assert.equal(t('1 VIDA'),'1 LIFE');
    assert.equal(t('2 VIDAS'),'2 LIVES');
    assert.equal(t('Ranque 3'),'Rank 3');
    assert.equal(t('ROMPE O JURAMENTO'),'BREAKS THE OATH');
  } finally { setLocale('pt-BR'); }
});
