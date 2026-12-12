import { skillById, MASTERY_LEVEL } from './skills.js';

// Directed starts on real campaign floors. The lead gets a clear sightline,
// a moment to show its tell and a supporting formation native to its world.
// The third choice completes a build with no passive stat changes to backfill.
const rehearsals={
  slime:  [1,  ['slime','slime','ember'],  ['afterglow','shrapnel','chain']],
  ember:  [4,  ['ember','beetle','slime'], ['frost','vampire','afterglow']],
  beetle: [5,  ['beetle','slime','ember'], ['chain','shrapnel','frost']],
  wisp:   [7,  ['wisp','beetle','ember'],  ['afterglow','vampire','chain']],
  spore:  [10, ['spore','slime','oracle'], ['chain','shrapnel','afterglow']],
  weaver: [13, ['weaver','beetle','ember'],['afterglow','vampire','frost']],
  oracle: [16, ['oracle','wisp','spore'],  ['frost','shrapnel','chain']],
  mimic:  [14, ['mimic','ember','weaver'], ['chain','vampire','afterglow']],
};

export function rehearsalStage(type) {
  return Object.hasOwn(rehearsals,type) ? rehearsals[type][0] : null;
}

export function prepareHorde(trial,type) {
  const [,pack,hand]=rehearsals[type];
  trial.frenzyPractice=type;
  trial.practiceLog.hits=0;
  trial.elapsed=trial.frenzyAt-2;
  trial.spawnClock=4.5;
  trial.enemies.length=0;
  const x=Math.floor(trial.width/2), z=Math.floor(trial.height/2);
  Object.assign(trial.player,{x,z,facing:[1,0],ward:1,invincible:2});
  // Leave four corners to duck behind. The space between them is wide
  // enough for a full dash in either direction, also on the smallest map.
  for (let j=-3;j<=3;j++) for (let i=-4;i<=4;i++) {
    trial.grid[z+j][x+i]=Math.abs(i)===2 && Math.abs(j)===2 ? 1 : 0;
  }
  trial.cratesTotal=trial.grid.reduce((n,row)=>n+row.filter(tile=>tile===2).length,0);
  trial.pickups=trial.pickups.filter(p=>Math.abs(p.x-x)>4 || Math.abs(p.z-z)>3);
  const formation=[[0,-3],[3,-1],[-3,1],[1,3],[-4,-2],[4,2]];
  if (type==='oracle') formation[1]=[1,-2];
  const size=4+Math.min(2,Math.floor(trial.round/5));
  for (const [i,[dx,dz]] of formation.slice(0,size).entries()) {
    const e=trial.spawnEnemy(pack[i%3]);
    e.x=x+dx;
    e.z=z+dz;
    if (!i) {
      e.cooldown=1.05;
      e.chargeCooldown=.8;
      e.castCooldown=.95;
    } else if (i===1 && type==='oracle') e.hp-=2;
  }
  const rank=MASTERY_LEVEL-1;
  trial.level=rank+1;
  trial.stats.choices=rank;
  trial.skillLevels[hand[2]]=rank;
  trial.nextXp=36+9*rank;
  trial.openUpgrade();
  trial.offers=hand.map(skillById);
}
