import { Game, ROUND_SECONDS, seededRandom } from './game.js';
import { CAMPAIGN_LENGTH, ENEMY_NAMES, ENEMY_TACTICS } from './campaign.js';
import { studyTip } from './study-cues.js';
import { formatNumber } from './i18n.js';
import { challengerFor } from './champions.js';
import { sheet } from './pixel-atlas.js';
import { skillArt } from './skill-art.js';
import { prepareHorde, rehearsalStage } from './horde-practice.js';

// Practice never borrows the campaign's inventory, RNG, expedition or events.
// A stable layout lets a retry teach the same approach and the same opener.
function practiceState(campaign,number) {
  if (!Number.isInteger(number) || number<1 || number>CAMPAIGN_LENGTH) return null;
  const meta=structuredClone(campaign.meta);
  const trial=new Game({meta,random:seededRandom(74149+number*71)});
  trial.practice=true;
  trial.practiceLog={perfect:0,counters:0,reflections:0,hit:null};
  trial.difficulty=campaign.difficulty;
  trial.meta.unlockedStage=CAMPAIGN_LENGTH;
  trial.drainEvents();
  trial.start(number);
  return trial;
}

export function createHordePractice(campaign,type) {
  const trial=practiceState(campaign,rehearsalStage(type));
  if (trial) prepareHorde(trial,type);
  return trial;
}

export function createPractice(campaign,number,solo=false,strike=false,echo=false) {
  const trial=practiceState(campaign,number);
  if (!trial) return null;
  trial.soloPractice=!!solo && !trial.stage.miniboss;
  trial.strikePractice=!!strike && !trial.soloPractice && trial.stage.kind==='chase';
  trial.echoPractice=!!echo && trial.stage.miniboss;
  trial.elapsed=ROUND_SECONDS;
  trial.frenzyPlayed=true;
  trial.miniSpawned=true;
  trial.enemies.length=0;
  trial.spawnClock=5;
  const {x,z}=trial.bossSeat;
  const p=trial.player;
  // The test begins after the horde. Replace its missing draft with a small
  // loadout and open enough of the center to try a counter immediately.
  p.maxHp=p.hp=Math.max(p.maxHp,130);
  p.damage=Math.max(p.damage,4+Math.floor(number/6));
  p.range=Math.max(p.range,3);
  p.capacity=Math.max(p.capacity,3);
  p.dashMax=Math.min(2.55,p.dashMax);
  p.ward=1;
  p.x=x-2; p.z=z+3;
  for (let a=x-3;a<=x+3;a++) for (let b=z-2;b<=z+4;b++) {
    if (a===trial.cacheCell?.x && b===trial.cacheCell?.z) continue;
    if (trial.tile(a,b)===2) trial.cratesTotal--;
    if (trial.tile(a,b)===2 || a===p.x || b===p.z || a===x || b===z) trial.grid[b][a]=0;
  }
  if (!trial.walkable(p.x,p.z)) p.x=x-1;
  if (trial.echoPractice) setUpEcho(trial);
  else if (trial.strikePractice) setUpStrike(trial);
  else trial.spawnEnemy();
  return trial;
}

// An uncluttered view of both shapes and two load-bearing pillars.
function setUpEcho(g) {
  const {x,z}=g.bossSeat;
  g.player.x=x; g.player.z=z+1;
  for (let i=-3;i<=3;i++) for (let j=-3;j<=3;j++) {
    const a=x+i,b=z+1+j;
    if (a<1 || b<1 || a>=g.width-1 || b>=g.height-1 || g.isVoid(a,b) ||
        a===g.cacheCell?.x && b===g.cacheCell.z) continue;
    if (g.tile(a,b)===2) g.cratesTotal--;
    g.grid[b][a]=Math.abs(i)===1 && j===-2 ? 1 : 0;
  }
}

// A clear dash lane on the right, a corner where Spark can leave the
// blast line and a masonry pillar beside the instrument's first swing.
function setUpStrike(g) {
  const {x,z}=g.bossSeat;
  const tile=(dx,dz,v)=>{
    const a=x+dx, b=z+dz;
    if (a<1 || a>=g.width-1 || b<1 || b>=g.height-1 || g.isVoid(a,b) ||
        a===g.cacheCell?.x && b===g.cacheCell.z) return;
    if (g.tile(a,b)===2) g.cratesTotal--;
    if (v===2) g.cratesTotal++;
    g.grid[b][a]=v;
  };
  for(let i=0;i<=4;i++) for(let j=1;j<=4;j++) tile(i,j,0);
  const disk=g.biome.id==='storm';
  tile(disk?2:1,disk?0:2,1);
  tile(disk?-2:-1,disk?0:2,2);
  Object.assign(g.player,{x,z:z+2,facing:[1,0]});
}

// Training feedback is derived from the same events used for the animation.
// No practice-only fields enter the expedition, the save or the score report.
export function recordPractice(game,event) {
  const log=game.practiceLog;
  if (event.type==='perfectDash') log.perfect++;
  if (event.type==='slamLanded' && event.parry) log.counters++;
  if (event.type==='soloImpact' && event.reflected) log.reflections++;
  if (event.type==='pulseHit') log.hits+=event.count;
  if (event.type==='hurt') log.hit=event;
}

function defeatTip(game,rival,hit) {
  const type=hit.de?.tipo;
  const {name,move}=hit.impact || {};
  const id=game.biome.id;
  if (type==='bomba') return ['Sua bomba','Vire a esquina antes da explosão. Confira se outra bomba pode acender o pavio.'];
  if (type==='chao') return ['Piso instável','Saia das marcas do chão. Guarde a esquiva para cruzar o trecho perigoso.'];
  if (type==='champion') {
    if (!name) return [rival.name,'Deixe uma casa livre entre vocês. Plante no caminho e dobre a esquina.'];
    return [name,name===rival.strike ? rival.tip : studyTip(id,name===rival.echo?'echo':'pulse')];
  }
  if (ENEMY_TACTICS[type]) return [ENEMY_NAMES[type],ENEMY_TACTICS[type].tip];
  if (move==='touch') return [name,'Saia do alcance do golpe curto antes de voltar para atacar.'];
  if (move==='throw') return [name,'O arremesso mira sua posição. Mude de casa assim que o alvo aparecer.'];
  return [name || rival.name,studyTip(id,move) || rival.tip];
}

// A 7 × 7 crop of the last hit. The floor can differ from the idealised
// bestiary pattern because of walls, safety cuts or a previous collapse.
function lastStrike(game,rival) {
  const hit=game.practiceLog.hit;
  if (!hit) return `<p>${game.echoPractice?studyTip(game.biome.id,'echo'):rival.tip}</p>`;
  const [name,tip]=defeatTip(game,rival,hit);
  const cells=hit.impact?.cells || [hit];
  const danger=new Set(cells.map(c=>c.x+','+c.z));
  const paths={floor:'',wall:'',hit:''};
  for (let i=0;i<7;i++) for (let j=0;j<7;j++) {
    const x=hit.x+i-3,z=hit.z+j-3;
    if (x<0 || z<0 || x>=game.width || z>=game.height || game.isVoid(x,z)) continue;
    const kind=danger.has(x+','+z)?'hit':game.tile(x,z)?'wall':'floor';
    paths[kind]+=`M${1+10*i} ${1+10*j}h8v8h-8Z`;
  }
  return `<div class="drill-replay">
    <svg viewBox="0 0 70 70" role="img" aria-label="O losango marca sua posição. Vermelho indica as casas atingidas.">
      <path fill="#20355a" d="${paths.floor}"/><path fill="#637696" d="${paths.wall}"/>
      <path fill="#ed365b" d="${paths.hit}"/><path fill="#fff070" stroke="#1f1236" stroke-width="1.6" d="M35 27l7 8-7 8-7-8Z"/>
    </svg>
    <div><small>Último golpe</small><strong>${name}</strong><p>${tip}</p></div>
  </div>`;
}

function practiceResult(game,rival) {
  const log=game.practiceLog;
  const metric=game.frenzyPractice?'Acertos dos pulsos':game.soloPractice?'Solos interrompidos':'Saltos anulados';
  const count=game.frenzyPractice?log.hits:game.soloPractice?log.reflections:log.counters;
  const seconds=Math.max(0,game.totalTime-(game.stats.bossStartedAt || 0));
  const time=formatNumber(seconds,{minimumFractionDigits:1,maximumFractionDigits:1})+' s';
  return `<dl class="drill-results">
      <div><dt>Tempo de luta</dt><dd>${time}</dd></div>
      <div><dt>${metric}</dt><dd>${count}</dd></div>
      <div><dt>Esquivas perfeitas</dt><dd>${log.perfect}</dd></div>
      <div><dt>Dano recebido</dt><dd>${game.stats.damageTaken}</dd></div>
    </dl>
    ${game.phase==='dead'?lastStrike(game,rival):''}`;
}

export function practiceMenu(game,paused=false) {
  const s=game.stage, type=game.frenzyPractice;
  const rival=type?{...ENEMY_TACTICS[type],name:ENEMY_NAMES[type]}:challengerFor(s);
  const title=paused?'Treino em pausa':game.phase==='dead'?'Tente outra vez':'Treino concluído';
  const flawless=!paused && game.phase==='intermission' && !game.stats.damageTaken;
  return `<div class="practice-view" style="--world-color:${s.world.color}">
    <div class="drill-art">${type?skillArt('enemy-'+type):sheet('guardian-art'+(s.miniboss?' champion-art':''),s.worldIndex)}</div>
    <strong>${rival.name}</strong>
    <h2 id="modal-title">${title}</h2>
    ${flawless?'<b class="drill-perfect"><i aria-hidden="true">★</i> Sem dano</b>':''}
    ${paused?'<p>As lutas de treino não usam vidas, não dão recompensas e não alteram o ranking.</p>':practiceResult(game,rival)}
    ${paused?'<button class="primary-button full-width" data-action="resume">Continuar treino</button>':''}
    <button class="${paused?'secondary':'primary'}-button full-width" data-action="practice">Repetir treino</button>
    <button class="text-button" data-action="leave-practice">${type?'Voltar ao bestiário':'Voltar ao atlas'}</button>
    ${paused?'<div class="pause-links"><button class="text-button" data-action="guide">Como jogar</button><button class="text-button" data-action="settings">Opções</button></div>':''}
  </div>`;
}
