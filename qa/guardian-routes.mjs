// Optional terrain stress test. Skip the horde clock and exercise the actual
// level generator, collision rules, boss decisions and damage for up to 48 s.
// Four movement policies deliberately avoid attacking. See practice.mjs for
// the separate win conditions, and scripts/encounters/verify.py for real keys.
import assert from 'node:assert/strict';
import { CAMPAIGN_LENGTH } from '../src/campaign.js';
import { Game, seededRandom, ROUND_SECONDS } from '../src/game.js';

const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const directions=[[0,1],[0,-1],[1,0],[-1,0]];
const policies=['close','retreat','bait','alternate'];
const difficulties=['easy','medium','hard'];

function plan(g,p,b,run) {
  const key=(x,z)=>x+z*g.width;
  const queue=[[p.x,p.z,null,0]], seen=new Set([key(p.x,p.z)]);
  let best=Infinity, move;
  for (const [x,z,first,depth] of queue) {
    if (depth>=17) break;
    for (const [dx,dz] of directions) {
      const nx=x+dx,nz=z+dz;
      if (!g.walkable(nx,nz) || seen.has(key(nx,nz)) || g.harmful(nx,nz)) continue;
      seen.add(key(nx,nz));
      const cell={x:nx,z:nz};
      if (g.enemies.some(a=>!distance(a,cell))) continue;
      const r=distance(cell,b), step=first||[dx,dz];
      let score=(run ? -r : Math.abs(2-r))+(depth+1)*.72;
      if (g.warnings.some(w=>w.timer<.9 && w.cells.some(a=>!distance(a,cell)))) score+=9;
      if (score<best) { best=score; move=step; }
      if (depth<4 || !run && r>2) queue.push([nx,nz,step,depth+1]);
    }
  }
  return move;
}

function decide(g,policy,tick) {
  const p=g.player, b=g.boss, d=distance(p,b);
  const cast=g.warnings.find(w=>w.bossId===b.id);
  const run=policy==='retreat' || policy==='bait' && !!cast?.strike ||
    policy==='alternate' && Math.sin(tick*.0042)>0;
  if (!run && d<=2 && !(cast?.cells.some(x=>!distance(p,x)) && cast.timer<.42)) return;
  const direction=plan(g,p,b,run);
  if (!direction) return;
  if (run && p.dashCooldown<=0 && d<=5) {
    p.facing=direction;
    g.dash();
  } else g.move(...direction);
}

function simulate(stage,seed,difficulty,policy) {
  const context=[stage,seed,difficulty,policy].join('/');
  const g=new Game({random:seededRandom(seed),meta:{unlockedStage:CAMPAIGN_LENGTH}});
  g.difficulty=difficulty;
  assert(g.start(stage),context);
  g.elapsed=ROUND_SECONDS-1/60;
  const result={encounters:0,leaps:0,hits:0,pillars:0};
  let warned=0;
  for (let tick=0;tick<60*48;tick++) {
    if (g.phase==='dead' || g.phase==='intermission') break;
    if (g.phase==='upgrade') g.chooseSkill(g.offers[0].id);
    if (g.boss && g.active && g.player.moveCooldown<=0 && tick%5===0) decide(g,policy,tick);
    g.tick(1/60);
    if (g.boss && g.active) {
      assert(!g.isVoid(g.boss.x,g.boss.z),'Invalid boss position '+context);
      for (const w of g.warnings) {
        if (!w.bossId) continue;
        assert(!w.cracks?.some(c=>g.isVoid(c.x,c.z) || g.cacheCell && !distance(g.cacheCell,c)),
          'Protected tile marked for destruction '+context);
        if (w.pursuit) assert(w.landing && w.slam?.jump,'No jump destination '+context);
      }
    }
    for (const e of g.drainEvents()) {
      if (e.type==='boss') result.encounters++;
      if (e.type==='warning' && e.pursuit) result.leaps++;
      if (e.type==='warning' && e.strike) warned++;
      if (e.type==='instrumentHit') assert(++result.hits<=warned,'Unannounced strike '+context);
      if (e.type==='barriersBroken') result.pillars+=e.cells.filter(c=>c.tile===1).length;
    }
  }
  assert.equal(result.encounters,1,context);
  return result;
}

const rows=[];
for (let stage=2;stage<=CAMPAIGN_LENGTH;stage++) {
  if (stage%3===1) continue;
  const row={stage,encounters:0,leaps:0,hits:0,pillars:0};
  for (const policy of policies) for (const difficulty of difficulties) for (let seed=2;seed<=5;seed++) {
    const run=simulate(stage,seed+999*stage,difficulty,policy);
    for (const key of Object.keys(run)) row[key]+=run[key];
  }
  for (const key of ['leaps','hits','pillars']) assert(row[key]>0,'Missing '+key+' on stage '+stage);
  rows.push(row);
}
console.table(rows);
console.log(rows.reduce((totals,row)=>{
  for (const key of ['encounters','leaps','hits','pillars']) totals[key]=(totals[key]||0)+row[key];
  return totals;
},{}));
