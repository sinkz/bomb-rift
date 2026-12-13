// Headless control test. From the opening bell onward the pilot may only
// walk, place a bomb, dash and wait. No HP edits, damage injection or timeskips.
// Run with node qa/song-balance.mjs [number of trials per configuration].
import { Game, seededRandom } from '../src/game.js';
import { ZeroGame } from '../src/story/zero-game.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

import { pilot } from './song-pilot.js';

export const builds={
  legacy:{},
  mobility:{speed:5,dash:4,afterglow:5},
  utility:{vampire:5,magnet:4,alchemy:3},
  artillery:{power:4,range:5,shrapnel:4},
  shield:{health:3,frost:5,ward:3},
};
export function play(build,voice,encore=false,seed=1,delay=12,uncertainty=.15,defeats=0) {
  const rnd=seededRandom(72134+seed);
  const g=new ZeroGame(new Game(),{state:{build,voice,retries:{normal:{streak:defeats}}}},encore);
  let checks=0,perfect=0;
  for(let frame=0;frame<60*180 && g.active;frame++) {
    if(frame>=checks) {
      checks+=delay+Math.floor(6*rnd());
      pilot(g,rnd,uncertainty);
    }
    g.tick(1/60);
    for (const event of g.drainEvents()) if(event.type==='perfectDash')perfect++;
  }
  return {won:!!g.result?.victory,life:g.player.hp,seconds:Math.round(g.totalTime),perfect,left:g.boss?.hp||0,
    source:g.fatalSource,bombs:g.stats.bombsPlaced,hits:g.stats.hitsTaken};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const trials=Number(process.argv[2]||6);
  for(const [label,build] of Object.entries(builds))for(const voice of ['spark','lume'])for(const encore of [false,true]){
    const results=Array.from({length:trials},(_,i)=>play(build,voice,encore,i));
    const avg=field=>Math.round(results.reduce((s,n)=>s+n[field],0)/results.length);
    console.log(label, voice, encore?'encore':'normal',results.filter(r=>r.won).length+'/'+trials,
      'duration',avg('seconds'),'perfect',avg('perfect'),'bombs',avg('bombs'),'hits',avg('hits'),'hp',avg('life'),'left',avg('left'));
  }
}
