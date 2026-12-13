import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, SKILLS } from '../src/game.js';
import { castZero, echoesFor, ZeroGame } from '../src/story/zero-game.js';
import { BEAT, SongScore, mirrorStrike } from '../src/story/score.js';
import { SOLOS } from '../src/solo-score.js';
import { play, builds } from '../qa/song-balance.mjs';
import { getLocale, setLocale } from '../src/i18n.js';
import { safeHouses } from '../src/boss-mechanics.js';
import { acionarSelo } from '../src/sigils.js';

const fight=(build={},voice='spark',hard=false)=>new ZeroGame(new Game(),{state:{build,voice}},hard);
const cell=({x,z})=>[x,z];
const same=(a,b)=>a.x===b.x && a.z===b.z;
function advance(g,seconds){
  for(let f=0;f<Math.ceil(seconds*60) && g.active;f++)g.tick(1/60);
}
test('each permanent skill has an instrument and a fair readable echo even on the last bar of the encore',()=>{
  for(const {id,max} of SKILLS) {
    if(id==='heal')continue;
    const g=fight({[id]:999},'spark',true);
    assert.equal(g.skillLevels[id],max,id);
    assert.equal(g.imprints.length,1);
    const family=g.imprints[0].family;
    assert.ok(family>=0 && family<6,id);
    g.boss.phase=3;
    g.player.slow=2;
    for (const [x,z] of [[1,1],[7,9],[10,8],[13,11],[7,6]]) {
      Object.assign(g.player,{x,z});
      g.warnings=[];
      g.boss.attackIndex=1;
      const mark=castZero(g);
      assert.equal(mark.mirrorSkill,id);
      assert.equal(mark.motif,family);
      assert.ok(mark.duration>1 && mark.cells.length);
      assert.ok(mark.cells.every(c=>g.tile(c.x,c.z)===0));
      assert.ok(safeHouses(g,mark.cells,mark.duration).length>0,id+' '+[x,z]);
    }
  }
  assert.equal(echoesFor({unknown:2,heal:4}).length,3);
  assert.equal(echoesFor({health:5,ward:2,range:2,dash:5}).length,3);
});
test('six original instruments cycle alongside the three imprinted skills',()=>{
  const g=fight({health:3,power:2,shrapnel:1});
  const riffs=[],copies=[];
  for(let i=0;i<9;i++){
    g.warnings.length=0;
    const w=castZero(g);
    if(w.mirrorSkill)copies.push(w.mirrorSkill);
    else riffs.push(w.motif);
  }
  assert.deepEqual(copies,['health','power','shrapnel']);
  assert.deepEqual(riffs,[0,1,2,3,4,5]);
});
test('both imprints mirror the grid, aim stays put when the player moves and a jump lands nearby',()=>{
  const g=fight();
  g.player.x=2;g.player.z=10;
  assert.ok(g.plantBomb());
  g.boss.phase=2;
  const w=castZero(g);
  assert.deepEqual(cell(w.mirror),[12,2]);
  assert.ok(w.jumpTarget);
  assert.ok(!same(w.jumpTarget,g.player));
  const warnings=structuredClone(w.cells);
  g.player.moveCooldown=0;
  g.player.facing=[1,0];
  assert.ok(g.dash());
  assert.deepEqual(w.cells,warnings);
  advance(g,w.duration+.02);
  assert.ok(same(g.boss,w.jumpTarget));
  assert.ok(g.drainEvents().some(e=>e.type==='mirrorLand'));
  const echo=castZero(g);
  assert.deepEqual(cell(echo.mirror),[g.width-1-g.player.x,g.height-1-g.player.z]);
});
test('arena collapse and breaks stay outside the player tile and never enable an off-grid mark',()=>{
  const g=fight();
  const p=g.player;
  g.boss.hp=Math.floor(.64*g.boss.maxHp);
  advance(g,1.53);
  const first=g.fallen.size;
  assert.equal(g.boss.phase,2);
  assert.ok(first>0);
  assert.equal(g.tile(p.x,p.z),0);
  g.boss.hp=Math.floor(.3*g.boss.maxHp);
  advance(g,1.53);
  assert.equal(g.boss.phase,3);
  assert.ok(g.fallen.size>first);
  assert.ok(g.warnings.flatMap(w=>w.cells).every(c=>!g.isVoid(c.x,c.z)));
  assert.equal(g.tile(p.x,p.z),0);
  const after=fight();
  after.player.x=3;after.player.z=5;
  const mark=castZero(after);
  assert.ok(mark.cracks.some(c=>c.x===3 && c.z===4));
  advance(after,mark.duration+.02);
  assert.equal(after.tile(3,4),0);
});
test('Brasa fria removes the actual danger and is only consumed when successful',()=>{
  const g=fight();
  g.sigil='brasa-fria';
  assert.equal(acionarSelo(g),null);
  const w=castZero(g);
  assert.ok(w.cells.some(c=>same(c,g.player)));
  const before=w.cells.length;
  assert.equal(acionarSelo(g).id,'brasa-fria');
  assert.ok(w.cells.length>0 && w.cells.length<before);
  assert.equal(w.cells.some(c=>same(c,g.player)),false);
  assert.ok(g.sigilCooldown>0);
  g.player.invincible=0;
  advance(g,w.duration+.03);
  assert.equal(g.player.hp,g.player.maxHp);
});
test('a perfect dodge returns a note, restores a shield and lights the counter window',()=>{
  for (const voice of ['lume','spark']) {
    const g=fight({},voice);
    const w=castZero(g),before=g.boss.hp;
    g.player.ward=0;
    advance(g,w.duration-.29);
    assert.ok(g.dash());
    assert.ok(w.perfect);
    assert.equal(g.player.dashCooldown,0);
    assert.equal(g.player.ward,1);
    advance(g,.35);
    assert.ok(g.boss.recovery>0);
    assert.equal(g.boss.hp,before-(voice==='lume'?3:6));
    assert.ok(g.drainEvents().some(e=>e.type==='echoReturn'));
  }
});
test('Lume restores one shield after sixteen beats, the paused clock cannot progress',()=>{
  const g=fight({},'lume');
  g.player.ward=0;
  g.player.invincible=60;
  advance(g,BEAT*16-.1);
  assert.equal(g.player.ward,0);
  const t=g.totalTime;
  g.pause();
  assert.equal(g.arrangement.mode,'hold');
  for (let i=0;i<180;i++)g.tick(1/60);
  assert.equal(g.totalTime,t);
  g.pause();advance(g,.12);
  assert.equal(g.player.ward,1);
  assert.equal(g.nextWard,32);
});
test('live locale changes update the arena, Zero and a locked warning',()=>{
  const saved=getLocale();
  try {
    setLocale('pt-BR');
    const g=fight();
    const w=castZero(g);
    assert.equal(w.name,'Dobre dos sinos');
    setLocale('en');
    g.localize();
    assert.equal(g.stage.name,'Inverted Refuge');
    assert.equal(g.boss.name,'SPARK ZERO');
    assert.equal(w.name,'Knell');
  } finally {setLocale(saved);}
});
test('combat sync at 15 fps needs one initial lock, then silence during pause',()=>{
  let stops=0;
  const ctx={currentTime:0,createGain:()=>({gain:{setTargetAtTime(){}},connect(){}})};
  const score=new SongScore(ctx,{},{});
  const notes=[];
  score.notes={stop:()=>stops++,play:(name,at,pitch,duration)=>notes.push([name,at,pitch,duration])};
  const g=fight();
  g.player.invincible=90;
  for(let f=0;f<150;f++) {
    ctx.currentTime+=1/15;
    advance(g,1/15);
    score.update(g.arrangement,1);
  }
  assert.ok(Math.abs(g.totalTime-10)<.001);
  assert.equal(stops,1);
  assert.ok(notes.length>100);
  assert.ok(notes.every(([,t,p,d])=>t>=0 && Number.isFinite(p) && d>0));
  g.pause();score.update(g.arrangement,1);
  assert.equal(stops,2);
  assert.equal(score.current,null);
});
test('all six sampled impacts follow the chord of the measure within half an octave',()=>{
  const roots=[2,10,5,0,2,10,7,9];
  for(let i=0;i<6;i++) for(let bar=0;bar<24;bar++){
    const {world,semitones}=mirrorStrike(i,(bar*4+.1)*BEAT);
    assert.ok(Math.abs(semitones)<=6);
    assert.equal((SOLOS[world].key+semitones)%12,roots[bar%8]);
  }
});
test('standing still and spamming long or diagonal blasts no longer clears the boss',()=>{
  for(const voice of ['lume','spark'])for(const encore of [false,true])for(const id of ['range','shrapnel']){
    const g=fight({ward:5,health:5,[id]:5},voice,encore);
    for(let i=0;i<60*72 && g.active;i++){
      if(i%120===0)g.plantBomb();
      g.tick(1/60);g.drainEvents();
    }
    assert.ok(!g.result?.victory);
    assert.ok(g.boss.hp>g.boss.maxHp/2);
  }
});
test('the duel can be won via normal controls on a legacy save with either voice',()=>{
  for (const voice of ['lume','spark']) for (const encore of [false,true]){
    const result=play(builds.legacy,voice,encore,1);
    assert.ok(result.won,JSON.stringify(result));
    assert.ok(result.bombs>0);
    assert.ok(result.life>0);
  }
});
