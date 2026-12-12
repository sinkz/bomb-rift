import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, ROUND_SECONDS, seededRandom } from '../src/game.js';
import { stageFor } from '../src/campaign.js';
import { challengerFor } from '../src/champions.js';
import { createPractice, practiceMenu, recordPractice } from '../src/practice.js';
import { isIntroduction, introMarkup } from '../src/encounter-intro.js';
import { patternDiagram, studyMoves } from '../src/study-patterns.js';
import { bookMarkup, fieldBook } from '../src/field-book.js';
import { t } from '../src/i18n.js';
import { EN } from '../src/i18n-catalog.js';

const campaign=()=>new Game({campaignMode:true,random:seededRandom(148)});
function advance(g) {
  g.tick(1/60);
  for(let i=0;i<660 && g.phase==='transition';i++)g.tick(1/60);
}
test('practice reaches all 18 opponents and introduces each exactly once',()=>{
  const main=campaign();
  for(let n=1;n<=18;n++) {
    const g=createPractice(main,n);
    assert(g.practice);
    assert(!g.expedition);
    assert.equal(g.elapsed,ROUND_SECONDS);
    assert(g.walkable(g.player.x,g.player.z));
    assert.equal(g.cratesLeft,g.grid.flat().filter(x=>x===2).length);
    assert.equal(g.player.ward,1);
    assert(g.player.damage>=4 && g.player.capacity>=3);
    advance(g);
    const r=challengerFor(g.stage);
    assert.equal(g.phase,'boss');
    assert.equal(g.finale.name,r.name);
    assert.equal(g.drainEvents().filter(e=>isIntroduction(e,g.stage)).length,1);
    assert.equal(g.stats.bombsPlaced,0);
    assert(practiceMenu(g,true).includes('data-action="resume"'));
    assert(!practiceMenu(g,true).includes('data-action="buy-life"'));
  }
  for(const n of [0,-1,1.5,19,100,NaN,undefined])assert.equal(createPractice(main,n),null);
});

test('training victories, loss, retry and purchases cannot change the active expedition',()=>{
  const main=campaign(),control=campaign();
  for (const g of [main,control]) {
    g.start(1);g.elapsed=g.totalTime=ROUND_SECONDS;advance(g);
    g.damageEnemy(g.champion,1e5);assert(g.claimResult());g.returnToMap();
  }
  const saved=JSON.stringify(main);
  for(let n=1;n<=18;n++) {
    const g=createPractice(main,n);
    advance(g);
    const again=createPractice(main,n);
    advance(again);
    assert.deepEqual(g.grid,again.grid);
    assert.deepEqual(g.finale,again.finale);
    assert.notEqual(g.meta.loadout,main.meta.loadout);
    assert.notEqual(g.meta.outfits,main.meta.outfits);
    g.crystals=500;
    assert(!g.buyLife());
    g.damageEnemy(g.finale,1e5);
    if (g.phase==='transition') advance(g);
    assert.equal(g.phase,'intermission');
    assert(!g.claimResult());
    assert(!g.nextRound());
    assert(practiceMenu(g).includes('Treino concluído'));
    again.die();
    assert(!again.claimResult());
    assert(practiceMenu(again).includes('Tente outra vez'));
    assert.equal(JSON.stringify(main),saved);
  }
  assert(main.start(2) && control.start(2));
  assert.deepEqual(main.grid,control.grid);
  assert.deepEqual(main.enemies,control.enemies);
  assert.equal(main.random(),control.random());
});

test('all six rehearsal lanes allow a real retreat, bomb and corner with no impact on a locked campaign',()=>{
  const main=campaign(), saved=JSON.stringify(main);
  for (let n=2;n<=17;n+=3) {
    const g=createPractice(main,n,false,true);
    assert.equal(g.cratesLeft,g.grid.flat().filter(x=>x===2).length);
    assert(g.strikePractice && !g.soloPractice);
    advance(g);
    const p=g.player;
    const wait=(expect,seconds=3.5)=>{
      for (let k=0;k<seconds*60;k++) {
        g.tick(1/60);
        const result=expect();
        if (result) return result;
      }
      assert.fail(n+' timed out waiting for '+String(expect));
    };
    const w=wait(()=>g.warnings.find(a=>a.strike));
    const pillar=w.cracks.find(c=>c.tile===1);
    assert(pillar && !g.blastCells({...p,range:4}).some(c=>c.x===pillar.x && c.z===pillar.z));
    wait(()=>!g.warnings.includes(w));
    assert.equal(g.tile(pillar.x,pillar.z),0);
    assert.equal(p.ward,0);
    assert(g.dash());
    const jump=wait(()=>g.warnings.find(a=>a.pursuit));
    assert.deepEqual(jump.slam.to,{x:p.x,z:p.z});
    wait(()=>jump.timer<1.15);
    assert(g.plantBomb());
    assert(g.move(0,1));
    wait(()=>g.move(1,0));
    wait(()=>g.boss.stagger>0);
    assert.equal(p.dashCooldown,0);
    wait(()=>g.boss.hp<g.boss.maxHp);
    assert.equal(p.hp,p.maxHp);
    assert.equal(JSON.stringify(main),saved);
  }
});

test('each rival has a unique localized subtitle and two different recorded takes',()=>{
  const pt=new Set(),en=new Set(),takes=new Set();
  for(let i=1;i<=18;i++) {
    const s=stageFor(i),r=challengerFor(s);
    const card=introMarkup(s);
    assert(card.includes(r.name));
    assert(card.includes(t(r.line)));
    assert.equal(card.includes('champion-art'),s.miniboss);
    assert.notEqual(t(r.line),r.line);
    pt.add(r.line);en.add(t(r.line));
    for(const locale of ['pt','en']) {
      const file=locale+'-'+String(i).padStart(2,'0')+'.mp3';
      const bytes=readFileSync(new URL('../src/assets/voices/'+file,import.meta.url));
      assert(bytes.length>8000,file);
      takes.add(bytes.toString('base64'));
    }
  }
  assert.equal(pt.size,18);assert.equal(en.size,18);assert.equal(takes.size,36);
  for(let n=2;n<=17;n+=3) for(const locale of ['pt','en']) {
    const file=locale+'-exit-'+String(n).padStart(2,'0')+'.mp3';
    const bytes=readFileSync(new URL('../src/assets/voices/'+file,import.meta.url));
    assert(bytes.length>8000,file);
    takes.add(bytes.toString('base64'));
  }
  assert.equal(takes.size,48);
});

test('the field book describes every rig, with a working stage and translated tactics',()=>{
  const book=bookMarkup();
  assert.equal(fieldBook.length,20);
  assert.equal(new Set(fieldBook.map(e=>e.name)).size,20);
  for(const [i,e] of fieldBook.entries()) {
    assert(book.includes(`data-page-id="${i}"`));
    assert.notEqual(t(e.tip),e.tip,e.name);
    assert.notEqual(t(e.move),e.move,e.name);
    if(e.stage) assert.equal(e.name,challengerFor(e.stage).name);
  }
});

test('the 62 tactical previews match the moves and fit the diagram, including swings, leaps and replies',()=>{
  const moves=fieldBook.slice(8).flatMap(e=>{
    const pages=studyMoves(e);
    assert.equal(pages[0].name,e.move);
    for (const m of pages) {
      assert(m.tip && t(m.tip)!==m.tip);
      // "AVALANCHE" has the same spelling in both languages.
      assert(EN[m.name]);
      assert.equal(t(m.name),EN[m.name]);
      const diagram=patternDiagram(m);
      assert(diagram.includes('wave-one'));
      assert.equal(diagram.includes('wave-two'),!!m.after);
      assert(m.cells.length);
      for (const {x,z} of [...m.cells,...m.after||[]]) {
        assert(x>0 && z>0 && x<=9 && z<=9,m.name);
      }
    }
    return pages;
  });
  assert.equal(moves.length,62);
  assert.equal(moves.filter(m=>m.echo && m.after.length).length,6);
  assert.equal(moves.filter(m=>m.strike).length,6);
  assert.equal(moves.filter(m=>m.pursuit && m.cells.length===5).length,6);
  assert.equal(moves.filter(m=>m.solo).length,6);
  for(const {sequence} of moves.filter(m=>m.solo)) {
    assert.equal(sequence.length,4);
    assert(sequence.every(cells=>cells.length && cells.every(c=>c.x>0&&c.x<10&&c.z>0&&c.z<10)));
  }
  assert.equal(moves.filter(m=>m.after && !m.echo).length,2);
  assert.equal(moves.filter(m=>m.signature).length,6);
});

test('practice recaps only completed counters, perfect dashes and the actual final impact',()=>{
  const main=campaign(),g=createPractice(main,6);
  advance(g);
  g.player.ward=g.player.invincible=0;
  const {x,z}=g.player;
  const cells=[{x,z},{x:x+1,z}];
  g.emit('slamLanded',{parry:true});
  g.emit('slamLanded',{parry:false});
  g.emit('perfectDash');
  g.applyFlame({enemy:true,cells,move:'incandescente',name:'O CHÃO AINDA QUEIMA',damage:999,
    origin:{x:g.boss.x,z:g.boss.z,tipo:'boss'}});
  for (const e of g.drainEvents()) recordPractice(g,e);
  assert.equal(g.phase,'dead');
  assert.equal(g.practiceLog.counters,1);
  assert.equal(g.practiceLog.perfect,1);
  const menu=practiceMenu(g);
  assert(menu.includes('O CHÃO AINDA QUEIMA'));
  assert(menu.includes('Avance de novo após a explosão.'));
  assert(menu.includes('M31 31h8v8h-8ZM41 31h8v8h-8Z'));
  assert(!menu.includes('drill-perfect'));
  assert(!practiceMenu(g,true).includes('drill-replay'));
  assert(!main.practiceLog);
  const fresh=createPractice(main,6);
  assert.deepEqual(fresh.practiceLog,{perfect:0,counters:0,reflections:0,hit:null});
  advance(fresh);
  fresh.damageEnemy(fresh.boss,1e5);
  assert(practiceMenu(fresh).includes('drill-perfect'));
});

test('practice distinguishes an own explosion from the opponent and records the true blast footprint',()=>{
  const g=createPractice(campaign(),1);
  advance(g);
  g.player.ward=g.player.invincible=0;
  g.player.hp=1;
  assert(g.plantBomb());
  const cells=g.blastCells(g.bombs[0]);
  g.explode(g.bombs[0]);
  for(const e of g.drainEvents()) recordPractice(g,e);
  assert.deepEqual(g.practiceLog.hit.impact.cells,cells);
  assert.equal(g.phase,'dead');
  assert(practiceMenu(g).includes('Sua bomba'));
  assert(practiceMenu(g).includes('Vire a esquina antes da explosão.'));
  for(const label of ['Saltos anulados','Tempo de luta','Sem dano','Esquivas perfeitas','Último golpe']) {
    assert.notEqual(t(label),label);
  }
});
