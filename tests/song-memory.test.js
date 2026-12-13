import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Game, seededRandom } from '../src/game.js';
import { LocalRanking } from '../src/ranking.js';
import { validateRun } from '../server/validation.js';
import { winStage } from './fixtures/stage-run.js';
import { stageFor } from '../src/campaign.js';
import { skillById } from '../src/skills.js';
import { introMarkup } from '../src/encounter-intro.js';
import { setLocale, getLocale } from '../src/i18n.js';
import { SongMemory, SONG_KEY, normalizeStory, rivalRole, savedBuild } from '../src/story/memory.js';
import { CAST, CHAPTERS, ENDINGS, RIVALS, VOICE_LINES, WORLDS } from '../src/story/script.js';
import { ZeroGame } from '../src/story/zero-game.js';

function store() {
  const values=new Map();
  return {getItem:key=>values.get(key) ?? null, setItem:(key,v)=>values.set(key,v)};
}
const make=()=>new Game({campaignMode:true,random:seededRandom(173)});
const loss=(m,n,source,move)=>{
  const g=new Game({random:seededRandom(n),meta:{unlockedStage:n}});
  g.reset(n);
  g.phase='boss';
  const p=g.player;
  p.ward=p.invincible=0;
  g.applyFlame({cells:[{x:p.x,z:p.z}],enemy:true,origin:{x:2,z:4,tipo:source},
    hit:new Set(),damage:1e4,move});
  assert.equal(g.phase,'dead');
  g.claimResult();
  m.settle(g);
  m.settle(g);
  return g;
};

test('every line and every rival variant has a unique local recording in each language',()=>{
  assert.equal(RIVALS.length,12);
  assert.equal(new Set(VOICE_LINES.map(c=>c.id)).size,VOICE_LINES.length);
  for(const c of VOICE_LINES) {
    assert.ok(c.pt && c.en && CAST[c.role],c.id);
    assert.doesNotMatch(c.pt+c.en,/[<>]/);
  }
  const root=new URL('../src/assets/song-voices/',import.meta.url);
  const expected=VOICE_LINES.flatMap(c=>['pt-'+c.id+'.mp3','en-'+c.id+'.mp3']);
  assert.deepEqual(readdirSync(root).sort(),expected.sort());
  for(const filename of expected) assert.ok(readFileSync(new URL(filename,root)).length>800,filename);
  const images=readdirSync(new URL('../src/assets/song/',import.meta.url));
  for(const chapter of Object.values(CHAPTERS)) for(const cue of chapter.cues) {
    assert.ok(cue.seconds>=2);
    assert.ok(images.includes(cue.art+'.webp') || ['box','bell','guitar','harp','drum','disc','organ'].includes(cue.art),cue.art);
  }
});
test('the first eighteen encounters remember their own killer, even across a reload',()=>{
  for(let n=1;n<=18;n++){
    const storage=store(),m=new SongMemory(storage);
    const stage=stageFor(n), role=rivalRole(stage), hunt=stage.kind==='hunt';
    const cause=hunt?'champion':'boss';
    assert.equal(role,2*Math.floor((n-1)/3)+Number(!hunt));
    loss(m,n,cause);
    const fresh=new SongMemory(storage);
    const first=fresh.rival(stage);
    assert.equal(first.role,role);
    assert.equal(first.streak,1);
    assert.equal(first.id,'r'+role+'-0');
    const previous=getLocale();
    setLocale('pt-BR');
    assert.ok(introMarkup(stage,first).includes(first.pt));
    setLocale('en');
    assert.ok(introMarkup(stage,first).includes(first.en));
    setLocale(previous);
    assert.equal(fresh.rival(stageFor(n===1?2:n-1))?.id,stage.kind==='duel'?first.id:undefined);
    assert.deepEqual(fresh.rival(stage,true),first);
    assert.equal(new SongMemory(storage).rival(stage),null);
    loss(fresh,n,cause);
    assert.equal(fresh.rival(stage).id,'r'+role+'-1');
    if(!hunt) {
      loss(fresh,n,cause,'solo');
      assert.equal(fresh.rival(stage).id,'r'+role+'-3');
    }
  }
});
test('no taunt for spectators, training, another killer, abandonment, shield or revival',()=>{
  const storage=store(),m=new SongMemory(storage),g=make();
  g.start();
  g.player.invincible=0;
  g.player.ward=1;
  g.player.revive=true;
  const hit=()=>g.hurt(1e4,{pierce:true,de:{tipo:'champion'}});
  hit();hit();
  assert.ok(g.active);
  g.die();
  m.settle(g);
  g.claimResult();
  m.settle(g);
  for(const cause of ['boss','bomba','chao','slime',null]) loss(m,1,cause);
  assert.equal(m.rival(stageFor(1)),null);
  g.result={victory:false};g.practice=true;g.fatalSource='champion';
  m.settle(g);
  // These five lethal hits leave camp echoes, but none counts as a taunt.
  const reloaded=new SongMemory(storage);
  assert.equal(reloaded.state.echoes.total,5);
  assert.ok(reloaded.state.rivals.every(r=>!r.pending && !r.losses));
  loss(m,1,'champion');
  m.setMode(true);
  assert.equal(m.rival(stageFor(1),true),null);
  m.setMode(false);
  assert.equal(m.rival(stageFor(1),true).streak,1);
});
test('a guardian can flee without yielding a seal or forgetting the last duel',()=>{
  const g=make(),m=new SongMemory(store());
  loss(m,2,'boss','solo');
  for(let n=1;n<=3;n++) {
    g.start(n);winStage(g);
    assert.equal(m.settle(g),undefined);
    g.claimResult();
    const id=m.settle(g);
    if(n===2) {
      assert.equal(m.state.seals.length,0);
      assert.equal(m.rival(g.stage).streak,1);
    }
    if(n===3) assert.equal(id,'ruins');
    assert.equal(m.settle(g),undefined);
  }
  assert.deepEqual(m.state.seals,['ruins']);
  assert.equal(m.rival(stageFor(2)).id,'r1-2');
  assert.equal(m.rival(stageFor(2),true).streak,0);
  assert.equal(m.rival(stageFor(3)),null);
});
test('old saves earn only the seals they actually cleared, never an automatic ending',()=>{
  for(let n=0;n<=18;n++) {
    const storage=store(),memory=new SongMemory(storage,n);
    assert.equal(memory.state.seals.length,Math.floor(n/3));
    assert.equal(memory.complete,n===18);
    assert.equal(memory.cross(),n===18);
    assert.equal(memory.end('quiet'),false);
    assert.equal(memory.tune('spark'),n>=9);
    assert.equal(memory.tune('toString'),false);
    assert.equal(memory.restored,false);
    assert.equal(new SongMemory(storage).state.seals.length,Math.floor(n/3));
  }
  const malformed=normalizeStory({seals:['bogus','ruins','ruins'],crossed:true,defeats:-2,
    victories:17,endings:ENDINGS,voice:'lume',rivals:[{losses:-9,wins:3,streak:42,pending:true}],glow:true});
  assert.deepEqual(malformed.seals,['ruins']);
  assert.equal(malformed.rivals[0].pending,false);
  assert.equal(malformed.crossed,false);
  assert.equal(malformed.voice,null);
  assert.equal(malformed.glow,false);
  assert.deepEqual(malformed.endings,[]);
  assert.deepEqual(savedBuild({ward:23, __proto__:5, unknown:7, heal:4, speed:-2, health:1.5}),{ward:5});
});
test('the backup survives corruption, stale tabs preserve endings and blocked storage is nonfatal',()=>{
  const storage=store(),a=new SongMemory(storage,18),b=new SongMemory(storage,18);
  a.cross();a.resolveZero(true);a.end('duet');
  b.setMode(true);
  const c=new SongMemory(storage);
  assert.equal(c.state.arcade,true);
  assert.equal(c.state.victories,1);
  assert.ok(c.restored);
  a.tune('spark');
  assert.equal(a.state.arcade,true);
  storage.setItem(SONG_KEY,'{');
  const repaired=new SongMemory(storage);
  assert.equal(repaired.restored,true);
  assert.equal(repaired.state.arcade,true);
  assert.equal(repaired.state.voice,'lume');
  let warnings=0;
  const bad=()=>{throw Error('blocked');};
  const offline=new SongMemory({getItem:bad,setItem:bad},18,()=>warnings++);
  offline.cross();offline.resolveZero(true);offline.end('duet');
  assert.equal(warnings,1);
  assert.ok(offline.restored);
});
test('a pre-story veteran sees a previously cleared chapter once and still keeps the seal',()=>{
  const storage=store(),m=new SongMemory(storage,18),g=make();
  for(let n=1;n<=3;n++) {
    g.start(n);winStage(g);
    assert.equal(m.unseen(g),null);
    g.claimResult();
    assert.ok(!m.settle(g));
    assert.equal(m.unseen(g),n===3?'ruins':null);
  }
  m.seen('ruins');
  const next=new SongMemory(storage);
  assert.equal(next.unseen(g),null);
  assert.deepEqual(next.state.seen,['ruins']);
  assert.equal(next.complete,true);
});
test('retry assists and personal jabs stay within their own mode and end on victory',()=>{
  const storage=store(),m=new SongMemory(storage,18);
  m.resolveZero(true);
  assert.equal(m.state.victories,0);
  assert.ok(m.end('cycle'));
  assert.equal(m.end('duet'),false);
  m.cross();
  for(let i=0;i<5;i++)m.resolveZero(false,false,'bomba');
  assert.equal(new ZeroGame(make(),m).assist,3);
  assert.equal(m.state.retries.normal.bomb,true);
  m.resolveZero(true);
  assert.equal(new ZeroGame(make(),m).assist,0);
  assert.equal(m.state.defeats,5);
  assert.ok(m.end('duet'));
  m.toggleGlow();
  m.end('duet');m.end('quiet');
  m.resolveZero(false,true,'bomba');
  const next=new SongMemory(storage);
  assert.deepEqual(next.state.endings,ENDINGS);
  assert.equal(next.state.glow,false);
  assert.deepEqual(next.state.retries,{normal:{streak:0,bomb:false,noDash:false},encore:{streak:1,bomb:true,noDash:false}});
  assert.equal(new ZeroGame(make(),next,true).assist,0);
  assert.equal(new ZeroGame(make(),next,false).assist,0);
  next.resolveZero(true,true);
  assert.equal(next.state.encoreWins,1);
  assert.equal(next.state.retries.encore.streak,0);
  assert.equal(next.state.defeats,6);
  assert.equal(next.state.victories,2);
  next.resolveZero(false,false,'boss',0);
  assert.equal(new SongMemory(storage).state.retries.normal.noDash,true);
  next.resolveZero(false,false,'boss',1);
  assert.equal(next.state.retries.normal.noDash,false);
});

for (const arcade of [true,false]) test('six seals, a valid 18-stage score and an independent coda, arcade='+arcade,()=>{
  const g=make(),m=new SongMemory(store()),ranking=new LocalRanking();
  m.setMode(arcade);
  const seals=[];
  for(let n=1;n<=18;n++){
    assert.equal(g.start(n),true);
    const id=n<=6?'ward':n<=11?'power':n<=15?'range':'speed';
    g.phase='upgrade';g.offers=[skillById(id)];g.upgradeReturn='playing';
    assert.equal(g.chooseSkill(id),true);
    winStage(g);
    g.claimResult();
    const seal=m.settle(g);
    if(seal)seals.push(seal);
    if(n<18)assert.equal(ranking.record(g),null);
  }
  assert.deepEqual(seals,WORLDS);
  assert.deepEqual(m.state.build,savedBuild({ward:6,power:5,range:4}));
  const row=ranking.record(g),now=Date.now();
  const session={stage:1,difficulty:'easy',started_at:now-3000000,expires_at:now+1000};
  assert.equal(validateRun(row.report,session,now).stages.length,18);
  const snapshot=structuredClone([g.meta,g.expedition,g.events]);
  m.cross();
  const zero=new ZeroGame(g,m);
  zero.damageEnemy(zero.boss,1e4);
  assert.ok(zero.result.victory);
  assert.equal(zero.claimResult(),false);
  assert.equal(m.settle(zero),undefined);
  assert.equal(ranking.record(g),null);
  assert.deepEqual([g.meta,g.expedition,g.events],snapshot);
});
