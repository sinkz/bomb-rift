import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { Game, ROUND_SECONDS, seededRandom } from '../src/game.js';
import { createPractice, practiceMenu, recordPractice } from '../src/practice.js';
import { SOLOS, barTime, soloPose, soloTime } from '../src/solo-score.js';
import { startSolo, soloPattern } from '../src/solo.js';
import { liveSolo, SoloAudio } from '../src/solo-audio.js';
import { encounterSignal } from '../src/battle-signals.js';
import { telegraphCue } from '../src/telegraph-fx.js';
import { SpellFX } from '../src/spell-fx.js';
import { t } from '../src/i18n.js';

const campaign=()=>new Game({campaignMode:true,random:seededRandom(42)});
const step=1/60;
const mark=g=>g.warnings.find(w=>w.solo);
const tick=(g,n=1)=>{for(let i=0;i<n;i++) g.tick(step);};
function until(g,condition,limit=650) {
  let i=0;
  while(!condition() && i++<limit) tick(g);
  assert(condition(),'Timed out after '+i+' frames on stage '+g.round);
}
function stage(n=6) {
  const g=createPractice(campaign(),n);
  g.tick(step);
  until(g,()=>g.phase==='boss');
  g.enemies=[];
  g.spawnClock=g.hazardClock=Infinity;
  g.boss.entranceTimer=0;
  g.boss.cooldown=55;
  g.boss.attackCooldown=90;
  g.player.invincible=100;
  g.hazardDirector=null;
  g.warnings=[];
  g.anchors=[];
  for(let z=1;z<g.height-1;z++) for(let x=1;x<g.width-1;x++)g.grid[z][x]=0;
  g.drainEvents();
  return g;
}

test('a duel and every solo rehearsal start on stage, without changing the campaign or opening a hunt with music',()=>{
  const main=campaign(),save=JSON.stringify(main);
  for(let n=1;n<=18;n++) {
    const g=createPractice(main,n,true);
    if (n%3===1) { assert(!g.soloPractice);continue; }
    until(g,()=>mark(g));
    const b=g.boss;
    const w=mark(g);
    assert.equal(w.solo.bar,0);
    assert.equal(b.attackIndex,0);
    assert.equal(b.intent,'cast');
    assert(w.opening.length>0);
    assert.equal(g.player.dashCooldown,0);
    assert.equal(g.drainEvents().filter(e=>e.type==='soloStart').length,1);
    assert.equal(startSolo(g),false);
    const normal=createPractice(main,n);
    until(normal,()=>normal.warnings.some(w=>w.bossId));
    assert(!mark(normal));
    const run=new Game({meta:{unlockedStage:18}, random:seededRandom(n)});
    assert(run.start(n));
    run.elapsed=ROUND_SECONDS;
    until(run,()=>run.warnings.some(w=>w.bossId));
    assert.equal(!!mark(run),n%3===0);
  }
  assert.equal(save,JSON.stringify(main));
});

test('rehearsal reports the counter that was practised',()=>{
  for (const solo of [false,true]) {
    const g=createPractice(campaign(),6,solo);
    recordPractice(g,{type:'soloImpact',perfect:true,reflected:false});
    recordPractice(g,{type:'soloImpact',perfect:true,reflected:true});
    assert(practiceMenu(g).includes(solo?'Solos interrompidos</dt><dd>1':'Saltos anulados</dt><dd>0'));
    assert.equal(t('Solos interrompidos'),'Solos interrupted');
  }
});

test('the music, four attack windows and four live HUD cues agree within one tick at every tempo', async()=>{
  const masks=new Set();
  for (let i=0;i<6;i++) {
    const g=stage(3*(i+1)),b=g.boss,world=g.biome.id;
    const score=SOLOS[world];
    const audio=await readFile(new URL('../src/assets/solos/'+world+'.mp3',import.meta.url));
    assert(audio.length>130000);
    assert(score.hits.every(bar=>bar.length===16 && bar[0]==='x'));
    assert(startSolo(g));
    const start=liveSolo(g);
    const cells=[];
    let elapsed=0;
    for(let k=0;k<4;k++) {
      const w=mark(g);
      assert.equal(w.solo.bar,k);
      assert.equal(w.duration,barTime(world));
      assert.equal(w.name,score.name);
      const cue=encounterSignal(g);
      assert.equal(cue.hint,(k<2?'Onda ':'Mira ')+(k+1)+'/4');
      assert.equal(t(cue.hint),(k<2?'Wave ':'Lock ')+(k+1)+'/4');
      assert.equal(telegraphCue(w).form,8);
      cells.push(w.cells.map(c=>[c.x-w.origin.x,c.z-w.origin.z]));
      while(mark(g)===w) {
        const {id,time}=liveSolo(g);
        assert.equal(id,start.id);
        assert(Math.abs(time-elapsed)<step+1e-7);
        const pose=soloPose(world,soloTime(w));
        assert(pose.pick<16 && pose.attack>=0 && pose.attack<=1);
        assert(0<=pose.beat && pose.beat<=3);
        elapsed+=step; tick(g);
        assert(elapsed<9);
      }
    }
    masks.add(JSON.stringify(cells));
    assert(Math.abs(elapsed-barTime(world)*4)<=step+1e-6);
    assert.equal(liveSolo(g),null);
    assert.deepEqual(g.drainEvents().filter(e=>e.type==='soloImpact').map(e=>e.bar),[0,1,2,3]);
    assert.equal(b.recovery,2);
    assert.equal(b.exposed,1);
    assert.equal(encounterSignal(g).mode,'open');
  }
  assert.equal(masks.size,6);
});

test('a wave locks on the player twice and never steers into a dodge after the warning',()=>{
  const g=stage(),p=g.player,b=g.boss;
  Object.assign(p,{x:b.x+3,z:b.z+1});
  startSolo(g);
  until(g,()=>mark(g)?.solo.bar===2);
  const w=mark(g),locked={x:p.x,z:p.z},tiles=structuredClone(w.cells);
  assert.deepEqual(w.origin,locked);
  assert(w.cells.some(c=>c.x===p.x && c.z===p.z));
  assert(g.move(0,1));
  assert.deepEqual(w.cells,tiles);
  assert.deepEqual(w.origin,locked);
  until(g,()=>mark(g)?.solo.bar===3);
  assert.deepEqual(mark(g).origin,{x:p.x,z:p.z});
  assert.notDeepEqual(mark(g).origin,locked);
  const hp=p.hp;
  p.invincible=p.ward=0;
  until(g,()=>!mark(g));
  assert(p.hp<hp);
  const hit=g.drainEvents().filter(e=>e.type==='hurt').at(-1);
  assert.equal(hit.impact.move,'solo');
});

test('two real, timed dash crossings return the sound, cancel the rest and open a damage bonus',()=>{
  const g=stage(),b=g.boss,p=g.player;
  Object.assign(p,{x:b.x+1,z:b.z,ward:0,dashCooldown:12,facing:[1,0]});
  startSolo(g);
  for (let bar=0;bar<2;bar++) {
    const w=mark(g);
    assert.equal(w.solo.echoes,bar);
    until(g,()=>w.timer<.34);
    assert.equal(encounterSignal(g).mode,'dodge');
    assert.equal(telegraphCue(w).perfect,true);
    assert(g.dash());
    assert(w.perfect);
    assert.equal(encounterSignal(g).mode,'counter');
    assert.equal(t(encounterSignal(g).hint),'Echo '+(bar+1)+'/2');
    assert.equal(p.dashCooldown,0);
    assert.equal(p.ward,1);
    p.facing=[-1,0];
    until(g,()=>mark(g)!==w);
  }
  assert.equal(mark(g),undefined);
  const events=g.drainEvents();
  assert.equal(events.filter(e=>e.type==='perfectDash').length,2);
  assert.equal(events.filter(e=>e.type==='soloImpact' && e.reflected).length,1);
  assert.equal(b.stagger,2);
  assert(!g.flames.some(f=>f.move==='solo'));
  const hp=b.hp;
  g.damageEnemy(b,2);
  assert.equal(hp-b.hp,3);
});

test('the recorded Vulkar counter works on a fresh profile, including the bonus bomb and a clean escape',()=>{
  const g=createPractice(campaign(),6,true);
  until(g,()=>g.phase==='boss');
  const {boss,player}=g;
  const base=player.damage, life=player.hp;
  const input=new Map([
    [25,[1,0]],[36,[0,-1]],[53,'dash'],[69,[0,1]],[78,'plantBomb'],
    [88,[-1,0]],[103,'dash'],[118,[0,1]],[139,[1,0]],
  ]);
  // The report plays at 30 fps. Each frame advances two actual game ticks.
  for (let frame=0;frame<171;frame++) {
    const action=input.get(frame);
    if (action) assert(Array.isArray(action) ? g.move(...action) : g[action]());
    tick(g,2);
    for (const event of g.drainEvents()) recordPractice(g,event);
  }
  assert.equal(g.practiceLog.reflections,1);
  assert.equal(g.practiceLog.perfect,2);
  assert.equal(boss.maxHp-boss.hp,Math.ceil(base*1.5));
  assert.equal(g.stats.bombsPlaced,1);
  assert.equal(g.stats.damageTaken,0);
  assert.equal(player.hp,life);
});

test('the musical breach preserves the rim, cache, void and every unmarked cell',()=>{
  const g=stage(),b=g.boss;
  const center={x:b.x,z:b.z};
  const field=soloPattern(g,'forge',0,center);
  const [cache,rock,box,hole]=field.cells;
  g.cacheCell=cache;
  g.fallen.add(hole.z*g.width+hole.x);
  g.grid[cache.z][cache.x]=g.grid[box.z][box.x]=2;
  g.grid[rock.z][rock.x]=g.grid[hole.z][hole.x]=1;
  g.cratesTotal=2;
  assert(g.isVoid(hole.x,hole.z));
  assert(startSolo(g));
  const w=mark(g);
  assert.deepEqual(w.cracks,[{...rock,tile:1},{...box,tile:2}]);
  assert(!w.cells.some(c=>[cache,rock,box,hole].some(k=>k.x===c.x && k.z===c.z)));
  until(g,()=>mark(g)!==w);
  assert.equal(g.tile(rock.x,rock.z),0);
  assert.equal(g.tile(box.x,box.z),0);
  assert.equal(g.tile(cache.x,cache.z),2);
  assert(g.isVoid(hole.x,hole.z));
  assert.equal(g.cratesTotal,1);
  assert(g.grid[0].every(t=>t===1) && g.grid.at(-1).every(t=>t===1));
  const flame=g.flames.find(f=>f.move==='solo');
  assert.deepEqual(flame.cells,w.cells);
});

test('a surrounded character still has a safe tile, even when the lock is centered on them',()=>{
  const g=stage(),p=g.player;
  // Outside both opening rings so they cannot clear the enclosure.
  p.x=p.z=2;
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]) g.grid[p.z+dz][p.x+dx]=1;
  startSolo(g);
  until(g,()=>mark(g)?.solo.bar===2);
  assert(!mark(g).cells.some(c=>c.x===p.x && c.z===p.z));
});

test('pause preserves the score position, an anchor interrupts, and desperation gets priority over the song',()=>{
  const g=stage();
  startSolo(g);
  tick(g,33);
  const cue=liveSolo(g);
  g.pause();
  tick(g,120);
  assert.equal(liveSolo(g),null);
  g.pause();
  assert.deepEqual(liveSolo(g),cue);
  g.anchors=[{id:g.nextId++,x:g.player.x,z:g.player.z,hp:1,life:10}];
  assert(g.plantBomb());
  g.explode(g.bombs[0]);
  assert.equal(mark(g),undefined);
  assert(g.boss.stagger>0);
  assert(!startSolo(g));
  const g2=stage();
  startSolo(g2);
  g2.boss.hp=Math.floor(g2.boss.maxHp*.24);
  tick(g2);
  assert.equal(g2.boss.phase,3);
  assert(!mark(g2));
  assert(g2.warnings.some(w=>w.signature));
});

test('sound effects reuse the fixed particle buffers and leave no music geometry at map reset',()=>{
  const g=stage(),fx=new SpellFX(new THREE.Scene());
  const scene={game:g,quality:true,time:0,reducedMotion:false,impactLight(){},pulse(){},burst(){},shake:0,hit(){}};
  startSolo(g);
  for (let k=0;k<4;k++) {
    const w=mark(g);
    fx.frame(scene,step);
    assert(fx.waves.mesh.visible && fx.field.bars.count>0);
    until(g,()=>mark(g)!==w);
    for (const e of g.drainEvents()) fx.handle(scene,e);
    fx.frame(scene,.17);
    for(const m of fx.field.group.children) {
      assert(m.count<m.instanceMatrix.count && m.instanceMatrix.array.every(Number.isFinite));
    }
  }
  assert(!fx.waves.mesh.visible);
  fx.handle(scene,{type:'map'});
  assert(!fx.active.length && !fx.field.bars.count);
  const soft=stage();
  startSolo(soft);
  fx.frame({...scene,game:soft,reducedMotion:true},.17);
  assert(fx.waves.mesh.visible);
  assert(!fx.field.bars.count && !fx.field.gems.count);
});

function player(fetchFile) {
  const sources=[],levels=[];
  const ctx={
    currentTime:5,state:'running',
    decodeAudioData:async()=>({duration:7.2}),
    createGain:()=>({connect(){},disconnect(){},gain:{
      value:1,cancelScheduledValues(){},setTargetAtTime(value){this.value=value;},
    }}),
    createBufferSource(){
      const src={connect(){},disconnect(){},start(at,offset){this.offset=offset;},stop(at){this.stopped=at;}};
      sources.push(src);return src;
    },
  };
  const bed={gain:{setTargetAtTime(level){levels.push(level);}}};
  const audio=new SoloAudio(ctx,{},bed,fetchFile);
  return {audio,ctx,levels,sources};
}

test('late audio decoding never starts a stale song and the clock survives mute, seek and pause',async()=>{
  let complete,requests=0;
  const {ctx,sources,levels,audio}=player(()=>{
    requests++;
    return new Promise(resolve=>{complete=resolve;});
  });
  const state={time:0,id:4,world:'forge'};
  audio.sync(state,.43);
  audio.sync(null,0);
  complete({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)});
  await audio.load('forge');
  assert.equal(requests,1);
  assert(!sources.length && !levels.length);
  state.time=.65;
  audio.sync(state,.43);
  assert.equal(audio.voice.source.offset,.65);
  assert(levels.at(-1)<.1);
  ctx.currentTime+=.31;
  state.time=1;
  audio.sync(state,.33);
  assert.equal(sources.length,1);
  assert.equal(audio.voice.volume,.33);
  ctx.currentTime+=.4;
  audio.sync(state,.33);
  assert.equal(sources.length,2);
  assert(sources[0].stopped);
  sources[0].onended();
  assert.equal(audio.voice.source,sources[1]);
  audio.sync(null,.33);
  assert(!audio.voice && sources[1].stopped);
  assert.equal(levels.at(-1),1);
  audio.sync(state,.33);
  assert.equal(audio.voice.source.offset,1);
  ctx.state='suspended';
  audio.sync(state,.33);
  assert.equal(audio.voice,null);
  ctx.state='running';
  audio.sync(state,0);
  assert.equal(audio.voice,null);
  audio.sync({...state,time:6.34},.43);
  ctx.currentTime+=.06;
  audio.sync(null,.43);
  assert(sources.at(-1).stopped-ctx.currentTime>.6,'coda was cut off');
  assert.equal(requests,1);
});

test('a missing recording cannot silence the bed or create an endless request loop',async()=>{
  let requests=0;
  const {audio,levels,sources}=player(async()=>{requests++;throw Error('offline');});
  await audio.load('forge');
  for(let i=0;i<32;i++) audio.sync({world:'forge',id:4,time:i*.1},.4);
  assert(!sources.length && !levels.length);
  assert.equal(requests,1);
});
