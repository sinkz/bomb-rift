// Play all 72 opening hands with only movement and dash, without an
// expedition, a sigil or a purchased upgrade. Decisions use visible marks
// and current positions at 10 Hz. This is a smoke test, not the game AI.
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import { createHordePractice, recordPractice } from '../src/practice.js';
import { fieldBook } from '../src/field-book.js';

import { decide } from './frenzy-controls.js';

function run() {
  const campaign=new Game({campaignMode:true,random:seededRandom(701)});
  const results=[];
  for(const row of fieldBook.filter(e=>e.family===0)) {
    for(const difficulty of ['easy','medium','hard']) for(let variant=0;variant<3;variant++) {
      campaign.difficulty=difficulty;
      const g=createHordePractice(campaign,row.type);
      const opening=g.offers[variant].id;
      g.chooseSkill(opening);
      for(let i=0;i<1200;i++) {
        if(g.phase==='upgrade')g.chooseSkill(g.offers[0].id);
        if(!g.active)break;
        if(i%6===0)decide(g);
        g.tick(1/60);
        for(const event of g.drainEvents())recordPractice(g,event);
      }
      results.push({type:row.type,difficulty,opening,hp:g.player.hp,hit:g.practiceLog.hits,perfect:g.practiceLog.perfect,win:g.phase==='intermission'});
    }
    const batch=results.slice(-9);
    console.log(row.type, batch.filter(s=>s.win).length+'/9', 'HP',batch.map(s=>s.hp).join(','),'perfect',batch.map(s=>s.perfect).join(','));
  }
  assert.equal(results.length,72);
  assert.deepEqual(results.filter(row=>!row.win),[]);
  console.log('72/72 cleared across all three difficulties and all three starting choices');
}

if (import.meta.main)run();
