import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import { getLocale, setLocale } from '../src/i18n.js';
import { SONG_KEY, SongMemory, normalizeStory } from '../src/story/memory.js';
import { addEcho, echoAt, restoreEchoes } from '../src/story/echo-history.js';
import { EchoRoutine, echoLine } from '../src/story/echo-routine.js';

const storage=()=>{
  const data=new Map();
  return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
};
function start(){
  const game=new Game({campaignMode:true,random:seededRandom(345),meta:{outfit:'jade',outfits:['jade']}});
  game.start();
  game.expedition.lives=1;
  Object.assign(game.player,{invincible:0,ward:0});
  return game;
}
function defeat(memory,cause){
  const game=start();
  game.hurt(999,{de:cause?{tipo:cause}:null});
  memory.settle(game);
  assert.ok(game.claimResult());
  memory.settle(game);
  memory.settle(game);
  return game;
}
test('a terminal hit leaves one echo with the actual stage, cause and costume after reload',()=>{
  const data=storage(),memory=new SongMemory(data);
  const game=defeat(memory,'bomba');
  game.player.outfit='rose';
  assert.deepEqual(new SongMemory(data).state.echoes,{total:1,recent:[{stage:1,outfit:'jade',cause:'bomba'}]});
  const stale=new SongMemory(data);
  defeat(memory,'chao');
  defeat(stale,null);
  assert.deepEqual(new SongMemory(data).state.echoes.recent.map(r=>r.cause),['bomba','chao','horde']);
  assert.deepEqual(memory.state.rivals.map(r=>r.losses),Array(12).fill(0));
  data.setItem(SONG_KEY,'{truncated');
  assert.equal(new SongMemory(data).state.echoes.total,2);
});
test('ward, resurrection, extra life, abandonment, practice and victory do not leave echoes',()=>{
  const memory=new SongMemory(storage()),g=start();
  g.player.ward=1; g.player.revive=true; g.expedition.lives=2;
  for (let i=0;i<3;i++) {
    g.hurt(999,{de:{tipo:'champion'},pierce:true});
    assert.ok(g.active);
    memory.settle(g);
  }
  assert.equal(g.stats.revives,2);
  g.die();g.claimResult();memory.settle(g);
  const practice=start();
  practice.practice=true;
  practice.hurt(999,{de:{tipo:'boss'}});
  practice.claimResult();memory.settle(practice);
  const win=start();
  win.result={victory:true,outcome:'champion'};
  win.claimResult();memory.settle(win);
  assert.deepEqual(memory.state.echoes,{total:0,recent:[]});
});
test('legacy stories recover confirmed rival defeats only, without adding the same deaths on each load',()=>{
  const data=storage();
  const old={version:1,runs:900,rivals:[{losses:3},{wins:5,losses:1}],defeats:2};
  data.setItem(SONG_KEY,JSON.stringify(old));
  const memory=new SongMemory(data,18);
  assert.equal(memory.state.echoes.total,6);
  assert.deepEqual(echoAt(memory.state.echoes,1),{number:1,cause:'lost',stage:0,outfit:'ember'});
  defeat(memory,'champion');
  memory.open();
  const again=new SongMemory(data);
  const latest=again.state.echoes;
  assert.equal(latest.total,7);
  assert.equal(echoAt(latest,7).cause,'champion');
  assert.equal(echoAt(latest,6).cause,'lost');
  assert.equal(normalizeStory({runs:999,bestRound:18},18).echoes.total,0);
});
test('Zero, Encore and the living sister have independent places in the refuge',()=>{
  const memory=new SongMemory(storage(),18);
  const visitors=()=>new EchoRoutine(memory.state.echoes,memory.complete&&!memory.restored).slots;
  assert.equal(visitors()[0].entry,null);
  memory.cross();
  memory.resolveZero(false,false,'boss',0,'rose');
  memory.resolveZero(true);
  memory.end('duet');
  memory.resolveZero(false,true,'bomba',2,'polar');
  memory.resolveZero(true,true);
  assert.deepEqual(memory.state.echoes,{total:2,recent:[
    {stage:19,cause:'zero',outfit:'rose'},{stage:20,cause:'bomba',outfit:'polar'}
  ]});
  assert.equal(visitors().length,2);
  assert.ok(visitors().every(v=>v.entry));
  assert.equal(new SongMemory(memory.storage).state.echoes.total,2);
});
test('the compact history preserves the first and last costumes, causes and stages after thousands of attempts',()=>{
  const history=restoreEchoes({total:2,recent:[null,{stage:-1,outfit:'<',cause:'?'}]},[],0);
  assert.deepEqual(history.recent,Array(2).fill({stage:0,outfit:'ember',cause:'lost'}));
  addEcho(history,20,'bomba',null,'rose');
  for(let i=1;i<=10000;i++)addEcho(history,3,'boss','solo','royal');
  assert.equal(history.total,10003);
  assert.equal(history.recent.length,8);
  assert.equal(echoAt(history,2).cause,'lost');
  assert.deepEqual(echoAt(history,3),{number:3,stage:20,cause:'bomba',outfit:'rose'});
  for (const number of [4,9995,9996,10003])
    assert.deepEqual(echoAt(history,number),{number,stage:3,cause:'solo',outfit:'royal'});
  assert.deepEqual(restoreEchoes(history,[],0),history);
  assert.ok(JSON.stringify(history).length<31000);
  assert.equal(restoreEchoes({total:Infinity},[],0).total,0);
  const damaged=restoreEchoes({total:3,archive:'<>?k99'},[],0);
  assert.equal(echoAt(damaged,1).stage,0);
  assert.equal(echoAt(damaged,2).cause,'lost');
  assert.equal(echoAt(damaged,3).outfit,'ember');
  assert.equal(restoreEchoes({total:4,archive:'k12b'},[],0).archive,undefined);
});
test('the memory follows the chosen language, including the stage and special encounters',()=>{
  const previous=getLocale();
  try {
    const entry={number:5,stage:8,cause:'chao'};
    setLocale('pt-BR');
    assert.deepEqual(echoLine(entry),{label:'Eco 5 · Fase 08',phrase:'Cadê o chão?'});
    setLocale('en');
    assert.deepEqual(echoLine(entry),{label:'Echo 5 · Stage 08',phrase:'Where’s the floor?'});
    assert.equal(echoLine({...entry,stage:19}).label,'Echo 5 · Rift');
    assert.equal(echoLine({...entry,stage:20}).label,'Echo 5 · Encore');
    assert.equal(echoLine({...entry,stage:0}).label,'Echo 5');
  } finally {setLocale(previous);}
});
test('every waiting visitor gets a turn, with one body per path and no duplicate number',()=>{
  for (const narrow of [false,true]) {
    const routine=new EchoRoutine({total:71,recent:[]},true,narrow);
    const seen=new Set(), poses=new Set();
    const count=narrow?3:4;
    assert.equal(routine.slots.length,count+1);
    assert.equal(routine.slots[0].entry.number,71);
    let previous;
    for(let tick=0;tick<6600;tick++) {
      const frames=routine.advance(.05);
      assert.equal(frames.length,count+1);
      assert.equal(frames.at(-1).entry,null);
      assert.equal(new Set(frames.map(f=>f.route)).size,count+1);
      assert.equal(new Set(frames.slice(0,-1).map(f=>f.entry.number)).size,count);
      frames.forEach((f,i)=>{
        if(f.entry)seen.add(f.entry.number);
        if(f.fade>.8)poses.add(f.pose);
        assert.ok(f.x>15 && f.x<75 && f.y>40 && f.y<77);
        const old=previous?.[i];
        if(old && old.fade>.1 && f.fade>.1)assert.ok(Math.abs(f.x-old.x)+Math.abs(f.y-old.y)<1);
      });
      previous=frames;
    }
    assert.equal(seen.size,71);
    for (const pose of ['warm','flowers','water','birds','signal','read','walk','welcome'])assert.ok(poses.has(pose),pose);
    assert.equal(poses.has('smith'),!narrow);
  }
});
test('a single echo explores the camp, turns to wave on tap and respects reduced motion',()=>{
  const routine=new EchoRoutine({total:1,recent:[]},false);
  const [before]=routine.advance(.8);
  assert.equal(before.walk,true);
  routine.slots[0].greet();
  const [during]=routine.advance(.7);
  assert.equal(during.pose,'welcome');
  assert.equal(during.x,before.x);
  assert.equal(during.y,before.y);
  routine.advance(1.8);
  assert.notEqual(routine.advance(.1)[0].x,before.x);
  const rest=routine.advance(.1,true);
  assert.deepEqual(rest,routine.advance(100,true));
  assert.equal(rest[0].fade,1);
  const visited=new Set();
  for(let i=0;i<1300;i++)visited.add(routine.advance(.05)[0].route);
  assert.equal(visited.size,4);
});

test('a late leaderboard does not rewind the visitors or cut a greeting short',()=>{
  const routine=new EchoRoutine({total:5,recent:[]},false);
  const [first]=routine.advance(4);
  assert.equal(first.pose,'warm');
  routine.slots[0].greet();
  const [release]=routine.advance(.1);
  assert.equal(release.pose,'warm');
  assert.ok(release.weight>0 && release.weight<1);
  routine.reflow({board:{top:63,bottom:76,left:61}});
  const [wave]=routine.advance(.7);
  assert.equal(wave.entry.number,first.entry.number);
  assert.equal(wave.pose,'welcome');
  const [after]=routine.advance(1.7);
  assert.equal(after.pose,'warm');
  assert.equal(after.age,first.age);
  assert.equal(after.weight,1);
});
