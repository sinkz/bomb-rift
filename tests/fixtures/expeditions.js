// Deterministic examples for menu tests, scored by the same module as real runs.
import { aggregateExpedition } from '../../shared/expedition.js';
import { scoreReport, SCORE_VERSION } from '../../shared/scoring.js';

const pilots = [
  'Neblina', 'Ravi.exe', 'Lua Carmim', 'Pavinho', 'Kairos', 'Azul', 'Luna', 'Domino', 'Pitanga', 'Tic-Tac',
  'Garoa', 'Cobre', 'Sábado', 'O Viajante das Estrelas', 'Orion', 'Meteorito', 'Coral', 'Polar', 'Boreal', 'Nina R.',
  'Aventureira do Crepúsculo', 'Sabiá', 'Dália', 'Cosmo', 'Neko', 'Flor do Luar', 'Pérola', 'Sol', 'Arruda', 'Ursa',
  'Menta', 'Alva', 'Zefir', 'Gema', 'Trovão', 'Violeta', 'Brasa', 'Maré', 'Garoa Fina', 'Marina', 'Celeste', 'Rio', 'Orbit',
];

function stageResult(number, last, seed) {
  const victory = number !== last || number === 18;
  return {
    stage:number, victory, outcome:!victory ? 'defeat' : number % 3 === 2 ? 'routed' : 'victory',
    bosses:Number(victory && number % 3 === 0), seconds:77 + seed % 32 + number,
    bossSeconds:19 + seed % 14, masteries:['power'], levels:5 + seed % 4, crystals:23 + seed % 11,
    hp:victory ? 38 + seed % 55 : 0, maxHp:100, crates:13 + seed % 6, materials:{scrap:5,cores:1},
    metrics:{
      normalKills:4 + (number + seed) % 6, miniKills:Number(victory && number % 3 === 1),
      bombsPlaced:9 + seed % 7, maxCombo:3 + seed % 8, damageDealt:325 + number * 7 + seed,
      damageTaken:(seed + number) % 12,
    },
  };
}

export function sampleExpedition(index, stage = Math.max(1,18-Math.floor(index/2.45))) {
  const difficulty = index < 2 ? 'hard' : ['easy','medium','hard'][index % 3];
  const report = aggregateExpedition(Array.from({length:stage},(_,i)=>stageResult(i+1,stage,index)),difficulty);
  const breakdown = scoreReport(report);
  return {
    id:`test-${index}`, playerId:`${(43967 - index*377).toString(16)}-sample-${index}`, published:true,
    version:SCORE_VERSION, name:pilots[index], score:breakdown.total, seconds:report.seconds, stage,
    victory:report.victory, kills:report.metrics.normalKills + report.metrics.miniKills,
    date:Date.UTC(2026,11,12,16)-index*1804000, report, breakdown,
    tagline:index===2 ? 'Minha primeira vitória no difícil! Agora vou tentar sem perder nenhuma vida.' :
      index%3 === 0 ? 'Faço trilhas sonoras para jogos e corro atrás do próximo recorde.' : '',
    link:index % 3 < 2 || index===2 ? { id:`link-${index}`, url:'https://example.org/', clicks:38+index } : null,
  };
}

export function sampleBoard() {
  return pilots.map((_,i)=>sampleExpedition(i)).sort((a,b)=>b.score-a.score);
}
