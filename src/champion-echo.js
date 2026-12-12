import { CHAMPIONS } from './champions.js';
import { carveSafeHouse } from './boss-mechanics.js';
import { armImpact, landImpact } from './impact-moves.js';
import { SOLOS } from './solo-score.js';

// A paired attack has one aim point. Never add a square just because the
// player moved or the first blow opened a passage under a pillar.
const response = {
  ruins:  (x,z) => x === z,                               // cross → saltire
  forge:  (x,z) => x === 2 && z <= 2,                     // press → two pistons
  abyss:  (x,z) => !x || !z,                              // saltire → cross
  garden: (x,z) => Math.max(x,z) === 1,                   // outer → inner petals
  storm:  (x,z) => z === 2,                               // column → two rails
  frost:  (x,z) => Math.abs(x-z) === 1 && x+z === 3,      // points → gaps
};

export function echoPattern(g,center,first) {
  const world=g.biome.id;
  const cells=[];
  for (let dz=-3;dz<=3;dz++) for (let dx=-3;dx<=3;dx++) {
    if (!response[world](Math.abs(dx),Math.abs(dz))) continue;
    const x=center.x+dx, z=center.z+dz;
    if (x<=0 || z<=0 || x>=g.width-1 || z>=g.height-1 || g.tile(x,z)!==0 ||
        first.some(c=>c.x===x && c.z===z)) continue;
    cells.push({x,z});
  }
  return { name:CHAMPIONS[world].echo, cells, duration:180/SOLOS[world].bpm };
}

function beginResponse(g,b,w) {
  const {duration,name}=w.reply;
  // The original strike is still dangerous for .65s. Include its footprint
  // while choosing shelter, even though its timer just reached zero.
  const fresh=w.reply.cells.filter(c=>g.tile(c.x,c.z)===0);
  const cells=carveSafeHouse(g,fresh,duration,{cells:w.cells,timer:.65});
  if (!cells.length) return;
  const next={
    id:g.nextId++, caster:b.id, champion:b.id, timer:duration,duration,
    source:{x:b.x,z:b.z,tipo:'champion'}, target:w.target,
    name, gesture:'Echo', cells, damage:20, response:true,
  };
  armImpact(g,b,next,{hammer:true,landing:w.target});
  Object.assign(b,{castTimer:duration,castCooldown:duration+2.35,exposed:0,recovery:0,intent:'cast'});
  g.warnings.push(next);
  g.emit('warning',{id:b.id,champion:true,name,gesture:next.gesture,cells,duration,response:true,
    x:b.x,z:b.z,world:g.biome.id,musicTime:b.musicTime});
}

export function resolveChampion(g,w) {
  const b=g.champion;
  if (b?.id!==w.champion || !g.active) return false;
  Object.assign(b,{castTimer:0, recovery:1.25, exposed:1, intent:'recover'});
  const parry=w.slam && landImpact(g,b,w);
  if (parry || w.response && w.perfect) {
    // A counter at takeoff cancels both waves. A timed dash through the
    // reply rings the suit itself, leaving an opening for the player.
    if (!parry) {
      Object.assign(b,{stagger:2, recovery:0, exposed:0, intent:'stagger'});
      w.cells=[];
    }
    g.emit('bossStagger',{id:b.id,x:b.x,z:b.z,parry:true,champion:true,echo:!!w.response});
  } else {
    g.emit('championImpact',{id:b.id,x:b.x,z:b.z,response:!!w.response});
    if (w.reply) beginResponse(g,b,w);
  }
  return true;
}
