import { bossRepertoire } from './boss-mechanics.js';
import { championPattern } from './impact-moves.js';
import { echoPattern } from './champion-echo.js';
import { FRENZIES, pulseCells } from './frenzy.js';
import { studyTip } from './study-cues.js';
import { SOLOS } from './solo-score.js';
import { soloPattern } from './solo.js';
import { TECHNIQUES, instrumentPattern, pursuitPattern } from './instrument-combat.js';

// Project the combat patterns onto a nine-by-nine patch of open floor.
// Deliberately use no RNG, game state, pathfinding or simulated combat here.
export function studyMoves(entry) {
  const {stage,world}=entry;
  if (!stage) return [{name:entry.move,tip:entry.tip}];
  const center={x:5,z:5};
  const field={
    biome:stage.world, round:stage.number, width:11, height:11, player:center,
    tile:(x,z)=>Number(x<=0 || x>9 || z<=0 || z>9),isVoid:()=>false,
  };
  if (stage.miniboss) {
    const first=championPattern(field,center);
    const echo=echoPattern(field,center,first.cells);
    return [
      {...first,tip:entry.tip,pursuit:true},
      {name:FRENZIES[world].name,tip:studyTip(world,'pulse'),cells:pulseCells(field,1)},
      {name:echo.name,tip:studyTip(world,'echo'),cells:first.cells,after:echo.cells,echo:true,pursuit:true},
    ];
  }
  const moves=bossRepertoire(field,{phase:3}).sort((a,b)=>Number(!!b.signature)-Number(!!a.signature)).map(m=>{
    const boss = m.teleport ? {x:3,z:4} : m.dash ? {x:5,z:1} :
      m.keepAway ? center : {x:1,z:2};
    const landing={x:8,z:7};
    const cells=m.build(field,boss,center,landing);
    const after=m.followUp?.build(field,boss,center,{origin:center});
    return {name:m.name,tip:studyTip(world,m.id),cells,after,dash:m.dash,signature:m.signature};
  });
  const sequence=[0,1,2,3].map(bar=>soloPattern(field,world,bar,center).cells);
  const tech=TECHNIQUES[world];
  const strike=instrumentPattern(field,center,{x:5,z:7});
  moves.splice(1,0,
    {name:tech.name,tip:studyTip(world,'strike'),strike:true,origin:center,cells:strike.cells},
    {name:tech.leap,tip:studyTip(world,'pursuit'),pursuit:true,cells:pursuitPattern(field,center)});
  moves.push({name:SOLOS[world].name,tip:studyTip(world,'solo'),solo:true,sequence,cells:sequence[0]});
  return moves;
}

const path=(cells,r=4)=>cells.map(({x,z})=>
  'M'+(x*10-r)+' '+(z*10-r)+'h'+(2*r)+'v'+(2*r)+'h-'+(2*r)+'Z'
).join('');
const floor=path(Array.from({length:81},(_,i)=>({x:1+i%9,z:1+Math.floor(i/9)})));

export function patternDiagram({cells,after,origin}) {
  if (!cells) return '';
  return `<svg role="img" viewBox="0 0 100 100" aria-label="Área em campo aberto. Vermelho indica o golpe e laranja indica a segunda onda.">
    <path fill="#284263" d="${floor}"/>
    ${origin?'<path fill="#ffdc7a" d="'+path([origin],4)+'"/>':''}
    ${after?'<path class="wave-two" fill="#ffaa47" d="'+path(after)+'"/>':''}
    <path class="wave-one" fill="#f2486a" d="${path(cells)}"/>
    <path fill="#fff2c0" d="${path(cells,1.5)}"/>
  </svg>`;
}
