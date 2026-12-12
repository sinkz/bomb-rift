// Optional reachability smoke test. Use the standard practice kit, no retries,
// no damage injection, no edits to player stats or the game clock. Decisions
// see the live board, so this measures routes, not a human's reaction time.
import assert from 'node:assert/strict';
import { CAMPAIGN_LENGTH } from '../src/campaign.js';
import { Game } from '../src/game.js';
import { perfectTiming } from '../src/frenzy.js';
import { leapCounter } from '../src/impact-moves.js';
import { createPractice, recordPractice } from '../src/practice.js';

const key = c => c.x + ',' + c.z;
const same = (a,b) => a.x===b.x && a.z===b.z;
const distance = (a,b) => Math.abs(a.x-b.x) + Math.abs(a.z-b.z);
const next = (p,[dx,dz]) => ({x:p.x+dx,z:p.z+dz});
const moves = [[-1,0],[0,-1],[1,0],[0,1]];

function inRange(g,from,to) {
  const d=distance(from,to);
  if (d > g.player.range || (to.x!==from.x && to.z!==from.z)) return false;
  const dx=Math.sign(to.x-from.x), dz=Math.sign(to.z-from.z);
  for (let i=1;i<d;i++) if (g.tile(from.x+dx*i,from.z+dz*i)) return false;
  return true;
}

function options(g,targets,when,step) {
  const p=g.player;
  const queue=[{x:p.x,z:p.z,d:0,risk:0}], seen=new Set([key(p)]);
  for (const c of queue) {
    if (c.d>=7) continue;
    for (const dir of moves) {
      const q=next(c,dir);
      if (!g.walkable(q.x,q.z) || seen.has(key(q))) continue;
      seen.add(key(q));
      let risk=c.risk;
      if (c.d && when(c)<step*c.d+.12 && when(c)>step*(c.d-1)-.05) risk+=18;
      if (g.harmful(c.x,c.z)) risk+=5;
      if (targets.some(e=>e.hp>0 && same(q,e))) risk+=6;
      queue.push({...q,d:c.d+1,dir:c.dir || dir,risk});
    }
  }
  return queue;
}

function decide(g) {
  if (g.phase==='upgrade') {
    const pref=['power','ward','frost','capacity','range','speed'];
    const offer=pref.map(id=>g.offers.find(o=>o.id===id)).find(Boolean) || g.offers[0];
    g.chooseSkill(offer.id);
    return;
  }
  const p=g.player,b=g.finale;
  if (!g.active || !b) return;
  const targets=[b,...g.anchors,...g.enemies.filter(e=>e!==b)];
  const marks=g.warnings.filter(w=>w.damage!==0);
  const jump=marks.find(w=>w.slam?.jump);
  const signal=leapCounter(g,jump);
  const canPlant=()=>g.bombs.length<p.capacity && !g.bombs.some(v=>same(v,p));
  const early=g.dangerMap().get(key(p)) ?? Infinity;
  const attack=targets.some(e=>inRange(g,p,e)) && (early>.78 || p.ward || p.invincible>.23);
  if (canPlant() && (signal==='ready' || (signal!=='wait' && attack))) g.plantBomb();

  const danger=g.dangerMap();
  const when=c=>danger.get(key(c)) ?? Infinity;
  for (const w of marks) {
    if (leapCounter(g,w)==='armed') continue;
    for (const c of w.cells) danger.set(key(c),Math.min(when(c),w.timer));
  }
  if (!p.dashCooldown) {
    const path=[p];
    for (let i=0;i<3;i++) {
      const c=next(path.at(-1),p.facing);
      if (!g.walkable(c.x,c.z)) break;
      path.push(c);
    }
    const perfect=marks.some(w=>perfectTiming(w) && path.some(c=>w.cells.some(m=>same(m,c))));
    const contact=targets.some(e=>same(p,e) && p.invincible<.15);
    if (path.length>1 && (perfect || when(p)<.26 || p.slow>.4 || contact)) g.dash();
  }
  if (p.moveCooldown>0) return;
  // Prefer short, clear paths into blast range. A live landing target is
  // worth a detour only if we can actually reach it before the jump ends.
  const step=p.step*(p.slow?1.6:1);
  const armed=canPlant(), trap=armed && signal==='away';
  const cells=options(g,targets,when,step);
  for (const c of cells) {
    const t=when(c);
    let score=-c.d*1.16-c.risk-distance(c,b)*1.17;
    if (Number.isFinite(t)) score-=t<.74?85:t<1.38?37:17;
    if (g.harmful(c.x,c.z)) score-=120;
    if (targets.some(e=>same(e,c))) score-=36;
    if (inRange(g,c,b)) score+=armed?12:1.8;
    if (distance(c,b)<=1) score-=b.castTimer || b.stagger?1:5;
    if (g.anchors.some(a=>inRange(g,c,a))) score+=armed?4:1;
    for (const e of g.enemies) if (e!==b) {
      if (distance(e,c)<2) score-=5;
      if (inRange(g,c,e) && armed) score+=1.5;
    }
    if (trap && same(c,jump.landing) && c.d*step+.12<jump.timer) score+=62;
    if (g.pickups.some(i=>same(i,c))) score+=.8;
    c.score=score;
  }
  const chosen=cells.sort((a,b)=>b.score-a.score)[0];
  if (chosen.dir) g.move(...chosen.dir);
}

const solos=process.argv.includes('--solo');
const strikes=process.argv.includes('--strike');
const echoes=process.argv.includes('--echo');
assert([solos,strikes,echoes].filter(Boolean).length<2,'Pick one drill');
function trial(stage) {
  const g=createPractice(new Game({campaignMode:true}),stage,solos,strikes,echoes);
  let ticks=0,songs=0,waves=0,returns=0,swings=0,leaps=0,replies=0;
  while (ticks<60*144 && g.phase!=='dead' && g.phase!=='intermission') {
    if (ticks%6===0) decide(g);
    g.tick(1/60);
    ticks++;
    for (const e of g.drainEvents()) {
      recordPractice(g,e);
      if (e.type==='soloStart') songs++;
      if (e.type==='instrumentHit') swings++;
      if (e.type==='warning'&&e.response) replies++;
      if (e.type==='warning'&&e.pursuit) leaps++;
      if (e.type==='soloImpact') { waves++; if(e.reflected) returns++; }
    }
    assert.equal(g.tile(g.player.x,g.player.z),0,'Player trapped in stage '+stage);
  }
  const {counters,perfect}=g.practiceLog;
  return {stage,win:g.phase==='intermission',seconds:+(ticks/60).toFixed(1),hp:g.player.hp,
    bombs:g.stats.bombsPlaced,dashes:g.stats.dashes,counters,perfect,damage:g.stats.damageTaken,songs,waves,returns,swings,leaps,replies};
}

const results=Array.from({length:CAMPAIGN_LENGTH},(_,i)=>i+1)
  .filter(stage=>echoes ? stage%3===1 : strikes ? stage%3===2 : !solos || stage%3!==1).map(trial);
console.table(results);
assert(results.every(r=>r.win), 'Inspect the failed practice encounters above');
assert(results.some(r=>r.perfect>0));
if (solos) assert(results.every(r=>r.songs>0) && results.some(r=>r.waves>0));
else if(strikes) assert(results.every(r=>r.swings>0));
else if(echoes) assert(results.every(r=>r.replies+r.counters>0));
else assert(results.some(r=>r.counters>0));
