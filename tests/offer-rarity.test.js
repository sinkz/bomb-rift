import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import { draftSkills, offerRank, skillById } from '../src/skills.js';
import { draftMarkup } from '../src/draft.js';
import { skillArt } from '../src/skill-art.js';
import { setLocale, t } from '../src/i18n.js';

function run() {
  const g = new Game({random:seededRandom(31415)});
  assert(g.start());
  g.phase = 'upgrade';
  return g;
}

test('the first guaranteed attack slot weights new cards 8:6:3 with one draw per slot', () => {
  const g = run();
  // Sweep every equally sized interval of the first draw. Four common,
  // two rare and one epic attack together weigh 47.
  const counts = {};
  for (let k = 0; k < 47; k++) {
    let calls = 0;
    g.random = () => (++calls === 1 ? (k + .5) / 47 : .5);
    const hand = draftSkills(g);
    assert.equal(calls, 3);
    assert.equal(new Set(hand).size, 3);
    const id = hand[0].id;
    counts[id] = (counts[id] || 0) + 1;
  }
  assert.deepEqual(counts, {power:8,range:8,capacity:8,fuse:8,chain:6,afterglow:6,shrapnel:3});
});

test('a discovery never displaces a sworn upgrade, rescue or pair', () => {
  const g = run();
  g.stats.choices = 2;
  g.oath = 'shrapnel';
  g.skillLevels.shrapnel = 2;
  g.player.hp = 1;
  for (let i = 0; i < 150; i++) {
    const hand = draftSkills(g);
    assert.equal(hand[0].id, 'shrapnel');
    assert(['health','heal','ward'].includes(hand[1].id));
    assert.equal(hand[2].id, 'speed');
  }
});

test('legendary means this selection awakens, including sworn and broken oaths', () => {
  const g = run(), rank = id => offerRank(g, skillById(id));
  g.stats.choices = 5; g.oath = 'shrapnel';
  g.skillLevels = {shrapnel:3, power:4, heal:4};
  assert.equal(rank('shrapnel'), 3);
  assert.equal(rank('power'), 3);
  assert.equal(rank('heal'), 0);
  assert.equal(rank('frost'), 1);
  g.oathBroken = true;
  assert.equal(rank('shrapnel'), 2);
  g.skillLevels.shrapnel++;
  assert.equal(rank('shrapnel'), 3);
  g.offers = [skillById('shrapnel')];
  assert(g.chooseSkill('shrapnel'));
  assert(g.masteries.includes('shrapnel'));
  assert(!draftSkills(g).some(s => s.id === 'shrapnel'));
});

test('reveals are accessible, deterministic and use dedicated skill art', () => {
  const g = run();
  g.skillLevels.power = 4;
  g.offers = ['chain','vampire','power'].map(skillById);
  g.random = () => assert.fail('rendering a new hand cannot advance the run RNG');
  const html = draftMarkup(g);
  assert.equal(draftMarkup(g), html);
  for (const [i, rarity] of ['rare','epic','legendary'].entries()) {
    assert(html.includes('data-rarity="' + rarity + '"'));
    assert(html.includes('aria-keyshortcuts="' + (i + 1) + '"'));
  }
  for (const id of ['chain','frost','ward','afterglow','vampire','shrapnel']) {
    assert(skillArt(id).includes('data-pixel-art="skill-' + id + '"'));
  }
  assert.equal(html.match(/class="draft-burst" aria-hidden="true"/g).length, 3);
  setLocale('en');
  try {
    assert.deepEqual(['COMUM','RARA','ÉPICA','LENDÁRIA'].map(s=>t(s)), ['COMMON','RARE','EPIC','LEGENDARY']);
  } finally { setLocale('pt'); }
});
